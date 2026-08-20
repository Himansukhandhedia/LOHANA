-- ============================================================
-- 017 · Undo the wrong guess about who is studying
-- ============================================================
-- The first version of migration 016 inferred that a member was currently
-- studying from a low `education_level`. That was a category error:
-- `education_level` is the highest qualification a member has **attained**,
-- not what they are doing now.
--
-- The result was visible immediately. Elderly members whose schooling ended at
-- Standard 4 were marked as students, and their families were shown a green
-- card asking which class they were in. Somebody who left school seventy years
-- ago does not have a current class, and being asked implies the samaj thinks
-- they might.
--
-- This resets every row that guess wrote, back to "nobody has said" rather
-- than to a different assertion. Two rows are deliberately left alone:
--
--   * anyone whose occupation is recorded as Student — that is a statement
--     about the present and the corrected 016 still trusts it;
--   * anyone who now has a class on file, because a family has answered since
--     and their answer must not be thrown away.
--
-- Safe to re-run.

UPDATE public.family_members
   SET is_studying = NULL
 WHERE is_studying IS NOT NULL
   AND current_standard IS NULL
   AND occupation_category IS DISTINCT FROM 'Student';

-- The corrected 016 also no longer records anybody as *not* studying. That was
-- equally an assertion nobody had made — it merely happened to be a harmless
-- one. Cleared here too, so the column means exactly one thing: somebody said
-- so.

-- Check what is left. `marked_as_studying` should now be only genuine
-- students, and every one of them should be recognisable as such:
--
--   SELECT full_name, occupation_category, education_level, current_standard,
--          date_part('year', age(date_of_birth)) AS years
--     FROM public.family_members
--    WHERE is_studying IS TRUE
--    ORDER BY years DESC NULLS LAST;
