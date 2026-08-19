-- ============================================================
-- 012 — Surface auto-approved registrations for committee review
-- ============================================================
-- A person whose email is already on a household's roster is approved the
-- moment they register, without any committee decision. That is intended:
-- families should not wait to add their own members.
--
-- The blind spot is that any approved household head can put any address on
-- their roster, and that person then reaches the whole directory with nobody
-- having reviewed it. Nothing surfaced those joins as something to look at —
-- their request was written straight to 'approved' and never appeared as work.
--
-- This migration does not change WHO gets in. It records how they got in and
-- puts them in front of the committee afterwards, so a wrong one can be
-- revoked with the existing reject_registration().
--
-- Additive: three nullable/defaulted columns, one function rebuilt, one new
-- RPC. Safe to run on a live database, and safe to run twice.

-- ----------------------------------------------------------
-- 1. Columns
-- ----------------------------------------------------------
ALTER TABLE public.registration_requests
  ADD COLUMN IF NOT EXISTS auto_approved BOOLEAN NOT NULL DEFAULT FALSE;

ALTER TABLE public.registration_requests
  ADD COLUMN IF NOT EXISTS review_acknowledged_at TIMESTAMPTZ;

ALTER TABLE public.registration_requests
  ADD COLUMN IF NOT EXISTS review_acknowledged_by UUID
    REFERENCES public.profiles(id) ON DELETE SET NULL;

COMMENT ON COLUMN public.registration_requests.auto_approved IS
  'TRUE when the account was approved by the roster rule rather than by a '
  'committee decision. Such rows still need a human to look at them.';

COMMENT ON COLUMN public.registration_requests.review_acknowledged_at IS
  'When an admin confirmed they have seen this auto-approved join. NULL means '
  'it is still outstanding.';

CREATE INDEX IF NOT EXISTS idx_reg_requests_auto_review
  ON public.registration_requests (auto_approved, review_acknowledged_at)
  WHERE auto_approved AND review_acknowledged_at IS NULL;

-- ----------------------------------------------------------
-- 2. Backfill
-- ----------------------------------------------------------
-- Earlier auto-approvals are identifiable only by the reason the trigger
-- wrote. Mark them so they appear for review rather than staying invisible.
UPDATE public.registration_requests
   SET auto_approved = TRUE
 WHERE auto_approved = FALSE
   AND rejection_reason LIKE 'Auto-approved%';

-- ----------------------------------------------------------
-- 3. handle_new_user — unchanged behaviour, one extra column recorded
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
      village, taluka, city, district, state, pincode, contact_phone
    )
    VALUES (
      household,
      meta->>'address',
      meta->>'house_no',
      meta->>'building_name',
      meta->>'street_area',
      meta->>'landmark',
      meta->>'village',
      meta->>'taluka',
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
    village, taluka, city, district, state, pincode,
    status, declaration_accepted, declaration_accepted_at, reviewed_at, rejection_reason,
    auto_approved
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
    meta->>'village',
    meta->>'taluka',
    meta->>'city',
    meta->>'district',
    meta->>'state',
    NULLIF(meta->>'pincode', ''),
    CASE WHEN is_approved THEN 'approved'::registration_status ELSE 'pending'::registration_status END,
    COALESCE((meta->>'declaration_accepted')::boolean, FALSE),
    accepted_at,
    CASE WHEN is_approved THEN timezone('utc'::text, now()) ELSE NULL END,
    CASE WHEN is_invited THEN 'Auto-approved: invited by their household head' ELSE NULL END,
    -- The founder is not flagged: that account is the community's own root,
    -- and asking the committee to review it would be asking it to review itself.
    is_invited
  )
  ON CONFLICT (user_id) DO NOTHING;

  RETURN NEW;
END;
$$;

-- ----------------------------------------------------------
-- 4. Acknowledging a review
-- ----------------------------------------------------------
-- Marks an auto-approved join as seen. Deliberately separate from approval:
-- the member is already in, so this records a decision to leave them there.
-- To remove them instead, the existing reject_registration() is the path — it
-- already clears is_approved and sets the status to rejected.
CREATE OR REPLACE FUNCTION public.acknowledge_auto_approval(request_id UUID)
RETURNS public.registration_requests
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, pg_temp AS $$
DECLARE
  req public.registration_requests;
BEGIN
  IF NOT public.is_admin() THEN
    RAISE EXCEPTION 'Only an admin may review registrations' USING ERRCODE = '42501';
  END IF;

  UPDATE public.registration_requests
     SET review_acknowledged_at = timezone('utc'::text, now()),
         review_acknowledged_by = auth.uid()
   WHERE id = request_id
     AND auto_approved
  RETURNING * INTO req;

  IF req.id IS NULL THEN
    RAISE EXCEPTION 'No auto-approved registration with that id' USING ERRCODE = 'P0002';
  END IF;

  RETURN req;
END;
$$;

REVOKE ALL ON FUNCTION public.acknowledge_auto_approval(UUID) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.acknowledge_auto_approval(UUID) TO authenticated;
