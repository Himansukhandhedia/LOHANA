-- ============================================================
-- Did 015, 016 and 017 leave the directory in the right state?
-- ============================================================
-- Paste the whole file into the Supabase SQL editor. The first block should
-- read PASS throughout; the second is a list to look at with your own eyes.
--
-- Worth running because the failure this checks for was invisible from the
-- database: the wrong rows looked exactly like the right ones, and the only
-- symptom was a card on somebody's home page calling their grandfather a
-- student.

-- ----------------------------------------------------------
-- 1. Checks
-- ----------------------------------------------------------
WITH checks AS (

  SELECT
    '1. the study columns exist (015)' AS check,
    CASE WHEN (
      SELECT count(*) FROM information_schema.columns
       WHERE table_schema = 'public' AND table_name = 'family_members'
         AND column_name IN ('is_studying', 'institution', 'current_standard',
                             'study_board', 'study_stream', 'academic_year')
    ) = 6 THEN 'PASS' ELSE 'FAIL' END AS status

  UNION ALL

  -- The bug. Anybody marked as studying whose only evidence was a low
  -- education level — no occupation of Student, no class ever entered.
  SELECT
    '2. nobody is a student purely on a low qualification (017)',
    CASE WHEN NOT EXISTS (
      SELECT 1 FROM public.family_members
       WHERE is_studying IS TRUE
         AND current_standard IS NULL
         AND occupation_category IS DISTINCT FROM 'Student'
    ) THEN 'PASS' ELSE 'FAIL' END

  UNION ALL

  -- The age guard in the corrected 016.
  SELECT
    '3. no one born over 60 years ago was inferred to be studying',
    CASE WHEN NOT EXISTS (
      SELECT 1 FROM public.family_members
       WHERE is_studying IS TRUE
         AND current_standard IS NULL
         AND date_of_birth IS NOT NULL
         AND date_of_birth <= (CURRENT_DATE - INTERVAL '60 years')
    ) THEN 'PASS' ELSE 'FAIL' END

  UNION ALL

  -- 017 clears a guess back to "nobody has said" rather than to a different
  -- assertion, so a blanket FALSE across the directory means it did not run.
  SELECT
    '4. members nobody has been asked about are left unanswered',
    CASE WHEN (
      SELECT count(*) FROM public.family_members
       WHERE is_studying IS FALSE AND current_standard IS NULL
    ) = 0 THEN 'PASS' ELSE 'CHECK — some rows say "not studying"' END

  UNION ALL

  SELECT
    '5. no class was ever invented for anybody',
    CASE WHEN NOT EXISTS (
      SELECT 1 FROM public.family_members
       WHERE current_standard IS NOT NULL AND academic_year IS NULL
    ) THEN 'PASS' ELSE 'CHECK — a class with no academic year' END
)
SELECT * FROM checks ORDER BY check;


-- ----------------------------------------------------------
-- 2. Who is still marked as studying
-- ----------------------------------------------------------
-- Run this second and read it. Every row should be somebody you would call a
-- student out loud. If a name here is a grandparent, 017 has not run.
--
--   SELECT m.full_name,
--          f.family_name,
--          date_part('year', age(m.date_of_birth))::int AS years,
--          m.occupation_category,
--          m.education_level,
--          m.current_standard,
--          m.academic_year
--     FROM public.family_members m
--     LEFT JOIN public.families f ON f.id = m.family_id
--    WHERE m.is_studying IS TRUE
--      AND m.is_active IS NOT FALSE
--    ORDER BY years DESC NULLS LAST;


-- ----------------------------------------------------------
-- 3. How many families will be prompted
-- ----------------------------------------------------------
--   SELECT count(*) FILTER (WHERE is_studying IS TRUE)
--            AS marked_as_studying,
--          count(*) FILTER (WHERE is_studying IS TRUE AND current_standard IS NULL)
--            AS asked_for_a_class,
--          count(*) FILTER (WHERE education_level IS NULL
--                             AND occupation_category IS NULL
--                             AND current_standard IS NULL)
--            AS asked_to_fill_in_anything
--     FROM public.family_members
--    WHERE is_active IS NOT FALSE;
