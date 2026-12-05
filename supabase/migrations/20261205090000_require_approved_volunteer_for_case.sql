-- ====================================================================
-- Only approved volunteers may introduce an elderly case
--
-- submit_elderly_case_request previously accepted any authenticated
-- user. Product rule: a person must first opt in as a volunteer AND
-- be approved (supporter_registrations kind='volunteer',
-- status='approved', linked to their account) before they can enlist
-- an elderly person for sponsorship. Anonymous and non-volunteer
-- submissions stop here; admins keep using system_save_elderly_case,
-- and sponsoring an active case stays open to every signed-in user.
--
-- Signature unchanged — no client type regeneration needed.
-- ====================================================================

SET search_path = donate, donate_private, shared, extensions;

CREATE OR REPLACE FUNCTION donate.submit_elderly_case_request(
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

  -- Volunteer gate: enlisting is field work, so it requires the same
  -- approved (account-linked) volunteer registration that assignments
  -- require.
  IF NOT EXISTS (
    SELECT 1
    FROM donate_private.supporter_registrations sr
    WHERE sr.user_id = v_uid
      AND sr.kind = 'volunteer'
      AND sr.status = 'approved'
  ) THEN
    RAISE EXCEPTION 'Approved volunteer required to introduce an elderly case';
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
