-- ==========================================================
-- OPTIONAL STARTER CONTENT
--
-- Run AFTER schema.sql, from the Supabase SQL Editor, if you want the
-- directory and announcements to have something in them on day one.
-- Edit the phone numbers and text to match your samaj before running.
--
-- Safe to re-run: nothing is duplicated.
-- ==========================================================

INSERT INTO public.community_directory (title, category, contact_number, description, icon_name, is_emergency)
SELECT * FROM (VALUES
  ('Raghuvanshi Lohana Samaj Helpline', 'emergency', '+91 98250 00911',
   '24/7 Medical & Community Support Desk, Ankleshwar', 'Phone', TRUE),
  ('Samaj Bhavan Secretariat Office', 'committee', '+91 2646 280055',
   'Main Administrative Office, Ankleshwar (10 AM – 6 PM)', 'Building', FALSE),
  ('Blood Donation Coordinator', 'emergency', '+91 98250 00912',
   'Emergency blood group matching within the samaj', 'Droplets', TRUE)
) AS v(title, category, contact_number, description, icon_name, is_emergency)
WHERE NOT EXISTS (SELECT 1 FROM public.community_directory);

INSERT INTO public.broadcasts (title, content, category, is_pinned, author_name)
SELECT
  'Welcome to the RAGHUVANSHI LOHANA SAMAJ, ANKLESHWAR portal',
  'Jai Jalaram! Registered households can now update their family details, RSVP to community events, and access the samaj directory from this portal. Please keep your household information up to date.',
  'announcement'::news_category,
  TRUE,
  'RAGHUVANSHI LOHANA SAMAJ, ANKLESHWAR Executive Board'
WHERE NOT EXISTS (SELECT 1 FROM public.broadcasts);
