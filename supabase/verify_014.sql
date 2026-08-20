-- ============================================================
-- Did migration 014 actually take?
-- ============================================================
-- Paste the whole thing into the Supabase SQL editor and run it. Every row
-- should read PASS.
--
-- Worth running rather than assuming: a migration that half-applied leaves the
-- app looking exactly the same. Nothing on screen tells you whether another
-- family can still read a child's marks — only the policies do, and this is
-- what they actually say right now.

WITH policy_text AS (
  SELECT
    schemaname,
    tablename,
    policyname,
    cmd,
    -- `qual` is the USING clause, `with_check` the WITH CHECK clause. A policy
    -- can carry either or both, so both are searched together.
    COALESCE(qual, '') || ' ' || COALESCE(with_check, '') AS body
  FROM pg_policies
),
checks AS (

  -- 1. An entry is readable by the committee, or by the family that made it.
  SELECT
    '1. entries: committee or own family only' AS check,
    CASE WHEN EXISTS (
      SELECT 1 FROM policy_text
      WHERE tablename = 'award_submissions'
        AND policyname = 'award_submissions_select'
        AND body LIKE '%is_admin%'
        AND body LIKE '%my_family_id%'
        AND body NOT LIKE '%is_member%'
    ) THEN 'PASS' ELSE 'FAIL' END AS status

  UNION ALL

  -- 2. The FOR ALL policy had to change too. Policies for the same command are
  --    OR'd, so an is_editor() grant here would quietly override check 1.
  SELECT
    '2. full access is admin-only, not editor',
    CASE WHEN EXISTS (
      SELECT 1 FROM policy_text
      WHERE tablename = 'award_submissions'
        AND policyname = 'award_submissions_admin_all'
        AND body LIKE '%is_admin%'
        AND body NOT LIKE '%is_editor%'
    ) THEN 'PASS' ELSE 'FAIL' END

  UNION ALL

  -- 3. Nothing anywhere on the table may still grant to content managers.
  SELECT
    '3. no award policy mentions is_editor',
    CASE WHEN NOT EXISTS (
      SELECT 1 FROM policy_text
      WHERE tablename = 'award_submissions' AND body LIKE '%is_editor%'
    ) THEN 'PASS' ELSE 'FAIL' END

  UNION ALL

  -- 4. The marksheet is the sensitive part: a name, a school, a roll number.
  SELECT
    '4. marksheets: committee or own family only',
    CASE WHEN EXISTS (
      SELECT 1 FROM policy_text
      WHERE schemaname = 'storage'
        AND policyname = 'award_docs_read'
        AND body LIKE '%is_admin%'
        AND body LIKE '%my_family_id%'
        AND body NOT LIKE '%is_editor%'
    ) THEN 'PASS' ELSE 'FAIL' END

  UNION ALL

  SELECT
    '5. marksheet deletion restricted the same way',
    CASE WHEN EXISTS (
      SELECT 1 FROM policy_text
      WHERE schemaname = 'storage'
        AND policyname = 'award_docs_delete_own'
        AND body LIKE '%is_admin%'
        AND body NOT LIKE '%is_editor%'
    ) THEN 'PASS' ELSE 'FAIL' END

  UNION ALL

  -- 6. The function runs as its owner, so its own check is the only guard.
  SELECT
    '6. only an admin may declare a winner',
    CASE WHEN EXISTS (
      SELECT 1 FROM pg_proc
      WHERE proname = 'award_submission_winner'
        AND prosrc LIKE '%is_admin()%'
        AND prosrc NOT LIKE '%is_editor()%'
    ) THEN 'PASS' ELSE 'FAIL' END

  UNION ALL

  -- 7. A family must still be able to enter, correct and withdraw. Locking
  --    them out of their own record would be a worse bug than the one fixed.
  SELECT
    '7. a family can still write its own entries',
    CASE WHEN (
      SELECT count(*) FROM policy_text
      WHERE tablename = 'award_submissions'
        AND policyname IN ('award_submissions_insert_own',
                           'award_submissions_update_own',
                           'award_submissions_delete_own')
    ) = 3 THEN 'PASS' ELSE 'FAIL' END

  UNION ALL

  -- 8. Winners are meant to be public. This is the one that should NOT have
  --    been tightened — announcing a prize is the point of the exercise.
  SELECT
    '8. announced winners are still public',
    CASE WHEN EXISTS (
      SELECT 1 FROM policy_text
      WHERE tablename = 'awards_history'
        AND cmd IN ('SELECT', 'ALL')
        AND body LIKE '%is_member%'
    ) THEN 'PASS' ELSE 'CHECK' END
)
SELECT * FROM checks ORDER BY check;

-- If anything reads FAIL, re-run 014_restrict_award_visibility.sql — it is
-- written to be safe to apply more than once.
--
-- To read the policies in full rather than as a checklist:
--
--   SELECT policyname, cmd, qual, with_check
--     FROM pg_policies
--    WHERE tablename = 'award_submissions'
--    ORDER BY policyname;
