-- ============================================================
-- 015 · Where a member studies belongs in the master
-- ============================================================
-- The samaj already holds every member's date of birth, gender and relation,
-- so no event form asks for those. A child's school and standard were the
-- exception: the award entry asked for them every single time, and an event
-- that wanted to know which children were in SSC had no way to find out.
--
-- Recorded here once, they are available to every report and every form
-- without a family being asked twice.
--
-- `academic_year` is the column that makes this work. A standard without the
-- year it applies to is silently wrong from the following June, and a report
-- on "children in Standard 10" would quietly mix this year's with last year's.
-- With it, the app can show which children need confirming and leave the rest
-- alone.
--
-- The stage grouping is deliberately NOT a column. It is derived from the
-- standard in src/lib/study.js, because two columns that can disagree
-- eventually do — and because the classification itself can change. It since
-- has: the stages now follow NEP 2020's 5+3+3+4, which is what the Ministry of
-- Education's UDISE+ register reports on. That was a one-line change in the
-- app precisely because no stage was ever written to a row here.
--
-- Safe to re-run.

ALTER TABLE public.family_members
  -- Stated rather than inferred from age: a 40-year-old on a part-time degree
  -- is studying, a 20-year-old in the family business is not.
  ADD COLUMN IF NOT EXISTS is_studying      BOOLEAN,
  ADD COLUMN IF NOT EXISTS institution      TEXT,
  ADD COLUMN IF NOT EXISTS current_standard TEXT,
  ADD COLUMN IF NOT EXISTS study_board      TEXT,
  ADD COLUMN IF NOT EXISTS study_stream     TEXT,
  -- "2026-27". Gujarat academic years begin in June.
  ADD COLUMN IF NOT EXISTS academic_year    TEXT;

COMMENT ON COLUMN public.family_members.current_standard IS
  'Class or year of study, e.g. 10, 12, "Degree year 2". The stage grouping is derived from this in the app, never stored.';
COMMENT ON COLUMN public.family_members.academic_year IS
  'The academic year current_standard applies to, e.g. 2026-27. Without it the standard cannot be trusted after June.';

-- Reports group by stage constantly; the index keeps that cheap as the
-- directory grows.
CREATE INDEX IF NOT EXISTS idx_family_members_studying
  ON public.family_members (current_standard)
  WHERE current_standard IS NOT NULL;

-- No grants needed: `family_members` carries a table-level
-- GRANT SELECT, INSERT, UPDATE, DELETE to `authenticated` (schema.sql), which
-- covers columns added later. Row-level security is what limits a member to
-- their own household, and that is unchanged by adding columns.
