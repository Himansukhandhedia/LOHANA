import { createClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL || 'https://placeholder.supabase.co';
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY || 'placeholder-key';

export const isSupabaseConfigured = Boolean(
  import.meta.env.VITE_SUPABASE_URL && import.meta.env.VITE_SUPABASE_ANON_KEY
);

export const supabase = createClient(supabaseUrl, supabaseAnonKey);

export const DECLARATION_TEXT = `
CONFIDENTIALITY & DATA USE DECLARATION

1. PURPOSE OF DATA COLLECTION
All personal information collected through this Platform is collected exclusively for the purpose of community management, welfare activities, event coordination, and member directory services within the Lohana Community.

2. CONFIDENTIALITY OBLIGATION
All information submitted to this Platform is strictly confidential and shall be used only for legitimate community purposes. The information shall not be shared with, sold to, or disclosed to any third party.

3. MEMBER CONSENT
By accepting this declaration, I consent to the collection, processing, and storage of my personal and family information as described above.
`.trim();

export const INITIAL_MOCK_DATA = {
  profile: {
    id: 'user-001',
    email: 'head@lohanacommunity.org',
    full_name: 'Rajesh Shah',
    phone: '+91 98200 12345',
    role: 'super_admin',
    family_id: 'fam-101',
    avatar_url: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80',
    registration_status: 'approved',
    is_approved: true,
    declaration_accepted_at: '2026-01-15T10:30:00Z',
  },
  family: {
    id: 'fam-101',
    family_name: 'Shah Household',
    address: '402, Royal Residency, MG Road',
    house_no: '402',
    area_zone: 'North Zone',
    contact_phone: '+91 98200 12345',
    native_place: 'Kutch, Gujarat',
    gotra: 'Kashyap',
  },
  familyMembers: [
    {
      id: 'mem-001',
      full_name: 'Rajesh Shah',
      date_of_birth: '1978-03-15',
      age: 48,
      gender: 'Male',
      blood_group: 'B+',
      relation: 'Self (Head)',
      marital_status: 'married',
      occupation: 'Chartered Accountant',
      workplace: 'Shah & Associates, Andheri West',
      education: 'Professional (CA / CS / ICWA / LL.B / MBBS / MD)',
      achievements: 'Community Treasurer 2024, Blood Donation Organizer',
      rewards: 'Distinguished Service Award 2023',
      mobile_number: '+91 98200 12345',
    },
    {
      id: 'mem-002',
      full_name: 'Sunita Shah',
      date_of_birth: '1981-08-22',
      age: 45,
      gender: 'Female',
      blood_group: 'O+',
      relation: 'Spouse',
      marital_status: 'married',
      occupation: 'Homemaker & Social Worker',
      workplace: 'Community Women\'s Association',
      education: 'Post Graduate (M.Com / M.Sc / M.Tech / MBA / M.A.)',
      achievements: 'Women Committee Head, Culinary Arts Winner',
      rewards: 'Community Excellence Medal',
      mobile_number: '+91 98200 54321',
    },
    {
      id: 'mem-003',
      full_name: 'Aarav Shah',
      date_of_birth: '2009-06-10',
      age: 17,
      gender: 'Male',
      blood_group: 'B+',
      relation: 'Son',
      marital_status: 'single',
      occupation: 'Student',
      workplace: 'Delhi Public School',
      education: 'Higher Secondary (Grade 11-12)',
      achievements: '96.4% in Grade 10 Board Exams, State Chess Finalist',
      rewards: 'Youth Academic Excellence Award 2025',
    },
    {
      id: 'mem-004',
      full_name: 'Ananya Shah',
      date_of_birth: '2014-11-28',
      age: 12,
      gender: 'Female',
      blood_group: 'O+',
      relation: 'Daughter',
      marital_status: 'single',
      occupation: 'Student',
      workplace: 'Delhi Public School',
      education: 'Secondary School (Grade 6-10)',
      achievements: 'Inter-school Classical Dance 1st Prize',
      rewards: 'Young Talent Recognition 2025',
    },
  ],
  awardsHistory: [
    {
      id: 'award-001',
      family_member_id: 'mem-001',
      family_id: 'fam-101',
      award_title: 'Distinguished Service Award',
      category: 'Service',
      awarded_by: 'Community Executive Board',
      award_date: '2023-12-15',
      description: 'Awarded for exemplary service as Community Treasurer.',
    },
    {
      id: 'award-003',
      family_member_id: 'mem-003',
      family_id: 'fam-101',
      award_title: 'Youth Academic Excellence Award',
      category: 'Academic',
      awarded_by: 'Education Committee',
      award_date: '2025-02-20',
      description: 'Secured 96.4% in CBSE Grade 10 Board Examinations.',
    },
  ],
  registrationRequests: [
    {
      id: 'reg-001',
      email: 'mehta.family@gmail.com',
      full_name: 'Vikram Mehta',
      phone: '+91 99670 44556',
      family_name: 'Vikram Mehta (Mehta Household)',
      address: '201, Sunrise Tower',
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
      title: '🌟 Annual Lohana Cultural Fest 2026 Announced!',
      content: 'We are thrilled to announce our grand Annual Cultural & Youth Festival taking place next month.',
      category: 'announcement',
      image_url: 'https://images.unsplash.com/photo-1511578314322-379afb476865?w=800&auto=format&fit=crop&q=80',
      is_pinned: true,
      author_name: 'Community Executive Board',
      created_at: '2026-07-25T10:30:00Z',
    },
  ],
  events: [
    {
      id: 'evt-1',
      title: 'Grand Community Dinner & Cultural Night',
      description: 'Join us for a festive family gathering and buffet dinner. Organizers require headcount, age breakdown, and dietary choices to arrange seating and catering.',
      event_date: '2026-08-15T19:00:00Z',
      location: 'Grand Ballroom, Community Heritage Center',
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
      description: 'Applications are now open for the Annual Academic Merit Awards.',
      event_date: '2026-08-28T16:00:00Z',
      location: 'Auditorium Hall B',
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
          'Option A: Lonavala Hill Resort & Waterpark (4.8★)',
          'Option B: Alibaug Beachfront Heritage Villa (4.7★)',
          'Option C: Mahabaleshwar Mountain Retreat (4.9★)',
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
      attending_count: 4,
      attendee_member_ids: ['mem-001', 'mem-002', 'mem-003', 'mem-004'],
      response_data: { dietary_preference: 'Pure Vegetarian', comments: 'Senior citizen wheelchair seating required' },
      status: 'attending',
      created_at: '2026-07-26T11:00:00Z',
    },
    {
      id: 'rsvp-102',
      event_id: 'evt-3',
      family_id: 'fam-101',
      submitted_by: 'user-001',
      attending_count: 1,
      attendee_member_ids: ['mem-001'],
      response_data: { selected_poll_option: 'Option A: Lonavala Hill Resort & Waterpark (4.8★)', comments: 'Great for kids waterpark activities!' },
      status: 'submitted',
      created_at: '2026-07-26T12:00:00Z',
    },
  ],
  directory: [
    {
      id: 'dir-1',
      title: 'Community Emergency Helpline',
      category: 'emergency',
      contact_number: '+91 98000 00911',
      description: '24/7 Emergency Support Desk',
      is_emergency: true,
    },
  ],
};
