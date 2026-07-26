import React, { useState } from 'react';
import { validateEmail, validatePhone, validatePassword, validateConfirmPassword, validateRequired } from '../lib/validators';
import { DeclarationModal } from '../components/common/DeclarationModal';
import { UserPlus, ArrowLeft, ArrowRight, Check, AlertCircle, Eye, EyeOff, Shield, Home, User, FileText, CheckCircle2, Clock, Sparkles } from 'lucide-react';

const STEPS = ['Account', 'Family Details', 'Declaration', 'Review & Submit'];

// Top-level InputField component to prevent remounting and focus loss on keystroke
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
  const [showDeclaration, setShowDeclaration] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [isSubmitted, setIsSubmitted] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [errors, setErrors] = useState({});

  // Form Data
  const [formData, setFormData] = useState({
    full_name: '',
    email: '',
    phone: '',
    password: '',
    confirm_password: '',
    family_name: '',
    address: '',
    house_no: '',
    area_zone: '',
    declaration_accepted: false,
    declaration_accepted_at: null,
  });

  const update = (field, value) => {
    setFormData(prev => ({ ...prev, [field]: value }));
    setErrors(prev => ({ ...prev, [field]: null }));
  };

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
      const famErr = validateRequired(formData.family_name, 'Family name');
      if (famErr) newErrors.family_name = famErr;
    }

    if (step === 2) {
      if (!formData.declaration_accepted) {
        newErrors.declaration = 'You must accept the confidentiality declaration';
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

  const handleDeclarationAccept = () => {
    update('declaration_accepted', true);
    update('declaration_accepted_at', new Date().toISOString());
    setShowDeclaration(false);
    setErrors(prev => ({ ...prev, declaration: null }));
  };

  const handleSubmit = () => {
    if (!validateStep(currentStep)) return;
    setIsLoading(true);
    setTimeout(() => {
      onRegister(formData);
      setIsLoading(false);
      setIsSubmitted(true);
    }, 1200);
  };

  // Submitted — Pending Approval Screen
  if (isSubmitted) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-950 via-indigo-950 to-slate-900 flex items-center justify-center p-4">
        <div className="w-full max-w-md text-center">
          <div className="w-24 h-24 rounded-full bg-gradient-to-br from-amber-500 to-orange-600 flex items-center justify-center mx-auto mb-6 shadow-2xl shadow-amber-500/20">
            <Clock className="w-10 h-10 text-white" />
          </div>
          <h1 className="text-2xl font-black text-white mb-3">Registration Submitted!</h1>
          <p className="text-sm text-slate-400 leading-relaxed mb-6">
            Your registration request has been submitted successfully and is <strong className="text-amber-400">pending administrator approval</strong>. You will be notified once your account is reviewed and activated.
          </p>
          <div className="bg-white/5 backdrop-blur-xl rounded-2xl border border-white/10 p-4 text-left space-y-2 mb-6">
            <div className="flex justify-between text-xs">
              <span className="text-slate-500">Name</span>
              <span className="text-white font-semibold">{formData.full_name}</span>
            </div>
            <div className="flex justify-between text-xs">
              <span className="text-slate-500">Email</span>
              <span className="text-white font-semibold">{formData.email}</span>
            </div>
            <div className="flex justify-between text-xs">
              <span className="text-slate-500">Family</span>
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
                <h2 className="text-lg font-extrabold text-white">Account Details</h2>
              </div>
              <InputField
                label="Full Name"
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

          {/* Step 1: Family Details */}
          {currentStep === 1 && (
            <div className="space-y-4 animate-in fade-in duration-200">
              <div className="flex items-center gap-2 mb-2">
                <Home className="w-5 h-5 text-indigo-400" />
                <h2 className="text-lg font-extrabold text-white">Family & Household</h2>
              </div>
              <InputField
                label="Family Name / Surname"
                field="family_name"
                placeholder="e.g. Shah Household"
                value={formData.family_name}
                onChange={update}
                error={errors.family_name}
              />
              <div className="grid grid-cols-2 gap-3">
                <InputField
                  label="House / Flat No."
                  field="house_no"
                  placeholder="e.g. 402"
                  required={false}
                  value={formData.house_no}
                  onChange={update}
                  error={errors.house_no}
                />
                <InputField
                  label="Area / Zone"
                  field="area_zone"
                  placeholder="e.g. North Zone"
                  required={false}
                  value={formData.area_zone}
                  onChange={update}
                  error={errors.area_zone}
                />
              </div>
              <InputField
                label="Full Address"
                field="address"
                placeholder="402, Royal Residency, MG Road"
                required={false}
                value={formData.address}
                onChange={update}
                error={errors.address}
              />
            </div>
          )}

          {/* Step 2: Declaration */}
          {currentStep === 2 && (
            <div className="space-y-5 animate-in fade-in duration-200">
              <div className="flex items-center gap-2 mb-2">
                <FileText className="w-5 h-5 text-indigo-400" />
                <h2 className="text-lg font-extrabold text-white">Legal Declaration</h2>
              </div>

              <div className="bg-amber-500/5 border border-amber-500/20 rounded-2xl p-4 text-xs text-amber-300/80 leading-relaxed">
                <p className="font-semibold text-amber-300 mb-1 flex items-center gap-1">
                  <Shield className="w-3.5 h-3.5" /> Mandatory Confidentiality Declaration
                </p>
                As per community regulations and data protection laws, you are required to read and accept the Confidentiality & Data Use Declaration before your registration can be processed. This ensures all personal data is used strictly for community welfare purposes.
              </div>

              {formData.declaration_accepted ? (
                <div className="bg-emerald-500/10 border border-emerald-500/30 rounded-2xl p-4 flex items-center gap-3">
                  <div className="p-2 rounded-xl bg-emerald-500/20">
                    <CheckCircle2 className="w-5 h-5 text-emerald-400" />
                  </div>
                  <div>
                    <p className="text-sm font-bold text-emerald-300">Declaration Accepted</p>
                    <p className="text-xs text-emerald-400/70">
                      Accepted on {new Date(formData.declaration_accepted_at).toLocaleString()}
                    </p>
                  </div>
                </div>
              ) : (
                <button
                  onClick={() => setShowDeclaration(true)}
                  className="w-full py-4 rounded-2xl border-2 border-dashed border-indigo-500/30 hover:border-indigo-500/60 bg-indigo-500/5 text-indigo-300 font-bold text-sm flex items-center justify-center gap-2 transition hover:bg-indigo-500/10"
                >
                  <Shield className="w-5 h-5" /> Open & Read Declaration
                </button>
              )}

              {errors.declaration && (
                <p className="text-xs text-rose-400 flex items-center gap-1">
                  <AlertCircle className="w-3 h-3" /> {errors.declaration}
                </p>
              )}
            </div>
          )}

          {/* Step 3: Review & Submit */}
          {currentStep === 3 && (
            <div className="space-y-4 animate-in fade-in duration-200">
              <div className="flex items-center gap-2 mb-2">
                <Sparkles className="w-5 h-5 text-indigo-400" />
                <h2 className="text-lg font-extrabold text-white">Review & Submit</h2>
              </div>

              <p className="text-xs text-slate-400">
                Please review your details before submitting. Your registration will be reviewed by an administrator.
              </p>

              <div className="space-y-2 bg-white/5 rounded-2xl border border-white/10 p-4">
                {[
                  ['Full Name', formData.full_name],
                  ['Email', formData.email],
                  ['Mobile', formData.phone],
                  ['Family Name', formData.family_name],
                  ['Address', formData.address || '—'],
                  ['House No.', formData.house_no || '—'],
                  ['Area/Zone', formData.area_zone || '—'],
                  ['Declaration', formData.declaration_accepted ? '✅ Accepted' : '❌ Not Accepted'],
                ].map(([label, value]) => (
                  <div key={label} className="flex justify-between text-xs py-1.5 border-b border-white/5 last:border-0">
                    <span className="text-slate-500 font-medium">{label}</span>
                    <span className="text-white font-semibold text-right max-w-[60%] truncate">{value}</span>
                  </div>
                ))}
              </div>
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
          © 2026 Lohana Community Management Platform
        </p>
      </div>

      {/* Declaration Modal */}
      <DeclarationModal
        isOpen={showDeclaration}
        onClose={() => setShowDeclaration(false)}
        onAccept={handleDeclarationAccept}
      />
    </div>
  );
};
