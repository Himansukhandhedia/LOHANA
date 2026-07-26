-- ==========================================================
-- CLOSED COMMUNITY MANAGEMENT PLATFORM - SUPABASE DATABASE SCHEMA
-- Phase 2: Registration, Enhanced Profiles, Awards History
-- ==========================================================

-- 1. ENUMS
CREATE TYPE user_role AS ENUM ('super_admin', 'admin', 'content_manager', 'user');
CREATE TYPE news_category AS ENUM ('announcement', 'good_news', 'achievement', 'condolence');
CREATE TYPE rsvp_form_type AS ENUM ('attendance_checklist', 'student_awards', 'custom_rsvp');
CREATE TYPE registration_status AS ENUM ('pending', 'approved', 'rejected');
CREATE TYPE marital_status AS ENUM ('single', 'married', 'divorced', 'widowed');

-- 2. FAMILIES TABLE
CREATE TABLE IF NOT EXISTS public.families (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    family_name TEXT NOT NULL,
    address TEXT,
    house_no TEXT,
    area_zone TEXT,
    contact_phone TEXT,
    native_place TEXT,
    gotra TEXT,
    created_at TIMESTAMPTZ DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- 3. PROFILES TABLE (Extends Supabase Auth users)
CREATE TABLE IF NOT EXISTS public.profiles (
    id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
    email TEXT UNIQUE NOT NULL,
    full_name TEXT NOT NULL,
    phone TEXT,
    role user_role DEFAULT 'user'::user_role NOT NULL,
    family_id UUID REFERENCES public.families(id) ON DELETE SET NULL,
    avatar_url TEXT,
    registration_status registration_status DEFAULT 'pending'::registration_status NOT NULL,
    is_approved BOOLEAN DEFAULT FALSE,
    declaration_accepted_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ DEFAULT timezone('utc'::text, now()) NOT NULL,
    updated_at TIMESTAMPTZ DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- Foreign key link back for Family Head
ALTER TABLE public.families 
ADD COLUMN IF NOT EXISTS head_user_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL;

-- 4. REGISTRATION REQUESTS TABLE (Admin Approval Queue)
CREATE TABLE IF NOT EXISTS public.registration_requests (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    email TEXT NOT NULL,
    full_name TEXT NOT NULL,
    phone TEXT NOT NULL,
    family_name TEXT NOT NULL,
    address TEXT,
    house_no TEXT,
    area_zone TEXT,
    status registration_status DEFAULT 'pending'::registration_status NOT NULL,
    declaration_accepted BOOLEAN DEFAULT FALSE NOT NULL,
    declaration_accepted_at TIMESTAMPTZ,
    reviewed_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
    reviewed_at TIMESTAMPTZ,
    rejection_reason TEXT,
    created_at TIMESTAMPTZ DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- 5. FAMILY MEMBERS TABLE (Enhanced with occupation, marital status, DOB, blood group etc.)
CREATE TABLE IF NOT EXISTS public.family_members (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    family_id UUID NOT NULL REFERENCES public.families(id) ON DELETE CASCADE,
    full_name TEXT NOT NULL,
    date_of_birth DATE,
    age INT CHECK (age >= 0),
    gender TEXT CHECK (gender IN ('Male', 'Female', 'Other')),
    blood_group TEXT CHECK (blood_group IN ('A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-', NULL)),
    relation TEXT NOT NULL, -- e.g., 'Spouse', 'Son', 'Daughter', 'Parent', 'Self'
    marital_status marital_status DEFAULT 'single'::marital_status,
    occupation TEXT,
    workplace TEXT,
    annual_income_bracket TEXT, -- e.g., 'Below 5L', '5L-10L', '10L-25L', '25L+'
    education TEXT,
    achievements TEXT,
    rewards TEXT,
    mobile_number TEXT,
    photo_url TEXT,
    created_at TIMESTAMPTZ DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- 6. AWARDS HISTORY TABLE (Dedicated ledger per member)
CREATE TABLE IF NOT EXISTS public.awards_history (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    family_member_id UUID NOT NULL REFERENCES public.family_members(id) ON DELETE CASCADE,
    family_id UUID NOT NULL REFERENCES public.families(id) ON DELETE CASCADE,
    award_title TEXT NOT NULL,
    category TEXT NOT NULL CHECK (category IN ('Academic', 'Sports', 'Cultural', 'Service', 'Professional', 'Other')),
    awarded_by TEXT NOT NULL, -- e.g., 'Community Executive Board'
    award_date DATE,
    description TEXT,
    certificate_url TEXT,
    created_at TIMESTAMPTZ DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- 7. BROADCASTS (News & Gallery)
CREATE TABLE IF NOT EXISTS public.broadcasts (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    title TEXT NOT NULL,
    content TEXT NOT NULL,
    category news_category DEFAULT 'announcement'::news_category NOT NULL,
    image_url TEXT,
    is_pinned BOOLEAN DEFAULT FALSE,
    author_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
    created_at TIMESTAMPTZ DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- 8. EVENTS TABLE
CREATE TABLE IF NOT EXISTS public.events (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    title TEXT NOT NULL,
    description TEXT NOT NULL,
    event_date TIMESTAMPTZ NOT NULL,
    location TEXT NOT NULL,
    form_type rsvp_form_type DEFAULT 'attendance_checklist'::rsvp_form_type NOT NULL,
    form_config JSONB DEFAULT '{}'::jsonb,
    is_active BOOLEAN DEFAULT TRUE,
    created_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
    created_at TIMESTAMPTZ DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- 9. RSVPS TABLE (Structured Responses)
CREATE TABLE IF NOT EXISTS public.rsvps (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    event_id UUID NOT NULL REFERENCES public.events(id) ON DELETE CASCADE,
    family_id UUID NOT NULL REFERENCES public.families(id) ON DELETE CASCADE,
    submitted_by UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    attending_count INT DEFAULT 1,
    attendee_member_ids JSONB DEFAULT '[]'::jsonb,
    response_data JSONB DEFAULT '{}'::jsonb,
    status TEXT DEFAULT 'attending' NOT NULL,
    created_at TIMESTAMPTZ DEFAULT timezone('utc'::text, now()) NOT NULL,
    UNIQUE(event_id, family_id)
);

-- 10. COMMUNITY DIRECTORY TABLE
CREATE TABLE IF NOT EXISTS public.community_directory (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    title TEXT NOT NULL,
    category TEXT NOT NULL,
    contact_number TEXT,
    link_url TEXT,
    description TEXT,
    icon_name TEXT DEFAULT 'Phone',
    is_emergency BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMPTZ DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- ==========================================================
-- ROW LEVEL SECURITY (RLS) POLICIES
-- ==========================================================

ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.families ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.family_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.awards_history ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.broadcasts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.events ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.rsvps ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.community_directory ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.registration_requests ENABLE ROW LEVEL SECURITY;

-- PROFILES POLICIES
CREATE POLICY "Public profiles are viewable by authenticated users" 
ON public.profiles FOR SELECT TO authenticated USING (true);

CREATE POLICY "Users can update their own profile" 
ON public.profiles FOR UPDATE TO authenticated USING (auth.uid() = id);

-- FAMILIES POLICIES
CREATE POLICY "Families are viewable by authenticated users" 
ON public.families FOR SELECT TO authenticated USING (true);

CREATE POLICY "Family Head can update family details" 
ON public.families FOR UPDATE TO authenticated USING (head_user_id = auth.uid());

CREATE POLICY "Admins can insert or manage families" 
ON public.families FOR ALL TO authenticated 
USING (
  EXISTS (
    SELECT 1 FROM public.profiles 
    WHERE profiles.id = auth.uid() 
    AND profiles.role IN ('super_admin', 'admin')
  )
);

-- FAMILY MEMBERS POLICIES
CREATE POLICY "Family members viewable by authenticated users" 
ON public.family_members FOR SELECT TO authenticated USING (true);

CREATE POLICY "Users can manage members of their own family" 
ON public.family_members FOR ALL TO authenticated 
USING (
  EXISTS (
    SELECT 1 FROM public.families 
    WHERE families.id = family_members.family_id 
    AND families.head_user_id = auth.uid()
  )
);

-- AWARDS HISTORY POLICIES
CREATE POLICY "Awards viewable by authenticated users" 
ON public.awards_history FOR SELECT TO authenticated USING (true);

CREATE POLICY "Family head can manage their family awards" 
ON public.awards_history FOR ALL TO authenticated 
USING (
  EXISTS (
    SELECT 1 FROM public.families 
    WHERE families.id = awards_history.family_id 
    AND families.head_user_id = auth.uid()
  )
);

CREATE POLICY "Admins can manage all awards" 
ON public.awards_history FOR ALL TO authenticated 
USING (
  EXISTS (
    SELECT 1 FROM public.profiles 
    WHERE profiles.id = auth.uid() 
    AND profiles.role IN ('super_admin', 'admin')
  )
);

-- REGISTRATION REQUESTS POLICIES
CREATE POLICY "Anyone can insert registration requests" 
ON public.registration_requests FOR INSERT TO anon, authenticated WITH CHECK (true);

CREATE POLICY "Admins can view and manage registration requests" 
ON public.registration_requests FOR ALL TO authenticated 
USING (
  EXISTS (
    SELECT 1 FROM public.profiles 
    WHERE profiles.id = auth.uid() 
    AND profiles.role IN ('super_admin', 'admin')
  )
);

-- BROADCASTS POLICIES
CREATE POLICY "Broadcasts viewable by authenticated users" 
ON public.broadcasts FOR SELECT TO authenticated USING (true);

CREATE POLICY "Admins & Content Managers can insert/update broadcasts" 
ON public.broadcasts FOR ALL TO authenticated 
USING (
  EXISTS (
    SELECT 1 FROM public.profiles 
    WHERE profiles.id = auth.uid() 
    AND profiles.role IN ('super_admin', 'admin', 'content_manager')
  )
);

-- EVENTS POLICIES
CREATE POLICY "Events viewable by authenticated users" 
ON public.events FOR SELECT TO authenticated USING (true);

CREATE POLICY "Admins can manage events" 
ON public.events FOR ALL TO authenticated 
USING (
  EXISTS (
    SELECT 1 FROM public.profiles 
    WHERE profiles.id = auth.uid() 
    AND profiles.role IN ('super_admin', 'admin')
  )
);

-- RSVPS POLICIES
CREATE POLICY "Users can view RSVPs for their family or Admins view all" 
ON public.rsvps FOR SELECT TO authenticated 
USING (
  EXISTS (
    SELECT 1 FROM public.families 
    WHERE families.id = rsvps.family_id 
    AND families.head_user_id = auth.uid()
  ) OR EXISTS (
    SELECT 1 FROM public.profiles 
    WHERE profiles.id = auth.uid() 
    AND profiles.role IN ('super_admin', 'admin')
  )
);

CREATE POLICY "Family Heads can insert/update RSVPs for their family" 
ON public.rsvps FOR ALL TO authenticated 
USING (
  EXISTS (
    SELECT 1 FROM public.families 
    WHERE families.id = rsvps.family_id 
    AND families.head_user_id = auth.uid()
  )
);

-- COMMUNITY DIRECTORY POLICIES
CREATE POLICY "Community directory viewable by all authenticated users" 
ON public.community_directory FOR SELECT TO authenticated USING (true);

CREATE POLICY "Admins & Content Managers can edit directory" 
ON public.community_directory FOR ALL TO authenticated 
USING (
  EXISTS (
    SELECT 1 FROM public.profiles 
    WHERE profiles.id = auth.uid() 
    AND profiles.role IN ('super_admin', 'admin', 'content_manager')
  )
);

-- ==========================================================
-- INDEXES FOR PERFORMANCE
-- ==========================================================
CREATE INDEX IF NOT EXISTS idx_family_members_family_id ON public.family_members(family_id);
CREATE INDEX IF NOT EXISTS idx_awards_member_id ON public.awards_history(family_member_id);
CREATE INDEX IF NOT EXISTS idx_awards_family_id ON public.awards_history(family_id);
CREATE INDEX IF NOT EXISTS idx_rsvps_event_id ON public.rsvps(event_id);
CREATE INDEX IF NOT EXISTS idx_rsvps_family_id ON public.rsvps(family_id);
CREATE INDEX IF NOT EXISTS idx_broadcasts_created_at ON public.broadcasts(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_events_date ON public.events(event_date DESC);
CREATE INDEX IF NOT EXISTS idx_reg_requests_status ON public.registration_requests(status);
CREATE INDEX IF NOT EXISTS idx_profiles_reg_status ON public.profiles(registration_status);
