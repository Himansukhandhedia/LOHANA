-- ============================================================
-- 006 — Wedding anniversary, for the celebrations feed
-- ============================================================
--
-- `date_of_birth` already exists on family_members, so birthdays need no new
-- storage. Anniversaries do.
--
-- Non-destructive: this only adds a nullable column and an index. Nothing is
-- dropped and no existing data is touched, so it is safe to run at any time,
-- before or after the matching code is deployed.
-- ============================================================

BEGIN;

ALTER TABLE public.family_members
  ADD COLUMN IF NOT EXISTS wedding_anniversary DATE;

COMMENT ON COLUMN public.family_members.wedding_anniversary IS
  'Wedding date. Only the day and month are shown in the celebrations feed; the year is kept so anniversary counts can be displayed.';

-- The feed filters on month/day across the whole community, so both date
-- columns get an index. Partial: most rows will never have an anniversary.
CREATE INDEX IF NOT EXISTS idx_family_members_dob
  ON public.family_members (date_of_birth)
  WHERE date_of_birth IS NOT NULL;

CREATE INDEX IF NOT EXISTS idx_family_members_anniversary
  ON public.family_members (wedding_anniversary)
  WHERE wedding_anniversary IS NOT NULL;

COMMIT;
