-- ============================================================
-- 014 · A child's marks are not community reading
-- ============================================================
-- Migration 013 let every approved member read every award entry, on the
-- reasoning that a community prize should have a visible shortlist. That was
-- the wrong call. An entry carries a named child, their school board, their
-- exam and the exact percentage they scored — and a family entering their son
-- for a samaj prize has not agreed to publish his marks to 250 households.
--
-- After this migration an entry is visible to exactly two parties:
--
--   * the committee — super admins and admins, who have to judge it;
--   * the family that entered it, who must be able to check and correct it.
--
-- Content managers lose access. They write the announcement feed; that role
-- has never had any reason to read a child's result, and the previous
-- `is_editor()` grant handed it to them by accident of grouping.
--
-- Winners stay public. `awards_history` is untouched: a prize announced to the
-- samaj is the point of the exercise. What stops being public is everybody
-- else's marks — the entries that did not win.
--
-- Safe to re-run.

-- ----------------------------------------------------------
-- 1. The entries themselves
-- ----------------------------------------------------------

-- Replaces the `is_member()` policy from 013.
DROP POLICY IF EXISTS "award_submissions_select" ON public.award_submissions;
CREATE POLICY "award_submissions_select" ON public.award_submissions
  FOR SELECT TO authenticated
  USING (
    public.is_admin()
    OR family_id = public.my_family_id()
  );

-- 013 granted FOR ALL to `is_editor()`. Because policies for the same command
-- are OR'd together, leaving that in place would have let a content manager
-- keep reading every entry no matter what the SELECT policy above said.
DROP POLICY IF EXISTS "award_submissions_admin_all" ON public.award_submissions;
CREATE POLICY "award_submissions_admin_all" ON public.award_submissions
  FOR ALL TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

-- ----------------------------------------------------------
-- 2. The marksheets
-- ----------------------------------------------------------
-- The document is the sensitive part: it carries the child's name, school and
-- roll number. Same two parties, same reasoning.

DROP POLICY IF EXISTS "award_docs_read" ON storage.objects;
CREATE POLICY "award_docs_read" ON storage.objects
  FOR SELECT TO authenticated
  USING (
    bucket_id = 'award-documents'
    AND (
      public.is_admin()
      OR (storage.foldername(name))[1] = public.my_family_id()::text
    )
  );

DROP POLICY IF EXISTS "award_docs_delete_own" ON storage.objects;
CREATE POLICY "award_docs_delete_own" ON storage.objects
  FOR DELETE TO authenticated
  USING (
    bucket_id = 'award-documents'
    AND (
      public.is_admin()
      OR (storage.foldername(name))[1] = public.my_family_id()::text
    )
  );

-- ----------------------------------------------------------
-- 3. Declaring a winner
-- ----------------------------------------------------------
-- The function is SECURITY DEFINER, so it runs with the owner's rights and its
-- own check is the only thing standing between a content manager and the
-- ability to award a prize. Brought in line with the rest of this migration:
-- deciding who wins is a committee decision.
CREATE OR REPLACE FUNCTION public.award_submission_winner(
  p_submission_id UUID,
  p_title TEXT,
  p_category TEXT DEFAULT 'Academic',
  p_awarded_by TEXT DEFAULT NULL,
  p_note TEXT DEFAULT NULL
)
RETURNS public.awards_history
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, pg_temp AS $$
DECLARE
  sub public.award_submissions;
  ev public.events;
  result public.awards_history;
BEGIN
  -- Parameters are p_-prefixed deliberately: `submission_id` and `award_title`
  -- are also column names here, and an unprefixed parameter would be resolved
  -- to the column, quietly turning the update into a no-op.
  IF NOT public.is_admin() THEN
    RAISE EXCEPTION 'Only an admin may declare an award' USING ERRCODE = '42501';
  END IF;

  SELECT * INTO sub FROM public.award_submissions WHERE id = p_submission_id;
  IF sub.id IS NULL THEN
    RAISE EXCEPTION 'Award submission not found' USING ERRCODE = 'P0002';
  END IF;

  SELECT * INTO ev FROM public.events WHERE id = sub.event_id;

  UPDATE public.award_submissions
     SET status = 'awarded',
         reviewer_note = COALESCE(p_note, reviewer_note),
         reviewed_by = auth.uid(),
         reviewed_at = timezone('utc'::text, now())
   WHERE id = p_submission_id;

  -- Idempotent: declaring the same winner twice corrects the record rather
  -- than adding a second copy to the child's profile.
  SELECT * INTO result
    FROM public.awards_history ah
   WHERE ah.submission_id = sub.id;

  IF result.id IS NULL THEN
    INSERT INTO public.awards_history (
      family_member_id, family_id, award_title, category, awarded_by,
      award_date, description, event_id, submission_id
    ) VALUES (
      sub.family_member_id,
      sub.family_id,
      p_title,
      p_category,
      COALESCE(p_awarded_by, 'Raghuvanshi Lohana Samaj, Ankleshwar'),
      COALESCE(ev.event_date::date, CURRENT_DATE),
      p_note,
      sub.event_id,
      sub.id
    )
    RETURNING * INTO result;
  ELSE
    UPDATE public.awards_history ah
       SET award_title = p_title,
           category = p_category,
           description = COALESCE(p_note, ah.description)
     WHERE ah.id = result.id
    RETURNING * INTO result;
  END IF;

  RETURN result;
END;
$$;

REVOKE ALL ON FUNCTION public.award_submission_winner(UUID, TEXT, TEXT, TEXT, TEXT) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.award_submission_winner(UUID, TEXT, TEXT, TEXT, TEXT) TO authenticated;
