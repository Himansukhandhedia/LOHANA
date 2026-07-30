-- ==========================================================
-- MIGRATION 002 — Member accounts, photographs, structured
--                 education and occupation
--
-- Run AFTER schema.sql, on the same project:
--   Dashboard -> SQL Editor -> New query -> paste -> Run
--
-- Adds:
--   * per-member contact details (mobile / email, both optional)
--   * invite-by-email so a member can hold their own login and join
--     their family's existing household instead of creating a new one
--   * private photograph storage, one folder per household
--   * structured education (level -> degree -> specialisation) and
--     occupation category
--   * tighter family_members rules: only the head edits the roster
--
-- Safe to re-run.
-- ==========================================================

-- ----------------------------------------------------------
-- 1. NEW COLUMNS
-- ----------------------------------------------------------
ALTER TABLE public.family_members
  ADD COLUMN IF NOT EXISTS email                    TEXT,
  ADD COLUMN IF NOT EXISTS user_id                  UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS photo_path               TEXT,
  ADD COLUMN IF NOT EXISTS education_level          TEXT,
  ADD COLUMN IF NOT EXISTS education_degree         TEXT,
  ADD COLUMN IF NOT EXISTS education_specialization TEXT,
  ADD COLUMN IF NOT EXISTS occupation_category      TEXT;

-- One email may claim at most one member slot, or the invite lookup
-- below would be ambiguous about which household to join.
CREATE UNIQUE INDEX IF NOT EXISTS idx_family_members_email
  ON public.family_members (lower(email)) WHERE email IS NOT NULL;

CREATE UNIQUE INDEX IF NOT EXISTS idx_family_members_user_id
  ON public.family_members (user_id) WHERE user_id IS NOT NULL;

COMMENT ON COLUMN public.family_members.email IS
  'Optional. If set, the person may register with this address and will be '
  'auto-attached to this household as a non-head member.';
COMMENT ON COLUMN public.family_members.user_id IS
  'Set once that person registers. Links the roster entry to their login.';
COMMENT ON COLUMN public.family_members.photo_path IS
  'Object path inside the private member-photos bucket, <family_id>/<file>. '
  'The app exchanges it for a short-lived signed URL; it is never public.';

-- ----------------------------------------------------------
-- 2. INVITE-AWARE SIGN-UP
--
-- Three cases, in order of precedence:
--   1. the founding super admin  -> approved, own household, head
--   2. an invited family member  -> approved, joins existing household
--   3. anybody else              -> pending, waits for the committee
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
  -- Case 2: a household head already listed this address on the roster.
  IF NOT is_founder THEN
    SELECT * INTO invited
      FROM public.family_members
     WHERE lower(email) = lower(NEW.email)
       AND user_id IS NULL
     LIMIT 1;

    IF invited.id IS NOT NULL THEN
      is_invited := TRUE;
      new_family_id := invited.family_id;
      -- Trust the roster for the name; the sign-up form is free text.
      member_name := COALESCE(NULLIF(invited.full_name, ''), member_name);
      SELECT family_name INTO household FROM public.families WHERE id = new_family_id;
    END IF;
  END IF;

  is_approved := is_founder OR is_invited;

  -- Case 1: the founding super admin gets a fresh household.
  IF is_founder THEN
    INSERT INTO public.families (family_name, address, house_no, area_zone, contact_phone)
    VALUES (household, meta->>'address', meta->>'house_no', meta->>'area_zone', meta->>'phone')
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

  -- Claim the roster slot. Deliberately NOT made head of the household.
  IF is_invited THEN
    UPDATE public.family_members SET user_id = NEW.id WHERE id = invited.id;
  END IF;

  INSERT INTO public.registration_requests (
    user_id, email, full_name, phone, family_name, address, house_no, area_zone,
    status, declaration_accepted, declaration_accepted_at, reviewed_at, rejection_reason
  ) VALUES (
    NEW.id,
    lower(NEW.email),
    member_name,
    COALESCE(meta->>'phone', invited.mobile_number),
    household,
    meta->>'address',
    meta->>'house_no',
    meta->>'area_zone',
    CASE WHEN is_approved THEN 'approved'::registration_status ELSE 'pending'::registration_status END,
    COALESCE((meta->>'declaration_accepted')::boolean, FALSE),
    accepted_at,
    CASE WHEN is_approved THEN timezone('utc'::text, now()) ELSE NULL END,
    -- Leaves an audit trail on the approvals screen explaining the skip.
    CASE WHEN is_invited THEN 'Auto-approved: invited by their household head' ELSE NULL END
  )
  ON CONFLICT (user_id) DO NOTHING;

  RETURN NEW;
END;
$$;

-- ----------------------------------------------------------
-- 4. ROSTER RULES
--
-- Previously any member of a household could edit the whole roster
-- because the policy tested my_family_id(). Now that members can hold
-- their own login, that has to mean the head specifically.
-- ----------------------------------------------------------
DROP POLICY IF EXISTS "family_members_own_household" ON public.family_members;

-- The head manages their household's roster.
DROP POLICY IF EXISTS "family_members_head_manage" ON public.family_members;
CREATE POLICY "family_members_head_manage" ON public.family_members
  FOR ALL TO authenticated
  USING (public.is_member() AND public.is_head_of(family_id))
  WITH CHECK (public.is_member() AND public.is_head_of(family_id));

-- A member with their own login may edit their own entry, nobody else's.
DROP POLICY IF EXISTS "family_members_update_self" ON public.family_members;
CREATE POLICY "family_members_update_self" ON public.family_members
  FOR UPDATE TO authenticated
  USING (public.is_member() AND user_id = auth.uid())
  WITH CHECK (public.is_member() AND user_id = auth.uid());

-- Any member of a household may record that household's RSVP; previously
-- only the row's original author could amend it.
DROP POLICY IF EXISTS "rsvps_own_household" ON public.rsvps;
CREATE POLICY "rsvps_own_household" ON public.rsvps
  FOR ALL TO authenticated
  USING (public.is_member() AND family_id = public.my_family_id())
  WITH CHECK (public.is_member() AND family_id = public.my_family_id());

-- Awards remain a household-level record, but only the head may add them.
DROP POLICY IF EXISTS "awards_own_household" ON public.awards_history;
CREATE POLICY "awards_own_household" ON public.awards_history
  FOR ALL TO authenticated
  USING (public.is_member() AND public.is_head_of(family_id))
  WITH CHECK (public.is_member() AND public.is_head_of(family_id));

-- ----------------------------------------------------------
-- 5. PHOTOGRAPH STORAGE
--
-- Private bucket. The community's data declaration promises that member
-- information is not disclosed to third parties, so photographs are not
-- world-readable by URL — the app requests short-lived signed links.
-- Objects live at <family_id>/<filename>, which is what the policies key on.
-- ----------------------------------------------------------
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'member-photos', 'member-photos', FALSE, 5242880,
  ARRAY['image/jpeg', 'image/png', 'image/webp', 'image/heic']
)
ON CONFLICT (id) DO UPDATE
  SET public = FALSE,
      file_size_limit = 5242880,
      allowed_mime_types = ARRAY['image/jpeg', 'image/png', 'image/webp', 'image/heic'];

DROP POLICY IF EXISTS "member_photos_read" ON storage.objects;
CREATE POLICY "member_photos_read" ON storage.objects
  FOR SELECT TO authenticated
  USING (bucket_id = 'member-photos' AND public.is_member());

DROP POLICY IF EXISTS "member_photos_write_own_household" ON storage.objects;
CREATE POLICY "member_photos_write_own_household" ON storage.objects
  FOR INSERT TO authenticated
  WITH CHECK (
    bucket_id = 'member-photos'
    AND public.is_member()
    AND (storage.foldername(name))[1] = public.my_family_id()::text
  );

DROP POLICY IF EXISTS "member_photos_update_own_household" ON storage.objects;
CREATE POLICY "member_photos_update_own_household" ON storage.objects
  FOR UPDATE TO authenticated
  USING (
    bucket_id = 'member-photos'
    AND public.is_member()
    AND (storage.foldername(name))[1] = public.my_family_id()::text
  );

DROP POLICY IF EXISTS "member_photos_delete_own_household" ON storage.objects;
CREATE POLICY "member_photos_delete_own_household" ON storage.objects
  FOR DELETE TO authenticated
  USING (
    bucket_id = 'member-photos'
    AND public.is_member()
    AND (storage.foldername(name))[1] = public.my_family_id()::text
  );

-- Admins may curate any household's photographs.
DROP POLICY IF EXISTS "member_photos_admin_all" ON storage.objects;
CREATE POLICY "member_photos_admin_all" ON storage.objects
  FOR ALL TO authenticated
  USING (bucket_id = 'member-photos' AND public.is_admin())
  WITH CHECK (bucket_id = 'member-photos' AND public.is_admin());

CREATE INDEX IF NOT EXISTS idx_family_members_user_lookup ON public.family_members(user_id);
