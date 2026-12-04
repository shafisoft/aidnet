-- Volunteer & Donor Registration (supporter registry + field assignments)
--
-- Tables (all in donate_private with deny-all RLS):
--   1. supporter_registrations — admin-validated volunteer/donor registration queue
--                                 (phone-normalized dedupe; user_id links an account
--                                 when the registrant signs up)
--   2. volunteer_assignments   — work assigned to approved volunteers with accounts:
--                                 verify_elderly_case | verify_campaign |
--                                 support_campaign | confirm_allowance_delivery
--                                 (exclusive-arc FKs; volunteer submits one field report)
--
-- Exposed RPCs (donate schema, SECURITY DEFINER, pinned search_path):
--   Member:       submit_supporter_registration, get_my_registrations,
--                 get_my_assignments, submit_assignment_report
--   System Admin: system_list_registrations, system_review_registration,
--                 system_create_assignment, system_list_assignments,
--                 system_update_assignment
--
-- Operational posture: notifications are phone calls (no email/SMS infra);
-- report photos are pasted external links (no storage bucket); the app is the
-- ledger, the admin's call is the bell.

-- ============================================================================
-- 1. TABLES
-- ============================================================================

CREATE TABLE donate_private.supporter_registrations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  kind text NOT NULL CHECK (kind IN ('volunteer', 'donor')),
  full_name text NOT NULL,
  phone text NOT NULL,
  -- digits-only, 880-prefixed variants folded to 01XXXXXXXXX; backs the dedupe index
  phone_normalized text NOT NULL,
  area text NOT NULL,
  -- volunteer-only intent fields
  availability text,
  interests text,
  -- donor-only intent fields
  monthly_capacity numeric(14,2) CHECK (monthly_capacity IS NULL OR monthly_capacity > 0),
  zakat_interest boolean,
  -- linked account (NULL while the registrant has no account yet)
  user_id uuid REFERENCES shared.profiles(id) ON DELETE SET NULL,
  ip_hash text NOT NULL DEFAULT '',
  status text NOT NULL DEFAULT 'pending'
    CHECK (status IN ('pending', 'approved', 'rejected')),
  reviewed_by uuid REFERENCES shared.profiles(id) ON DELETE SET NULL,
  reviewed_at timestamptz,
  review_note text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  -- intent columns only on their kind
  CONSTRAINT supporter_registrations_kind_fields CHECK (
    (kind = 'volunteer' AND monthly_capacity IS NULL AND zakat_interest IS NULL)
    OR (kind = 'donor' AND availability IS NULL AND interests IS NULL)
  )
);

-- One pending registration per kind per phone; re-submission after an
-- approve/reject supersedes (lets an anonymous registrant come back with an account).
CREATE UNIQUE INDEX idx_supporter_registrations_pending_unique
  ON donate_private.supporter_registrations (kind, phone_normalized)
  WHERE status = 'pending';

CREATE INDEX idx_supporter_registrations_status
  ON donate_private.supporter_registrations (status, created_at DESC);

CREATE INDEX idx_supporter_registrations_user
  ON donate_private.supporter_registrations (user_id, created_at DESC)
  WHERE user_id IS NOT NULL;

ALTER TABLE donate_private.supporter_registrations ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE donate_private.supporter_registrations FROM anon, authenticated;

CREATE TRIGGER update_supporter_registrations_updated_at
  BEFORE UPDATE ON donate_private.supporter_registrations
  FOR EACH ROW EXECUTE FUNCTION donate.update_updated_at_column();

CREATE TRIGGER audit_supporter_registrations
  AFTER INSERT OR UPDATE OR DELETE ON donate_private.supporter_registrations
  FOR EACH ROW EXECUTE FUNCTION donate.audit_table_changes();

-- ----------------------------------------------------------------------------

CREATE TABLE donate_private.volunteer_assignments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  volunteer_id uuid NOT NULL REFERENCES shared.profiles(id) ON DELETE CASCADE,
  kind text NOT NULL CHECK (kind IN (
    'verify_elderly_case', 'verify_campaign', 'support_campaign', 'confirm_allowance_delivery'
  )),
  -- exclusive-arc target: exactly one is non-null, enforced per kind below
  case_id uuid REFERENCES donate_private.elderly_cases(id) ON DELETE CASCADE,
  campaign_id uuid REFERENCES donate_private.campaigns(id) ON DELETE CASCADE,
  payment_id uuid REFERENCES donate_private.elderly_allowance_payments(id) ON DELETE CASCADE,
  note text,
  status text NOT NULL DEFAULT 'assigned'
    CHECK (status IN ('assigned', 'submitted', 'completed', 'dismissed')),
  -- volunteer field report
  report_findings text,
  report_recommendation text CHECK (
    report_recommendation IS NULL OR
    report_recommendation IN ('proceed', 'reject', 'received', 'not_received')
  ),
  report_photo_urls text,
  submitted_at timestamptz,
  -- admin side
  assigned_by uuid REFERENCES shared.profiles(id) ON DELETE SET NULL,
  completed_by uuid REFERENCES shared.profiles(id) ON DELETE SET NULL,
  completed_at timestamptz,
  completion_note text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT volunteer_assignments_single_target CHECK (
    (kind = 'verify_elderly_case'
      AND case_id IS NOT NULL AND campaign_id IS NULL AND payment_id IS NULL)
    OR (kind IN ('verify_campaign', 'support_campaign')
      AND campaign_id IS NOT NULL AND case_id IS NULL AND payment_id IS NULL)
    OR (kind = 'confirm_allowance_delivery'
      AND payment_id IS NOT NULL AND case_id IS NULL AND campaign_id IS NULL)
  )
);

-- One open assignment per volunteer per target (backstop; the create RPC
-- raises a friendly message first).
CREATE UNIQUE INDEX idx_volunteer_assignments_open_unique
  ON donate_private.volunteer_assignments (
    volunteer_id, kind,
    COALESCE(case_id::text, campaign_id::text, payment_id::text)
  )
  WHERE status IN ('assigned', 'submitted');

CREATE INDEX idx_volunteer_assignments_volunteer
  ON donate_private.volunteer_assignments (volunteer_id, status, created_at DESC);

CREATE INDEX idx_volunteer_assignments_status
  ON donate_private.volunteer_assignments (status, created_at DESC);

ALTER TABLE donate_private.volunteer_assignments ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE donate_private.volunteer_assignments FROM anon, authenticated;

CREATE TRIGGER update_volunteer_assignments_updated_at
  BEFORE UPDATE ON donate_private.volunteer_assignments
  FOR EACH ROW EXECUTE FUNCTION donate.update_updated_at_column();

CREATE TRIGGER audit_volunteer_assignments
  AFTER INSERT OR UPDATE OR DELETE ON donate_private.volunteer_assignments
  FOR EACH ROW EXECUTE FUNCTION donate.audit_table_changes();

-- ============================================================================
-- 2. INTERNAL HELPERS
-- ============================================================================

-- Digits-only BD phone folded to the local 01XXXXXXXXX form so dedupe works
-- across "+8801712-345678" style variants.
CREATE FUNCTION donate_private.normalize_bd_phone(p_phone text)
RETURNS text
LANGUAGE plpgsql IMMUTABLE
SET search_path TO 'donate', 'donate_private', 'shared', 'extensions'
AS $$
DECLARE
  v text := regexp_replace(COALESCE(p_phone, ''), '[^0-9]', '', 'g');
BEGIN
  IF v = '' THEN
    RETURN '';
  END IF;

  IF substring(v from 1 for 3) = '880' AND length(v) >= 12 THEN
    v := substring(v from 4);
  END IF;

  IF substring(v from 1 for 1) = '1' AND length(v) = 10 THEN
    v := '0' || v;
  END IF;

  RETURN v;
END;
$$;

REVOKE ALL ON FUNCTION donate_private.normalize_bd_phone(text) FROM PUBLIC, anon, authenticated;

-- Target snapshot embedded into assignment rows. Data minimization is per kind:
-- case verification gets the full gated PII (identity/address checks), delivery
-- confirmation gets name/address/phone only, campaign kinds get no PII.
CREATE FUNCTION donate_private.assignment_target_context(
  p_kind text,
  p_case_id uuid,
  p_campaign_id uuid,
  p_payment_id uuid
)
RETURNS jsonb
LANGUAGE plpgsql STABLE SECURITY DEFINER
SET search_path TO 'donate', 'donate_private', 'shared', 'extensions'
AS $$
BEGIN
  IF p_kind = 'verify_elderly_case' THEN
    RETURN (
      SELECT jsonb_build_object(
        'display_name', c.display_name,
        'age', c.age,
        'gender', c.gender,
        'area', c.area,
        'story', c.story,
        'photo_url', c.photo_url,
        'monthly_target', c.monthly_target,
        'currency', c.currency,
        'is_zakat_eligible', c.is_zakat_eligible,
        'case_status', c.status,
        'full_name', c.full_name,
        'phone', c.phone,
        'full_address', c.full_address,
        'national_id', c.national_id,
        'payment_details', c.payment_details
      )
      FROM donate_private.elderly_cases c
      WHERE c.id = p_case_id
    );
  ELSIF p_kind IN ('verify_campaign', 'support_campaign') THEN
    RETURN (
      SELECT jsonb_build_object(
        'title', cp.title,
        'slug', cp.slug,
        'description', cp.description,
        'goal_amount', cp.goal_amount,
        'currency', cp.currency,
        'campaign_status', cp.status,
        'org_name', o.name
      )
      FROM donate_private.campaigns cp
      LEFT JOIN donate_private.organizations o ON o.id = cp.org_id
      WHERE cp.id = p_campaign_id
    );
  ELSIF p_kind = 'confirm_allowance_delivery' THEN
    RETURN (
      SELECT jsonb_build_object(
        'case_display_name', c.display_name,
        'full_name', c.full_name,
        'phone', c.phone,
        'full_address', c.full_address,
        'area', c.area,
        'case_status', c.status,
        'billing_month', p.billing_month,
        'amount', p.amount,
        'currency', p.currency,
        'payment_status', p.status
      )
      FROM donate_private.elderly_allowance_payments p
      JOIN donate_private.elderly_cases c ON c.id = p.case_id
      WHERE p.id = p_payment_id
    );
  END IF;

  RETURN NULL;
END;
$$;

REVOKE ALL ON FUNCTION donate_private.assignment_target_context(text, uuid, uuid, uuid)
  FROM PUBLIC, anon, authenticated;

-- ============================================================================
-- 3. MEMBER RPCs
-- ============================================================================

CREATE FUNCTION donate.submit_supporter_registration(
  p_kind text,
  p_full_name text,
  p_phone text,
  p_area text,
  p_availability text DEFAULT NULL,
  p_interests text DEFAULT NULL,
  p_monthly_capacity numeric DEFAULT NULL,
  p_zakat_interest boolean DEFAULT NULL,
  p_turnstile_token text DEFAULT NULL
)
RETURNS uuid
LANGUAGE plpgsql SECURITY DEFINER
SET search_path TO 'donate', 'donate_private', 'shared', 'extensions'
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_kind text := lower(COALESCE(trim(p_kind), ''));
  v_ip_hash text;
  v_phone_norm text;
  v_id uuid;
BEGIN
  IF v_kind NOT IN ('volunteer', 'donor') THEN
    RAISE EXCEPTION 'Invalid registration type';
  END IF;

  IF NULLIF(trim(p_full_name), '') IS NULL THEN
    RAISE EXCEPTION 'Name is required';
  END IF;

  v_phone_norm := donate_private.normalize_bd_phone(p_phone);
  IF v_phone_norm = '' THEN
    RAISE EXCEPTION 'Phone number is required';
  END IF;

  IF NULLIF(trim(p_area), '') IS NULL THEN
    RAISE EXCEPTION 'Area is required';
  END IF;

  IF p_monthly_capacity IS NOT NULL AND p_monthly_capacity <= 0 THEN
    RAISE EXCEPTION 'Monthly capacity must be greater than zero';
  END IF;

  -- Turnstile first: never spend a rate-limit slot on an unverified bot.
  -- Skips silently while no secret is configured (dev/e2e).
  v_ip_hash := MD5(COALESCE(
    current_setting('request.headers', true)::json ->> 'x-forwarded-for', ''
  ));
  IF NOT donate.verify_turnstile(p_turnstile_token, NULLIF(v_ip_hash, '')) THEN
    RAISE EXCEPTION 'Verification failed. Please try again.';
  END IF;

  -- Abuse caps: per-device cooldown and a global queue ceiling.
  IF (
    SELECT COUNT(*) FROM donate_private.supporter_registrations
    WHERE ip_hash = v_ip_hash
      AND created_at > NOW() - INTERVAL '24 hours'
  ) >= 5 THEN
    RAISE EXCEPTION 'Too many registrations from this device. Try again later.';
  END IF;
  IF (
    SELECT COUNT(*) FROM donate_private.supporter_registrations
    WHERE status = 'pending'
  ) >= 500 THEN
    RAISE EXCEPTION 'Too many registrations awaiting review. Please try again later.';
  END IF;

  IF EXISTS (
    SELECT 1 FROM donate_private.supporter_registrations
    WHERE kind = v_kind AND phone_normalized = v_phone_norm AND status = 'pending'
  ) THEN
    RAISE EXCEPTION 'A registration with this phone number is already awaiting review';
  END IF;

  INSERT INTO donate_private.supporter_registrations (
    kind, full_name, phone, phone_normalized, area,
    availability, interests, monthly_capacity, zakat_interest,
    user_id, ip_hash, status
  )
  VALUES (
    v_kind, trim(p_full_name), trim(p_phone), v_phone_norm, trim(p_area),
    CASE WHEN v_kind = 'volunteer' THEN NULLIF(trim(p_availability), '') END,
    CASE WHEN v_kind = 'volunteer' THEN NULLIF(trim(p_interests), '') END,
    CASE WHEN v_kind = 'donor' THEN p_monthly_capacity END,
    CASE WHEN v_kind = 'donor' THEN p_zakat_interest END,
    v_uid, v_ip_hash, 'pending'
  )
  RETURNING id INTO v_id;

  RETURN v_id;
END;
$$;

CREATE FUNCTION donate.get_my_registrations()
RETURNS TABLE (
  id uuid,
  kind text,
  full_name text,
  phone text,
  area text,
  availability text,
  interests text,
  monthly_capacity numeric,
  zakat_interest boolean,
  status text,
  review_note text,
  created_at timestamptz
)
LANGUAGE plpgsql SECURITY DEFINER
SET search_path TO 'donate', 'donate_private', 'shared', 'extensions'
AS $$
DECLARE
  v_uid uuid := auth.uid();
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Authentication required';
  END IF;

  RETURN QUERY
  SELECT
    r.id, r.kind, r.full_name, r.phone, r.area,
    r.availability, r.interests, r.monthly_capacity, r.zakat_interest,
    r.status, r.review_note, r.created_at
  FROM donate_private.supporter_registrations r
  WHERE r.user_id = v_uid
  ORDER BY r.created_at DESC;
END;
$$;

CREATE FUNCTION donate.get_my_assignments()
RETURNS TABLE (
  id uuid,
  kind text,
  status text,
  note text,
  target_id uuid,
  target_context jsonb,
  report_findings text,
  report_recommendation text,
  report_photo_urls text,
  submitted_at timestamptz,
  completed_at timestamptz,
  completion_note text,
  created_at timestamptz
)
LANGUAGE plpgsql SECURITY DEFINER
SET search_path TO 'donate', 'donate_private', 'shared', 'extensions'
AS $$
DECLARE
  v_uid uuid := auth.uid();
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Authentication required';
  END IF;

  RETURN QUERY
  SELECT
    a.id,
    a.kind,
    a.status,
    a.note,
    COALESCE(a.case_id, a.campaign_id, a.payment_id) AS target_id,
    donate_private.assignment_target_context(a.kind, a.case_id, a.campaign_id, a.payment_id) AS target_context,
    a.report_findings,
    a.report_recommendation,
    a.report_photo_urls,
    a.submitted_at,
    a.completed_at,
    a.completion_note,
    a.created_at
  FROM donate_private.volunteer_assignments a
  WHERE a.volunteer_id = v_uid
  ORDER BY
    CASE a.status WHEN 'assigned' THEN 0 WHEN 'submitted' THEN 1 ELSE 2 END,
    a.created_at DESC;
END;
$$;

CREATE FUNCTION donate.submit_assignment_report(
  p_assignment_id uuid,
  p_findings text,
  p_recommendation text DEFAULT NULL,
  p_photo_urls text DEFAULT NULL
)
RETURNS void
LANGUAGE plpgsql SECURITY DEFINER
SET search_path TO 'donate', 'donate_private', 'shared', 'extensions'
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_assignment donate_private.volunteer_assignments;
  v_recommendation text := NULLIF(trim(p_recommendation), '');
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Authentication required';
  END IF;

  SELECT * INTO v_assignment
  FROM donate_private.volunteer_assignments
  WHERE id = p_assignment_id AND volunteer_id = v_uid
  FOR UPDATE;

  IF v_assignment.id IS NULL THEN
    RAISE EXCEPTION 'Assignment not found';
  END IF;

  IF v_assignment.status <> 'assigned' THEN
    RAISE EXCEPTION 'Only open assignments can accept reports';
  END IF;

  IF NULLIF(trim(p_findings), '') IS NULL THEN
    RAISE EXCEPTION 'Findings are required';
  END IF;

  IF v_assignment.kind IN ('verify_elderly_case', 'verify_campaign') THEN
    IF v_recommendation NOT IN ('proceed', 'reject') THEN
      RAISE EXCEPTION 'Recommendation must be proceed or reject';
    END IF;
  ELSIF v_assignment.kind = 'confirm_allowance_delivery' THEN
    IF v_recommendation NOT IN ('received', 'not_received') THEN
      RAISE EXCEPTION 'Recommendation must be received or not received';
    END IF;
  ELSE
    -- support_campaign: the report is free-form; no structured recommendation
    v_recommendation := NULL;
  END IF;

  UPDATE donate_private.volunteer_assignments
  SET
    status = 'submitted',
    report_findings = trim(p_findings),
    report_recommendation = v_recommendation,
    report_photo_urls = NULLIF(trim(p_photo_urls), ''),
    submitted_at = now(),
    updated_at = now()
  WHERE id = p_assignment_id;
END;
$$;

-- ============================================================================
-- 4. SYSTEM ADMIN RPCs
-- ============================================================================

CREATE FUNCTION donate.system_list_registrations(
  p_kind text DEFAULT NULL,
  p_status text DEFAULT NULL
)
RETURNS TABLE (
  id uuid,
  kind text,
  full_name text,
  phone text,
  area text,
  availability text,
  interests text,
  monthly_capacity numeric,
  zakat_interest boolean,
  status text,
  user_id uuid,
  account_linked boolean,
  account_name text,
  account_email text,
  reviewer_name text,
  review_note text,
  reviewed_at timestamptz,
  created_at timestamptz
)
LANGUAGE plpgsql SECURITY DEFINER
SET search_path TO 'donate', 'donate_private', 'shared', 'extensions'
AS $$
BEGIN
  IF NOT donate.is_system_admin() THEN
    RAISE EXCEPTION 'System admin access required';
  END IF;

  RETURN QUERY
  SELECT
    r.id, r.kind, r.full_name, r.phone, r.area,
    r.availability, r.interests, r.monthly_capacity, r.zakat_interest,
    r.status, r.user_id,
    (r.user_id IS NOT NULL) AS account_linked,
    -- full_name can be '' (onboarding default) — treat it as missing
    COALESCE(NULLIF(pr.full_name, ''), pr.email) AS account_name,
    pr.email AS account_email,
    COALESCE(NULLIF(rv.full_name, ''), rv.email) AS reviewer_name,
    r.review_note, r.reviewed_at, r.created_at
  FROM donate_private.supporter_registrations r
  LEFT JOIN shared.profiles pr ON pr.id = r.user_id
  LEFT JOIN shared.profiles rv ON rv.id = r.reviewed_by
  WHERE (p_kind IS NULL OR r.kind = p_kind)
    AND (p_status IS NULL OR r.status = p_status)
  ORDER BY r.created_at DESC;
END;
$$;

CREATE FUNCTION donate.system_review_registration(
  p_registration_id uuid,
  p_approve boolean,
  p_note text DEFAULT NULL
)
RETURNS void
LANGUAGE plpgsql SECURITY DEFINER
SET search_path TO 'donate', 'donate_private', 'shared', 'extensions'
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_status text;
BEGIN
  IF NOT donate.is_system_admin() THEN
    RAISE EXCEPTION 'System admin access required';
  END IF;

  SELECT status INTO v_status
  FROM donate_private.supporter_registrations
  WHERE id = p_registration_id
  FOR UPDATE;

  IF v_status IS NULL THEN
    RAISE EXCEPTION 'Registration not found';
  END IF;

  IF NOT p_approve AND NULLIF(trim(p_note), '') IS NULL THEN
    RAISE EXCEPTION 'Rejection reason is required';
  END IF;

  -- pending -> approved/rejected, or approved -> rejected (volunteer left).
  IF v_status = 'pending' OR (v_status = 'approved' AND NOT p_approve) THEN
    UPDATE donate_private.supporter_registrations
    SET
      status = CASE WHEN p_approve THEN 'approved' ELSE 'rejected' END,
      reviewed_by = v_uid,
      reviewed_at = now(),
      review_note = NULLIF(trim(p_note), ''),
      updated_at = now()
    WHERE id = p_registration_id;
  ELSE
    RAISE EXCEPTION 'This registration cannot be reviewed again';
  END IF;
END;
$$;

CREATE FUNCTION donate.system_create_assignment(
  p_registration_id uuid,
  p_kind text,
  p_target_id uuid,
  p_note text DEFAULT NULL
)
RETURNS uuid
LANGUAGE plpgsql SECURITY DEFINER
SET search_path TO 'donate', 'donate_private', 'shared', 'extensions'
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_kind text := lower(COALESCE(trim(p_kind), ''));
  v_registration donate_private.supporter_registrations;
  v_assignment_id uuid;
BEGIN
  IF NOT donate.is_system_admin() THEN
    RAISE EXCEPTION 'System admin access required';
  END IF;

  IF v_kind NOT IN (
    'verify_elderly_case', 'verify_campaign', 'support_campaign', 'confirm_allowance_delivery'
  ) THEN
    RAISE EXCEPTION 'Invalid assignment type';
  END IF;

  SELECT * INTO v_registration
  FROM donate_private.supporter_registrations
  WHERE id = p_registration_id;

  IF v_registration.id IS NULL THEN
    RAISE EXCEPTION 'Registration not found';
  END IF;
  IF v_registration.kind <> 'volunteer' THEN
    RAISE EXCEPTION 'Only volunteers can be assigned work';
  END IF;
  IF v_registration.status <> 'approved' THEN
    RAISE EXCEPTION 'Volunteer registration must be approved first';
  END IF;
  IF v_registration.user_id IS NULL THEN
    RAISE EXCEPTION 'Volunteer has no account yet — ask them to register while signed in';
  END IF;

  -- Target must exist in the right lifecycle stage for the kind.
  IF v_kind = 'verify_elderly_case' THEN
    IF NOT EXISTS (
      SELECT 1 FROM donate_private.elderly_cases c
      WHERE c.id = p_target_id AND c.status = 'pending_review'
    ) THEN
      RAISE EXCEPTION 'Pending elderly case not found for verification';
    END IF;
  ELSIF v_kind = 'verify_campaign' THEN
    IF NOT EXISTS (
      SELECT 1 FROM donate_private.campaigns cp
      WHERE cp.id = p_target_id AND cp.status = 'pending_review'
    ) THEN
      RAISE EXCEPTION 'Pending campaign not found for verification';
    END IF;
  ELSIF v_kind = 'support_campaign' THEN
    IF NOT EXISTS (
      SELECT 1 FROM donate_private.campaigns cp
      WHERE cp.id = p_target_id AND cp.status = 'live'
    ) THEN
      RAISE EXCEPTION 'Live campaign not found for support';
    END IF;
  ELSIF v_kind = 'confirm_allowance_delivery' THEN
    IF NOT EXISTS (
      SELECT 1 FROM donate_private.elderly_allowance_payments p
      WHERE p.id = p_target_id AND p.status = 'pending'
    ) THEN
      RAISE EXCEPTION 'Pending allowance payment not found for delivery confirmation';
    END IF;
  END IF;

  IF EXISTS (
    SELECT 1 FROM donate_private.volunteer_assignments a
    WHERE a.volunteer_id = v_registration.user_id
      AND a.kind = v_kind
      AND COALESCE(a.case_id::text, a.campaign_id::text, a.payment_id::text) = p_target_id::text
      AND a.status IN ('assigned', 'submitted')
  ) THEN
    RAISE EXCEPTION 'This volunteer already has an open assignment for this target';
  END IF;

  INSERT INTO donate_private.volunteer_assignments (
    volunteer_id, kind, case_id, campaign_id, payment_id, note, status, assigned_by
  )
  VALUES (
    v_registration.user_id, v_kind,
    CASE WHEN v_kind = 'verify_elderly_case' THEN p_target_id END,
    CASE WHEN v_kind IN ('verify_campaign', 'support_campaign') THEN p_target_id END,
    CASE WHEN v_kind = 'confirm_allowance_delivery' THEN p_target_id END,
    NULLIF(trim(p_note), ''), 'assigned', v_uid
  )
  RETURNING id INTO v_assignment_id;

  RETURN v_assignment_id;
END;
$$;

CREATE FUNCTION donate.system_list_assignments(
  p_status text DEFAULT NULL,
  p_limit integer DEFAULT 200,
  p_offset integer DEFAULT 0
)
RETURNS TABLE (
  id uuid,
  kind text,
  status text,
  note text,
  volunteer_id uuid,
  volunteer_name text,
  volunteer_email text,
  volunteer_phone text,
  volunteer_area text,
  target_id uuid,
  target_status text,
  target_context jsonb,
  report_findings text,
  report_recommendation text,
  report_photo_urls text,
  submitted_at timestamptz,
  completed_at timestamptz,
  completion_note text,
  assigned_by_name text,
  created_at timestamptz,
  updated_at timestamptz
)
LANGUAGE plpgsql SECURITY DEFINER
SET search_path TO 'donate', 'donate_private', 'shared', 'extensions'
AS $$
DECLARE
  v_limit integer := LEAST(GREATEST(COALESCE(p_limit, 200), 1), 500);
  v_offset integer := LEAST(GREATEST(COALESCE(p_offset, 0), 0), 5000);
BEGIN
  IF NOT donate.is_system_admin() THEN
    RAISE EXCEPTION 'System admin access required';
  END IF;

  RETURN QUERY
  SELECT
    a.id,
    a.kind,
    a.status,
    a.note,
    a.volunteer_id,
    -- full_name can be '' (onboarding default) — treat it as missing
    COALESCE(NULLIF(vp.full_name, ''), vp.email) AS volunteer_name,
    vp.email AS volunteer_email,
    reg.phone AS volunteer_phone,
    reg.area AS volunteer_area,
    COALESCE(a.case_id, a.campaign_id, a.payment_id) AS target_id,
    COALESCE(c.status::text, cp.status::text, pay.status) AS target_status,
    donate_private.assignment_target_context(a.kind, a.case_id, a.campaign_id, a.payment_id) AS target_context,
    a.report_findings,
    a.report_recommendation,
    a.report_photo_urls,
    a.submitted_at,
    a.completed_at,
    a.completion_note,
    COALESCE(NULLIF(ap.full_name, ''), ap.email) AS assigned_by_name,
    a.created_at,
    a.updated_at
  FROM donate_private.volunteer_assignments a
  JOIN shared.profiles vp ON vp.id = a.volunteer_id
  LEFT JOIN shared.profiles ap ON ap.id = a.assigned_by
  LEFT JOIN LATERAL (
    SELECT r.phone, r.area
    FROM donate_private.supporter_registrations r
    WHERE r.user_id = a.volunteer_id AND r.kind = 'volunteer'
    ORDER BY r.created_at DESC
    LIMIT 1
  ) reg ON true
  LEFT JOIN donate_private.elderly_cases c ON c.id = a.case_id
  LEFT JOIN donate_private.campaigns cp ON cp.id = a.campaign_id
  LEFT JOIN donate_private.elderly_allowance_payments pay ON pay.id = a.payment_id
  WHERE (p_status IS NULL OR a.status = p_status)
  ORDER BY
    CASE a.status WHEN 'submitted' THEN 0 WHEN 'assigned' THEN 1 ELSE 2 END,
    a.created_at DESC
  LIMIT v_limit OFFSET v_offset;
END;
$$;

CREATE FUNCTION donate.system_update_assignment(
  p_assignment_id uuid,
  p_decision text,
  p_note text DEFAULT NULL
)
RETURNS void
LANGUAGE plpgsql SECURITY DEFINER
SET search_path TO 'donate', 'donate_private', 'shared', 'extensions'
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_status text;
BEGIN
  IF NOT donate.is_system_admin() THEN
    RAISE EXCEPTION 'System admin access required';
  END IF;

  IF lower(COALESCE(trim(p_decision), '')) NOT IN ('complete', 'dismiss') THEN
    RAISE EXCEPTION 'Invalid decision';
  END IF;

  IF p_decision = 'dismiss' AND NULLIF(trim(p_note), '') IS NULL THEN
    RAISE EXCEPTION 'Dismissal reason is required';
  END IF;

  SELECT status INTO v_status
  FROM donate_private.volunteer_assignments
  WHERE id = p_assignment_id
  FOR UPDATE;

  IF v_status IS NULL THEN
    RAISE EXCEPTION 'Assignment not found';
  END IF;

  IF v_status NOT IN ('assigned', 'submitted') THEN
    RAISE EXCEPTION 'Only open assignments can be updated';
  END IF;

  UPDATE donate_private.volunteer_assignments
  SET
    status = CASE WHEN p_decision = 'complete' THEN 'completed' ELSE 'dismissed' END,
    completed_by = v_uid,
    completed_at = now(),
    completion_note = NULLIF(trim(p_note), ''),
    updated_at = now()
  WHERE id = p_assignment_id;
END;
$$;

-- ============================================================================
-- 5. EXECUTE ACLs
-- ============================================================================

REVOKE ALL ON FUNCTION donate.submit_supporter_registration(text, text, text, text, text, text, numeric, boolean, text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION donate.submit_supporter_registration(text, text, text, text, text, text, numeric, boolean, text) TO anon, authenticated;

REVOKE ALL ON FUNCTION donate.get_my_registrations() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION donate.get_my_registrations() TO authenticated;

REVOKE ALL ON FUNCTION donate.get_my_assignments() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION donate.get_my_assignments() TO authenticated;

REVOKE ALL ON FUNCTION donate.submit_assignment_report(uuid, text, text, text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION donate.submit_assignment_report(uuid, text, text, text) TO authenticated;

REVOKE ALL ON FUNCTION donate.system_list_registrations(text, text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION donate.system_list_registrations(text, text) TO authenticated;

REVOKE ALL ON FUNCTION donate.system_review_registration(uuid, boolean, text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION donate.system_review_registration(uuid, boolean, text) TO authenticated;

REVOKE ALL ON FUNCTION donate.system_create_assignment(uuid, text, uuid, text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION donate.system_create_assignment(uuid, text, uuid, text) TO authenticated;

REVOKE ALL ON FUNCTION donate.system_list_assignments(text, integer, integer) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION donate.system_list_assignments(text, integer, integer) TO authenticated;

REVOKE ALL ON FUNCTION donate.system_update_assignment(uuid, text, text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION donate.system_update_assignment(uuid, text, text) TO authenticated;
