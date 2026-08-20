-- ============================================================
-- 016 · Mark the members already known to be students
-- ============================================================
-- Migration 015 added the study columns empty. That means nothing is wrong
-- today — the June reminder only fires for a member who has a class recorded
-- against an older academic year, and nobody has a class recorded at all — but
-- it also means the fields sit blank for ever unless somebody goes looking for
-- them. Nobody edits a profile section they have never noticed.
--
-- So this seeds only the one thing already on file: **who is studying**. It
-- deliberately does not invent a standard, a school or an academic year. The
-- samaj has never held those, and guessing "Standard 10" from an education
-- level would put a number into the reports that no parent ever confirmed.
--
-- With `is_studying` set, the app can ask the right families — and only those
-- families — to fill in the class, instead of nagging all 250 households.
--
-- Two sources, both already in the directory:
--   * occupation recorded as Student;
--   * an education level that is a school grade rather than a completed
--     qualification. Somebody whose highest level is "Graduate" may well have
--     finished years ago, so those are left alone.
--
-- Safe to re-run: it only fills rows where nothing has been said either way.

UPDATE public.family_members
   SET is_studying = TRUE
 WHERE is_studying IS NULL
   AND is_active IS NOT FALSE
   AND (
     occupation_category = 'Student'
     OR education_level IN (
       'Primary School (Grade 1-5)',
       'Secondary School (Grade 6-10)',
       'Higher Secondary (Grade 11-12)'
     )
   );

-- Everyone else is recorded as not studying, so the profile form shows the
-- section switched off rather than undecided, and the prompt below can tell
-- "no answer yet" apart from "no, they finished school in 1994".
UPDATE public.family_members
   SET is_studying = FALSE
 WHERE is_studying IS NULL
   AND is_active IS NOT FALSE
   AND (occupation_category IS NOT NULL OR education_level IS NOT NULL);

-- How many families this actually asks something of. Run it after the update
-- to see the size of what you are about to prompt:
--
--   SELECT count(*) FILTER (WHERE is_studying) AS students,
--          count(*) FILTER (WHERE is_studying AND current_standard IS NULL)
--            AS students_without_a_class
--     FROM public.family_members
--    WHERE is_active IS NOT FALSE;
