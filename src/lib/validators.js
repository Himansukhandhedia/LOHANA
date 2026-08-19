// ============================================================
// Form Validators & Standardized Dropdown Options
// ============================================================

import i18n from '../i18n';

/**
 * Translated label for a dropdown option.
 *
 * The English string stays the stored value — profiles, reports and the Excel
 * export all key off it, so translating what gets written to the database
 * would leave the directory holding three languages' worth of the same zone.
 * Only the label a member reads is translated; anything without a translation
 * falls back to the English text unchanged.
 */
export const optionLabel = (group, value) =>
  i18n.t(`options.${group}.${value}`, { defaultValue: value });

/** Same idea for the field names interpolated into "X is required". */
export const fieldLabel = (name) => i18n.t(`fields.${name}`, { defaultValue: name });

export const COMMUNITY_SURNAMES = [
  // Lohana surnames of the Ankleshwar samaj. `Other` keeps the list open —
  // nobody should be unable to register because their name is missing here.
  'Anadkat',
  'Ghelani',
  'Karia',
  'Khandhedia',
  'Khimani',
  'Majithia',
  'Popat',
  'Pujara',
  'Ruparel',
  'Somaiya',
  'Somani',
  'Tanna',
  'Thakkar',
  'Vora',
  'Other',
];

// Kept for reading records written before education became structured.
export const EDUCATION_OPTIONS = [
  'Primary School (Grade 1-5)',
  'Secondary School (Grade 6-10)',
  'Higher Secondary (Grade 11-12)',
  'Graduate (B.Com / B.Sc / B.Tech / B.A. / BBA)',
  'Post Graduate (M.Com / M.Sc / M.Tech / MBA / M.A.)',
  'Professional (CA / CS / ICWA / LL.B / MBBS / MD)',
  'Doctorate (Ph.D.)',
  'Diploma / Vocational Training',
  'Other',
];

// ============================================================
// EDUCATION — three cascading levels:
//   level (schooling stage) -> degree -> specialisation
//
// Levels below Higher Secondary have no degree to choose, so the form
// stops after level 1. Every list ends in 'Other', which reveals a free
// text box — the taxonomy will never cover every case.
// ============================================================
export const EDUCATION_LEVELS = [
  'Primary School (Grade 1-5)',
  'Secondary School (Grade 6-10)',
  'Higher Secondary (Grade 11-12)',
  'Diploma / Vocational Training',
  'Graduate',
  'Post Graduate',
  'Professional',
  'Doctorate',
  'Other',
];

export const EDUCATION_DEGREES = {
  'Higher Secondary (Grade 11-12)': ['Science', 'Commerce', 'Arts', 'Other'],
  'Diploma / Vocational Training': [
    'Diploma in Engineering',
    'ITI / Trade Certificate',
    'Diploma in Pharmacy',
    'Diploma in Computer Applications',
    'Nursing / Paramedical',
    'Other',
  ],
  Graduate: [
    'B.Com',
    'B.Sc',
    'B.A.',
    'B.E. / B.Tech',
    'BBA',
    'BCA',
    'B.Pharm',
    'B.Ed',
    'LL.B',
    'B.Arch',
    'Other',
  ],
  'Post Graduate': [
    'M.Com',
    'M.Sc',
    'M.A.',
    'M.E. / M.Tech',
    'MBA',
    'MCA',
    'M.Pharm',
    'M.Ed',
    'LL.M',
    'M.Arch',
    'Other',
  ],
  Professional: [
    'CA (Chartered Accountant)',
    'CS (Company Secretary)',
    'CMA / ICWA',
    'MBBS',
    'MD / MS',
    'BDS',
    'MDS',
    'BAMS / BHMS',
    'B.V.Sc (Veterinary)',
    'Other',
  ],
  Doctorate: ['Ph.D.', 'M.Phil', 'D.Sc', 'D.Litt', 'Other'],
};

const SCIENCE_SUBJECTS = [
  'Chemistry',
  'Physics',
  'Mathematics',
  'Biology',
  'Biotechnology',
  'Microbiology',
  'Environmental Science',
  'Information Technology / Computer Science',
  'Statistics',
  'Other',
];

const COMMERCE_SUBJECTS = [
  'Accountancy',
  'Banking & Insurance',
  'Business Administration',
  'Economics',
  'Finance',
  'Taxation',
  'Cost Accounting',
  'Other',
];

const ARTS_SUBJECTS = [
  'English',
  'Gujarati',
  'Hindi',
  'Sanskrit',
  'Economics',
  'History',
  'Political Science',
  'Psychology',
  'Sociology',
  'Geography',
  'Other',
];

const ENGINEERING_BRANCHES = [
  'Chemical Engineering',
  'Mechanical Engineering',
  'Civil Engineering',
  'Computer Engineering',
  'Information Technology',
  'Electrical Engineering',
  'Electronics & Communication',
  'Instrumentation & Control',
  'Environmental Engineering',
  'Production / Industrial',
  'Other',
];

const MANAGEMENT_STREAMS = [
  'Finance',
  'Marketing',
  'Human Resources',
  'Operations',
  'Information Systems',
  'International Business',
  'Supply Chain',
  'Other',
];

const MEDICAL_SPECIALITIES = [
  'General Medicine',
  'General Surgery',
  'Paediatrics',
  'Gynaecology & Obstetrics',
  'Orthopaedics',
  'Dermatology',
  'Ophthalmology',
  'ENT',
  'Anaesthesiology',
  'Radiology',
  'Pathology',
  'Psychiatry',
  'Other',
];

const PHARMACY_SUBJECTS = [
  'Pharmaceutics',
  'Pharmaceutical Chemistry',
  'Pharmacology',
  'Pharmaceutical Analysis / Quality Assurance',
  'Pharmacognosy',
  'Regulatory Affairs',
  'Other',
];

const LAW_SUBJECTS = [
  'Corporate Law',
  'Criminal Law',
  'Civil Law',
  'Constitutional Law',
  'Taxation Law',
  'Labour Law',
  'Intellectual Property',
  'Other',
];

export const EDUCATION_SPECIALIZATIONS = {
  // Higher secondary streams
  Science: SCIENCE_SUBJECTS,
  Commerce: COMMERCE_SUBJECTS,
  Arts: ARTS_SUBJECTS,
  // Graduate
  'B.Sc': SCIENCE_SUBJECTS,
  'B.Com': COMMERCE_SUBJECTS,
  'B.A.': ARTS_SUBJECTS,
  'B.E. / B.Tech': ENGINEERING_BRANCHES,
  BBA: MANAGEMENT_STREAMS,
  BCA: ['Computer Applications', 'Software Development', 'Networking', 'Other'],
  'B.Pharm': PHARMACY_SUBJECTS,
  'B.Ed': ['Science', 'Mathematics', 'Commerce', 'Languages', 'Social Science', 'Other'],
  'LL.B': LAW_SUBJECTS,
  'B.Arch': ['Architecture', 'Urban Planning', 'Interior Design', 'Other'],
  // Post graduate
  'M.Sc': SCIENCE_SUBJECTS,
  'M.Com': COMMERCE_SUBJECTS,
  'M.A.': ARTS_SUBJECTS,
  'M.E. / M.Tech': ENGINEERING_BRANCHES,
  MBA: MANAGEMENT_STREAMS,
  MCA: ['Computer Applications', 'Software Engineering', 'Data Science', 'Other'],
  'M.Pharm': PHARMACY_SUBJECTS,
  'M.Ed': ['Educational Administration', 'Curriculum Studies', 'Special Education', 'Other'],
  'LL.M': LAW_SUBJECTS,
  'M.Arch': ['Architecture', 'Urban Planning', 'Landscape Architecture', 'Other'],
  // Professional
  MBBS: MEDICAL_SPECIALITIES,
  'MD / MS': MEDICAL_SPECIALITIES,
  BDS: ['General Dentistry', 'Orthodontics', 'Oral Surgery', 'Periodontics', 'Other'],
  MDS: ['Orthodontics', 'Oral Surgery', 'Periodontics', 'Prosthodontics', 'Endodontics', 'Other'],
  'BAMS / BHMS': ['Ayurveda', 'Homeopathy', 'Panchakarma', 'Other'],
  // Diploma
  'Diploma in Engineering': ENGINEERING_BRANCHES,
  'Diploma in Pharmacy': PHARMACY_SUBJECTS,
  // Doctorate
  'Ph.D.': [...new Set([...SCIENCE_SUBJECTS, ...COMMERCE_SUBJECTS, ...ARTS_SUBJECTS, ...ENGINEERING_BRANCHES])],
  'M.Phil': [...new Set([...SCIENCE_SUBJECTS, ...COMMERCE_SUBJECTS, ...ARTS_SUBJECTS])],
};

/** Degrees available under a level, or [] when the level has none. */
export const degreesForLevel = (level) => EDUCATION_DEGREES[level] || [];

/** Specialisations available under a degree, or [] when it has none. */
export const specializationsForDegree = (degree) => EDUCATION_SPECIALIZATIONS[degree] || [];

/**
 * Flatten the three levels into the single `education` string that the
 * directory, reports and CSV exports display.
 */
export const formatEducation = ({ level, degree, specialization }) =>
  [level, degree, specialization].filter(part => part && part !== 'Other').join(' — ');

// ============================================================
// OCCUPATION — category, then a free-text designation
// ============================================================
export const OCCUPATION_CATEGORIES = [
  'Business / Self-Employed',
  'Private Service (Salaried)',
  'Government / Public Sector',
  'Professional Practice',
  'Agriculture',
  'Student',
  'Homemaker',
  'Retired',
  'Seeking Work',
  'Other',
];

export const RELATION_OPTIONS = [
  'Self (Head)',
  'Spouse',
  'Son',
  'Daughter',
  'Father',
  'Mother',
  'Brother',
  'Sister',
  'Daughter-in-Law',
  'Son-in-Law',
  'Grandson',
  'Granddaughter',
  'Grandfather',
  'Grandmother',
  'Other',
];

// The samaj is based in Ankleshwar, so these are offered as defaults rather
// than assumed — an outstation household simply overwrites them.
export const DEFAULT_CITY = 'Ankleshwar';
export const DEFAULT_DISTRICT = 'Bharuch';
export const DEFAULT_STATE = 'Gujarat';

/**
 * Builds the single-line address the directory, reports and exports show.
 * The parts are the source of truth; this is derived, never typed.
 */
export const composeAddress = (parts = {}) => {
  const line = [
    [parts.house_no, parts.building_name].filter(Boolean).join(', '),
    parts.street_area,
    parts.landmark,
    parts.village,
    parts.taluka && parts.taluka !== parts.village ? `Ta. ${parts.taluka}` : null,
    parts.city,
    parts.district && parts.district !== parts.city ? `${parts.district} District` : null,
    parts.state,
    parts.pincode,
  ]
    .map(segment => (segment || '').trim())
    .filter(Boolean);

  return line.join(', ');
};

/**
 * Validate an Indian PIN code — six digits, never starting with zero.
 */
export const validatePincode = (pincode, { required = true } = {}) => {
  const value = (pincode || '').trim();
  if (!value) return required ? i18n.t('validation.pincodeRequired') : null;
  if (!/^[1-9][0-9]{5}$/.test(value)) return i18n.t('validation.pincodeInvalid');
  return null;
};

/**
 * Validate the postal address as a whole. Enough to actually reach the
 * household: a house number, a street, a locality zone, a city and a PIN.
 */
export const validateAddress = (data) => {
  const errors = {};

  const houseErr = validateRequired(data.house_no, fieldLabel('House / Flat number'));
  if (houseErr) errors.house_no = houseErr;

  const streetErr = validateRequired(data.street_area, fieldLabel('Street / Road / Locality'));
  if (streetErr) errors.street_area = streetErr;

  const talukaErr = validateRequired(data.taluka, fieldLabel('Taluka'));
  if (talukaErr) errors.taluka = talukaErr;

  const villageErr = validateRequired(data.village, fieldLabel('Village'));
  if (villageErr) errors.village = villageErr;

  // District and state are fixed to Bharuch / Gujarat and never entered by
  // hand, so there is nothing to validate for them.

  const pinErr = validatePincode(data.pincode);
  if (pinErr) errors.pincode = pinErr;

  return { isValid: Object.keys(errors).length === 0, errors };
};

/**
 * Validate email format (simplified RFC 5322)
 */
export const validateEmail = (email) => {
  if (!email || !email.trim()) return i18n.t('validation.emailRequired');
  const emailRegex = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;
  if (!emailRegex.test(email.trim())) return i18n.t('validation.emailInvalid');
  return null;
};

/**
 * Validate Indian mobile number (+91 XXXXX XXXXX or 10-digit)
 */
export const validatePhone = (phone) => {
  if (!phone || !phone.trim()) return i18n.t('validation.phoneRequired');
  const cleaned = phone.replace(/[\s\-()]/g, '');
  const phoneRegex = /^(\+91)?[6-9]\d{9}$/;
  if (!phoneRegex.test(cleaned)) return i18n.t('validation.phoneInvalid');
  return null;
};

/**
 * Validate password strength
 */
export const validatePassword = (password) => {
  if (!password) return i18n.t('validation.passwordRequired');
  if (password.length < 8) return i18n.t('validation.passwordMin');
  if (!/[A-Z]/.test(password)) return i18n.t('validation.passwordUpper');
  if (!/[0-9]/.test(password)) return i18n.t('validation.passwordNumber');
  if (!/[!@#$%^&*()_+\-=[\]{};':"\\|,.<>/?]/.test(password)) return i18n.t('validation.passwordSpecial');
  return null;
};

/**
 * Validate password confirmation match
 */
export const validateConfirmPassword = (password, confirmPassword) => {
  if (!confirmPassword) return i18n.t('validation.confirmRequired');
  if (password !== confirmPassword) return i18n.t('validation.passwordMismatch');
  return null;
};

/**
 * Validate required text field
 */
export const validateRequired = (value, fieldName) => {
  const label = fieldName || i18n.t('validation.thisField');
  if (!value || !String(value).trim()) return i18n.t('validation.fieldRequired', { field: label });
  return null;
};

/**
 * Validate age (0-120)
 */
export const validateAge = (age) => {
  if (age === '' || age === null || age === undefined) return i18n.t('validation.ageRequired');
  const numAge = parseInt(age);
  if (isNaN(numAge) || numAge < 0) return i18n.t('validation.agePositive');
  if (numAge > 120) return i18n.t('validation.ageInvalid');
  return null;
};

/**
 * Validate date of birth
 */
export const validateDOB = (dob) => {
  if (!dob) return null;
  const date = new Date(dob);
  if (isNaN(date.getTime())) return i18n.t('validation.dateInvalid');
  if (date > new Date()) return i18n.t('validation.dobFuture');
  const hundredYearsAgo = new Date();
  hundredYearsAgo.setFullYear(hundredYearsAgo.getFullYear() - 120);
  if (date < hundredYearsAgo) return i18n.t('validation.dobInvalid');
  return null;
};

/**
 * Calculate age from DOB
 */
export const calculateAge = (dob) => {
  if (!dob) return null;
  const today = new Date();
  const birth = new Date(dob);
  let age = today.getFullYear() - birth.getFullYear();
  const monthDiff = today.getMonth() - birth.getMonth();
  if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birth.getDate())) {
    age--;
  }
  return age;
};

/**
 * Validate a complete registration form
 */
export const validateRegistrationForm = (formData) => {
  const errors = {};

  const emailErr = validateEmail(formData.email);
  if (emailErr) errors.email = emailErr;

  const phoneErr = validatePhone(formData.phone);
  if (phoneErr) errors.phone = phoneErr;

  const nameErr = validateRequired(formData.full_name, 'Full name');
  if (nameErr) errors.full_name = nameErr;

  const passErr = validatePassword(formData.password);
  if (passErr) errors.password = passErr;

  const confirmErr = validateConfirmPassword(formData.password, formData.confirm_password);
  if (confirmErr) errors.confirm_password = confirmErr;

  const familyNameErr = validateRequired(formData.family_name, fieldLabel('Family identifier'));
  if (familyNameErr) errors.family_name = familyNameErr;

  if (!formData.declaration_accepted) {
    errors.declaration = 'You must accept the data privacy statement';
  }

  return {
    isValid: Object.keys(errors).length === 0,
    errors,
  };
};

/**
 * Validate family member form
 */
export const validateFamilyMemberForm = (data) => {
  const errors = {};

  const nameErr = validateRequired(data.full_name, 'Full name');
  if (nameErr) errors.full_name = nameErr;

  const ageErr = validateAge(data.age);
  if (ageErr) errors.age = ageErr;

  const relErr = validateRequired(data.relation, 'Relation');
  if (relErr) errors.relation = relErr;

  if (data.date_of_birth) {
    const dobErr = validateDOB(data.date_of_birth);
    if (dobErr) errors.date_of_birth = dobErr;
  }

  // Contact details are optional, but must be valid when supplied.
  if (data.mobile_number) {
    const mobileErr = validatePhone(data.mobile_number);
    if (mobileErr) errors.mobile_number = mobileErr;
  }

  if (data.email) {
    const emailErr = validateEmail(data.email);
    if (emailErr) errors.email = emailErr;
  }

  // Granting a member their own login is what makes the email address
  // meaningful — without one there is nothing to register with.
  if (data.wants_own_login && !data.email) {
    errors.email = 'An email address is required for this member to sign in';
  }

  return {
    isValid: Object.keys(errors).length === 0,
    errors,
  };
};

/**
 * Validate award form
 */
export const validateAwardForm = (data) => {
  const errors = {};

  const titleErr = validateRequired(data.award_title, 'Award title');
  if (titleErr) errors.award_title = titleErr;

  const catErr = validateRequired(data.category, 'Category');
  if (catErr) errors.category = catErr;

  const byErr = validateRequired(data.awarded_by, 'Awarded by');
  if (byErr) errors.awarded_by = byErr;

  return {
    isValid: Object.keys(errors).length === 0,
    errors,
  };
};
