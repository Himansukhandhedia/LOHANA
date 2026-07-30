-- ==========================================================
-- RAGHUVANSHI LOHANA SAMAJ, ANKLESHWAR — COMMUNITY MANAGEMENT PLATFORM
-- Full Supabase schema: tables, auth wiring, RLS, RPCs.
--
-- Run this ONCE on a fresh Supabase project:
--   Dashboard -> SQL Editor -> New query -> paste -> Run
--
-- It is safe to re-run: every statement is idempotent.
-- ==========================================================

-- ----------------------------------------------------------
-- 0. CONFIGURATION
-- ----------------------------------------------------------
-- The very first account created with this email is bootstrapped as
-- super_admin and auto-approved. Change it BEFORE running this script.
CREATE OR REPLACE FUNCTION public.super_admin_email()
RETURNS TEXT LANGUAGE sql IMMUTABLE AS $$
  SELECT 'him.chemist@gmail.com'::text;
$$;

-- ----------------------------------------------------------
-- 1. ENUMS
-- ----------------------------------------------------------
DO $$ BEGIN
  CREATE TYPE user_role AS ENUM ('super_admin', 'admin', 'content_manager', 'user');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE news_category AS ENUM ('announcement', 'good_news', 'achievement', 'condolence');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE rsvp_form_type AS ENUM ('attendance_checklist', 'student_awards', 'opinion_poll_feedback', 'custom_rsvp');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE registration_status AS ENUM ('pending', 'approved', 'rejected');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE marital_status AS ENUM ('single', 'married', 'divorced', 'widowed');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

-- ----------------------------------------------------------
-- 2. TABLES
-- ----------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.families (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    family_name TEXT NOT NULL,
    address TEXT,
    house_no TEXT,
    area_zone TEXT,
    contact_phone TEXT,
    native_place TEXT,
    gotra TEXT,
    created_at TIMESTAMPTZ DEFAULT timezone('utc'::text, now()) NOT NULL
);

CREATE TABLE IF NOT EXISTS public.profiles (
    id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
    email TEXT UNIQUE NOT NULL,
    full_name TEXT NOT NULL,
    phone TEXT,
    role user_role DEFAULT 'user'::user_role NOT NULL,
    family_id UUID REFERENCES public.families(id) ON DELETE SET NULL,
    avatar_url TEXT,
    registration_status registration_status DEFAULT 'pending'::registration_status NOT NULL,
    is_approved BOOLEAN DEFAULT FALSE NOT NULL,
    declaration_accepted_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ DEFAULT timezone('utc'::text, now()) NOT NULL,
    updated_at TIMESTAMPTZ DEFAULT timezone('utc'::text, now()) NOT NULL
);

ALTER TABLE public.families
  ADD COLUMN IF NOT EXISTS head_user_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL;

CREATE TABLE IF NOT EXISTS public.registration_requests (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID UNIQUE REFERENCES auth.users(id) ON DELETE CASCADE,
    email TEXT NOT NULL,
    full_name TEXT NOT NULL,
    phone TEXT,
    family_name TEXT NOT NULL,
    address TEXT,
    house_no TEXT,
    area_zone TEXT,
    status registration_status DEFAULT 'pending'::registration_status NOT NULL,
    declaration_accepted BOOLEAN DEFAULT FALSE NOT NULL,
    declaration_accepted_at TIMESTAMPTZ,
    reviewed_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
    reviewed_at TIMESTAMPTZ,
    rejection_reason TEXT,
    created_at TIMESTAMPTZ DEFAULT timezone('utc'::text, now()) NOT NULL
);

CREATE TABLE IF NOT EXISTS public.family_members (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    family_id UUID NOT NULL REFERENCES public.families(id) ON DELETE CASCADE,
    full_name TEXT NOT NULL,
    date_of_birth DATE,
    age INT CHECK (age >= 0),
    gender TEXT CHECK (gender IN ('Male', 'Female', 'Other')),
    blood_group TEXT CHECK (blood_group IN ('A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-')),
    relation TEXT NOT NULL,
    marital_status marital_status DEFAULT 'single'::marital_status,
    occupation TEXT,
    workplace TEXT,
    annual_income_bracket TEXT,
    education TEXT,
    achievements TEXT,
    rewards TEXT,
    mobile_number TEXT,
    photo_url TEXT,
    created_at TIMESTAMPTZ DEFAULT timezone('utc'::text, now()) NOT NULL
);

CREATE TABLE IF NOT EXISTS public.awards_history (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    family_member_id UUID NOT NULL REFERENCES public.family_members(id) ON DELETE CASCADE,
    family_id UUID NOT NULL REFERENCES public.families(id) ON DELETE CASCADE,
    award_title TEXT NOT NULL,
    category TEXT NOT NULL CHECK (category IN ('Academic', 'Sports', 'Cultural', 'Service', 'Professional', 'Other')),
    awarded_by TEXT NOT NULL,
    award_date DATE,
    description TEXT,
    certificate_url TEXT,
    created_at TIMESTAMPTZ DEFAULT timezone('utc'::text, now()) NOT NULL
);

CREATE TABLE IF NOT EXISTS public.broadcasts (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    title TEXT NOT NULL,
    content TEXT NOT NULL,
    category news_category DEFAULT 'announcement'::news_category NOT NULL,
    image_url TEXT,
    is_pinned BOOLEAN DEFAULT FALSE NOT NULL,
    author_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
    author_name TEXT,
    created_at TIMESTAMPTZ DEFAULT timezone('utc'::text, now()) NOT NULL
);

CREATE TABLE IF NOT EXISTS public.events (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    title TEXT NOT NULL,
    description TEXT NOT NULL,
    event_date TIMESTAMPTZ NOT NULL,
    location TEXT NOT NULL,
    form_type rsvp_form_type DEFAULT 'attendance_checklist'::rsvp_form_type NOT NULL,
    form_config JSONB DEFAULT '{}'::jsonb NOT NULL,
    is_active BOOLEAN DEFAULT TRUE NOT NULL,
    created_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
    created_at TIMESTAMPTZ DEFAULT timezone('utc'::text, now()) NOT NULL
);

CREATE TABLE IF NOT EXISTS public.rsvps (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    event_id UUID NOT NULL REFERENCES public.events(id) ON DELETE CASCADE,
    family_id UUID NOT NULL REFERENCES public.families(id) ON DELETE CASCADE,
    submitted_by UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    attending_count INT DEFAULT 1 NOT NULL CHECK (attending_count >= 0),
    attendee_member_ids JSONB DEFAULT '[]'::jsonb NOT NULL,
    response_data JSONB DEFAULT '{}'::jsonb NOT NULL,
    status TEXT DEFAULT 'attending' NOT NULL,
    created_at TIMESTAMPTZ DEFAULT timezone('utc'::text, now()) NOT NULL,
    UNIQUE(event_id, family_id)
);

CREATE TABLE IF NOT EXISTS public.community_directory (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    title TEXT NOT NULL,
    category TEXT NOT NULL,
    contact_number TEXT,
    link_url TEXT,
    description TEXT,
    icon_name TEXT DEFAULT 'Phone',
    is_emergency BOOLEAN DEFAULT FALSE NOT NULL,
    created_at TIMESTAMPTZ DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- ----------------------------------------------------------
-- 3. AUTHORIZATION HELPERS
--
-- SECURITY DEFINER so that a policy on table X may consult
-- public.profiles without recursing through profiles' own RLS.
-- ----------------------------------------------------------
CREATE OR REPLACE FUNCTION public.my_role()
RETURNS user_role LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public, pg_temp AS $$
  SELECT role FROM public.profiles WHERE id = auth.uid();
$$;

CREATE OR REPLACE FUNCTION public.my_family_id()
RETURNS UUID LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public, pg_temp AS $$
  SELECT family_id FROM public.profiles WHERE id = auth.uid();
$$;

-- Approved members only. Everything in this platform is gated on this:
-- signing up is not the same as being let in.
CREATE OR REPLACE FUNCTION public.is_member()
RETURNS BOOLEAN LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public, pg_temp AS $$
  SELECT COALESCE((SELECT is_approved FROM public.profiles WHERE id = auth.uid()), FALSE);
$$;

CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS BOOLEAN LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public, pg_temp AS $$
  SELECT COALESCE(
    (SELECT is_approved AND role IN ('super_admin', 'admin') FROM public.profiles WHERE id = auth.uid()),
    FALSE);
$$;

-- Admins + content managers (broadcasts, directory).
CREATE OR REPLACE FUNCTION public.is_editor()
RETURNS BOOLEAN LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public, pg_temp AS $$
  SELECT COALESCE(
    (SELECT is_approved AND role IN ('super_admin', 'admin', 'content_manager') FROM public.profiles WHERE id = auth.uid()),
    FALSE);
$$;

CREATE OR REPLACE FUNCTION public.is_head_of(target_family UUID)
RETURNS BOOLEAN LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public, pg_temp AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.families f
    WHERE f.id = target_family AND f.head_user_id = auth.uid()
  );
$$;

-- ----------------------------------------------------------
-- 4. NEW USER WIRING
--
-- One trigger on auth.users creates BOTH the profile and the pending
-- registration request, atomically, from the sign-up metadata. The
-- client never inserts these rows, so a hostile client cannot forge an
-- approved profile or a request for someone else's account.
-- ----------------------------------------------------------
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, pg_temp AS $$
DECLARE
  meta JSONB := COALESCE(NEW.raw_user_meta_data, '{}'::jsonb);
  is_founder BOOLEAN := lower(NEW.email) = lower(public.super_admin_email());
  new_family_id UUID;
  member_name TEXT := COALESCE(NULLIF(meta->>'full_name', ''), split_part(NEW.email, '@', 1));
  household TEXT := COALESCE(NULLIF(meta->>'family_name', ''), member_name || ' Household');
  accepted_at TIMESTAMPTZ := NULLIF(meta->>'declaration_accepted_at', '')::timestamptz;
BEGIN
  -- The founding super admin skips the approval queue: somebody has to be
  -- able to approve the first real member.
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
    meta->>'phone',
    CASE WHEN is_founder THEN 'super_admin'::user_role ELSE 'user'::user_role END,
    new_family_id,
    CASE WHEN is_founder THEN 'approved'::registration_status ELSE 'pending'::registration_status END,
    is_founder,
    accepted_at
  )
  ON CONFLICT (id) DO NOTHING;

  IF is_founder THEN
    UPDATE public.families SET head_user_id = NEW.id WHERE id = new_family_id;
    INSERT INTO public.family_members (family_id, full_name, relation, mobile_number)
    VALUES (new_family_id, member_name, 'Self (Head)', meta->>'phone');
  END IF;

  INSERT INTO public.registration_requests (
    user_id, email, full_name, phone, family_name, address, house_no, area_zone,
    status, declaration_accepted, declaration_accepted_at, reviewed_at
  ) VALUES (
    NEW.id,
    lower(NEW.email),
    member_name,
    meta->>'phone',
    household,
    meta->>'address',
    meta->>'house_no',
    meta->>'area_zone',
    CASE WHEN is_founder THEN 'approved'::registration_status ELSE 'pending'::registration_status END,
    COALESCE((meta->>'declaration_accepted')::boolean, FALSE),
    accepted_at,
    CASE WHEN is_founder THEN timezone('utc'::text, now()) ELSE NULL END
  )
  ON CONFLICT (user_id) DO NOTHING;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

CREATE OR REPLACE FUNCTION public.touch_updated_at()
RETURNS TRIGGER LANGUAGE plpgsql AS $$
BEGIN
  NEW.updated_at := timezone('utc'::text, now());
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS profiles_touch_updated_at ON public.profiles;
CREATE TRIGGER profiles_touch_updated_at
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();

-- ----------------------------------------------------------
-- 5. PRIVILEGED OPERATIONS (RPC)
--
-- Approval, rejection and role changes are multi-table writes that must
-- not be trusted to the client. They run SECURITY DEFINER and re-check
-- the caller's authority server-side.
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

  -- Reuse the household if this member was already placed in one.
  SELECT family_id INTO new_family_id FROM public.profiles WHERE id = req.user_id;

  IF new_family_id IS NULL THEN
    INSERT INTO public.families (family_name, address, house_no, area_zone, contact_phone, head_user_id)
    VALUES (req.family_name, req.address, req.house_no, req.area_zone, req.phone, req.user_id)
    RETURNING id INTO new_family_id;

    -- Seed the household with its head so the profile page is not empty.
    INSERT INTO public.family_members (family_id, full_name, relation, mobile_number)
    VALUES (new_family_id, req.full_name, 'Self (Head)', req.phone);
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

CREATE OR REPLACE FUNCTION public.reject_registration(request_id UUID, reason TEXT DEFAULT NULL)
RETURNS public.registration_requests
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, pg_temp AS $$
DECLARE
  req public.registration_requests;
BEGIN
  IF NOT public.is_admin() THEN
    RAISE EXCEPTION 'Only an admin may reject registrations' USING ERRCODE = '42501';
  END IF;

  UPDATE public.registration_requests
     SET status = 'rejected',
         rejection_reason = reason,
         reviewed_by = auth.uid(),
         reviewed_at = timezone('utc'::text, now())
   WHERE id = request_id
  RETURNING * INTO req;

  IF req.id IS NULL THEN
    RAISE EXCEPTION 'Registration request not found' USING ERRCODE = 'P0002';
  END IF;

  UPDATE public.profiles
     SET is_approved = FALSE, registration_status = 'rejected'
   WHERE id = req.user_id;

  RETURN req;
END;
$$;

CREATE OR REPLACE FUNCTION public.set_user_role(target_user_id UUID, new_role user_role)
RETURNS public.profiles
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, pg_temp AS $$
DECLARE
  caller user_role := public.my_role();
  target public.profiles;
BEGIN
  IF NOT public.is_admin() THEN
    RAISE EXCEPTION 'Only an admin may change roles' USING ERRCODE = '42501';
  END IF;

  SELECT * INTO target FROM public.profiles WHERE id = target_user_id;
  IF target.id IS NULL THEN
    RAISE EXCEPTION 'User not found' USING ERRCODE = 'P0002';
  END IF;

  -- The founding super admin cannot be demoted, by anyone, ever.
  IF lower(target.email) = lower(public.super_admin_email()) THEN
    RAISE EXCEPTION 'The founding super admin''s role is permanent' USING ERRCODE = '42501';
  END IF;

  -- No editing your own role: prevents an admin locking the community out
  -- of its last super admin, and prevents self-escalation.
  IF target_user_id = auth.uid() THEN
    RAISE EXCEPTION 'You cannot change your own role' USING ERRCODE = '42501';
  END IF;

  -- Only a super admin may grant super_admin or admin, or demote one.
  IF caller <> 'super_admin' AND (new_role IN ('super_admin', 'admin') OR target.role IN ('super_admin', 'admin')) THEN
    RAISE EXCEPTION 'Only a super admin may manage admin-level roles' USING ERRCODE = '42501';
  END IF;

  UPDATE public.profiles SET role = new_role WHERE id = target_user_id RETURNING * INTO target;
  RETURN target;
END;
$$;

-- ----------------------------------------------------------
-- 6. AGGREGATES
--
-- RSVP totals must be visible to every member, but the underlying rsvp
-- rows must not be. A plain (non security_invoker) view is owned by the
-- definer and so reads past the rsvps policies — exposing only counts.
-- ----------------------------------------------------------
CREATE OR REPLACE VIEW public.event_stats AS
  SELECT e.id AS event_id,
         COUNT(r.id)::int AS total_rsvps,
         COALESCE(SUM(r.attending_count), 0)::int AS total_headcount
    FROM public.events e
    LEFT JOIN public.rsvps r ON r.event_id = e.id
   GROUP BY e.id;

-- ----------------------------------------------------------
-- 7. GRANTS
--
-- Column-level grants are what stop a member from PATCHing their own
-- role to super_admin. RLS alone cannot restrict columns.
-- ----------------------------------------------------------
REVOKE ALL ON public.profiles FROM anon, authenticated;
GRANT SELECT ON public.profiles TO authenticated;
GRANT UPDATE (full_name, phone, avatar_url, declaration_accepted_at) ON public.profiles TO authenticated;

REVOKE ALL ON public.registration_requests FROM anon, authenticated;
GRANT SELECT ON public.registration_requests TO authenticated;

REVOKE ALL ON public.families FROM anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.families TO authenticated;

REVOKE ALL ON public.family_members FROM anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.family_members TO authenticated;

REVOKE ALL ON public.awards_history FROM anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.awards_history TO authenticated;

REVOKE ALL ON public.broadcasts FROM anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.broadcasts TO authenticated;

REVOKE ALL ON public.events FROM anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.events TO authenticated;

REVOKE ALL ON public.rsvps FROM anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.rsvps TO authenticated;

REVOKE ALL ON public.community_directory FROM anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.community_directory TO authenticated;

REVOKE ALL ON public.event_stats FROM anon, authenticated;
GRANT SELECT ON public.event_stats TO authenticated;

-- Postgres grants EXECUTE to PUBLIC on every new function, and anon/
-- authenticated inherit it — so these must be revoked from PUBLIC, not just
-- from those two roles. (Each function re-checks is_admin() regardless.)
REVOKE ALL ON FUNCTION public.approve_registration(UUID) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.reject_registration(UUID, TEXT) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.set_user_role(UUID, user_role) FROM PUBLIC, anon, authenticated;
-- Safe to lock down: only the SECURITY DEFINER functions above call it, and
-- they run as the owner. Left executable would leak the founding admin's email.
REVOKE ALL ON FUNCTION public.super_admin_email() FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.approve_registration(UUID) TO authenticated;
GRANT EXECUTE ON FUNCTION public.reject_registration(UUID, TEXT) TO authenticated;
GRANT EXECUTE ON FUNCTION public.set_user_role(UUID, user_role) TO authenticated;

-- ----------------------------------------------------------
-- 8. ROW LEVEL SECURITY
-- ----------------------------------------------------------
ALTER TABLE public.profiles              ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.families              ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.family_members        ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.awards_history        ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.broadcasts            ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.events                ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.rsvps                 ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.community_directory   ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.registration_requests ENABLE ROW LEVEL SECURITY;

-- profiles -------------------------------------------------
DROP POLICY IF EXISTS "profiles_select" ON public.profiles;
CREATE POLICY "profiles_select" ON public.profiles
  FOR SELECT TO authenticated
  USING (id = auth.uid() OR public.is_member());

DROP POLICY IF EXISTS "profiles_update_own" ON public.profiles;
CREATE POLICY "profiles_update_own" ON public.profiles
  FOR UPDATE TO authenticated
  USING (id = auth.uid()) WITH CHECK (id = auth.uid());

-- registration_requests ------------------------------------
-- Rows are created by the auth trigger, never by the client.
DROP POLICY IF EXISTS "reg_requests_select" ON public.registration_requests;
CREATE POLICY "reg_requests_select" ON public.registration_requests
  FOR SELECT TO authenticated
  USING (user_id = auth.uid() OR public.is_admin());

-- families -------------------------------------------------
DROP POLICY IF EXISTS "families_select" ON public.families;
CREATE POLICY "families_select" ON public.families
  FOR SELECT TO authenticated USING (public.is_member());

DROP POLICY IF EXISTS "families_head_update" ON public.families;
CREATE POLICY "families_head_update" ON public.families
  FOR UPDATE TO authenticated
  USING (head_user_id = auth.uid() AND public.is_member())
  WITH CHECK (head_user_id = auth.uid());

DROP POLICY IF EXISTS "families_admin_all" ON public.families;
CREATE POLICY "families_admin_all" ON public.families
  FOR ALL TO authenticated USING (public.is_admin()) WITH CHECK (public.is_admin());

-- family_members -------------------------------------------
DROP POLICY IF EXISTS "family_members_select" ON public.family_members;
CREATE POLICY "family_members_select" ON public.family_members
  FOR SELECT TO authenticated USING (public.is_member());

DROP POLICY IF EXISTS "family_members_own_household" ON public.family_members;
CREATE POLICY "family_members_own_household" ON public.family_members
  FOR ALL TO authenticated
  USING (public.is_member() AND (public.is_head_of(family_id) OR family_id = public.my_family_id()))
  WITH CHECK (public.is_member() AND (public.is_head_of(family_id) OR family_id = public.my_family_id()));

DROP POLICY IF EXISTS "family_members_admin_all" ON public.family_members;
CREATE POLICY "family_members_admin_all" ON public.family_members
  FOR ALL TO authenticated USING (public.is_admin()) WITH CHECK (public.is_admin());

-- awards_history -------------------------------------------
DROP POLICY IF EXISTS "awards_select" ON public.awards_history;
CREATE POLICY "awards_select" ON public.awards_history
  FOR SELECT TO authenticated USING (public.is_member());

DROP POLICY IF EXISTS "awards_own_household" ON public.awards_history;
CREATE POLICY "awards_own_household" ON public.awards_history
  FOR ALL TO authenticated
  USING (public.is_member() AND family_id = public.my_family_id())
  WITH CHECK (public.is_member() AND family_id = public.my_family_id());

DROP POLICY IF EXISTS "awards_admin_all" ON public.awards_history;
CREATE POLICY "awards_admin_all" ON public.awards_history
  FOR ALL TO authenticated USING (public.is_admin()) WITH CHECK (public.is_admin());

-- broadcasts -----------------------------------------------
DROP POLICY IF EXISTS "broadcasts_select" ON public.broadcasts;
CREATE POLICY "broadcasts_select" ON public.broadcasts
  FOR SELECT TO authenticated USING (public.is_member());

DROP POLICY IF EXISTS "broadcasts_editor_all" ON public.broadcasts;
CREATE POLICY "broadcasts_editor_all" ON public.broadcasts
  FOR ALL TO authenticated USING (public.is_editor()) WITH CHECK (public.is_editor());

-- events ---------------------------------------------------
DROP POLICY IF EXISTS "events_select" ON public.events;
CREATE POLICY "events_select" ON public.events
  FOR SELECT TO authenticated USING (public.is_member());

DROP POLICY IF EXISTS "events_admin_all" ON public.events;
CREATE POLICY "events_admin_all" ON public.events
  FOR ALL TO authenticated USING (public.is_admin()) WITH CHECK (public.is_admin());

-- rsvps ----------------------------------------------------
DROP POLICY IF EXISTS "rsvps_select" ON public.rsvps;
CREATE POLICY "rsvps_select" ON public.rsvps
  FOR SELECT TO authenticated
  USING (public.is_admin() OR (public.is_member() AND family_id = public.my_family_id()));

DROP POLICY IF EXISTS "rsvps_own_household" ON public.rsvps;
CREATE POLICY "rsvps_own_household" ON public.rsvps
  FOR ALL TO authenticated
  USING (public.is_member() AND family_id = public.my_family_id() AND submitted_by = auth.uid())
  WITH CHECK (public.is_member() AND family_id = public.my_family_id() AND submitted_by = auth.uid());

DROP POLICY IF EXISTS "rsvps_admin_all" ON public.rsvps;
CREATE POLICY "rsvps_admin_all" ON public.rsvps
  FOR ALL TO authenticated USING (public.is_admin()) WITH CHECK (public.is_admin());

-- community_directory --------------------------------------
DROP POLICY IF EXISTS "directory_select" ON public.community_directory;
CREATE POLICY "directory_select" ON public.community_directory
  FOR SELECT TO authenticated USING (public.is_member());

DROP POLICY IF EXISTS "directory_editor_all" ON public.community_directory;
CREATE POLICY "directory_editor_all" ON public.community_directory
  FOR ALL TO authenticated USING (public.is_editor()) WITH CHECK (public.is_editor());

-- ----------------------------------------------------------
-- 9. INDEXES
-- ----------------------------------------------------------
CREATE INDEX IF NOT EXISTS idx_family_members_family_id ON public.family_members(family_id);
CREATE INDEX IF NOT EXISTS idx_awards_member_id         ON public.awards_history(family_member_id);
CREATE INDEX IF NOT EXISTS idx_awards_family_id         ON public.awards_history(family_id);
CREATE INDEX IF NOT EXISTS idx_rsvps_event_id           ON public.rsvps(event_id);
CREATE INDEX IF NOT EXISTS idx_rsvps_family_id          ON public.rsvps(family_id);
CREATE INDEX IF NOT EXISTS idx_broadcasts_created_at    ON public.broadcasts(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_events_date              ON public.events(event_date DESC);
CREATE INDEX IF NOT EXISTS idx_reg_requests_status      ON public.registration_requests(status);
CREATE INDEX IF NOT EXISTS idx_profiles_reg_status      ON public.profiles(registration_status);
CREATE INDEX IF NOT EXISTS idx_profiles_family_id       ON public.profiles(family_id);
CREATE INDEX IF NOT EXISTS idx_families_head_user_id    ON public.families(head_user_id);
