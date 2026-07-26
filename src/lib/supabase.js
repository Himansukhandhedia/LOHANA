import { createClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL || 'https://placeholder.supabase.co';
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY || 'placeholder-key';

export const isSupabaseConfigured = Boolean(
  import.meta.env.VITE_SUPABASE_URL && import.meta.env.VITE_SUPABASE_ANON_KEY
);

export const supabase = createClient(supabaseUrl, supabaseAnonKey);

// ============================================================
// LEGAL DECLARATION TEXT
// ============================================================
export const DECLARATION_TEXT = `
CONFIDENTIALITY & DATA USE DECLARATION

This declaration is made pursuant to the data protection and privacy obligations of the Lohana Community Management Platform ("the Platform").

1. PURPOSE OF DATA COLLECTION
All personal information collected through this Platform — including but not limited to names, contact details, family composition, occupation, education, marital status, blood group, date of birth, photographs, and achievements — is collected exclusively for the purpose of community management, welfare activities, event coordination, and member directory services within the Lohana Community.

2. CONFIDENTIALITY OBLIGATION
I understand and acknowledge that:
(a) All information submitted to this Platform is strictly confidential and shall be used only for legitimate community purposes.
(b) The information shall not be shared with, sold to, or disclosed to any third party, commercial entity, or external organization without my explicit written consent.
(c) Community administrators who access this data are bound by the same confidentiality obligations.

3. DATA PROTECTION
The Platform administrators undertake to:
(a) Store all personal data securely using industry-standard encryption and access controls.
(b) Restrict access to personal data to authorized community administrators only.
(c) Not use personal data for any commercial, marketing, or non-community purpose.
(d) Delete or anonymize personal data upon request of the member, subject to any mandatory retention requirements.

4. MEMBER CONSENT
By accepting this declaration, I hereby:
(a) Consent to the collection, processing, and storage of my personal and family information as described above.
(b) Confirm that all information provided by me is true, accurate, and complete to the best of my knowledge.
(c) Agree to update my information promptly should any changes occur.
(d) Understand that I may withdraw my consent at any time by contacting the community administration, which may result in restricted access to Platform services.

5. NON-COMMERCIAL USE
I acknowledge that this Platform and its data are exclusively for community welfare and management purposes. The data shall not be used for any political, commercial, discriminatory, or unlawful purpose.

6. LIABILITY
The community administration shall not be liable for any inadvertent disclosure of information resulting from unauthorized access or cyber-attacks, provided reasonable security measures were in place. Members are encouraged to report any suspected data breaches immediately.

7. GOVERNING LAW
This declaration shall be governed by the applicable data protection laws and regulations of India, including the Digital Personal Data Protection Act, 2023, and any amendments thereof.

By clicking "I Accept & Agree", I confirm that I have read, understood, and agree to all the terms stated in this declaration.
`.trim();

// ============================================================
// INITIAL MOCK DATA — Enhanced with all Phase 2 fields
// ============================================================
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
      annual_income_bracket: '25L+',
      education: 'B.Com, FCA (Fellow Chartered Accountant)',
      achievements: 'Community Treasurer 2024, Blood Donation Organizer',
      rewards: 'Distinguished Service Award 2023',
      mobile_number: '+91 98200 12345',
      photo_url: '',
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
      annual_income_bracket: '',
      education: 'M.A. Literature, B.Ed.',
      achievements: 'Women Committee Head, Culinary Arts Winner',
      rewards: 'Community Excellence Medal',
      mobile_number: '+91 98200 54321',
      photo_url: '',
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
      annual_income_bracket: '',
      education: 'Grade 12 (Science — PCM)',
      achievements: '96.4% in Grade 10 Board Exams, State Chess Finalist',
      rewards: 'Youth Academic Excellence Award 2025',
      mobile_number: '',
      photo_url: '',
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
      annual_income_bracket: '',
      education: 'Grade 7',
      achievements: 'Inter-school Classical Dance 1st Prize',
      rewards: 'Young Talent Recognition 2025',
      mobile_number: '',
      photo_url: '',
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
      description: 'Awarded for exemplary service as Community Treasurer and organizing the annual blood donation drive that collected 450+ units.',
      certificate_url: '',
    },
    {
      id: 'award-002',
      family_member_id: 'mem-002',
      family_id: 'fam-101',
      award_title: 'Community Excellence Medal',
      category: 'Service',
      awarded_by: 'Women\'s Committee',
      award_date: '2024-03-08',
      description: 'Recognized for leading the women\'s health awareness campaign and organizing cultural workshops for over 200 participants.',
      certificate_url: '',
    },
    {
      id: 'award-003',
      family_member_id: 'mem-003',
      family_id: 'fam-101',
      award_title: 'Youth Academic Excellence Award',
      category: 'Academic',
      awarded_by: 'Education & Scholarship Committee',
      award_date: '2025-02-20',
      description: 'Secured 96.4% in CBSE Grade 10 Board Examinations — ranked highest among community students.',
      certificate_url: '',
    },
    {
      id: 'award-004',
      family_member_id: 'mem-003',
      family_id: 'fam-101',
      award_title: 'State Chess Championship — 1st Place',
      category: 'Sports',
      awarded_by: 'Maharashtra State Chess Association',
      award_date: '2025-08-10',
      description: 'Won the Under-19 State Championship, representing the community at the national level.',
      certificate_url: '',
    },
    {
      id: 'award-005',
      family_member_id: 'mem-004',
      family_id: 'fam-101',
      award_title: 'Young Talent Recognition — Classical Dance',
      category: 'Cultural',
      awarded_by: 'Youth & Cultural Committee',
      award_date: '2025-01-26',
      description: 'Won 1st prize in the inter-school Bharatanatyam competition during the Republic Day celebrations.',
      certificate_url: '',
    },
  ],
  registrationRequests: [
    {
      id: 'reg-001',
      email: 'mehta.family@gmail.com',
      full_name: 'Vikram Mehta',
      phone: '+91 99670 44556',
      family_name: 'Mehta Household',
      address: '201, Sunrise Tower, Marine Drive',
      house_no: '201',
      area_zone: 'South Zone',
      status: 'pending',
      declaration_accepted: true,
      declaration_accepted_at: '2026-07-25T14:30:00Z',
      reviewed_by: null,
      reviewed_at: null,
      rejection_reason: null,
      created_at: '2026-07-25T14:30:00Z',
    },
    {
      id: 'reg-002',
      email: 'joshi.patel@yahoo.com',
      full_name: 'Suresh Patel',
      phone: '+91 98765 43210',
      family_name: 'Patel Household',
      address: '305, Green Valley, SG Highway',
      house_no: '305',
      area_zone: 'East Zone',
      status: 'pending',
      declaration_accepted: true,
      declaration_accepted_at: '2026-07-26T09:15:00Z',
      reviewed_by: null,
      reviewed_at: null,
      rejection_reason: null,
      created_at: '2026-07-26T09:15:00Z',
    },
    {
      id: 'reg-003',
      email: 'old.request@test.com',
      full_name: 'Rejected User',
      phone: '+91 91234 56789',
      family_name: 'Test Family',
      address: '100, Some Place',
      house_no: '100',
      area_zone: 'West Zone',
      status: 'rejected',
      declaration_accepted: true,
      declaration_accepted_at: '2026-07-20T08:00:00Z',
      reviewed_by: 'user-001',
      reviewed_at: '2026-07-21T10:00:00Z',
      rejection_reason: 'Duplicate registration — already registered under a different email.',
      created_at: '2026-07-20T08:00:00Z',
    },
  ],
  broadcasts: [
    {
      id: 'broad-1',
      title: '🌟 Annual Lohana Cultural Fest 2026 Announced!',
      content: 'We are thrilled to announce our grand Annual Cultural & Youth Festival taking place next month. Get ready for sports tournaments, cultural performances, and the annual student felicitation ceremony. Registration details and program schedules will be released shortly.',
      category: 'announcement',
      image_url: 'https://images.unsplash.com/photo-1511578314322-379afb476865?w=800&auto=format&fit=crop&q=80',
      is_pinned: true,
      author_name: 'Community Executive Board',
      created_at: '2026-07-25T10:30:00Z',
    },
    {
      id: 'broad-2',
      title: '🏆 Congratulations to Aarav Shah for State Level Chess Victory',
      content: 'Our community member Aarav Shah secured 1st position in the U-19 State Championship. The community board congratulates the Shah family on this remarkable achievement!',
      category: 'achievement',
      image_url: 'https://images.unsplash.com/photo-1529699211952-734e80c4d42b?w=800&auto=format&fit=crop&q=80',
      is_pinned: false,
      author_name: 'Youth Committee',
      created_at: '2026-07-24T14:15:00Z',
    },
    {
      id: 'broad-3',
      title: '🩺 Free Community Health Checkup & Eye Camp',
      content: 'A comprehensive medical checkup camp is organized at the Community Center this Sunday from 9:00 AM to 4:00 PM. Specialist doctors for Cardiology, Ophthalmology, and Pediatrics will be available.',
      category: 'good_news',
      image_url: 'https://images.unsplash.com/photo-1576091160399-112ba8d25d1d?w=800&auto=format&fit=crop&q=80',
      is_pinned: false,
      author_name: 'Medical Relief Cell',
      created_at: '2026-07-22T09:00:00Z',
    },
  ],
  events: [
    {
      id: 'evt-1',
      title: 'Grand Community Dinner & Cultural Night',
      description: 'Join us for a festive family gathering and buffet dinner. Please submit your RSVP with the exact headcount and select attending family members.',
      event_date: '2026-08-15T19:00:00Z',
      location: 'Grand Ballroom, Community Heritage Center',
      form_type: 'attendance_checklist',
      form_config: { max_attendees_per_family: 8, dietary_options: ['Pure Vegetarian', 'Jain Special'] },
      is_active: true,
      total_rsvps: 42,
      total_headcount: 168,
    },
    {
      id: 'evt-2',
      title: 'Merit Scholar & Student Awards 2026',
      description: 'Applications are now open for the Annual Academic Merit Awards. Family heads can select eligible children, enter latest exam percentages, and upload marksheet proofs.',
      event_date: '2026-08-28T16:00:00Z',
      location: 'Auditorium Hall B',
      form_type: 'student_awards',
      form_config: { academic_years: ['2025-2026'], categories: ['Grade 10 Board', 'Grade 12 Board', 'Undergraduate Degree', 'Postgraduate'] },
      is_active: true,
      total_rsvps: 18,
      total_headcount: 18,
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
      response_data: { dietary_preference: 'Pure Vegetarian', comments: 'Looking forward to the evening!' },
      status: 'attending',
      created_at: '2026-07-26T11:00:00Z',
    },
  ],
  directory: [
    {
      id: 'dir-1',
      title: 'Community Emergency Helpline',
      category: 'emergency',
      contact_number: '+91 98000 00911',
      link_url: '',
      description: '24/7 Ambulance & Emergency Support Desk',
      icon_name: 'PhoneCall',
      is_emergency: true,
    },
    {
      id: 'dir-2',
      title: 'Community Secretariat Office',
      category: 'committee',
      contact_number: '+91 22 2800 5500',
      link_url: 'https://lohanacommunity.org',
      description: 'Main Administrative Office (Mon-Sat: 10AM - 6PM)',
      icon_name: 'Building2',
      is_emergency: false,
    },
    {
      id: 'dir-3',
      title: 'Official Community Portal & Matrimony',
      category: 'website',
      contact_number: '',
      link_url: 'https://lohanacommunity.org/portal',
      description: 'Access official directory, matrimony portal & publications',
      icon_name: 'Globe',
      is_emergency: false,
    },
    {
      id: 'dir-4',
      title: 'Youth & Sports Committee Helpdesk',
      category: 'committee',
      contact_number: '+91 98211 44332',
      link_url: '',
      description: 'Contact for sports registration, youth events & coaching camps',
      icon_name: 'Users',
      is_emergency: false,
    },
  ],
};
