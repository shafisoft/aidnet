-- Elderly Monthly Allowance Sponsorship
--
-- Tables (all in donate_private with deny-all RLS):
--   1. elderly_cases              — public-safe fields + gated PII/payment columns
--                                   (status 'pending_review' serves as the user request queue)
--   2. elderly_sponsorships       — N:M donor <-> case monthly commitments
--   3. elderly_allowance_payments — monthly transfer reports confirmed by system admin
--
-- Exposed RPCs (donate schema, SECURITY DEFINER, pinned search_path):
--   Public:       get_public_elderly_cases, get_public_elderly_case
--   Donor/User:   submit_elderly_case_request, get_my_elderly_case_requests,
--                 commit_elderly_sponsorship, update_my_sponsorship, get_my_sponsorships,
--                 report_allowance_payment, get_my_allowance_payments
--   System Admin: system_list_elderly_cases, system_save_elderly_case,
--                 system_review_elderly_case, system_end_sponsorship,
--                 system_list_allowance_payments, system_review_allowance_payment

-- ============================================================================
-- 1. TABLES
-- ============================================================================

CREATE TABLE donate_private.elderly_cases (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  -- Public-safe fields
  display_name text NOT NULL,
  age smallint CHECK (age IS NULL OR (age >= 40 AND age <= 120)),
  gender text CHECK (gender IS NULL OR gender IN ('male', 'female', 'other')),
  area text NOT NULL,
  story text NOT NULL,
  photo_url text,
  monthly_target numeric(14,2) NOT NULL CHECK (monthly_target > 0),
  committed_amount numeric(14,2) NOT NULL DEFAULT 0 CHECK (committed_amount >= 0),
  currency varchar(3) NOT NULL DEFAULT 'BDT',
  is_zakat_eligible boolean NOT NULL DEFAULT false,
  status text NOT NULL DEFAULT 'pending_review'
    CHECK (status IN ('pending_review', 'active', 'fully_sponsored', 'paused', 'rejected', 'closed')),
  -- Gated PII & payment details (projected as NULL to non-sponsors / non-admins)
  full_name text,
  phone text,
  full_address text,
  national_id text,
  payment_details jsonb,
  admin_notes text,
  -- Submission & review metadata
  submitted_by uuid REFERENCES shared.profiles(id) ON DELETE SET NULL,
  reviewed_by uuid REFERENCES shared.profiles(id) ON DELETE SET NULL,
  reviewed_at timestamptz,
  review_note text,
  created_by uuid REFERENCES shared.profiles(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX idx_elderly_cases_public
  ON donate_private.elderly_cases (created_at DESC, id DESC)
  WHERE status IN ('active', 'fully_sponsored');

CREATE INDEX idx_elderly_cases_status
  ON donate_private.elderly_cases (status, created_at DESC);

CREATE INDEX idx_elderly_cases_submitted_by
  ON donate_private.elderly_cases (submitted_by, created_at DESC)
  WHERE submitted_by IS NOT NULL;

ALTER TABLE donate_private.elderly_cases ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE donate_private.elderly_cases FROM anon, authenticated;

CREATE TRIGGER update_elderly_cases_updated_at
  BEFORE UPDATE ON donate_private.elderly_cases
  FOR EACH ROW EXECUTE FUNCTION donate.update_updated_at_column();

CREATE TRIGGER audit_elderly_cases
  AFTER INSERT OR UPDATE OR DELETE ON donate_private.elderly_cases
  FOR EACH ROW EXECUTE FUNCTION donate.audit_table_changes();

-- ----------------------------------------------------------------------------

CREATE TABLE donate_private.elderly_sponsorships (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  case_id uuid NOT NULL REFERENCES donate_private.elderly_cases(id) ON DELETE CASCADE,
  donor_id uuid NOT NULL REFERENCES shared.profiles(id) ON DELETE CASCADE,
  monthly_amount numeric(14,2) NOT NULL CHECK (monthly_amount > 0),
  currency varchar(3) NOT NULL DEFAULT 'BDT',
  status text NOT NULL DEFAULT 'active'
    CHECK (status IN ('active', 'paused', 'ended')),
  note text,
  started_at timestamptz NOT NULL DEFAULT now(),
  ended_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE UNIQUE INDEX idx_elderly_sponsorships_active_unique
  ON donate_private.elderly_sponsorships (case_id, donor_id)
  WHERE status IN ('active', 'paused');

CREATE INDEX idx_elderly_sponsorships_donor
  ON donate_private.elderly_sponsorships (donor_id, status, started_at DESC);

CREATE INDEX idx_elderly_sponsorships_case
  ON donate_private.elderly_sponsorships (case_id, status);

ALTER TABLE donate_private.elderly_sponsorships ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE donate_private.elderly_sponsorships FROM anon, authenticated;

CREATE TRIGGER update_elderly_sponsorships_updated_at
  BEFORE UPDATE ON donate_private.elderly_sponsorships
  FOR EACH ROW EXECUTE FUNCTION donate.update_updated_at_column();

CREATE TRIGGER audit_elderly_sponsorships
  AFTER INSERT OR UPDATE OR DELETE ON donate_private.elderly_sponsorships
  FOR EACH ROW EXECUTE FUNCTION donate.audit_table_changes();

-- ----------------------------------------------------------------------------

CREATE TABLE donate_private.elderly_allowance_payments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  sponsorship_id uuid NOT NULL REFERENCES donate_private.elderly_sponsorships(id) ON DELETE CASCADE,
  case_id uuid NOT NULL REFERENCES donate_private.elderly_cases(id) ON DELETE CASCADE,
  donor_id uuid NOT NULL REFERENCES shared.profiles(id) ON DELETE CASCADE,
  billing_month date NOT NULL CHECK (billing_month = date_trunc('month', billing_month)::date),
  amount numeric(14,2) NOT NULL CHECK (amount > 0),
  currency varchar(3) NOT NULL DEFAULT 'BDT',
  method text NOT NULL DEFAULT 'other',
  reference text,
  note text,
  status text NOT NULL DEFAULT 'pending'
    CHECK (status IN ('pending', 'confirmed', 'rejected')),
  reviewed_by uuid REFERENCES shared.profiles(id) ON DELETE SET NULL,
  reviewed_at timestamptz,
  review_note text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE UNIQUE INDEX idx_elderly_allowance_payments_month_unique
  ON donate_private.elderly_allowance_payments (sponsorship_id, billing_month)
  WHERE status IN ('pending', 'confirmed');

CREATE INDEX idx_elderly_allowance_payments_status_month
  ON donate_private.elderly_allowance_payments (status, billing_month DESC, created_at DESC);

CREATE INDEX idx_elderly_allowance_payments_sponsorship
  ON donate_private.elderly_allowance_payments (sponsorship_id, billing_month DESC);

ALTER TABLE donate_private.elderly_allowance_payments ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE donate_private.elderly_allowance_payments FROM anon, authenticated;

CREATE TRIGGER update_elderly_allowance_payments_updated_at
  BEFORE UPDATE ON donate_private.elderly_allowance_payments
  FOR EACH ROW EXECUTE FUNCTION donate.update_updated_at_column();

CREATE TRIGGER audit_elderly_allowance_payments
  AFTER INSERT OR UPDATE OR DELETE ON donate_private.elderly_allowance_payments
  FOR EACH ROW EXECUTE FUNCTION donate.audit_table_changes();

-- ============================================================================
-- 2. INTERNAL HELPER
-- ============================================================================

CREATE FUNCTION donate_private.sync_elderly_case_committed(p_case_id uuid)
RETURNS void
LANGUAGE plpgsql SECURITY DEFINER
SET search_path TO 'donate', 'donate_private', 'shared', 'extensions'
AS $$
DECLARE
  v_committed numeric(14,2);
  v_target numeric(14,2);
  v_status text;
BEGIN
  SELECT COALESCE(SUM(s.monthly_amount), 0)
    INTO v_committed
  FROM donate_private.elderly_sponsorships s
  WHERE s.case_id = p_case_id
    AND s.status = 'active';

  SELECT c.monthly_target, c.status
    INTO v_target, v_status
  FROM donate_private.elderly_cases c
  WHERE c.id = p_case_id;

  IF v_status IS NULL THEN
    RETURN;
  END IF;

  UPDATE donate_private.elderly_cases
  SET
    committed_amount = v_committed,
    status = CASE
      WHEN v_status IN ('active', 'fully_sponsored') AND v_committed >= v_target THEN 'fully_sponsored'
      WHEN v_status IN ('active', 'fully_sponsored') AND v_committed < v_target THEN 'active'
      ELSE v_status
    END,
    updated_at = now()
  WHERE id = p_case_id;
END;
$$;

REVOKE ALL ON FUNCTION donate_private.sync_elderly_case_committed(uuid) FROM PUBLIC, anon, authenticated;

-- ============================================================================
-- 3. PUBLIC RPCs
-- ============================================================================

CREATE FUNCTION donate.get_public_elderly_cases(
  p_limit integer DEFAULT 24,
  p_offset integer DEFAULT 0,
  p_zakat_only boolean DEFAULT false
)
RETURNS TABLE (
  id uuid,
  display_name text,
  age smallint,
  gender text,
  area text,
  story text,
  photo_url text,
  monthly_target numeric,
  committed_amount numeric,
  currency varchar,
  is_zakat_eligible boolean,
  status text,
  sponsor_count bigint,
  created_at timestamptz
)
LANGUAGE plpgsql SECURITY DEFINER
SET search_path TO 'donate', 'donate_private', 'shared', 'extensions'
AS $$
DECLARE
  v_limit integer := LEAST(GREATEST(COALESCE(p_limit, 24), 1), 100);
  v_offset integer := LEAST(GREATEST(COALESCE(p_offset, 0), 0), 5000);
BEGIN
  RETURN QUERY
  SELECT
    c.id,
    c.display_name,
    c.age,
    c.gender,
    c.area,
    c.story,
    c.photo_url,
    c.monthly_target,
    c.committed_amount,
    c.currency,
    c.is_zakat_eligible,
    c.status,
    COALESCE(sc.cnt, 0)::bigint AS sponsor_count,
    c.created_at
  FROM donate_private.elderly_cases c
  LEFT JOIN (
    SELECT s.case_id, COUNT(*) AS cnt
    FROM donate_private.elderly_sponsorships s
    WHERE s.status = 'active'
    GROUP BY s.case_id
  ) sc ON sc.case_id = c.id
  WHERE c.status IN ('active', 'fully_sponsored')
    AND (NOT COALESCE(p_zakat_only, false) OR c.is_zakat_eligible = true)
  ORDER BY
    CASE WHEN c.status = 'active' THEN 0 ELSE 1 END,
    c.created_at DESC,
    c.id DESC
  LIMIT v_limit OFFSET v_offset;
END;
$$;

CREATE FUNCTION donate.get_public_elderly_case(p_case_id uuid)
RETURNS TABLE (
  id uuid,
  display_name text,
  age smallint,
  gender text,
  area text,
  story text,
  photo_url text,
  monthly_target numeric,
  committed_amount numeric,
  currency varchar,
  is_zakat_eligible boolean,
  status text,
  sponsor_count bigint,
  can_view_private boolean,
  full_name text,
  phone text,
  full_address text,
  payment_details jsonb,
  my_sponsorship_id uuid,
  my_monthly_amount numeric,
  my_sponsorship_status text,
  created_at timestamptz
)
LANGUAGE plpgsql SECURITY DEFINER
SET search_path TO 'donate', 'donate_private', 'shared', 'extensions'
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_is_admin boolean := COALESCE(donate.is_system_admin(), false);
  v_sponsorship_id uuid;
  v_my_amount numeric;
  v_my_status text;
  v_can_view boolean := false;
BEGIN
  IF v_uid IS NOT NULL THEN
    SELECT s.id, s.monthly_amount, s.status
      INTO v_sponsorship_id, v_my_amount, v_my_status
    FROM donate_private.elderly_sponsorships s
    WHERE s.case_id = p_case_id
      AND s.donor_id = v_uid
      AND s.status IN ('active', 'paused')
    LIMIT 1;
  END IF;

  v_can_view := v_is_admin OR (v_my_status = 'active');

  RETURN QUERY
  SELECT
    c.id,
    c.display_name,
    c.age,
    c.gender,
    c.area,
    c.story,
    c.photo_url,
    c.monthly_target,
    c.committed_amount,
    c.currency,
    c.is_zakat_eligible,
    c.status,
    (SELECT COUNT(*) FROM donate_private.elderly_sponsorships s
      WHERE s.case_id = c.id AND s.status = 'active')::bigint AS sponsor_count,
    v_can_view AS can_view_private,
    CASE WHEN v_can_view THEN c.full_name ELSE NULL END AS full_name,
    CASE WHEN v_can_view THEN c.phone ELSE NULL END AS phone,
    CASE WHEN v_can_view THEN c.full_address ELSE NULL END AS full_address,
    CASE WHEN v_can_view THEN c.payment_details ELSE NULL END AS payment_details,
    v_sponsorship_id AS my_sponsorship_id,
    v_my_amount AS my_monthly_amount,
    v_my_status AS my_sponsorship_status,
    c.created_at
  FROM donate_private.elderly_cases c
  WHERE c.id = p_case_id
    AND (c.status IN ('active', 'fully_sponsored') OR v_is_admin OR v_sponsorship_id IS NOT NULL);
END;
$$;

-- ============================================================================
-- 4. DONOR / AUTHENTICATED USER RPCs
-- ============================================================================

CREATE FUNCTION donate.submit_elderly_case_request(
  p_display_name text,
  p_age smallint DEFAULT NULL,
  p_gender text DEFAULT NULL,
  p_area text DEFAULT '',
  p_story text DEFAULT '',
  p_phone text DEFAULT NULL,
  p_monthly_target numeric DEFAULT 3000
)
RETURNS uuid
LANGUAGE plpgsql SECURITY DEFINER
SET search_path TO 'donate', 'donate_private', 'shared', 'extensions'
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_id uuid;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Authentication required';
  END IF;

  IF NULLIF(trim(p_display_name), '') IS NULL THEN
    RAISE EXCEPTION 'Name is required';
  END IF;

  IF NULLIF(trim(p_area), '') IS NULL THEN
    RAISE EXCEPTION 'Area is required';
  END IF;

  IF NULLIF(trim(p_story), '') IS NULL THEN
    RAISE EXCEPTION 'Story is required';
  END IF;

  IF p_monthly_target IS NULL OR p_monthly_target <= 0 THEN
    RAISE EXCEPTION 'Monthly target must be greater than zero';
  END IF;

  INSERT INTO donate_private.elderly_cases (
    display_name, full_name, age, gender, area, story, phone,
    monthly_target, status, submitted_by, created_by
  )
  VALUES (
    trim(p_display_name), trim(p_display_name), p_age, p_gender,
    trim(p_area), trim(p_story), NULLIF(trim(p_phone), ''),
    p_monthly_target, 'pending_review', v_uid, v_uid
  )
  RETURNING id INTO v_id;

  RETURN v_id;
END;
$$;

CREATE FUNCTION donate.get_my_elderly_case_requests()
RETURNS TABLE (
  id uuid,
  display_name text,
  age smallint,
  gender text,
  area text,
  story text,
  monthly_target numeric,
  currency varchar,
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
    c.id, c.display_name, c.age, c.gender, c.area, c.story,
    c.monthly_target, c.currency, c.status, c.review_note, c.created_at
  FROM donate_private.elderly_cases c
  WHERE c.submitted_by = v_uid
  ORDER BY c.created_at DESC;
END;
$$;

CREATE FUNCTION donate.commit_elderly_sponsorship(
  p_case_id uuid,
  p_monthly_amount numeric,
  p_note text DEFAULT NULL
)
RETURNS uuid
LANGUAGE plpgsql SECURITY DEFINER
SET search_path TO 'donate', 'donate_private', 'shared', 'extensions'
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_case record;
  v_remaining numeric(14,2);
  v_sponsorship_id uuid;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Authentication required';
  END IF;

  IF p_monthly_amount IS NULL OR p_monthly_amount <= 0 THEN
    RAISE EXCEPTION 'Monthly amount must be greater than zero';
  END IF;

  -- Row-lock the case to prevent concurrent over-commitment
  SELECT c.id, c.status, c.monthly_target, c.committed_amount, c.currency
    INTO v_case
  FROM donate_private.elderly_cases c
  WHERE c.id = p_case_id
  FOR UPDATE;

  IF v_case.id IS NULL THEN
    RAISE EXCEPTION 'Case not found';
  END IF;

  IF v_case.status <> 'active' THEN
    RAISE EXCEPTION 'Case is not open for new sponsorships';
  END IF;

  IF EXISTS (
    SELECT 1 FROM donate_private.elderly_sponsorships s
    WHERE s.case_id = p_case_id AND s.donor_id = v_uid AND s.status IN ('active', 'paused')
  ) THEN
    RAISE EXCEPTION 'You already sponsor this case';
  END IF;

  v_remaining := v_case.monthly_target - v_case.committed_amount;
  IF p_monthly_amount > v_remaining THEN
    RAISE EXCEPTION 'Amount exceeds remaining monthly need (%)', v_remaining;
  END IF;

  INSERT INTO donate_private.elderly_sponsorships (
    case_id, donor_id, monthly_amount, currency, status, note
  )
  VALUES (
    p_case_id, v_uid, p_monthly_amount, v_case.currency, 'active', NULLIF(trim(p_note), '')
  )
  RETURNING id INTO v_sponsorship_id;

  PERFORM donate_private.sync_elderly_case_committed(p_case_id);

  RETURN v_sponsorship_id;
END;
$$;

CREATE FUNCTION donate.update_my_sponsorship(
  p_sponsorship_id uuid,
  p_monthly_amount numeric DEFAULT NULL,
  p_status text DEFAULT NULL
)
RETURNS void
LANGUAGE plpgsql SECURITY DEFINER
SET search_path TO 'donate', 'donate_private', 'shared', 'extensions'
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_sp record;
  v_case record;
  v_other_committed numeric(14,2);
  v_new_amount numeric(14,2);
  v_new_status text;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Authentication required';
  END IF;

  SELECT s.*
    INTO v_sp
  FROM donate_private.elderly_sponsorships s
  WHERE s.id = p_sponsorship_id AND s.donor_id = v_uid
  FOR UPDATE;

  IF v_sp.id IS NULL THEN
    RAISE EXCEPTION 'Sponsorship not found';
  END IF;

  IF v_sp.status = 'ended' THEN
    RAISE EXCEPTION 'Ended sponsorship cannot be modified';
  END IF;

  v_new_amount := COALESCE(p_monthly_amount, v_sp.monthly_amount);
  v_new_status := COALESCE(p_status, v_sp.status);

  IF v_new_amount <= 0 THEN
    RAISE EXCEPTION 'Monthly amount must be greater than zero';
  END IF;

  IF v_new_status NOT IN ('active', 'paused', 'ended') THEN
    RAISE EXCEPTION 'Invalid status';
  END IF;

  SELECT c.id, c.monthly_target
    INTO v_case
  FROM donate_private.elderly_cases c
  WHERE c.id = v_sp.case_id
  FOR UPDATE;

  IF v_new_status = 'active' THEN
    SELECT COALESCE(SUM(s.monthly_amount), 0)
      INTO v_other_committed
    FROM donate_private.elderly_sponsorships s
    WHERE s.case_id = v_sp.case_id
      AND s.status = 'active'
      AND s.id <> v_sp.id;

    IF v_other_committed + v_new_amount > v_case.monthly_target THEN
      RAISE EXCEPTION 'Amount exceeds remaining monthly need';
    END IF;
  END IF;

  UPDATE donate_private.elderly_sponsorships
  SET
    monthly_amount = v_new_amount,
    status = v_new_status,
    ended_at = CASE WHEN v_new_status = 'ended' THEN now() ELSE ended_at END,
    updated_at = now()
  WHERE id = p_sponsorship_id;

  PERFORM donate_private.sync_elderly_case_committed(v_sp.case_id);
END;
$$;

CREATE FUNCTION donate.get_my_sponsorships()
RETURNS TABLE (
  id uuid,
  case_id uuid,
  display_name text,
  area text,
  monthly_target numeric,
  committed_amount numeric,
  case_status text,
  monthly_amount numeric,
  currency varchar,
  status text,
  note text,
  started_at timestamptz,
  ended_at timestamptz,
  full_name text,
  phone text,
  full_address text,
  payment_details jsonb,
  current_month_status text
)
LANGUAGE plpgsql SECURITY DEFINER
SET search_path TO 'donate', 'donate_private', 'shared', 'extensions'
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_cur_month date := date_trunc('month', now())::date;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Authentication required';
  END IF;

  RETURN QUERY
  SELECT
    s.id,
    s.case_id,
    c.display_name,
    c.area,
    c.monthly_target,
    c.committed_amount,
    c.status AS case_status,
    s.monthly_amount,
    s.currency,
    s.status,
    s.note,
    s.started_at,
    s.ended_at,
    CASE WHEN s.status = 'active' THEN c.full_name ELSE NULL END AS full_name,
    CASE WHEN s.status = 'active' THEN c.phone ELSE NULL END AS phone,
    CASE WHEN s.status = 'active' THEN c.full_address ELSE NULL END AS full_address,
    CASE WHEN s.status = 'active' THEN c.payment_details ELSE NULL END AS payment_details,
    (
      SELECT p.status
      FROM donate_private.elderly_allowance_payments p
      WHERE p.sponsorship_id = s.id AND p.billing_month = v_cur_month
      ORDER BY p.created_at DESC
      LIMIT 1
    ) AS current_month_status
  FROM donate_private.elderly_sponsorships s
  JOIN donate_private.elderly_cases c ON c.id = s.case_id
  WHERE s.donor_id = v_uid
  ORDER BY
    CASE s.status WHEN 'active' THEN 0 WHEN 'paused' THEN 1 ELSE 2 END,
    s.started_at DESC;
END;
$$;

CREATE FUNCTION donate.report_allowance_payment(
  p_sponsorship_id uuid,
  p_billing_month date,
  p_amount numeric,
  p_method text DEFAULT 'bkash',
  p_reference text DEFAULT NULL,
  p_note text DEFAULT NULL
)
RETURNS uuid
LANGUAGE plpgsql SECURITY DEFINER
SET search_path TO 'donate', 'donate_private', 'shared', 'extensions'
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_sp record;
  v_month date := date_trunc('month', p_billing_month)::date;
  v_payment_id uuid;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Authentication required';
  END IF;

  IF p_amount IS NULL OR p_amount <= 0 THEN
    RAISE EXCEPTION 'Amount must be greater than zero';
  END IF;

  SELECT s.id, s.case_id, s.currency, s.status
    INTO v_sp
  FROM donate_private.elderly_sponsorships s
  WHERE s.id = p_sponsorship_id AND s.donor_id = v_uid;

  IF v_sp.id IS NULL THEN
    RAISE EXCEPTION 'Sponsorship not found';
  END IF;

  IF v_sp.status <> 'active' THEN
    RAISE EXCEPTION 'Only active sponsorships can report payments';
  END IF;

  INSERT INTO donate_private.elderly_allowance_payments (
    sponsorship_id, case_id, donor_id, billing_month,
    amount, currency, method, reference, note, status
  )
  VALUES (
    v_sp.id, v_sp.case_id, v_uid, v_month,
    p_amount, v_sp.currency, COALESCE(NULLIF(trim(p_method), ''), 'other'),
    NULLIF(trim(p_reference), ''), NULLIF(trim(p_note), ''), 'pending'
  )
  RETURNING id INTO v_payment_id;

  RETURN v_payment_id;
END;
$$;

CREATE FUNCTION donate.get_my_allowance_payments(p_sponsorship_id uuid)
RETURNS TABLE (
  id uuid,
  sponsorship_id uuid,
  billing_month date,
  amount numeric,
  currency varchar,
  method text,
  reference text,
  note text,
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
    p.id, p.sponsorship_id, p.billing_month, p.amount, p.currency,
    p.method, p.reference, p.note, p.status, p.review_note, p.created_at
  FROM donate_private.elderly_allowance_payments p
  WHERE p.sponsorship_id = p_sponsorship_id
    AND p.donor_id = v_uid
  ORDER BY p.billing_month DESC, p.created_at DESC;
END;
$$;

-- ============================================================================
-- 5. SYSTEM ADMIN RPCs
-- ============================================================================

CREATE FUNCTION donate.system_list_elderly_cases(p_status text DEFAULT NULL)
RETURNS TABLE (
  id uuid,
  display_name text,
  full_name text,
  age smallint,
  gender text,
  area text,
  full_address text,
  phone text,
  national_id text,
  story text,
  photo_url text,
  monthly_target numeric,
  committed_amount numeric,
  currency varchar,
  is_zakat_eligible boolean,
  status text,
  payment_details jsonb,
  admin_notes text,
  submitted_by uuid,
  submitter_name text,
  review_note text,
  sponsors jsonb,
  created_at timestamptz
)
LANGUAGE plpgsql SECURITY DEFINER
SET search_path TO 'donate', 'donate_private', 'shared', 'extensions'
AS $$
DECLARE
  v_cur_month date := date_trunc('month', now())::date;
BEGIN
  IF NOT donate.is_system_admin() THEN
    RAISE EXCEPTION 'System admin access required';
  END IF;

  RETURN QUERY
  SELECT
    c.id, c.display_name, c.full_name, c.age, c.gender, c.area, c.full_address,
    c.phone, c.national_id, c.story, c.photo_url,
    c.monthly_target, c.committed_amount, c.currency, c.is_zakat_eligible, c.status,
    c.payment_details, c.admin_notes, c.submitted_by,
    COALESCE(pr.full_name, pr.email) AS submitter_name,
    c.review_note,
    COALESCE((
      SELECT jsonb_agg(jsonb_build_object(
        'sponsorship_id', s.id,
        'donor_id', s.donor_id,
        'donor_name', COALESCE(dp.full_name, dp.email),
        'donor_email', dp.email,
        'monthly_amount', s.monthly_amount,
        'status', s.status,
        'started_at', s.started_at,
        'current_month_status', (
          SELECT p.status
          FROM donate_private.elderly_allowance_payments p
          WHERE p.sponsorship_id = s.id AND p.billing_month = v_cur_month
          ORDER BY p.created_at DESC
          LIMIT 1
        )
      ) ORDER BY s.started_at ASC)
      FROM donate_private.elderly_sponsorships s
      JOIN shared.profiles dp ON dp.id = s.donor_id
      WHERE s.case_id = c.id AND s.status IN ('active', 'paused')
    ), '[]'::jsonb) AS sponsors,
    c.created_at
  FROM donate_private.elderly_cases c
  LEFT JOIN shared.profiles pr ON pr.id = c.submitted_by
  WHERE p_status IS NULL OR c.status = p_status
  ORDER BY c.created_at DESC;
END;
$$;

CREATE FUNCTION donate.system_save_elderly_case(
  p_id uuid DEFAULT NULL,
  p_display_name text DEFAULT NULL,
  p_full_name text DEFAULT NULL,
  p_age smallint DEFAULT NULL,
  p_gender text DEFAULT NULL,
  p_area text DEFAULT NULL,
  p_full_address text DEFAULT NULL,
  p_phone text DEFAULT NULL,
  p_national_id text DEFAULT NULL,
  p_story text DEFAULT NULL,
  p_photo_url text DEFAULT NULL,
  p_monthly_target numeric DEFAULT NULL,
  p_payment_details jsonb DEFAULT NULL,
  p_admin_notes text DEFAULT NULL,
  p_status text DEFAULT NULL,
  p_is_zakat_eligible boolean DEFAULT NULL
)
RETURNS uuid
LANGUAGE plpgsql SECURITY DEFINER
SET search_path TO 'donate', 'donate_private', 'shared', 'extensions'
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_id uuid;
BEGIN
  IF NOT donate.is_system_admin() THEN
    RAISE EXCEPTION 'System admin access required';
  END IF;

  IF p_id IS NULL THEN
    IF NULLIF(trim(p_display_name), '') IS NULL OR NULLIF(trim(p_area), '') IS NULL OR NULLIF(trim(p_story), '') IS NULL THEN
      RAISE EXCEPTION 'display_name, area, and story are required';
    END IF;
    IF p_monthly_target IS NULL OR p_monthly_target <= 0 THEN
      RAISE EXCEPTION 'monthly_target must be greater than zero';
    END IF;

    INSERT INTO donate_private.elderly_cases (
      display_name, full_name, age, gender, area, full_address, phone, national_id,
      story, photo_url, monthly_target, payment_details, admin_notes,
      is_zakat_eligible, status, reviewed_by, reviewed_at, created_by
    )
    VALUES (
      trim(p_display_name), NULLIF(trim(p_full_name), ''), p_age, p_gender,
      trim(p_area), NULLIF(trim(p_full_address), ''), NULLIF(trim(p_phone), ''),
      NULLIF(trim(p_national_id), ''), trim(p_story), NULLIF(trim(p_photo_url), ''),
      p_monthly_target, p_payment_details, NULLIF(trim(p_admin_notes), ''),
      COALESCE(p_is_zakat_eligible, false), COALESCE(p_status, 'active'), v_uid, now(), v_uid
    )
    RETURNING id INTO v_id;

    RETURN v_id;
  ELSE
    UPDATE donate_private.elderly_cases
    SET
      display_name = COALESCE(NULLIF(trim(p_display_name), ''), display_name),
      full_name = COALESCE(NULLIF(trim(p_full_name), ''), full_name),
      age = COALESCE(p_age, age),
      gender = COALESCE(p_gender, gender),
      area = COALESCE(NULLIF(trim(p_area), ''), area),
      full_address = COALESCE(NULLIF(trim(p_full_address), ''), full_address),
      phone = COALESCE(NULLIF(trim(p_phone), ''), phone),
      national_id = COALESCE(NULLIF(trim(p_national_id), ''), national_id),
      story = COALESCE(NULLIF(trim(p_story), ''), story),
      photo_url = COALESCE(NULLIF(trim(p_photo_url), ''), photo_url),
      monthly_target = COALESCE(p_monthly_target, monthly_target),
      payment_details = COALESCE(p_payment_details, payment_details),
      admin_notes = COALESCE(NULLIF(trim(p_admin_notes), ''), admin_notes),
      is_zakat_eligible = COALESCE(p_is_zakat_eligible, is_zakat_eligible),
      status = COALESCE(p_status, status),
      updated_at = now()
    WHERE id = p_id
    RETURNING id INTO v_id;

    IF v_id IS NULL THEN
      RAISE EXCEPTION 'Case not found';
    END IF;

    PERFORM donate_private.sync_elderly_case_committed(v_id);
    RETURN v_id;
  END IF;
END;
$$;

CREATE FUNCTION donate.system_review_elderly_case(
  p_case_id uuid,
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
  FROM donate_private.elderly_cases
  WHERE id = p_case_id
  FOR UPDATE;

  IF v_status IS NULL THEN
    RAISE EXCEPTION 'Case not found';
  END IF;

  IF v_status <> 'pending_review' THEN
    RAISE EXCEPTION 'Only pending requests can be reviewed';
  END IF;

  IF NOT p_approve AND NULLIF(trim(p_note), '') IS NULL THEN
    RAISE EXCEPTION 'Rejection reason is required';
  END IF;

  UPDATE donate_private.elderly_cases
  SET
    status = CASE WHEN p_approve THEN 'active' ELSE 'rejected' END,
    reviewed_by = v_uid,
    reviewed_at = now(),
    review_note = NULLIF(trim(p_note), ''),
    updated_at = now()
  WHERE id = p_case_id;
END;
$$;

CREATE FUNCTION donate.system_end_sponsorship(
  p_sponsorship_id uuid,
  p_note text DEFAULT NULL
)
RETURNS void
LANGUAGE plpgsql SECURITY DEFINER
SET search_path TO 'donate', 'donate_private', 'shared', 'extensions'
AS $$
DECLARE
  v_case_id uuid;
BEGIN
  IF NOT donate.is_system_admin() THEN
    RAISE EXCEPTION 'System admin access required';
  END IF;

  UPDATE donate_private.elderly_sponsorships
  SET
    status = 'ended',
    ended_at = now(),
    note = COALESCE(NULLIF(trim(p_note), ''), note),
    updated_at = now()
  WHERE id = p_sponsorship_id AND status IN ('active', 'paused')
  RETURNING case_id INTO v_case_id;

  IF v_case_id IS NULL THEN
    RAISE EXCEPTION 'Active sponsorship not found';
  END IF;

  PERFORM donate_private.sync_elderly_case_committed(v_case_id);
END;
$$;

CREATE FUNCTION donate.system_list_allowance_payments(
  p_status text DEFAULT NULL,
  p_billing_month date DEFAULT NULL
)
RETURNS TABLE (
  id uuid,
  sponsorship_id uuid,
  case_id uuid,
  case_display_name text,
  donor_id uuid,
  donor_name text,
  donor_email text,
  billing_month date,
  amount numeric,
  currency varchar,
  method text,
  reference text,
  note text,
  status text,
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
    p.id, p.sponsorship_id, p.case_id, c.display_name AS case_display_name,
    p.donor_id, COALESCE(dp.full_name, dp.email) AS donor_name, dp.email AS donor_email,
    p.billing_month, p.amount, p.currency, p.method, p.reference, p.note,
    p.status, p.review_note, p.reviewed_at, p.created_at
  FROM donate_private.elderly_allowance_payments p
  JOIN donate_private.elderly_cases c ON c.id = p.case_id
  JOIN shared.profiles dp ON dp.id = p.donor_id
  WHERE (p_status IS NULL OR p.status = p_status)
    AND (p_billing_month IS NULL OR p.billing_month = date_trunc('month', p_billing_month)::date)
  ORDER BY p.billing_month DESC, p.created_at DESC;
END;
$$;

CREATE FUNCTION donate.system_review_allowance_payment(
  p_payment_id uuid,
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
  FROM donate_private.elderly_allowance_payments
  WHERE id = p_payment_id
  FOR UPDATE;

  IF v_status IS NULL THEN
    RAISE EXCEPTION 'Payment not found';
  END IF;

  IF v_status <> 'pending' THEN
    RAISE EXCEPTION 'Only pending payments can be reviewed';
  END IF;

  UPDATE donate_private.elderly_allowance_payments
  SET
    status = CASE WHEN p_approve THEN 'confirmed' ELSE 'rejected' END,
    reviewed_by = v_uid,
    reviewed_at = now(),
    review_note = NULLIF(trim(p_note), ''),
    updated_at = now()
  WHERE id = p_payment_id;
END;
$$;

-- ============================================================================
-- 6. EXECUTE ACLs
-- ============================================================================

REVOKE ALL ON FUNCTION donate.get_public_elderly_cases(integer, integer, boolean) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION donate.get_public_elderly_cases(integer, integer, boolean) TO anon, authenticated;

REVOKE ALL ON FUNCTION donate.get_public_elderly_case(uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION donate.get_public_elderly_case(uuid) TO anon, authenticated;

REVOKE ALL ON FUNCTION donate.submit_elderly_case_request(text, smallint, text, text, text, text, numeric) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION donate.submit_elderly_case_request(text, smallint, text, text, text, text, numeric) TO authenticated;

REVOKE ALL ON FUNCTION donate.get_my_elderly_case_requests() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION donate.get_my_elderly_case_requests() TO authenticated;

REVOKE ALL ON FUNCTION donate.commit_elderly_sponsorship(uuid, numeric, text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION donate.commit_elderly_sponsorship(uuid, numeric, text) TO authenticated;

REVOKE ALL ON FUNCTION donate.update_my_sponsorship(uuid, numeric, text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION donate.update_my_sponsorship(uuid, numeric, text) TO authenticated;

REVOKE ALL ON FUNCTION donate.get_my_sponsorships() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION donate.get_my_sponsorships() TO authenticated;

REVOKE ALL ON FUNCTION donate.report_allowance_payment(uuid, date, numeric, text, text, text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION donate.report_allowance_payment(uuid, date, numeric, text, text, text) TO authenticated;

REVOKE ALL ON FUNCTION donate.get_my_allowance_payments(uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION donate.get_my_allowance_payments(uuid) TO authenticated;

REVOKE ALL ON FUNCTION donate.system_list_elderly_cases(text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION donate.system_list_elderly_cases(text) TO authenticated;

REVOKE ALL ON FUNCTION donate.system_save_elderly_case(uuid, text, text, smallint, text, text, text, text, text, text, text, numeric, jsonb, text, text, boolean) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION donate.system_save_elderly_case(uuid, text, text, smallint, text, text, text, text, text, text, text, numeric, jsonb, text, text, boolean) TO authenticated;

REVOKE ALL ON FUNCTION donate.system_review_elderly_case(uuid, boolean, text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION donate.system_review_elderly_case(uuid, boolean, text) TO authenticated;

REVOKE ALL ON FUNCTION donate.system_end_sponsorship(uuid, text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION donate.system_end_sponsorship(uuid, text) TO authenticated;

REVOKE ALL ON FUNCTION donate.system_list_allowance_payments(text, date) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION donate.system_list_allowance_payments(text, date) TO authenticated;

REVOKE ALL ON FUNCTION donate.system_review_allowance_payment(uuid, boolean, text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION donate.system_review_allowance_payment(uuid, boolean, text) TO authenticated;
