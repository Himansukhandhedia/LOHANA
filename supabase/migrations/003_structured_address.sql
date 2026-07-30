-- ==========================================================
-- MIGRATION 003 — Structured postal address
--
-- Run AFTER 002, same way:
--   Dashboard -> SQL Editor -> New query -> paste -> Run
--
-- The old form asked for a house number and then, separately, a "full
-- address" that also contained the house number — two sources of truth
-- that could disagree. It captured no city, district, state or PIN code
-- at all, which made the "Outstation / Overseas" zone meaningless.
--
-- Addresses are now stored in parts. `address` is kept as the composed
-- single-line form for display, exports and the directory, and is
-- written by the app from the parts — never typed separately.
--
-- Safe to re-run.
-- ==========================================================

-- ----------------------------------------------------------
-- 1. ADDRESS PARTS
-- ----------------------------------------------------------
ALTER TABLE public.families
  ADD COLUMN IF NOT EXISTS building_name TEXT,
  ADD COLUMN IF NOT EXISTS street_area   TEXT,
  ADD COLUMN IF NOT EXISTS landmark      TEXT,
  ADD COLUMN IF NOT EXISTS city          TEXT,
  ADD COLUMN IF NOT EXISTS district      TEXT,
  ADD COLUMN IF NOT EXISTS state         TEXT,
  ADD COLUMN IF NOT EXISTS pincode       TEXT;

ALTER TABLE public.registration_requests
  ADD COLUMN IF NOT EXISTS building_name TEXT,
  ADD COLUMN IF NOT EXISTS street_area   TEXT,
  ADD COLUMN IF NOT EXISTS landmark      TEXT,
  ADD COLUMN IF NOT EXISTS city          TEXT,
  ADD COLUMN IF NOT EXISTS district      TEXT,
  ADD COLUMN IF NOT EXISTS state         TEXT,
  ADD COLUMN IF NOT EXISTS pincode       TEXT;

COMMENT ON COLUMN public.families.address IS
  'Composed single-line address, built by the app from house_no / '
  'building_name / street_area / landmark / city / district / state / '
  'pincode. Do not edit directly — it is regenerated on save.';

-- A PIN code is six digits and never starts with 0.
ALTER TABLE public.families DROP CONSTRAINT IF EXISTS families_pincode_check;
ALTER TABLE public.families
  ADD CONSTRAINT families_pincode_check
  CHECK (pincode IS NULL OR pincode ~ '^[1-9][0-9]{5}$');

ALTER TABLE public.registration_requests DROP CONSTRAINT IF EXISTS reg_requests_pincode_check;
ALTER TABLE public.registration_requests
  ADD CONSTRAINT reg_requests_pincode_check
  CHECK (pincode IS NULL OR pincode ~ '^[1-9][0-9]{5}$');

CREATE INDEX IF NOT EXISTS idx_families_pincode   ON public.families(pincode);
CREATE INDEX IF NOT EXISTS idx_families_city      ON public.families(city);
CREATE INDEX IF NOT EXISTS idx_families_area_zone ON public.families(area_zone);

-- ----------------------------------------------------------
-- 2. CARRY THE PARTS THROUGH SIGN-UP
-- ----------------------------------------------------------
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, pg_temp AS $$
DECLARE
  meta JSONB := COALESCE(NEW.raw_user_meta_data, '{}'::jsonb);
  is_founder BOOLEAN := lower(NEW.email) = lower(public.super_admin_email());
  invited public.family_members;
  is_invited BOOLEAN := FALSE;
  new_family_id UUID;
  member_name TEXT := COALESCE(NULLIF(meta->>'full_name', ''), split_part(NEW.email, '@', 1));
  household TEXT := COALESCE(NULLIF(meta->>'family_name', ''), member_name || ' Household');
  accepted_at TIMESTAMPTZ := NULLIF(meta->>'declaration_accepted_at', '')::timestamptz;
  is_approved BOOLEAN;
BEGIN
  -- An invited member joins the household already on file; their own
  -- address entry is ignored in favour of that household's record.
  IF NOT is_founder THEN
    SELECT * INTO invited
      FROM public.family_members
     WHERE lower(email) = lower(NEW.email)
       AND user_id IS NULL
     LIMIT 1;

    IF invited.id IS NOT NULL THEN
      is_invited := TRUE;
      new_family_id := invited.family_id;
      member_name := COALESCE(NULLIF(invited.full_name, ''), member_name);
      SELECT family_name INTO household FROM public.families WHERE id = new_family_id;
    END IF;
  END IF;

  is_approved := is_founder OR is_invited;

  IF is_founder THEN
    INSERT INTO public.families (
      family_name, address, house_no, building_name, street_area, landmark,
      area_zone, city, district, state, pincode, contact_phone
    )
    VALUES (
      household,
      meta->>'address',
      meta->>'house_no',
      meta->>'building_name',
      meta->>'street_area',
      meta->>'landmark',
      meta->>'area_zone',
      meta->>'city',
      meta->>'district',
      meta->>'state',
      NULLIF(meta->>'pincode', ''),
      meta->>'phone'
    )
    RETURNING id INTO new_family_id;
  END IF;

  INSERT INTO public.profiles (
    id, email, full_name, phone, role, family_id,
    registration_status, is_approved, declaration_accepted_at
  ) VALUES (
    NEW.id,
    lower(NEW.email),
    member_name,
    COALESCE(meta->>'phone', invited.mobile_number),
    CASE WHEN is_founder THEN 'super_admin'::user_role ELSE 'user'::user_role END,
    new_family_id,
    CASE WHEN is_approved THEN 'approved'::registration_status ELSE 'pending'::registration_status END,
    is_approved,
    accepted_at
  )
  ON CONFLICT (id) DO NOTHING;

  IF is_founder THEN
    UPDATE public.families SET head_user_id = NEW.id WHERE id = new_family_id;
    INSERT INTO public.family_members (family_id, full_name, relation, mobile_number, email, user_id)
    VALUES (new_family_id, member_name, 'Self (Head)', meta->>'phone', lower(NEW.email), NEW.id);
  END IF;

  IF is_invited THEN
    UPDATE public.family_members SET user_id = NEW.id WHERE id = invited.id;
  END IF;

  INSERT INTO public.registration_requests (
    user_id, email, full_name, phone, family_name,
    address, house_no, building_name, street_area, landmark,
    area_zone, city, district, state, pincode,
    status, declaration_accepted, declaration_accepted_at, reviewed_at, rejection_reason
  ) VALUES (
    NEW.id,
    lower(NEW.email),
    member_name,
    COALESCE(meta->>'phone', invited.mobile_number),
    household,
    meta->>'address',
    meta->>'house_no',
    meta->>'building_name',
    meta->>'street_area',
    meta->>'landmark',
    meta->>'area_zone',
    meta->>'city',
    meta->>'district',
    meta->>'state',
    NULLIF(meta->>'pincode', ''),
    CASE WHEN is_approved THEN 'approved'::registration_status ELSE 'pending'::registration_status END,
    COALESCE((meta->>'declaration_accepted')::boolean, FALSE),
    accepted_at,
    CASE WHEN is_approved THEN timezone('utc'::text, now()) ELSE NULL END,
    CASE WHEN is_invited THEN 'Auto-approved: invited by their household head' ELSE NULL END
  )
  ON CONFLICT (user_id) DO NOTHING;

  RETURN NEW;
END;
$$;

-- ----------------------------------------------------------
-- 3. CARRY THE PARTS THROUGH APPROVAL
-- ----------------------------------------------------------
CREATE OR REPLACE FUNCTION public.approve_registration(request_id UUID)
RETURNS public.registration_requests
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, pg_temp AS $$
DECLARE
  req public.registration_requests;
  new_family_id UUID;
BEGIN
  IF NOT public.is_admin() THEN
    RAISE EXCEPTION 'Only an admin may approve registrations' USING ERRCODE = '42501';
  END IF;

  SELECT * INTO req FROM public.registration_requests WHERE id = request_id FOR UPDATE;
  IF req.id IS NULL THEN
    RAISE EXCEPTION 'Registration request not found' USING ERRCODE = 'P0002';
  END IF;
  IF req.status = 'approved' THEN
    RETURN req;
  END IF;

  SELECT family_id INTO new_family_id FROM public.profiles WHERE id = req.user_id;

  IF new_family_id IS NULL THEN
    INSERT INTO public.families (
      family_name, address, house_no, building_name, street_area, landmark,
      area_zone, city, district, state, pincode, contact_phone, head_user_id
    )
    VALUES (
      req.family_name, req.address, req.house_no, req.building_name, req.street_area,
      req.landmark, req.area_zone, req.city, req.district, req.state, req.pincode,
      req.phone, req.user_id
    )
    RETURNING id INTO new_family_id;

    INSERT INTO public.family_members (family_id, full_name, relation, mobile_number, email, user_id)
    VALUES (new_family_id, req.full_name, 'Self (Head)', req.phone, req.email, req.user_id)
    ON CONFLICT DO NOTHING;
  END IF;

  UPDATE public.profiles
     SET is_approved = TRUE,
         registration_status = 'approved',
         family_id = new_family_id,
         declaration_accepted_at = COALESCE(declaration_accepted_at, req.declaration_accepted_at)
   WHERE id = req.user_id;

  UPDATE public.registration_requests
     SET status = 'approved',
         reviewed_by = auth.uid(),
         reviewed_at = timezone('utc'::text, now()),
         rejection_reason = NULL
   WHERE id = request_id
  RETURNING * INTO req;

  RETURN req;
END;
$$;

REVOKE ALL ON FUNCTION public.approve_registration(UUID) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.approve_registration(UUID) TO authenticated;
