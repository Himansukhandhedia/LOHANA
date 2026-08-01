-- ============================================================
-- 009 — Emergency contacts + scannable member ID card
-- ============================================================
--
-- Two pieces:
--   1. `emergency_contacts` — several numbers per household, maintained by
--      the head. Several, because the whole point is that if the person
--      carrying the card is the one in trouble, somebody else still answers.
--   2. `id_token` on family_members + a public read function, so a QR code
--      on a printed card resolves for a paramedic or passer-by who has no
--      login and never will.
--
-- The public function is the only route anon has to member data. It is
-- SECURITY DEFINER and hand-picks its columns: name, blood group, household
-- and the emergency numbers. No address, no date of birth, no roster, no
-- email. Everything else stays behind the existing RLS.
--
-- Additive: no existing column or policy is changed.
-- ============================================================

BEGIN;

-- ------------------------------------------------------------
-- 1. Card token
-- ------------------------------------------------------------
-- Random, not sequential: a guessable token would let anyone walk the whole
-- membership by counting upwards.

ALTER TABLE public.family_members
  ADD COLUMN IF NOT EXISTS id_token TEXT;

UPDATE public.family_members
   SET id_token = encode(gen_random_bytes(8), 'hex')
 WHERE id_token IS NULL;

ALTER TABLE public.family_members
  ALTER COLUMN id_token SET DEFAULT encode(gen_random_bytes(8), 'hex');

CREATE UNIQUE INDEX IF NOT EXISTS idx_family_members_id_token
  ON public.family_members (id_token);

COMMENT ON COLUMN public.family_members.id_token IS
  'Opaque random token printed as a QR code on the member ID card. Resolves via public_emergency_card().';

-- ------------------------------------------------------------
-- 2. Emergency contacts
-- ------------------------------------------------------------

CREATE TABLE IF NOT EXISTS public.emergency_contacts (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    family_id UUID NOT NULL REFERENCES public.families(id) ON DELETE CASCADE,
    full_name TEXT NOT NULL,
    relation TEXT,
    phone TEXT NOT NULL,
    -- Lower sorts first: who to try before anyone else.
    priority INT DEFAULT 1 NOT NULL,
    created_at TIMESTAMPTZ DEFAULT timezone('utc'::text, now()) NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_emergency_contacts_family
  ON public.emergency_contacts (family_id, priority);

ALTER TABLE public.emergency_contacts ENABLE ROW LEVEL SECURITY;

-- Any approved member may read them: a samaj member finding an injured
-- member should be able to reach the family from inside the app too.
DROP POLICY IF EXISTS "emergency_contacts_select" ON public.emergency_contacts;
CREATE POLICY "emergency_contacts_select" ON public.emergency_contacts
  FOR SELECT TO authenticated USING (public.is_member());

-- Only the household head writes, matching how the roster already works.
DROP POLICY IF EXISTS "emergency_contacts_head_write" ON public.emergency_contacts;
CREATE POLICY "emergency_contacts_head_write" ON public.emergency_contacts
  FOR ALL TO authenticated
  USING (public.is_member() AND public.is_head_of(family_id))
  WITH CHECK (public.is_member() AND public.is_head_of(family_id));

DROP POLICY IF EXISTS "emergency_contacts_admin" ON public.emergency_contacts;
CREATE POLICY "emergency_contacts_admin" ON public.emergency_contacts
  FOR ALL TO authenticated USING (public.is_admin()) WITH CHECK (public.is_admin());

REVOKE ALL ON public.emergency_contacts FROM anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.emergency_contacts TO authenticated;

-- ------------------------------------------------------------
-- 3. Public card lookup
-- ------------------------------------------------------------
-- The single deliberate hole in the wall, and it is a narrow one: a valid
-- token returns four things plus the household's emergency numbers. An
-- invalid token returns nothing at all, with no hint whether it ever existed.

CREATE OR REPLACE FUNCTION public.public_emergency_card(card_token TEXT)
RETURNS JSONB
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public, pg_temp AS $$
DECLARE
  m public.family_members;
  fam public.families;
  contacts JSONB;
BEGIN
  IF card_token IS NULL OR length(card_token) < 8 THEN
    RETURN NULL;
  END IF;

  SELECT * INTO m FROM public.family_members WHERE id_token = card_token;
  IF m.id IS NULL THEN
    RETURN NULL;
  END IF;

  SELECT * INTO fam FROM public.families WHERE id = m.family_id;

  SELECT COALESCE(
           jsonb_agg(
             jsonb_build_object('name', ec.full_name, 'relation', ec.relation, 'phone', ec.phone)
             ORDER BY ec.priority, ec.created_at
           ),
           '[]'::jsonb)
    INTO contacts
    FROM public.emergency_contacts ec
   WHERE ec.family_id = m.family_id;

  RETURN jsonb_build_object(
    'full_name',   m.full_name,
    'blood_group', m.blood_group,
    'family_name', fam.family_name,
    'village',     fam.village,
    'contacts',    contacts
  );
END;
$$;

-- Callable without a session — that is the entire point of the card.
REVOKE ALL ON FUNCTION public.public_emergency_card(TEXT) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.public_emergency_card(TEXT) TO anon, authenticated;

COMMIT;
