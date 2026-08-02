-- ============================================================
-- 011 — Committee structure, volunteers, and push delivery
-- ============================================================
--
-- Three things the samaj asked for, plus the plumbing to notify people:
--
--   1. committee_positions — the office structure. Hierarchy, responsibility
--      and authority, so the community can see who does what.
--   2. volunteers — members offering a skill. Deliberately not a role: a
--      person may be an admin AND hold an office AND be a volunteer doctor.
--      `user_role` is a single ordered permission ladder and cannot say that.
--   3. device_tokens + alert_recipients — who gets pushed when an alert is
--      raised, and where to push it.
--
-- Additive throughout. Nothing existing is altered or dropped.
-- ============================================================

BEGIN;

-- ------------------------------------------------------------
-- 1. Committee structure
-- ------------------------------------------------------------
-- `rank` orders the hierarchy — 1 is the top. A position can be vacant, and
-- a holder need not have an app account: the structure is a public record of
-- the samaj, not a list of logins.

CREATE TABLE IF NOT EXISTS public.committee_positions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    title TEXT NOT NULL,
    rank INT DEFAULT 10 NOT NULL,
    responsibilities TEXT,
    authority TEXT,

    holder_profile_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
    holder_name TEXT,
    holder_phone TEXT,

    term_start DATE,
    term_end DATE,
    is_active BOOLEAN DEFAULT TRUE NOT NULL,

    -- Priority alerts go to the offices that should actually respond, not to
    -- every office holder — the Cultural Secretary need not be woken at 2am.
    notify_on_emergency BOOLEAN DEFAULT FALSE NOT NULL,

    created_at TIMESTAMPTZ DEFAULT timezone('utc'::text, now()) NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_committee_rank
  ON public.committee_positions (rank, title) WHERE is_active;

ALTER TABLE public.committee_positions ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "committee_select" ON public.committee_positions;
CREATE POLICY "committee_select" ON public.committee_positions
  FOR SELECT TO authenticated USING (public.is_member());

DROP POLICY IF EXISTS "committee_admin" ON public.committee_positions;
CREATE POLICY "committee_admin" ON public.committee_positions
  FOR ALL TO authenticated USING (public.is_admin()) WITH CHECK (public.is_admin());

REVOKE ALL ON public.committee_positions FROM anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.committee_positions TO authenticated;

-- ------------------------------------------------------------
-- 2. Volunteers
-- ------------------------------------------------------------
-- What a member can actually do, which is the useful question. An ambulance
-- owner and a doctor help differently from a lawyer or an electrician.

CREATE TABLE IF NOT EXISTS public.volunteers (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    profile_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,

    -- Keys from VOLUNTEER_SKILLS in the app; stored as text so a new skill
    -- needs no migration.
    skills TEXT[] DEFAULT '{}'::text[] NOT NULL,

    -- Free text for anything the list does not cover.
    other_skill TEXT,
    availability TEXT,
    notes TEXT,
    contact_phone TEXT,

    -- Willing to be called out in an emergency, not only for events.
    emergency_responder BOOLEAN DEFAULT FALSE NOT NULL,

    is_active BOOLEAN DEFAULT TRUE NOT NULL,
    created_at TIMESTAMPTZ DEFAULT timezone('utc'::text, now()) NOT NULL,
    updated_at TIMESTAMPTZ DEFAULT timezone('utc'::text, now()) NOT NULL,

    -- One registration per member; they edit it rather than adding another.
    CONSTRAINT volunteers_one_per_profile UNIQUE (profile_id)
);

CREATE INDEX IF NOT EXISTS idx_volunteers_skills
  ON public.volunteers USING GIN (skills);

CREATE INDEX IF NOT EXISTS idx_volunteers_emergency
  ON public.volunteers (emergency_responder) WHERE emergency_responder AND is_active;

ALTER TABLE public.volunteers ENABLE ROW LEVEL SECURITY;

-- Visible to the whole samaj: finding the nearest doctor is the point.
DROP POLICY IF EXISTS "volunteers_select" ON public.volunteers;
CREATE POLICY "volunteers_select" ON public.volunteers
  FOR SELECT TO authenticated USING (public.is_member());

-- A member manages their own offer of help; nobody volunteers on your behalf.
DROP POLICY IF EXISTS "volunteers_own" ON public.volunteers;
CREATE POLICY "volunteers_own" ON public.volunteers
  FOR ALL TO authenticated
  USING (public.is_member() AND profile_id = auth.uid())
  WITH CHECK (public.is_member() AND profile_id = auth.uid());

DROP POLICY IF EXISTS "volunteers_admin" ON public.volunteers;
CREATE POLICY "volunteers_admin" ON public.volunteers
  FOR ALL TO authenticated USING (public.is_admin()) WITH CHECK (public.is_admin());

REVOKE ALL ON public.volunteers FROM anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.volunteers TO authenticated;

-- ------------------------------------------------------------
-- 3. Push device tokens
-- ------------------------------------------------------------
-- Populated by the Capacitor apps once Firebase and APNs are configured.
-- The table and the routing exist now so nothing but credentials is missing.

CREATE TABLE IF NOT EXISTS public.device_tokens (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    profile_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    token TEXT NOT NULL,
    platform TEXT NOT NULL CHECK (platform IN ('android', 'ios', 'web')),
    last_seen_at TIMESTAMPTZ DEFAULT timezone('utc'::text, now()) NOT NULL,
    created_at TIMESTAMPTZ DEFAULT timezone('utc'::text, now()) NOT NULL,

    -- Reinstalling issues a new token; the same token never belongs to two
    -- people, so this is what makes registration idempotent.
    CONSTRAINT device_tokens_unique UNIQUE (token)
);

CREATE INDEX IF NOT EXISTS idx_device_tokens_profile
  ON public.device_tokens (profile_id);

ALTER TABLE public.device_tokens ENABLE ROW LEVEL SECURITY;

-- A token is a private routing detail: you may see and manage only your own.
DROP POLICY IF EXISTS "device_tokens_own" ON public.device_tokens;
CREATE POLICY "device_tokens_own" ON public.device_tokens
  FOR ALL TO authenticated
  USING (profile_id = auth.uid()) WITH CHECK (profile_id = auth.uid());

REVOKE ALL ON public.device_tokens FROM anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.device_tokens TO authenticated;

-- ------------------------------------------------------------
-- 4. Who an alert should reach
-- ------------------------------------------------------------
-- One function so the routing rule lives in a single place: the push sender,
-- the in-app banner and any future SMS gateway all ask the same question.
--
-- Three groups, by design:
--   * the member's own household — they must know first
--   * committee offices flagged for emergencies
--   * volunteers who agreed to be called out
-- Everyone else still sees the banner on the home page; this is about who
-- gets actively woken.

CREATE OR REPLACE FUNCTION public.emergency_alert_recipients(alert_member_id UUID)
RETURNS TABLE (profile_id UUID, reason TEXT)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public, pg_temp AS $$
  -- The member's household
  SELECT p.id, 'family'::text
    FROM public.profiles p
   WHERE p.is_approved
     AND p.family_id = (SELECT fm.family_id FROM public.family_members fm WHERE fm.id = alert_member_id)

  UNION

  -- Committee offices that opted into emergency duty
  SELECT cp.holder_profile_id, 'committee'::text
    FROM public.committee_positions cp
   WHERE cp.is_active
     AND cp.notify_on_emergency
     AND cp.holder_profile_id IS NOT NULL

  UNION

  -- Volunteers who said they would turn out
  SELECT v.profile_id, 'volunteer'::text
    FROM public.volunteers v
   WHERE v.is_active
     AND v.emergency_responder;
$$;

REVOKE ALL ON FUNCTION public.emergency_alert_recipients(UUID) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.emergency_alert_recipients(UUID) TO authenticated;

COMMIT;
