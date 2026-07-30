-- ==========================================================
-- MIGRATION 004 — Rename to Raghuvanshi Lohana Samaj, Ankleshwar
--
-- Only touches rows created by the original seed.sql. If you never ran
-- the seed, or already edited these entries by hand, this updates
-- nothing — it matches on the exact old text.
--
-- Safe to re-run.
-- ==========================================================

UPDATE public.community_directory
   SET title = 'Raghuvanshi Lohana Samaj Helpline'
 WHERE title = 'Lohana Samaj Ankleshwar Helpline';

UPDATE public.community_directory
   SET title = 'Samaj Bhavan Secretariat Office'
 WHERE title = 'Lohana Bhavan Secretariat Office';

UPDATE public.broadcasts
   SET title = 'Welcome to the RAGHUVANSHI LOHANA SAMAJ, ANKLESHWAR portal'
 WHERE title = 'Welcome to the LOHANA SAMAJ ANKLESHWAR portal';

UPDATE public.broadcasts
   SET author_name = 'RAGHUVANSHI LOHANA SAMAJ, ANKLESHWAR Executive Board'
 WHERE author_name = 'LOHANA SAMAJ ANKLESHWAR Executive Board';
