import { createClient } from '@supabase/supabase-js';
import jalaramBapaLogo from '../assets/jalaram_bapa.png';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL || 'https://placeholder.supabase.co';
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY || 'placeholder-key';

export const isSupabaseConfigured = Boolean(
  import.meta.env.VITE_SUPABASE_URL && import.meta.env.VITE_SUPABASE_ANON_KEY
);

export const supabase = createClient(supabaseUrl, supabaseAnonKey);

export const COMMUNITY_NAME = "LOHANA SAMAJ ANKLESHWAR";

// Imported Vite bundled asset - 100% guaranteed to work on Vercel deployment & native mobile apps
export const JALARAM_BAPA_IMAGE_URL = jalaramBapaLogo;
export const DEFAULT_AVATAR_URL = '/images/default_avatar.svg';
export const DEFAULT_BANNER_URL = '/images/event_banner.svg';

export const DECLARATION_TEXT = `
CONFIDENTIALITY & DATA USE DECLARATION — LOHANA SAMAJ ANKLESHWAR

1. PURPOSE OF DATA COLLECTION
All personal information collected through this Platform is collected exclusively for the purpose of community welfare, event coordination, medical assistance, and member directory services within LOHANA SAMAJ ANKLESHWAR.

2. CONFIDENTIALITY OBLIGATION
All information submitted to this Platform is strictly confidential and shall be used only for legitimate community purposes under our executive board oversight. The information shall not be shared with, sold to, or disclosed to any third party.

3. MEMBER CONSENT
By accepting this declaration, I consent to the collection, processing, and storage of my personal and family information for community welfare services.
`.trim();

export const INITIAL_MOCK_DATA = {
  profile: {
    id: 'user-001',
    email: 'him.chemist@gmail.com',
    full_name: 'Himanshu Khandhedia',
    phone: '+91 98250 12345',
    role: 'super_admin',
    family_id: 'fam-101',
    avatar_url: JALARAM_BAPA_IMAGE_URL,
    registration_status: 'approved',
    is_approved: true,
    declaration_accepted_at: '2026-01-15T10:30:00Z',
  },
  family: {
    id: 'fam-101',
    family_name: 'Himanshu Khandhedia (Khandhedia Household)',
    address: 'Station Road, Ankleshwar, Gujarat',
    house_no: '101',
    area_zone: 'Central Zone',
    contact_phone: '+91 98250 12345',
    native_place: 'Ankleshwar, Gujarat',
    gotra: 'Kashyap',
  },
  familyMembers: [
    {
      id: 'mem-001',
      full_name: 'Himanshu Khandhedia',
      date_of_birth: '1976-05-12',
      age: 50,
      gender: 'Male',
      blood_group: 'B+',
      relation: 'Self (Head)',
      marital_status: 'married',
      occupation: 'Industrial Chemist & Business',
      workplace: 'GIDC Industrial Estate, Ankleshwar',
      education: 'Post Graduate (M.Com / M.Sc / M.Tech / MBA / M.A.)',
      achievements: 'Super Admin, Community Executive President',
      rewards: 'Lohana Ratna Award 2024',
      mobile_number: '+91 98250 12345',
      photo_url: DEFAULT_AVATAR_URL,
    },
    {
      id: 'mem-002',
      full_name: 'Bhavna Khandhedia',
      date_of_birth: '1980-09-18',
      age: 46,
      gender: 'Female',
      blood_group: 'O+',
      relation: 'Spouse',
      marital_status: 'married',
      occupation: 'Social Worker & Homemaker',
      workplace: 'Lohana Women Committee Ankleshwar',
      education: 'Graduate (B.Com / B.Sc / B.Tech / B.A. / BBA)',
      achievements: 'Women Cell Organizer',
      rewards: 'Community Service Excellence Medal',
      mobile_number: '+91 98250 54321',
      photo_url: DEFAULT_AVATAR_URL,
    },
    {
      id: 'mem-003',
      full_name: 'Harsh Khandhedia',
      date_of_birth: '2008-04-10',
      age: 18,
      gender: 'Male',
      blood_group: 'B+',
      relation: 'Son',
      marital_status: 'single',
      occupation: 'Student',
      workplace: 'Ankleshwar Higher Secondary School',
      education: 'Higher Secondary (Grade 11-12)',
      achievements: '97.2% in Grade 10 Board Exams, Science Quiz Winner',
      rewards: 'Merit Scholar Award 2025',
      photo_url: DEFAULT_AVATAR_URL,
    },
  ],
  awardsHistory: [
    {
      id: 'award-001',
      family_member_id: 'mem-001',
      family_id: 'fam-101',
      award_title: 'Lohana Ratna Award 2024',
      category: 'Service',
      awarded_by: 'LOHANA SAMAJ ANKLESHWAR Executive Board',
      award_date: '2024-12-25',
      description: 'Awarded for outstanding leadership and welfare contributions to Lohana Samaj Ankleshwar.',
    },
    {
      id: 'award-003',
      family_member_id: 'mem-003',
      family_id: 'fam-101',
      award_title: 'Merit Scholar Award 2025',
      category: 'Academic',
      awarded_by: 'Education Committee Ankleshwar',
      award_date: '2025-02-20',
      description: 'Secured 97.2% in CBSE Grade 10 Board Examinations.',
    },
  ],
  registrationRequests: [
    {
      id: 'reg-001',
      email: 'mehta.family@gmail.com',
      full_name: 'Vikram Mehta',
      phone: '+91 99670 44556',
      family_name: 'Vikram Mehta (Mehta Household)',
      address: '201, GIDC Colony, Ankleshwar',
      house_no: '201',
      area_zone: 'South Zone',
      status: 'pending',
      declaration_accepted: true,
      created_at: '2026-07-25T14:30:00Z',
    },
  ],
  broadcasts: [
    {
      id: 'broad-1',
      title: '🌟 LOHANA SAMAJ ANKLESHWAR — Annual Mahotsav 2026 Announced!',
      content: 'We are thrilled to announce our grand Annual Community Mahotsav & Cultural Gathering in Ankleshwar. Jai Jalaram!',
      category: 'announcement',
      image_url: DEFAULT_BANNER_URL,
      is_pinned: true,
      author_name: 'LOHANA SAMAJ ANKLESHWAR Executive Board',
      created_at: '2026-07-25T10:30:00Z',
    },
  ],
  events: [
    {
      id: 'evt-1',
      title: 'Grand Community Dinner & Jalaram Jayanti Celebration',
      description: 'Join us for a festive family gathering, Jalaram Bapa Mahaprasad, and cultural dinner program in Ankleshwar.',
      event_date: '2026-08-15T19:00:00Z',
      location: 'Jalaram Hall, Lohana Samaj Bhavan, Ankleshwar',
      form_type: 'attendance_checklist',
      form_config: {
        require_age_breakdown: true,
        require_gender: true,
        require_dietary: true,
        dietary_options: ['Pure Vegetarian', 'Jain Special', 'Diabetic Special'],
      },
      is_active: true,
      total_rsvps: 42,
      total_headcount: 168,
    },
    {
      id: 'evt-2',
      title: 'Merit Scholar & Student Awards 2026',
      description: 'Applications are now open for the Annual Academic Merit Awards by Lohana Samaj Ankleshwar.',
      event_date: '2026-08-28T16:00:00Z',
      location: 'Auditorium, Lohana Bhavan, Ankleshwar',
      form_type: 'student_awards',
      form_config: {
        categories: ['Grade 10 Board', 'Grade 12 Board', 'Undergraduate Degree', 'Postgraduate'],
      },
      is_active: true,
      total_rsvps: 18,
      total_headcount: 18,
    },
    {
      id: 'evt-3',
      title: '🗳️ Community Poll: Annual Picnic Resort Destination',
      description: 'Cast your vote for the preferred resort destination for our upcoming Annual Family Picnic weekend!',
      event_date: '2026-09-10T10:00:00Z',
      location: 'Online Voting Portal',
      form_type: 'opinion_poll_feedback',
      form_config: {
        poll_question: 'Which destination resort do you prefer for the 2026 Annual Family Picnic?',
        poll_options: [
          'Option A: Saputara Hill Station Resort',
          'Option B: Statue of Unity Tent City Tent Resort',
          'Option C: Silvassa Beach & Resort',
        ],
      },
      is_active: true,
      total_rsvps: 65,
      total_headcount: 65,
    },
  ],
  rsvps: [
    {
      id: 'rsvp-101',
      event_id: 'evt-1',
      family_id: 'fam-101',
      submitted_by: 'user-001',
      attending_count: 3,
      attendee_member_ids: ['mem-001', 'mem-002', 'mem-003'],
      response_data: { dietary_preference: 'Pure Vegetarian', comments: 'Looking forward to Jalaram Bapa Mahaprasad' },
      status: 'attending',
      created_at: '2026-07-26T11:00:00Z',
    },
  ],
  directory: [
    {
      id: 'dir-1',
      title: 'Lohana Samaj Ankleshwar Helpline',
      category: 'emergency',
      contact_number: '+91 98250 00911',
      description: '24/7 Medical & Community Support Desk Ankleshwar',
      is_emergency: true,
    },
    {
      id: 'dir-2',
      title: 'Lohana Bhavan Secretariat Office',
      category: 'committee',
      contact_number: '+91 2646 280055',
      link_url: 'https://github.com/Himansukhandhedia/LOHANA',
      description: 'Main Administrative Office, Ankleshwar (10 AM - 6 PM)',
      is_emergency: false,
    },
  ],
};
