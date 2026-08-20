-- ============================================================
-- 016 · Mark the members already known to be students
-- ============================================================
-- Migration 015 added the study columns empty, so the fields sit blank until
-- somebody goes looking for them — and nobody edits a profile section they
-- have never noticed. This seeds the one thing the directory already states.
--
-- CORRECTED. The first version of this migration also inferred "is studying"
-- from a low education level, and that was simply wrong. `education_level`
-- records the **highest qualification a member has attained**, not what they
-- are doing now. An eighty-year-old whose schooling ended at Standard 4 has a
-- low education level and finished studying seventy years ago; the app read
-- that as "currently in primary school" and asked his family which class he
-- was in. Migration 017 undoes the rows that version wrote.
--
-- The only field in this directory that says anything about the present is
-- `occupation_category = 'Student'`. That is a statement about now, so it is
-- the only thing trusted here.
--
-- No standard, school or academic year is invented. The samaj has never held
-- those, and a guessed "Standard 10" would enter the reports as fact.
--
-- Safe to re-run: it only fills rows where nothing has been said either way.

UPDATE public.family_members
   SET is_studying = TRUE
 WHERE is_studying IS NULL
   AND is_active IS NOT FALSE
   AND occupation_category = 'Student'
   -- An age guard, because "Student" is also what a long-untouched record says
   -- about someone who was a student when the directory was first filled in.
   -- Anyone born more than sixty years ago is left unanswered rather than
   -- asserted either way; if they genuinely are studying, their family can say
   -- so, and the app will not have claimed it on their behalf.
   AND (
     date_of_birth IS NULL
     OR date_of_birth > (CURRENT_DATE - INTERVAL '60 years')
   );

-- Nothing is written to anybody else. A member the directory says nothing
-- about is left as NULL — "not asked yet" — rather than being recorded as not
-- studying, which is a fact nobody has stated either.

-- What this actually marked, and how many families it will ask something of:
--
--   SELECT count(*) FILTER (WHERE is_studying) AS marked_as_studying,
--          count(*) FILTER (WHERE is_studying AND current_standard IS NULL)
--            AS will_be_asked_for_a_class
--     FROM public.family_members
--    WHERE is_active IS NOT FALSE;
