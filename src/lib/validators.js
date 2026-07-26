// ============================================================
// Form Validators — Structured error handling for all forms
// ============================================================

/**
 * Validate email format (simplified RFC 5322)
 */
export const validateEmail = (email) => {
  if (!email || !email.trim()) return 'Email address is required';
  const emailRegex = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;
  if (!emailRegex.test(email.trim())) return 'Please enter a valid email address';
  return null;
};

/**
 * Validate Indian mobile number (+91 XXXXX XXXXX or 10-digit)
 */
export const validatePhone = (phone) => {
  if (!phone || !phone.trim()) return 'Mobile number is required';
  const cleaned = phone.replace(/[\s\-()]/g, '');
  const phoneRegex = /^(\+91)?[6-9]\d{9}$/;
  if (!phoneRegex.test(cleaned)) return 'Enter a valid Indian mobile number (e.g., +91 98200 12345)';
  return null;
};

/**
 * Validate password strength
 * Min 8 chars, at least 1 uppercase, 1 number, 1 special character
 */
export const validatePassword = (password) => {
  if (!password) return 'Password is required';
  if (password.length < 8) return 'Password must be at least 8 characters';
  if (!/[A-Z]/.test(password)) return 'Must include at least one uppercase letter';
  if (!/[0-9]/.test(password)) return 'Must include at least one number';
  if (!/[!@#$%^&*()_+\-=[\]{};':"\\|,.<>/?]/.test(password)) return 'Must include at least one special character';
  return null;
};

/**
 * Validate password confirmation match
 */
export const validateConfirmPassword = (password, confirmPassword) => {
  if (!confirmPassword) return 'Please confirm your password';
  if (password !== confirmPassword) return 'Passwords do not match';
  return null;
};

/**
 * Validate required text field
 */
export const validateRequired = (value, fieldName = 'This field') => {
  if (!value || !String(value).trim()) return `${fieldName} is required`;
  return null;
};

/**
 * Validate age (0-120)
 */
export const validateAge = (age) => {
  if (age === '' || age === null || age === undefined) return 'Age is required';
  const numAge = parseInt(age);
  if (isNaN(numAge) || numAge < 0) return 'Age must be a positive number';
  if (numAge > 120) return 'Please enter a valid age';
  return null;
};

/**
 * Validate date of birth (not in future, reasonable range)
 */
export const validateDOB = (dob) => {
  if (!dob) return null; // DOB is optional, age is primary
  const date = new Date(dob);
  if (isNaN(date.getTime())) return 'Please enter a valid date';
  if (date > new Date()) return 'Date of birth cannot be in the future';
  const hundredYearsAgo = new Date();
  hundredYearsAgo.setFullYear(hundredYearsAgo.getFullYear() - 120);
  if (date < hundredYearsAgo) return 'Please enter a valid date of birth';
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
 * Validate a complete registration form and return all errors
 */
export const validateRegistrationForm = (formData) => {
  const errors = {};

  const emailErr = validateEmail(formData.email);
  if (emailErr) errors.email = emailErr;

  const phoneErr = validatePhone(formData.phone);
  if (phoneErr) errors.phone = phoneErr;

  const nameErr = validateRequired(formData.full_name, 'Full name');
  if (nameErr) errors.full_name = nameErr;

  const passwordErr = validatePassword(formData.password);
  if (passwordErr) errors.password = passwordErr;

  const confirmErr = validateConfirmPassword(formData.password, formData.confirm_password);
  if (confirmErr) errors.confirm_password = confirmErr;

  const familyNameErr = validateRequired(formData.family_name, 'Family name');
  if (familyNameErr) errors.family_name = familyNameErr;

  if (!formData.declaration_accepted) {
    errors.declaration = 'You must accept the confidentiality declaration to proceed';
  }

  return {
    isValid: Object.keys(errors).length === 0,
    errors,
  };
};

/**
 * Validate a family member form and return all errors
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

  if (data.mobile_number) {
    const mobileErr = validatePhone(data.mobile_number);
    if (mobileErr) errors.mobile_number = mobileErr;
  }

  return {
    isValid: Object.keys(errors).length === 0,
    errors,
  };
};

/**
 * Validate an award form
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
