-- Profile display-name fallback: shared.profiles.full_name is NOT NULL but can
-- be empty (email-only signups), so COALESCE(full_name, email) yields '' and
-- admin lists render blank names. Fall back to email on empty as well — same
-- fix pattern as system_list_registrations/system_list_assignments.

CREATE OR REPLACE FUNCTION donate.system_list_elderly_cases(p_status text DEFAULT NULL)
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
    COALESCE(NULLIF(pr.full_name, ''), pr.email) AS submitter_name,
    c.review_note,
    COALESCE((
      SELECT jsonb_agg(jsonb_build_object(
        'sponsorship_id', s.id,
        'donor_id', s.donor_id,
        'donor_name', COALESCE(NULLIF(dp.full_name, ''), dp.email),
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

CREATE OR REPLACE FUNCTION donate.system_list_allowance_payments(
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
    p.donor_id, COALESCE(NULLIF(dp.full_name, ''), dp.email) AS donor_name, dp.email AS donor_email,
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
