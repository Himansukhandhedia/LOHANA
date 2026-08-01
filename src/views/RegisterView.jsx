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
  fieldLabel,
} from '../lib/validators';
import { TALUKAS, villagesForTaluka, FIXED_DISTRICT, FIXED_STATE } from '../lib/bharuchGeo';
import { SearchableSelect } from '../components/common/SearchableSelect';
import { useTranslation, Trans } from 'react-i18next';
import { DeclarationModal } from '../components/common/DeclarationModal';
import { LanguageSwitcher } from '../components/common/LanguageSwitcher';
import { COMMUNITY_NAME } from '../lib/supabase';
import { UserPlus, ArrowLeft, ArrowRight, Check, AlertCircle, Eye, EyeOff, Shield, Home, User, FileText, CheckCircle2, Clock, Sparkles } from 'lucide-react';

// Keys into `register.steps.*`; the labels themselves come from the locale.
const STEPS = ['account', 'household', 'address', 'privacy', 'review'];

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
  const { t } = useTranslation();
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
    surname: '',
    family_name: '',
    // Address, in parts. `address` is composed from these on submit.
    house_no: '',
    building_name: '',
    street_area: '',
    landmark: '',
    taluka: '',
    village: '',
    // District and state are not asked for — the samaj covers Bharuch only.
    city: '',
    district: FIXED_DISTRICT,
    state: FIXED_STATE,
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
      if (!householdNameEdited && ['surname', 'full_name'].includes(field)) {
        const activeSurname = nextData.surname.trim();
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
      const nameErr = validateRequired(formData.full_name, fieldLabel('Full name'));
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
      const surnameErr = validateRequired(formData.surname, fieldLabel('Surname'));
      if (surnameErr) newErrors.surname = surnameErr;
      const famErr = validateRequired(formData.family_name, fieldLabel('Household identifier'));
      if (famErr) newErrors.family_name = famErr;
    }

    // The address is the whole point of a community directory, so it is
    // validated rather than left optional as it was before.
    if (step === 2) {
      Object.assign(newErrors, validateAddress(formData).errors);
    }

    if (step === 3) {
      if (!formData.declaration_accepted) {
        newErrors.declaration = t('register.privacy.mustAccept');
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
      setErrors(prev => ({ ...prev, form: err.message || t('register.failed') }));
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
          <h1 className="text-2xl font-black text-white mb-3">{t('register.submitted.title')}</h1>
          <p className="text-sm text-slate-400 leading-relaxed mb-6">
            <Trans
              i18nKey="register.submitted.body"
              components={{ 1: <strong className="text-amber-400" /> }}
            />
          </p>
          {needsEmailConfirmation && (
            <p className="text-sm text-indigo-300 leading-relaxed mb-6 rounded-2xl border border-indigo-500/30 bg-indigo-500/10 p-4">
              <Trans
                i18nKey="register.submitted.confirmNotice"
                values={{ email: formData.email }}
                components={{ 1: <strong />, 3: <span className="font-semibold" /> }}
              />
            </p>
          )}
          <div className="bg-white/5 backdrop-blur-xl rounded-2xl border border-white/10 p-4 text-left space-y-2 mb-6">
            <div className="flex justify-between text-xs">
              <span className="text-slate-500">{t('register.submitted.name')}</span>
              <span className="text-white font-semibold">{formData.full_name}</span>
            </div>
            <div className="flex justify-between text-xs">
              <span className="text-slate-500">{t('register.submitted.surname')}</span>
              <span className="text-white font-semibold">{formData.surname}</span>
            </div>
            <div className="flex justify-between text-xs">
              <span className="text-slate-500">{t('register.submitted.household')}</span>
              <span className="text-white font-semibold">{formData.family_name}</span>
            </div>
            <div className="flex justify-between text-xs">
              <span className="text-slate-500">{t('register.submitted.status')}</span>
              <span className="text-amber-400 font-bold flex items-center gap-1">
                <Clock className="w-3 h-3" /> {t('register.submitted.pendingApproval')}
              </span>
            </div>
          </div>
          <button
            onClick={onSwitchToLogin}
            className="px-6 py-3 rounded-xl text-sm font-bold bg-gradient-to-r from-indigo-600 to-violet-600 text-white shadow-lg transition hover:scale-[1.02] active:scale-[0.98]"
          >
            {t('register.submitted.returnToLogin')}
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
            {t('register.brandTitle')}
          </h1>
          <p className="text-xs text-indigo-300/70 mt-1 font-medium">
            {t('register.brandSubtitle')}
          </p>
          <p className="text-[11px] text-slate-400/80 mt-2 leading-relaxed max-w-sm mx-auto">
            {t('register.brandNote')}
          </p>
        </div>

        {/* Members must be able to switch language before filling the form. */}
        <div className="flex justify-end mb-3">
          <LanguageSwitcher variant="dark" />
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
                  {t(`register.steps.${step}`)}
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
                <h2 className="text-lg font-extrabold text-white">{t('register.account.heading')}</h2>
              </div>
              <InputField
                label={t('register.account.fullName')}
                field="full_name"
                placeholder={t('register.account.fullNamePlaceholder')}
                value={formData.full_name}
                onChange={update}
                error={errors.full_name}
              />
              <InputField
                label={t('register.account.email')}
                field="email"
                type="email"
                placeholder={t('register.account.emailPlaceholder')}
                value={formData.email}
                onChange={update}
                error={errors.email}
              />
              <InputField
                label={t('register.account.mobile')}
                field="phone"
                type="tel"
                placeholder={t('register.account.mobilePlaceholder')}
                value={formData.phone}
                onChange={update}
                error={errors.phone}
              />
              <InputField
                label={t('register.account.password')}
                field="password"
                placeholder={t('register.account.passwordPlaceholder')}
                isPassword
                showPw={showPassword}
                togglePw={() => setShowPassword(!showPassword)}
                value={formData.password}
                onChange={update}
                error={errors.password}
              />
              <InputField
                label={t('register.account.confirmPassword')}
                field="confirm_password"
                placeholder={t('register.account.confirmPlaceholder')}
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
                <h2 className="text-lg font-extrabold text-white">{t('register.household.heading')}</h2>
              </div>

              {/* Free text, not a picker. No fixed list can hold every Lohana
                  surname or every accepted spelling of one, and a member whose
                  name is missing must never be stuck. The community names are
                  offered as suggestions only — anything typed is accepted. */}
              <div>
                <label className="block text-xs font-bold text-slate-300 mb-1.5">
                  {t('register.household.surname')} <span className="text-rose-400">*</span>
                </label>
                <input
                  type="text"
                  list="community-surnames"
                  autoComplete="family-name"
                  placeholder={t('register.household.surnamePlaceholder')}
                  value={formData.surname}
                  onChange={e => update('surname', e.target.value)}
                  className={`w-full px-4 py-3 rounded-xl bg-white/5 border text-sm text-white placeholder:text-slate-500 focus:outline-none focus:ring-2 transition ${
                    errors.surname
                      ? 'border-rose-500 focus:ring-rose-500/40'
                      : 'border-white/10 focus:ring-indigo-500/40 focus:border-indigo-500/40'
                  }`}
                />
                <datalist id="community-surnames">
                  {COMMUNITY_SURNAMES.map(s => <option key={s} value={s} />)}
                </datalist>
                {errors.surname && (
                  <p className="text-xs text-rose-400 mt-1 flex items-center gap-1">
                    <AlertCircle className="w-3 h-3" /> {errors.surname}
                  </p>
                )}
              </div>

              {/* Household Identifier */}
              <InputField
                label={t('register.household.identifier')}
                field="family_name"
                placeholder={t('register.household.identifierPlaceholder')}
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
                <h2 className="text-lg font-extrabold text-white">{t('register.address.heading')}</h2>
              </div>
              <p className="text-xs text-slate-400 -mt-2">
                Entered once, in parts — the community directory assembles the full address for you.
              </p>

              <div className="grid grid-cols-2 gap-3">
                <InputField
                  label={t('register.address.houseNo')}
                  field="house_no"
                  placeholder={t('register.address.houseNoPlaceholder')}
                  value={formData.house_no}
                  onChange={update}
                  error={errors.house_no}
                />
                <InputField
                  label={t('register.address.building')}
                  field="building_name"
                  placeholder={t('register.address.buildingPlaceholder')}
                  required={false}
                  value={formData.building_name}
                  onChange={update}
                />
              </div>

              <InputField
                label={t('register.address.street')}
                field="street_area"
                placeholder={t('register.address.streetPlaceholder')}
                value={formData.street_area}
                onChange={update}
                error={errors.street_area}
              />

              <InputField
                label={t('register.address.landmark')}
                field="landmark"
                placeholder={t('register.address.landmarkPlaceholder')}
                required={false}
                value={formData.landmark}
                onChange={update}
              />

              {/* Taluka first: it scopes the village list, which otherwise runs
                  to hundreds of names across the whole district. */}
              <div className="grid grid-cols-2 gap-3">
                <SearchableSelect
                  label={t('register.address.taluka')}
                  value={formData.taluka}
                  onChange={v => {
                    update('taluka', v);
                    // A village from the previous taluka would be wrong here.
                    if (formData.village) update('village', '');
                  }}
                  options={TALUKAS}
                  placeholder={t('register.address.talukaPlaceholder')}
                  error={errors.taluka}
                  allowCustom={false}
                />
                <SearchableSelect
                  label={t('register.address.village')}
                  value={formData.village}
                  onChange={v => update('village', v)}
                  options={villagesForTaluka(formData.taluka)}
                  placeholder={
                    formData.taluka
                      ? t('register.address.villagePlaceholder')
                      : t('register.address.selectTalukaFirst')
                  }
                  error={errors.village}
                  disabled={!formData.taluka}
                />
              </div>

              {/* District and state are fixed: the samaj covers Bharuch only. */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-300 mb-1.5">
                    {t('register.address.district')}
                  </label>
                  <div className="w-full px-4 py-3 rounded-xl bg-white/5 border border-white/10 text-sm text-slate-400">
                    {FIXED_DISTRICT}, {FIXED_STATE}
                  </div>
                </div>
                <InputField
                  label={t('register.address.pincode')}
                  field="pincode"
                  placeholder={t('register.address.pincodePlaceholder')}
                  required={true}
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
                <h2 className="text-lg font-extrabold text-white">{t('register.privacy.heading')}</h2>
              </div>

              <div className="bg-white/5 border border-white/10 rounded-2xl p-5 space-y-4">
                <div className="flex items-start gap-3">
                  <div className="p-2.5 rounded-2xl bg-indigo-500/20 text-indigo-400 shrink-0">
                    <Shield className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="font-extrabold text-white text-sm">{t('register.privacy.commitmentTitle')}</h3>
                    <p className="text-xs text-slate-400 mt-1 leading-relaxed">
                      {t('register.privacy.commitmentBody', { community: COMMUNITY_NAME })}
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
                    {t('register.privacy.consentLabel', { community: COMMUNITY_NAME })}
                  </span>
                </label>

                <div className="flex justify-end">
                  <button
                    type="button"
                    onClick={() => setShowDeclarationModal(true)}
                    className="text-xs text-indigo-400 hover:text-indigo-300 font-bold underline transition flex items-center gap-1"
                  >
                    {t('register.privacy.readFullTerms')}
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
                <h2 className="text-lg font-extrabold text-white">{t('register.review.heading')}</h2>
              </div>

              <p className="text-xs text-slate-400">
                {t('register.review.intro')}
              </p>

              <div className="space-y-2 bg-white/5 rounded-2xl border border-white/10 p-4">
                {[
                  [t('register.review.familyHead'), formData.full_name],
                  [t('register.review.email'), formData.email],
                  [t('register.review.mobile'), formData.phone],
                  [t('register.review.surname'), formData.surname],
                  [t('register.review.householdName'), formData.family_name],
                  [t('register.review.taluka'), formData.taluka],
                  [t('register.review.village'), formData.village],
                  [t('register.review.privacyConsent'), formData.declaration_accepted ? '✅ ' + t('register.review.agreed') : '❌ ' + t('register.review.pendingConsent')],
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
                    {t('register.review.residentialAddress')}
                  </span>
                  <button
                    type="button"
                    onClick={() => setCurrentStep(2)}
                    className="text-[11px] font-bold text-indigo-400 hover:text-indigo-300 underline transition"
                  >
                    {t('register.review.edit')}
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
                <ArrowLeft className="w-3.5 h-3.5" /> {t('register.nav.back')}
              </button>
            ) : (
              <button
                onClick={onSwitchToLogin}
                className="px-4 py-2.5 rounded-xl text-xs font-semibold text-slate-400 hover:text-white hover:bg-white/5 transition flex items-center gap-1"
              >
                <ArrowLeft className="w-3.5 h-3.5" /> {t('register.nav.backToLogin')}
              </button>
            )}

            {currentStep < STEPS.length - 1 ? (
              <button
                onClick={nextStep}
                className="px-6 py-2.5 rounded-xl text-xs font-bold bg-gradient-to-r from-indigo-600 to-violet-600 text-white shadow-lg shadow-indigo-600/20 flex items-center gap-1.5 transition hover:scale-[1.02] active:scale-[0.98]"
              >
                {t('register.nav.continue')} <ArrowRight className="w-3.5 h-3.5" />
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
                    <UserPlus className="w-4 h-4" /> {t('register.nav.submit')}
                  </>
                )}
              </button>
            )}
          </div>
        </div>

        <p className="text-center text-[11px] text-slate-600 mt-5">
          {t('register.footer', { community: COMMUNITY_NAME })}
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
