-- ============================================================
-- 013 — Award submissions, announcement scheduling, member lifecycle
-- ============================================================
-- Four things, all additive:
--
--   1. Members can be retired without being erased. Deleting someone removes
--      them from the awards, celebrations and emergency records they belong
--      to; a family that has lost a grandparent should not have to choose
--      between an inaccurate roster and losing that history.
--
--   2. Announcements gain a schedule and an archive. Most carry no link, so
--      the URL is optional; what they actually need is "show this from here
--      until there" and somewhere for it to go afterwards.
--
--   3. Award announcements gain real submissions: a marksheet, a declaration
--      the family is answerable for, and the marks recorded as data rather
--      than as one free-text box — so the committee can rank, filter and
--      export instead of reading a hundred sentences.
--
--   4. A decided award links back to the announcement that produced it and
--      forward to the winner's profile.
--
-- Safe to run on a live database, and safe to run twice.

-- ----------------------------------------------------------
-- 1. Member lifecycle
-- ----------------------------------------------------------
ALTER TABLE public.family_members
  ADD COLUMN IF NOT EXISTS is_active BOOLEAN NOT NULL DEFAULT TRUE;

ALTER TABLE public.family_members
  ADD COLUMN IF NOT EXISTS inactive_reason TEXT;

ALTER TABLE public.family_members
  ADD COLUMN IF NOT EXISTS inactive_at TIMESTAMPTZ;

COMMENT ON COLUMN public.family_members.is_active IS
  'FALSE retires a member from the directory, celebrations and headcounts '
  'while preserving their awards and household history.';

CREATE INDEX IF NOT EXISTS idx_family_members_active
  ON public.family_members (family_id) WHERE is_active;

-- ----------------------------------------------------------
-- 2. Announcement scheduling, archiving and banners
-- ----------------------------------------------------------
ALTER TABLE public.broadcasts
  ADD COLUMN IF NOT EXISTS link_url TEXT;

-- When it should start showing. NULL means "already showing".
ALTER TABLE public.broadcasts
  ADD COLUMN IF NOT EXISTS publish_at TIMESTAMPTZ;

-- When it should stop. NULL means "until archived by hand".
ALTER TABLE public.broadcasts
  ADD COLUMN IF NOT EXISTS display_until TIMESTAMPTZ;

ALTER TABLE public.broadcasts
  ADD COLUMN IF NOT EXISTS archived_at TIMESTAMPTZ;

-- Chooses the artwork. Every announcement carrying the same banner makes the
-- feed unreadable at a glance; this lets a condolence look nothing like a
-- prize-giving without anyone having to upload an image.
ALTER TABLE public.broadcasts
  ADD COLUMN IF NOT EXISTS banner_variant TEXT;

CREATE INDEX IF NOT EXISTS idx_broadcasts_live
  ON public.broadcasts (created_at DESC) WHERE archived_at IS NULL;

-- ----------------------------------------------------------
-- 3. Event lifecycle
-- ----------------------------------------------------------
ALTER TABLE public.events
  ADD COLUMN IF NOT EXISTS archived_at TIMESTAMPTZ;

-- The window in which families may submit. Separate from event_date: entries
-- for a prize-giving close well before the ceremony itself.
ALTER TABLE public.events
  ADD COLUMN IF NOT EXISTS submission_opens_at TIMESTAMPTZ;

ALTER TABLE public.events
  ADD COLUMN IF NOT EXISTS submission_closes_at TIMESTAMPTZ;

CREATE INDEX IF NOT EXISTS idx_events_live
  ON public.events (event_date DESC) WHERE archived_at IS NULL;

-- ----------------------------------------------------------
-- 4. Award submissions
-- ----------------------------------------------------------
DO $$ BEGIN
  CREATE TYPE award_submission_status AS ENUM
    ('submitted', 'shortlisted', 'awarded', 'declined');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE award_measurement AS ENUM ('percentage', 'cgpa', 'grade');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

CREATE TABLE IF NOT EXISTS public.award_submissions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    event_id UUID NOT NULL REFERENCES public.events(id) ON DELETE CASCADE,
    family_id UUID NOT NULL REFERENCES public.families(id) ON DELETE CASCADE,
    family_member_id UUID NOT NULL REFERENCES public.family_members(id) ON DELETE CASCADE,
    submitted_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,

    -- The structured template. Recorded as numbers so the committee can sort
    -- and filter; a free-text "got 92%" cannot be ranked.
    standard TEXT,
    board TEXT,
    exam_name TEXT,
    exam_year INT CHECK (exam_year IS NULL OR exam_year BETWEEN 1950 AND 2200),
    measurement award_measurement NOT NULL DEFAULT 'percentage',
    marks_obtained NUMERIC(8,2) CHECK (marks_obtained IS NULL OR marks_obtained >= 0),
    marks_total NUMERIC(8,2) CHECK (marks_total IS NULL OR marks_total > 0),
    cgpa NUMERIC(5,2) CHECK (cgpa IS NULL OR cgpa >= 0),
    cgpa_scale NUMERIC(5,2) CHECK (cgpa_scale IS NULL OR cgpa_scale > 0),
    grade TEXT,

    -- Derived once, in the database, so every ranking and export agrees.
    percentage NUMERIC(6,2) GENERATED ALWAYS AS (
      CASE
        WHEN marks_total IS NOT NULL AND marks_total > 0 AND marks_obtained IS NOT NULL
          THEN round((marks_obtained / marks_total) * 100, 2)
        WHEN cgpa_scale IS NOT NULL AND cgpa_scale > 0 AND cgpa IS NOT NULL
          THEN round((cgpa / cgpa_scale) * 100, 2)
        ELSE NULL
      END
    ) STORED,

    -- The marksheet, in the private award-documents bucket.
    document_path TEXT,

    -- The declaration is stored as accepted, not merely as a tick. If a claim
    -- is ever disputed, what matters is the exact wording the family agreed
    -- to on the day — which changes as the text is revised.
    declaration_accepted BOOLEAN NOT NULL DEFAULT FALSE,
    declaration_text TEXT,
    declaration_accepted_at TIMESTAMPTZ,
    declared_by_name TEXT,

    status award_submission_status NOT NULL DEFAULT 'submitted',
    reviewer_note TEXT,
    reviewed_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
    reviewed_at TIMESTAMPTZ,

    created_at TIMESTAMPTZ DEFAULT timezone('utc'::text, now()) NOT NULL,
    updated_at TIMESTAMPTZ DEFAULT timezone('utc'::text, now()) NOT NULL,

    -- One entry per child per announcement. A family with three children
    -- enters three times; nobody enters the same child twice.
    UNIQUE (event_id, family_member_id)
);

CREATE INDEX IF NOT EXISTS idx_award_submissions_event
  ON public.award_submissions (event_id, status);
CREATE INDEX IF NOT EXISTS idx_award_submissions_family
  ON public.award_submissions (family_id);
CREATE INDEX IF NOT EXISTS idx_award_submissions_rank
  ON public.award_submissions (event_id, percentage DESC NULLS LAST);

DROP TRIGGER IF EXISTS award_submissions_touch_updated_at ON public.award_submissions;
CREATE TRIGGER award_submissions_touch_updated_at
  BEFORE UPDATE ON public.award_submissions
  FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();

-- ----------------------------------------------------------
-- 5. A decided award knows where it came from
-- ----------------------------------------------------------
ALTER TABLE public.awards_history
  ADD COLUMN IF NOT EXISTS event_id UUID REFERENCES public.events(id) ON DELETE SET NULL;

ALTER TABLE public.awards_history
  ADD COLUMN IF NOT EXISTS submission_id UUID
    REFERENCES public.award_submissions(id) ON DELETE SET NULL;

CREATE INDEX IF NOT EXISTS idx_awards_history_event
  ON public.awards_history (event_id);

-- ----------------------------------------------------------
-- 6. Grants and row-level security
-- ----------------------------------------------------------
ALTER TABLE public.award_submissions ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON public.award_submissions FROM anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.award_submissions TO authenticated;

-- Everyone approved can see entries: this is a community prize, and the
-- shortlist being visible is the point. The marksheet itself is not public —
-- that stays in a private bucket behind a signed link.
DROP POLICY IF EXISTS "award_submissions_select" ON public.award_submissions;
CREATE POLICY "award_submissions_select" ON public.award_submissions
  FOR SELECT TO authenticated
  USING (public.is_member());

-- A household enters its own children, and only while the window is open.
DROP POLICY IF EXISTS "award_submissions_insert_own" ON public.award_submissions;
CREATE POLICY "award_submissions_insert_own" ON public.award_submissions
  FOR INSERT TO authenticated
  WITH CHECK (
    public.is_member()
    AND family_id = public.my_family_id()
    AND EXISTS (
      SELECT 1 FROM public.events e
       WHERE e.id = event_id
         AND e.is_active
         AND e.archived_at IS NULL
         AND (e.submission_opens_at IS NULL OR e.submission_opens_at <= now())
         AND (e.submission_closes_at IS NULL OR e.submission_closes_at >= now())
    )
  );

-- A family may correct its own entry until the committee has ruled on it.
DROP POLICY IF EXISTS "award_submissions_update_own" ON public.award_submissions;
CREATE POLICY "award_submissions_update_own" ON public.award_submissions
  FOR UPDATE TO authenticated
  USING (
    public.is_member()
    AND family_id = public.my_family_id()
    AND status = 'submitted'
  )
  WITH CHECK (family_id = public.my_family_id());

DROP POLICY IF EXISTS "award_submissions_delete_own" ON public.award_submissions;
CREATE POLICY "award_submissions_delete_own" ON public.award_submissions
  FOR DELETE TO authenticated
  USING (
    public.is_member()
    AND family_id = public.my_family_id()
    AND status = 'submitted'
  );

-- The committee rules on entries and may withdraw one at any stage.
DROP POLICY IF EXISTS "award_submissions_admin_all" ON public.award_submissions;
CREATE POLICY "award_submissions_admin_all" ON public.award_submissions
  FOR ALL TO authenticated
  USING (public.is_editor())
  WITH CHECK (public.is_editor());

-- ----------------------------------------------------------
-- 7. Marksheet storage
-- ----------------------------------------------------------
-- Private. A child's marksheet carries their name, school and roll number;
-- it is shown through short-lived signed links, never a public URL.
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'award-documents', 'award-documents', FALSE, 10485760,
  ARRAY['image/jpeg', 'image/png', 'image/webp', 'image/heic', 'application/pdf']
)
ON CONFLICT (id) DO UPDATE
  SET public = FALSE,
      file_size_limit = 10485760,
      allowed_mime_types = ARRAY['image/jpeg', 'image/png', 'image/webp', 'image/heic', 'application/pdf'];

-- Objects live at <family_id>/<file>, which is what these policies key on.
DROP POLICY IF EXISTS "award_docs_read" ON storage.objects;
CREATE POLICY "award_docs_read" ON storage.objects
  FOR SELECT TO authenticated
  USING (
    bucket_id = 'award-documents'
    AND (
      public.is_editor()
      OR (storage.foldername(name))[1] = public.my_family_id()::text
    )
  );

DROP POLICY IF EXISTS "award_docs_write_own" ON storage.objects;
CREATE POLICY "award_docs_write_own" ON storage.objects
  FOR INSERT TO authenticated
  WITH CHECK (
    bucket_id = 'award-documents'
    AND public.is_member()
    AND (storage.foldername(name))[1] = public.my_family_id()::text
  );

DROP POLICY IF EXISTS "award_docs_update_own" ON storage.objects;
CREATE POLICY "award_docs_update_own" ON storage.objects
  FOR UPDATE TO authenticated
  USING (
    bucket_id = 'award-documents'
    AND public.is_member()
    AND (storage.foldername(name))[1] = public.my_family_id()::text
  );

DROP POLICY IF EXISTS "award_docs_delete_own" ON storage.objects;
CREATE POLICY "award_docs_delete_own" ON storage.objects
  FOR DELETE TO authenticated
  USING (
    bucket_id = 'award-documents'
    AND (
      public.is_editor()
      OR (storage.foldername(name))[1] = public.my_family_id()::text
    )
  );

-- ----------------------------------------------------------
-- 8. Declaring a winner
-- ----------------------------------------------------------
-- One call marks the entry awarded and writes the prize onto the child's
-- profile, so the two can never disagree. Re-running it updates the existing
-- award rather than adding a second copy.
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
  IF NOT public.is_editor() THEN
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
