-- ============================================================
-- 008 — Revoke anon grants on the tables added in 007
-- ============================================================
--
-- Supabase's default privileges grant `anon` access to every new table in
-- `public`. Row-level security still returns nothing to an anonymous caller,
-- so no data was exposed — but every other table in this schema explicitly
-- revokes `anon` as a second line of defence, and 007 did not.
--
-- Without this, an anonymous request reaches the row filter and is turned
-- away by RLS alone; with it, the request is refused at the grant level and
-- never reaches RLS at all. That matters the day someone adds a permissive
-- policy or briefly disables RLS to debug something.
--
-- Purely a permission tightening: no schema or data change.
-- ============================================================

BEGIN;

REVOKE ALL ON public.member_wishes   FROM anon, authenticated;
REVOKE ALL ON public.gallery_photos  FROM anon, authenticated;

-- Re-grant only what the app actually needs, to signed-in users only.
GRANT SELECT, INSERT, DELETE          ON public.member_wishes  TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE  ON public.gallery_photos TO authenticated;

COMMIT;
