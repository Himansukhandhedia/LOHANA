-- ============================================================
-- 010 — Panic alerts raised from a scanned ID card
-- ============================================================
--
-- A stranger who finds an injured member scans the card and presses one
-- button. The samaj sees it immediately. Whoever is helping may leave their
-- own name and number, and may share the location — both optional, because
-- someone at a roadside will not stop to fill in a form.
--
-- The alarming part of this design is that it is reachable without a login.
-- That is deliberate — a helper has no account — but it means an open
-- endpoint can wake 250 people, so the RPC rate-limits per member and the
-- table records enough to trace abuse after the fact.
--
-- Additive: no existing table, column or policy is touched.
-- ============================================================

BEGIN;

CREATE TABLE IF NOT EXISTS public.panic_alerts (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    member_id UUID NOT NULL REFERENCES public.family_members(id) ON DELETE CASCADE,

    -- Everything the helper gives is optional.
    helper_name TEXT,
    helper_phone TEXT,
    note TEXT,
    latitude DOUBLE PRECISION,
    longitude DOUBLE PRECISION,
    location_text TEXT,

    created_at TIMESTAMPTZ DEFAULT timezone('utc'::text, now()) NOT NULL,
    resolved_at TIMESTAMPTZ,
    resolved_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL
);

CREATE INDEX IF NOT EXISTS idx_panic_alerts_open
  ON public.panic_alerts (created_at DESC)
  WHERE resolved_at IS NULL;

CREATE INDEX IF NOT EXISTS idx_panic_alerts_member
  ON public.panic_alerts (member_id, created_at DESC);

ALTER TABLE public.panic_alerts ENABLE ROW LEVEL SECURITY;

-- Every approved member sees alerts: the whole point is that whoever is
-- nearest can respond, and that is not knowable in advance.
DROP POLICY IF EXISTS "panic_alerts_select" ON public.panic_alerts;
CREATE POLICY "panic_alerts_select" ON public.panic_alerts
  FOR SELECT TO authenticated USING (public.is_member());

-- Any member may mark one handled — an admin may not be the one who went.
DROP POLICY IF EXISTS "panic_alerts_resolve" ON public.panic_alerts;
CREATE POLICY "panic_alerts_resolve" ON public.panic_alerts
  FOR UPDATE TO authenticated
  USING (public.is_member()) WITH CHECK (public.is_member());

DROP POLICY IF EXISTS "panic_alerts_admin" ON public.panic_alerts;
CREATE POLICY "panic_alerts_admin" ON public.panic_alerts
  FOR ALL TO authenticated USING (public.is_admin()) WITH CHECK (public.is_admin());

REVOKE ALL ON public.panic_alerts FROM anon, authenticated;
GRANT SELECT, UPDATE ON public.panic_alerts TO authenticated;

-- ------------------------------------------------------------
-- Raising an alert, without a session
-- ------------------------------------------------------------
-- Inserting is only possible through this function. `anon` has no INSERT
-- grant on the table itself, so the rate limit cannot be sidestepped.

CREATE OR REPLACE FUNCTION public.raise_panic_alert(
  card_token    TEXT,
  helper_name   TEXT DEFAULT NULL,
  helper_phone  TEXT DEFAULT NULL,
  note          TEXT DEFAULT NULL,
  lat           DOUBLE PRECISION DEFAULT NULL,
  lng           DOUBLE PRECISION DEFAULT NULL,
  location_text TEXT DEFAULT NULL
)
RETURNS JSONB
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, pg_temp AS $$
DECLARE
  m public.family_members;
  recent INT;
  new_id UUID;
BEGIN
  IF card_token IS NULL OR length(card_token) < 8 THEN
    RETURN jsonb_build_object('ok', false, 'reason', 'invalid_token');
  END IF;

  SELECT * INTO m FROM public.family_members WHERE id_token = card_token;
  IF m.id IS NULL THEN
    RETURN jsonb_build_object('ok', false, 'reason', 'invalid_token');
  END IF;

  -- Three in ten minutes is generous for a genuine emergency — a helper
  -- pressing twice in panic still gets through — and cheap enough that a
  -- prankster with one card cannot sustain an alarm.
  SELECT count(*) INTO recent
    FROM public.panic_alerts
   WHERE member_id = m.id
     AND created_at > timezone('utc'::text, now()) - interval '10 minutes';

  IF recent >= 3 THEN
    RETURN jsonb_build_object('ok', false, 'reason', 'rate_limited');
  END IF;

  INSERT INTO public.panic_alerts (
    member_id, helper_name, helper_phone, note, latitude, longitude, location_text
  )
  VALUES (
    m.id,
    NULLIF(btrim(helper_name), ''),
    NULLIF(btrim(helper_phone), ''),
    NULLIF(btrim(note), ''),
    lat, lng,
    NULLIF(btrim(location_text), '')
  )
  RETURNING id INTO new_id;

  RETURN jsonb_build_object('ok', true, 'id', new_id);
END;
$$;

REVOKE ALL ON FUNCTION public.raise_panic_alert(TEXT, TEXT, TEXT, TEXT, DOUBLE PRECISION, DOUBLE PRECISION, TEXT) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.raise_panic_alert(TEXT, TEXT, TEXT, TEXT, DOUBLE PRECISION, DOUBLE PRECISION, TEXT) TO anon, authenticated;

-- ------------------------------------------------------------
-- Live delivery
-- ------------------------------------------------------------
-- Added to the realtime publication so open clients are pushed the row the
-- moment it lands, rather than discovering it on the next refresh.

DO $$
BEGIN
  ALTER PUBLICATION supabase_realtime ADD TABLE public.panic_alerts;
EXCEPTION
  WHEN duplicate_object THEN NULL;
  WHEN undefined_object THEN NULL;  -- publication absent on some setups
END $$;

COMMIT;
