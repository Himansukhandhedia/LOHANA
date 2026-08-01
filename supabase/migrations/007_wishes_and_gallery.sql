-- ============================================================
-- 007 — Best wishes + community photo gallery
-- ============================================================
--
-- Additive only: two new tables, one new storage bucket, and their policies.
-- Nothing existing is dropped or altered, so this is safe to run at any time.
-- ============================================================

BEGIN;

-- ------------------------------------------------------------
-- 1. Wishes
-- ------------------------------------------------------------
-- A wish is sent BY a signed-in profile TO a family_members row — children
-- and elders on the roster have no login of their own but are exactly the
-- people the samaj most wants to wish.
--
-- `occasion_year` makes the same birthday wishable again next year while the
-- unique constraint stops one person inflating this year's count by tapping
-- repeatedly. That is what makes "23 members wished you" mean 23 people.

CREATE TABLE IF NOT EXISTS public.member_wishes (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    member_id UUID NOT NULL REFERENCES public.family_members(id) ON DELETE CASCADE,
    from_user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    occasion TEXT NOT NULL CHECK (occasion IN ('birthday', 'anniversary')),
    occasion_year INT NOT NULL CHECK (occasion_year BETWEEN 2000 AND 2200),
    created_at TIMESTAMPTZ DEFAULT timezone('utc'::text, now()) NOT NULL,
    CONSTRAINT member_wishes_once_per_year
      UNIQUE (member_id, from_user_id, occasion, occasion_year)
);

CREATE INDEX IF NOT EXISTS idx_member_wishes_member
  ON public.member_wishes (member_id, occasion, occasion_year);
CREATE INDEX IF NOT EXISTS idx_member_wishes_from
  ON public.member_wishes (from_user_id);

ALTER TABLE public.member_wishes ENABLE ROW LEVEL SECURITY;

-- Any approved member may see who wished whom — the count and the names are
-- the whole point, and they are already community-visible information.
DROP POLICY IF EXISTS "member_wishes_select" ON public.member_wishes;
CREATE POLICY "member_wishes_select" ON public.member_wishes
  FOR SELECT TO authenticated USING (public.is_member());

-- You may only ever send a wish as yourself.
DROP POLICY IF EXISTS "member_wishes_insert_self" ON public.member_wishes;
CREATE POLICY "member_wishes_insert_self" ON public.member_wishes
  FOR INSERT TO authenticated
  WITH CHECK (public.is_member() AND from_user_id = auth.uid());

-- Take back your own wish; admins may remove any (moderation).
DROP POLICY IF EXISTS "member_wishes_delete_own" ON public.member_wishes;
CREATE POLICY "member_wishes_delete_own" ON public.member_wishes
  FOR DELETE TO authenticated
  USING (from_user_id = auth.uid() OR public.is_admin());

GRANT SELECT, INSERT, DELETE ON public.member_wishes TO authenticated;

-- ------------------------------------------------------------
-- 2. Photo gallery
-- ------------------------------------------------------------
-- Curated by admins and content managers only. Members read it.

CREATE TABLE IF NOT EXISTS public.gallery_photos (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    -- Either an uploaded object in the gallery bucket, or an external URL.
    photo_path TEXT,
    image_url TEXT,
    caption TEXT,
    sort_order INT DEFAULT 0 NOT NULL,
    created_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
    created_at TIMESTAMPTZ DEFAULT timezone('utc'::text, now()) NOT NULL,
    CONSTRAINT gallery_photos_needs_an_image
      CHECK (photo_path IS NOT NULL OR image_url IS NOT NULL)
);

CREATE INDEX IF NOT EXISTS idx_gallery_photos_order
  ON public.gallery_photos (sort_order, created_at DESC);

ALTER TABLE public.gallery_photos ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "gallery_select" ON public.gallery_photos;
CREATE POLICY "gallery_select" ON public.gallery_photos
  FOR SELECT TO authenticated USING (public.is_member());

DROP POLICY IF EXISTS "gallery_manage" ON public.gallery_photos;
CREATE POLICY "gallery_manage" ON public.gallery_photos
  FOR ALL TO authenticated
  USING (public.is_editor())
  WITH CHECK (public.is_editor());

GRANT SELECT, INSERT, UPDATE, DELETE ON public.gallery_photos TO authenticated;

-- ------------------------------------------------------------
-- 3. Gallery storage bucket
-- ------------------------------------------------------------
-- Private, like member-photos: the app hands out short-lived signed URLs
-- rather than exposing community photographs to the open internet.

INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'gallery', 'gallery', FALSE, 5242880,
  ARRAY['image/jpeg', 'image/png', 'image/webp', 'image/heic', 'image/heif']
)
ON CONFLICT (id) DO NOTHING;

DROP POLICY IF EXISTS "gallery_photos_read" ON storage.objects;
CREATE POLICY "gallery_photos_read" ON storage.objects
  FOR SELECT TO authenticated
  USING (bucket_id = 'gallery' AND public.is_member());

DROP POLICY IF EXISTS "gallery_photos_write" ON storage.objects;
CREATE POLICY "gallery_photos_write" ON storage.objects
  FOR INSERT TO authenticated
  WITH CHECK (bucket_id = 'gallery' AND public.is_editor());

DROP POLICY IF EXISTS "gallery_photos_delete" ON storage.objects;
CREATE POLICY "gallery_photos_delete" ON storage.objects
  FOR DELETE TO authenticated
  USING (bucket_id = 'gallery' AND public.is_editor());

COMMIT;
