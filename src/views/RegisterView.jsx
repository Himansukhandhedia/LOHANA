import React, { useState } from 'react';
import {
  validateEmail,
  validatePhone,
  validatePassword,
  validateConfirmPassword,
  validateRequired,
  validateAddress,
  composeAddress,
  COMMUNITY_SURNAMES,
  AREA_ZONES,
  DEFAULT_CITY,
  DEFAULT_DISTRICT,
  DEFAULT_STATE,
} from '../lib/validators';
import { DeclarationModal } from '../components/common/DeclarationModal';
import { COMMUNITY_NAME } from '../lib/supabase';
import { UserPlus, ArrowLeft, ArrowRight, Check, AlertCircle, Eye, EyeOff, Shield, Home, User, FileText, CheckCircle2, Clock, Sparkles } from 'lucide-react';

const STEPS = ['Account', 'Household', 'Address', 'Data Privacy', 'Review'];

// Top-level InputField component
const InputField = ({ label, field, type = 'text', placeholder, required = true, isPassword = false, value, onChange, error, showPw, togglePw }) => {
  return (
    <div>
      <label className="block text-xs font-bold text-slate-300 mb-1.5">
        {label} {required && <span className="text-rose-400">*</span>}
      </label>
      <div className="relative">
        <input
          type={isPassword ? (showPw ? 'text' : 'password') : type}
          placeholder={placeholder}
          value={value || ''}
          onChange={e => onChange(field, e.target.value)}
          className={`w-full px-4 py-3 rounded-xl bg-white/5 border text-sm text-white placeholder:text-slate-500 focus:outline-none focus:ring-2 transition ${
            error
              ? 'border-rose-500 focus:ring-rose-500/40'
              : 'border-white/10 focus:ring-indigo-500/40 focus:border-indigo-500/40'
          }`}
        />
        {isPassword && (
          <button
            type="button"
            onClick={togglePw}
            className="absolute right-3 top-3 text-slate-500 hover:text-slate-300 transition"
          >
            {showPw ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
          </button>
        )}
      </div>
      {error && (
        <p className="text-xs text-rose-400 mt-1 flex items-center gap-1">
          <AlertCircle className="w-3 h-3" /> {error}
        </p>
      )}
    </div>
  );
};

export const RegisterView = ({ onRegister, onSwitchToLogin }) => {
  const [currentStep, setCurrentStep] = useState(0);
  const [showDeclarationModal, setShowDeclarationModal] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [isSubmitted, setIsSubmitted] = useState(false);
  const [needsEmailConfirmation, setNeedsEmailConfirmation] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [errors, setErrors] = useState({});

  // Once the head types their own household name, stop overwriting it.
  const [householdNameEdited, setHouseholdNameEdited] = useState(false);

  // Form Data
  const [formData, setFormData] = useState({
    full_name: '',
    email: '',
    phone: '',
    password: '',
    confirm_password: '',
    surname: 'Khandhedia',
    custom_surname: '',
    family_name: '',
    // Address, in parts. `address` is composed from these on submit.
    house_no: '',
    building_name: '',
    street_area: '',
    landmark: '',
    area_zone: '',
    city: DEFAULT_CITY,
    district: DEFAULT_DISTRICT,
    state: DEFAULT_STATE,
    pincode: '',
    address: '',
    declaration_accepted: false,
    declaration_accepted_at: null,
  });

  const update = (field, value) => {
    if (field === 'family_name') setHouseholdNameEdited(true);

    setFormData(prev => {
      const nextData = { ...prev, [field]: value };

      // Suggest a household identifier from the head's name and surname,
      // but never clobber one the user has typed themselves.
      if (!householdNameEdited && ['surname', 'custom_surname', 'full_name'].includes(field)) {
        const activeSurname = nextData.surname === 'Other' ? nextData.custom_surname : nextData.surname;
        if (nextData.full_name && activeSurname) {
          nextData.family_name = `${nextData.full_name} (${activeSurname} Household)`;
        }
      }
      return nextData;
    });
    setErrors(prev => ({ ...prev, [field]: null }));
  };

  const fullAddress = composeAddress(formData);

  const validateStep = (step) => {
    const newErrors = {};

    if (step === 0) {
      const nameErr = validateRequired(formData.full_name, 'Full name');
      if (nameErr) newErrors.full_name = nameErr;
      const emailErr = validateEmail(formData.email);
      if (emailErr) newErrors.email = emailErr;
      const phoneErr = validatePhone(formData.phone);
      if (phoneErr) newErrors.phone = phoneErr;
      const passErr = validatePassword(formData.password);
      if (passErr) newErrors.password = passErr;
      const confirmErr = validateConfirmPassword(formData.password, formData.confirm_password);
      if (confirmErr) newErrors.confirm_password = confirmErr;
    }

    if (step === 1) {
      if (formData.surname === 'Other') {
        const customErr = validateRequired(formData.custom_surname, 'Surname');
        if (customErr) newErrors.custom_surname = customErr;
      }
      const famErr = validateRequired(formData.family_name, 'Household identifier');
      if (famErr) newErrors.family_name = famErr;
    }

    // The address is the whole point of a community directory, so it is
    // validated rather than left optional as it was before.
    if (step === 2) {
      Object.assign(newErrors, validateAddress(formData).errors);
    }

    if (step === 3) {
      if (!formData.declaration_accepted) {
        newErrors.declaration = 'You must accept the confidentiality statement to proceed';
      }
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const nextStep = () => {
    if (validateStep(currentStep)) {
      setCurrentStep(prev => Math.min(prev + 1, STEPS.length - 1));
    }
  };

  const prevStep = () => setCurrentStep(prev => Math.max(prev - 1, 0));

  const toggleInlineDeclaration = (accepted) => {
    update('declaration_accepted', accepted);
    update('declaration_accepted_at', accepted ? new Date().toISOString() : null);
    setErrors(prev => ({ ...prev, declaration: null }));
  };

  const handleSubmit = async () => {
    if (!validateStep(currentStep)) return;
    setIsLoading(true);
    setErrors(prev => ({ ...prev, form: null }));
    try {
      // The composed line is derived here so it can never drift from the
      // parts the user actually filled in.
      const result = await onRegister({ ...formData, address: composeAddress(formData) });
      setNeedsEmailConfirmation(Boolean(result?.needsEmailConfirmation));
      setIsSubmitted(true);
    } catch (err) {
      setErrors(prev => ({ ...prev, form: err.message || 'Registration failed. Please try again.' }));
      // Step 0 holds the email field, where a duplicate-account error belongs.
      if (/email|account/i.test(err.message || '')) setCurrentStep(0);
    } finally {
      setIsLoading(false);
    }
  };

  if (isSubmitted) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-950 via-indigo-950 to-slate-900 flex items-center justify-center p-4">
        <div className="w-full max-w-md text-center">
          <div className="w-24 h-24 rounded-full bg-gradient-to-br from-amber-500 to-orange-600 flex items-center justify-center mx-auto mb-6 shadow-2xl shadow-amber-500/20">
            <Clock className="w-10 h-10 text-white" />
          </div>
          <h1 className="text-2xl font-black text-white mb-3">Registration Submitted!</h1>
          <p className="text-sm text-slate-400 leading-relaxed mb-6">
            Your registration has been submitted successfully. New households are{' '}
            <strong className="text-amber-400">reviewed by the executive committee</strong> before
            activation. If your family head had already listed this email on their roster, you
            have joined their household straight away — just sign in.
          </p>
          {needsEmailConfirmation && (
            <p className="text-sm text-indigo-300 leading-relaxed mb-6 rounded-2xl border border-indigo-500/30 bg-indigo-500/10 p-4">
              <strong>One more step:</strong> we have sent a confirmation link to{' '}
              <span className="font-semibold">{formData.email}</span>. Please confirm your address —
              you will not be able to sign in until you do.
            </p>
          )}
          <div className="bg-white/5 backdrop-blur-xl rounded-2xl border border-white/10 p-4 text-left space-y-2 mb-6">
            <div className="flex justify-between text-xs">
              <span className="text-slate-500">Name</span>
              <span className="text-white font-semibold">{formData.full_name}</span>
            </div>
            <div className="flex justify-between text-xs">
              <span className="text-slate-500">Surname</span>
              <span className="text-white font-semibold">{formData.surname === 'Other' ? formData.custom_surname : formData.surname}</span>
            </div>
            <div className="flex justify-between text-xs">
              <span className="text-slate-500">Household</span>
              <span className="text-white font-semibold">{formData.family_name}</span>
            </div>
            <div className="flex justify-between text-xs">
              <span className="text-slate-500">Status</span>
              <span className="text-amber-400 font-bold flex items-center gap-1">
                <Clock className="w-3 h-3" /> Pending Approval
              </span>
            </div>
          </div>
          <button
            onClick={onSwitchToLogin}
            className="px-6 py-3 rounded-xl text-sm font-bold bg-gradient-to-r from-indigo-600 to-violet-600 text-white shadow-lg transition hover:scale-[1.02] active:scale-[0.98]"
          >
            Return to Login
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-950 via-indigo-950 to-slate-900 flex items-center justify-center p-4 relative overflow-hidden">
      <div className="absolute top-1/3 -left-32 w-96 h-96 bg-violet-600/10 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute bottom-1/3 -right-32 w-96 h-96 bg-indigo-600/10 rounded-full blur-3xl pointer-events-none" />

      <div className="w-full max-w-lg relative z-10">
        {/* Brand */}
        <div className="text-center mb-6">
          <div className="w-16 h-16 rounded-2xl bg-gradient-to-tr from-indigo-600 to-violet-600 flex items-center justify-center text-white shadow-xl shadow-indigo-600/30 font-black text-2xl mx-auto mb-3 ring-4 ring-indigo-500/20">
            L
          </div>
          <h1 className="text-2xl font-black text-white tracking-tight">
            Community Registration
          </h1>
          <p className="text-xs text-indigo-300/70 mt-1 font-medium">
            Register your household — requires administrator approval
          </p>
          <p className="text-[11px] text-slate-400/80 mt-2 leading-relaxed max-w-sm mx-auto">
            Already listed on your family's roster? Register with the same email address
            your household head recorded and you will join their household straight away,
            without waiting for approval.
          </p>
        </div>

        {/* Step Indicator */}
        <div className="flex items-center justify-between mb-6 px-2">
          {STEPS.map((step, i) => (
            <div key={step} className="flex items-center">
              <div className="flex flex-col items-center">
                <div className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold transition-all duration-300 ${
                  i < currentStep
                    ? 'bg-emerald-500 text-white shadow-lg shadow-emerald-500/20'
                    : i === currentStep
                      ? 'bg-gradient-to-r from-indigo-600 to-violet-600 text-white shadow-lg shadow-indigo-500/20 ring-4 ring-indigo-500/20'
                      : 'bg-white/10 text-slate-500'
                }`}>
                  {i < currentStep ? <Check className="w-4 h-4" /> : i + 1}
                </div>
                <span className={`text-[10px] mt-1 font-semibold whitespace-nowrap ${
                  i <= currentStep ? 'text-indigo-300' : 'text-slate-600'
                }`}>
                  {step}
                </span>
              </div>
              {i < STEPS.length - 1 && (
                <div className={`w-8 sm:w-14 h-0.5 mx-1 mt-[-14px] rounded-full transition-colors ${
                  i < currentStep ? 'bg-emerald-500' : 'bg-white/10'
                }`} />
              )}
            </div>
          ))}
        </div>

        {/* Card */}
        <div className="bg-white/5 backdrop-blur-2xl rounded-3xl border border-white/10 shadow-2xl p-6 sm:p-7">
          
          {/* Step 0: Account */}
          {currentStep === 0 && (
            <div className="space-y-4 animate-in fade-in duration-200">
              <div className="flex items-center gap-2 mb-2">
                <User className="w-5 h-5 text-indigo-400" />
                <h2 className="text-lg font-extrabold text-white">Account & Contact</h2>
              </div>
              <InputField
                label="Full Name (Family Head)"
                field="full_name"
                placeholder="e.g. Rajesh Shah"
                value={formData.full_name}
                onChange={update}
                error={errors.full_name}
              />
              <InputField
                label="Email Address"
                field="email"
                type="email"
                placeholder="your.email@example.com"
                value={formData.email}
                onChange={update}
                error={errors.email}
              />
              <InputField
                label="Mobile Number"
                field="phone"
                type="tel"
                placeholder="+91 98200 12345"
                value={formData.phone}
                onChange={update}
                error={errors.phone}
              />
              <InputField
                label="Password"
                field="password"
                placeholder="Min 8 chars, uppercase, number, special"
                isPassword
                showPw={showPassword}
                togglePw={() => setShowPassword(!showPassword)}
                value={formData.password}
                onChange={update}
                error={errors.password}
              />
              <InputField
                label="Confirm Password"
                field="confirm_password"
                placeholder="Re-enter your password"
                isPassword
                showPw={showConfirm}
                togglePw={() => setShowConfirm(!showConfirm)}
                value={formData.confirm_password}
                onChange={update}
                error={errors.confirm_password}
              />
            </div>
          )}

          {/* Step 1: Household Info & Surname Dropdown */}
          {currentStep === 1 && (
            <div className="space-y-4 animate-in fade-in duration-200">
              <div className="flex items-center gap-2 mb-2">
                <Home className="w-5 h-5 text-indigo-400" />
                <h2 className="text-lg font-extrabold text-white">Surname & Household</h2>
              </div>

              {/* Surname Dropdown */}
              <div>
                <label className="block text-xs font-bold text-slate-300 mb-1.5">
                  Community Surname *
                </label>
                <select
                  value={formData.surname}
                  onChange={e => update('surname', e.target.value)}
                  className="w-full px-4 py-3 rounded-xl bg-white/5 border border-white/10 text-sm text-white focus:outline-none focus:ring-2 focus:ring-indigo-500/40"
                >
                  {COMMUNITY_SURNAMES.map(s => (
                    <option key={s} value={s} className="bg-slate-900 text-white">{s}</option>
                  ))}
                </select>
              </div>

              {formData.surname === 'Other' && (
                <InputField
                  label="Enter Other Surname"
                  field="custom_surname"
                  placeholder="e.g. Custom Surname"
                  value={formData.custom_surname}
                  onChange={update}
                  error={errors.custom_surname}
                />
              )}

              {/* Household Identifier */}
              <InputField
                label="Household Identifier"
                field="family_name"
                placeholder="e.g. Rajesh Shah Household"
                value={formData.family_name}
                onChange={update}
                error={errors.family_name}
              />
              <p className="text-[11px] text-slate-500 -mt-2">
                Suggested from your name and surname. Edit it if your household is known by another name.
              </p>
            </div>
          )}

          {/* Step 2: Residential Address, captured in parts */}
          {currentStep === 2 && (
            <div className="space-y-4 animate-in fade-in duration-200">
              <div className="flex items-center gap-2 mb-2">
                <Home className="w-5 h-5 text-indigo-400" />
                <h2 className="text-lg font-extrabold text-white">Residential Address</h2>
              </div>
              <p className="text-xs text-slate-400 -mt-2">
                Entered once, in parts — the community directory assembles the full address for you.
              </p>

              <div className="grid grid-cols-2 gap-3">
                <InputField
                  label="House / Flat No."
                  field="house_no"
                  placeholder="e.g. A-402"
                  value={formData.house_no}
                  onChange={update}
                  error={errors.house_no}
                />
                <InputField
                  label="Building / Society"
                  field="building_name"
                  placeholder="e.g. Shreeji Residency"
                  required={false}
                  value={formData.building_name}
                  onChange={update}
                />
              </div>

              <InputField
                label="Street / Road / Locality"
                field="street_area"
                placeholder="e.g. Station Road"
                value={formData.street_area}
                onChange={update}
                error={errors.street_area}
              />

              <InputField
                label="Landmark"
                field="landmark"
                placeholder="e.g. Near Jalaram Mandir"
                required={false}
                value={formData.landmark}
                onChange={update}
              />

              <div>
                <label className="block text-xs font-bold text-slate-300 mb-1.5">
                  Area / Locality Zone <span className="text-rose-400">*</span>
                </label>
                <select
                  value={formData.area_zone}
                  onChange={e => update('area_zone', e.target.value)}
                  className={`w-full px-4 py-3 rounded-xl bg-white/5 border text-sm text-white focus:outline-none focus:ring-2 focus:ring-indigo-500/40 ${
                    errors.area_zone ? 'border-rose-500' : 'border-white/10'
                  }`}
                >
                  <option value="" className="bg-slate-900 text-white">Select your zone…</option>
                  {AREA_ZONES.map(z => (
                    <option key={z} value={z} className="bg-slate-900 text-white">{z}</option>
                  ))}
                </select>
                {errors.area_zone && (
                  <p className="text-xs text-rose-400 mt-1 flex items-center gap-1">
                    <AlertCircle className="w-3 h-3" /> {errors.area_zone}
                  </p>
                )}
              </div>

              <div className="grid grid-cols-2 gap-3">
                <InputField
                  label="City / Town"
                  field="city"
                  placeholder={DEFAULT_CITY}
                  value={formData.city}
                  onChange={update}
                  error={errors.city}
                />
                <InputField
                  label="District"
                  field="district"
                  placeholder={DEFAULT_DISTRICT}
                  required={false}
                  value={formData.district}
                  onChange={update}
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <InputField
                  label="State"
                  field="state"
                  placeholder={DEFAULT_STATE}
                  value={formData.state}
                  onChange={update}
                  error={errors.state}
                />
                <InputField
                  label="PIN Code"
                  field="pincode"
                  placeholder="393001"
                  required={!/overseas/i.test(formData.area_zone)}
                  value={formData.pincode}
                  onChange={update}
                  error={errors.pincode}
                />
              </div>

              {fullAddress && (
                <div className="rounded-2xl border border-indigo-500/30 bg-indigo-500/10 p-3.5">
                  <p className="text-[10px] font-bold uppercase tracking-wider text-indigo-300/80 mb-1">
                    Address as it will appear
                  </p>
                  <p className="text-xs text-white leading-relaxed">{fullAddress}</p>
                </div>
              )}
            </div>
          )}

          {/* Step 3: Streamlined 1-Click Declaration */}
          {currentStep === 3 && (
            <div className="space-y-5 animate-in fade-in duration-200">
              <div className="flex items-center gap-2 mb-2">
                <FileText className="w-5 h-5 text-indigo-400" />
                <h2 className="text-lg font-extrabold text-white">Data Privacy Consent</h2>
              </div>

              <div className="bg-white/5 border border-white/10 rounded-2xl p-5 space-y-4">
                <div className="flex items-start gap-3">
                  <div className="p-2.5 rounded-2xl bg-indigo-500/20 text-indigo-400 shrink-0">
                    <Shield className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="font-extrabold text-white text-sm">Community Data Privacy Commitment</h3>
                    <p className="text-xs text-slate-400 mt-1 leading-relaxed">
                      Your information is collected solely for {COMMUNITY_NAME} management, welfare schemes, and directory communication. It is kept strictly confidential and will never be shared externally.
                    </p>
                  </div>
                </div>

                {/* Simplified 1-Click Checkbox */}
                <label className="flex items-start gap-3 p-3.5 rounded-xl bg-indigo-600/10 border border-indigo-500/30 hover:border-indigo-500/60 cursor-pointer transition">
                  <input
                    type="checkbox"
                    checked={formData.declaration_accepted}
                    onChange={e => toggleInlineDeclaration(e.target.checked)}
                    className="mt-0.5 w-5 h-5 rounded border-slate-600 text-indigo-600 focus:ring-indigo-500 accent-indigo-600"
                  />
                  <span className="text-xs text-slate-200 font-semibold leading-snug">
                    I agree that all family information provided by me is accurate and strictly for {COMMUNITY_NAME} welfare &amp; management purposes.
                  </span>
                </label>

                <div className="flex justify-end">
                  <button
                    type="button"
                    onClick={() => setShowDeclarationModal(true)}
                    className="text-xs text-indigo-400 hover:text-indigo-300 font-bold underline transition flex items-center gap-1"
                  >
                    Read Full Terms & Policy Document
                  </button>
                </div>
              </div>

              {errors.declaration && (
                <p className="text-xs text-rose-400 flex items-center gap-1">
                  <AlertCircle className="w-3 h-3" /> {errors.declaration}
                </p>
              )}
            </div>
          )}

          {/* Step 4: Review & Submit */}
          {currentStep === 4 && (
            <div className="space-y-4 animate-in fade-in duration-200">
              <div className="flex items-center gap-2 mb-2">
                <Sparkles className="w-5 h-5 text-indigo-400" />
                <h2 className="text-lg font-extrabold text-white">Review & Submit</h2>
              </div>

              <p className="text-xs text-slate-400">
                Please review your details before submitting to administration.
              </p>

              <div className="space-y-2 bg-white/5 rounded-2xl border border-white/10 p-4">
                {[
                  ['Family Head', formData.full_name],
                  ['Email', formData.email],
                  ['Mobile', formData.phone],
                  ['Surname', formData.surname === 'Other' ? formData.custom_surname : formData.surname],
                  ['Household Name', formData.family_name],
                  ['Locality Zone', formData.area_zone],
                  ['Privacy Consent', formData.declaration_accepted ? '✅ Agreed' : '❌ Pending Consent'],
                ].map(([label, value]) => (
                  <div key={label} className="flex justify-between text-xs py-1.5 border-b border-white/5 last:border-0">
                    <span className="text-slate-500 font-medium">{label}</span>
                    <span className="text-white font-semibold text-right max-w-[60%] truncate">{value}</span>
                  </div>
                ))}
              </div>

              {/* The address is the field most likely to be mistyped, so it
                  gets its own block rather than a truncated single line. */}
              <div className="bg-white/5 rounded-2xl border border-white/10 p-4">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                    Residential Address
                  </span>
                  <button
                    type="button"
                    onClick={() => setCurrentStep(2)}
                    className="text-[11px] font-bold text-indigo-400 hover:text-indigo-300 underline transition"
                  >
                    Edit
                  </button>
                </div>
                <p className="text-xs text-white leading-relaxed">{fullAddress || '—'}</p>
              </div>
            </div>
          )}

          {/* Sign-up failure (duplicate account, weak password, network) */}
          {errors.form && (
            <div
              role="alert"
              className="flex items-start gap-2 rounded-xl border border-rose-500/30 bg-rose-500/10 px-3 py-2.5 mt-5"
            >
              <AlertCircle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
              <p className="text-xs text-rose-300 font-semibold leading-snug">{errors.form}</p>
            </div>
          )}

          {/* Navigation */}
          <div className="flex items-center justify-between mt-6 pt-4 border-t border-white/10">
            {currentStep > 0 ? (
              <button
                onClick={prevStep}
                className="px-4 py-2.5 rounded-xl text-xs font-semibold text-slate-400 hover:text-white hover:bg-white/5 transition flex items-center gap-1"
              >
                <ArrowLeft className="w-3.5 h-3.5" /> Back
              </button>
            ) : (
              <button
                onClick={onSwitchToLogin}
                className="px-4 py-2.5 rounded-xl text-xs font-semibold text-slate-400 hover:text-white hover:bg-white/5 transition flex items-center gap-1"
              >
                <ArrowLeft className="w-3.5 h-3.5" /> Back to Login
              </button>
            )}

            {currentStep < STEPS.length - 1 ? (
              <button
                onClick={nextStep}
                className="px-6 py-2.5 rounded-xl text-xs font-bold bg-gradient-to-r from-indigo-600 to-violet-600 text-white shadow-lg shadow-indigo-600/20 flex items-center gap-1.5 transition hover:scale-[1.02] active:scale-[0.98]"
              >
                Continue <ArrowRight className="w-3.5 h-3.5" />
              </button>
            ) : (
              <button
                onClick={handleSubmit}
                disabled={isLoading}
                className="px-6 py-2.5 rounded-xl text-xs font-bold bg-gradient-to-r from-emerald-600 to-teal-600 text-white shadow-lg shadow-emerald-600/20 flex items-center gap-1.5 transition hover:scale-[1.02] active:scale-[0.98] disabled:opacity-70"
              >
                {isLoading ? (
                  <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                ) : (
                  <>
                    <UserPlus className="w-4 h-4" /> Submit Registration
                  </>
                )}
              </button>
            )}
          </div>
        </div>

        <p className="text-center text-[11px] text-slate-600 mt-5">
          © 2026 {COMMUNITY_NAME} — Management Platform
        </p>
      </div>

      {/* Declaration Modal (Optional Detail View) */}
      <DeclarationModal
        isOpen={showDeclarationModal}
        onClose={() => setShowDeclarationModal(false)}
        readOnly
      />
    </div>
  );
};
