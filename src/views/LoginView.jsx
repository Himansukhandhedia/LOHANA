import React, { useState, useEffect } from 'react';
import { useTranslation, Trans } from 'react-i18next';
import { validateEmail } from '../lib/validators';
import { COMMUNITY_NAME, JALARAM_BAPA_IMAGE_URL } from '../lib/supabase';
import { auth } from '../lib/api';
import { LanguageSwitcher } from '../components/common/LanguageSwitcher';
import { UserGuide } from '../components/common/UserGuide';
import { ResendConfirmation } from '../components/common/ResendConfirmation';
import { Eye, EyeOff, LogIn, UserPlus, Shield, AlertCircle, KeyRound, CheckCircle2, X, Mail, CheckSquare, Square, BookOpen } from 'lucide-react';

export const LoginView = ({ onLogin, onSwitchToRegister }) => {
  const { t } = useTranslation();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [rememberMe, setRememberMe] = useState(true);
  const [showPassword, setShowPassword] = useState(false);
  const [errors, setErrors] = useState({});
  const [isLoading, setIsLoading] = useState(false);

  // Forgot Password State
  const [showForgotModal, setShowForgotModal] = useState(false);
  const [resetEmail, setResetEmail] = useState('');
  const [resetError, setResetError] = useState(null);
  const [resetSuccess, setResetSuccess] = useState(false);
  const [isResetting, setIsResetting] = useState(false);

  // The walkthrough has to be reachable before anyone has an account — that is
  // exactly who needs it.
  const [showGuide, setShowGuide] = useState(false);
  const [showResend, setShowResend] = useState(false);

  // Remember the email address only. A password belongs in the browser's
  // credential manager, never in localStorage where any script can read it.
  useEffect(() => {
    const savedEmail = localStorage.getItem('lohana_remember_email');
    if (savedEmail) {
      setEmail(savedEmail);
      setRememberMe(true);
    }
    // Clear credentials written by earlier versions of this app.
    localStorage.removeItem('lohana_remember_password');
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    const newErrors = {};

    const emailErr = validateEmail(email);
    if (emailErr) newErrors.email = emailErr;

    if (!password) newErrors.password = t('login.errorPasswordRequired');

    if (Object.keys(newErrors).length > 0) {
      setErrors(newErrors);
      return;
    }

    if (rememberMe) {
      localStorage.setItem('lohana_remember_email', email.trim());
    } else {
      localStorage.removeItem('lohana_remember_email');
    }

    setErrors({});
    setIsLoading(true);

    try {
      await onLogin(email, password);
      // On success the auth listener swaps this screen out; no state update
      // here, the component is about to unmount.
    } catch (err) {
      setErrors({ form: err.message || t('login.errorFailed') });
      setIsLoading(false);
    }
  };

  const handleForgotPasswordSubmit = async (e) => {
    e.preventDefault();
    const emailErr = validateEmail(resetEmail);
    if (emailErr) {
      setResetError(emailErr);
      return;
    }

    setResetError(null);
    setIsResetting(true);

    try {
      await auth.resetPassword(resetEmail);
      setResetSuccess(true);
    } catch (err) {
      setResetError(err.message || t('reset.errorFailed'));
    } finally {
      setIsResetting(false);
    }
  };

  const openForgotModal = () => {
    setResetEmail(email || '');
    setResetError(null);
    setResetSuccess(false);
    setShowForgotModal(true);
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-950 via-indigo-950 to-slate-900 flex items-center justify-center p-4 relative overflow-hidden">
      <div className="absolute top-1/4 -left-32 w-96 h-96 bg-indigo-600/10 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute bottom-1/4 -right-32 w-96 h-96 bg-amber-600/10 rounded-full blur-3xl pointer-events-none" />

      <div className="w-full max-w-md relative z-10">
        {/* Language picker sits above the fold: a member has to be able to
            switch before they can read anything else on this screen. */}
        <div className="flex justify-end mb-3">
          <LanguageSwitcher variant="dark" />
        </div>

        {/* Logo & Brand */}
        <div className="text-center mb-8">
          <div className="w-28 h-28 mx-auto mb-4 bg-white/90 p-1.5 rounded-3xl ring-4 ring-amber-500/50 shadow-2xl flex items-center justify-center overflow-hidden">
            <img
              src={JALARAM_BAPA_IMAGE_URL}
              alt={t('alt.jalaramBapa')}
              onError={e => { e.target.onerror = null; e.target.src = '/images/jalaram_bapa.svg'; }}
              className="w-full h-full object-contain rounded-2xl"
              style={{ imageRendering: '-webkit-optimize-contrast' }}
            />
          </div>
          <h1 className="text-2xl font-black text-white tracking-tight uppercase">
            {COMMUNITY_NAME}
          </h1>
          <p className="text-xs text-amber-400/90 mt-1 font-extrabold tracking-wider uppercase">
            {t('brand.tagline')}
          </p>
          <div className="flex items-center justify-center gap-2 mt-3">
            <span className="inline-flex items-center gap-1 text-[10px] font-bold px-2.5 py-1 rounded-full bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 uppercase">
              <Shield className="w-3 h-3" /> {t('brand.verified')}
            </span>
          </div>
        </div>

        {/* Login Card */}
        <div className="bg-white/5 backdrop-blur-2xl rounded-3xl border border-white/10 shadow-2xl p-7">
          <div className="mb-6">
            <h2 className="text-xl font-extrabold text-white flex items-center gap-2">
              <LogIn className="w-5 h-5 text-indigo-400" /> {t('login.title')}
            </h2>
            <p className="text-xs text-slate-400 mt-1">
              {t('login.subtitle')}
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            {/* Sign-in failure (wrong password, unconfirmed email, network) */}
            {errors.form && (
              <div
                role="alert"
                className="flex items-start gap-2 rounded-xl border border-rose-500/30 bg-rose-500/10 px-3 py-2.5"
              >
                <AlertCircle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
                <p className="text-xs text-rose-300 font-semibold leading-snug">{errors.form}</p>
              </div>
            )}

            {/* Email */}
            <div>
              <label className="block text-xs font-bold text-slate-300 mb-1.5">
                {t('login.emailLabel')}
              </label>
              <input
                type="email"
                autoComplete="email"
                placeholder={t('login.emailPlaceholder')}
                value={email}
                onChange={e => { setEmail(e.target.value); setErrors(prev => ({ ...prev, email: null })); }}
                className={`w-full px-4 py-3 rounded-xl bg-white/5 border text-sm text-white placeholder:text-slate-500 focus:outline-none focus:ring-2 transition ${
                  errors.email
                    ? 'border-rose-500 focus:ring-rose-500/40'
                    : 'border-white/10 focus:ring-indigo-500/40 focus:border-indigo-500/40'
                }`}
              />
              {errors.email && (
                <p className="text-xs text-rose-400 mt-1 flex items-center gap-1">
                  <AlertCircle className="w-3 h-3" /> {errors.email}
                </p>
              )}
            </div>

            {/* Password */}
            <div>
              <label className="block text-xs font-bold text-slate-300 mb-1.5">
                {t('login.passwordLabel')}
              </label>
              <div className="relative">
                <input
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  placeholder={t('login.passwordPlaceholder')}
                  value={password}
                  onChange={e => { setPassword(e.target.value); setErrors(prev => ({ ...prev, password: null })); }}
                  className={`w-full px-4 py-3 pr-12 rounded-xl bg-white/5 border text-sm text-white placeholder:text-slate-500 focus:outline-none focus:ring-2 transition ${
                    errors.password
                      ? 'border-rose-500 focus:ring-rose-500/40'
                      : 'border-white/10 focus:ring-indigo-500/40 focus:border-indigo-500/40'
                  }`}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-3 text-slate-500 hover:text-slate-300 transition"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
              {errors.password && (
                <p className="text-xs text-rose-400 mt-1 flex items-center gap-1">
                  <AlertCircle className="w-3 h-3" /> {errors.password}
                </p>
              )}
            </div>

            {/* Remember Me Checkbox & Forgot Password */}
            <div className="flex items-center justify-between text-xs pt-1">
              <label className="flex items-center gap-2 cursor-pointer text-slate-300 select-none">
                <input
                  type="checkbox"
                  checked={rememberMe}
                  onChange={e => setRememberMe(e.target.checked)}
                  className="sr-only"
                />
                {rememberMe ? (
                  <CheckSquare className="w-4 h-4 text-indigo-400 shrink-0" />
                ) : (
                  <Square className="w-4 h-4 text-slate-500 shrink-0" />
                )}
                <span className="font-semibold">{t('login.rememberEmail')}</span>
              </label>

              <button
                type="button"
                onClick={openForgotModal}
                className="text-indigo-400 hover:text-indigo-300 font-semibold transition"
              >
                {t('login.forgotPassword')}
              </button>
            </div>

            {/* Submit */}
            <button
              type="submit"
              disabled={isLoading}
              className="w-full py-3 rounded-xl font-bold text-sm bg-gradient-to-r from-indigo-600 to-violet-600 hover:from-indigo-500 hover:to-violet-500 text-white shadow-xl shadow-indigo-600/20 flex items-center justify-center gap-2 transition active:scale-[0.98] disabled:opacity-70 mt-2"
            >
              {isLoading ? (
                <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
              ) : (
                <>
                  <LogIn className="w-4 h-4" /> {t('login.submit')}
                </>
              )}
            </button>
          </form>

          {/* Register Link */}
          <div className="mt-6 pt-5 border-t border-white/10 text-center">
            <p className="text-xs text-slate-400">
              {t('login.notRegistered')}
            </p>
            <button
              onClick={onSwitchToRegister}
              className="mt-2 text-sm font-bold text-indigo-400 hover:text-indigo-300 flex items-center justify-center gap-1.5 transition mx-auto"
            >
              <UserPlus className="w-4 h-4" /> {t('login.registerCta')}
            </button>

            <button
              type="button"
              onClick={() => setShowResend(true)}
              className="mt-3 text-xs font-semibold text-slate-400 hover:text-indigo-300 underline underline-offset-2 transition mx-auto block"
            >
              {t('resend.link')}
            </button>

            <button
              type="button"
              onClick={() => setShowGuide(true)}
              className="mt-4 w-full py-2.5 rounded-xl border border-white/15 bg-white/5 hover:bg-white/10 text-slate-200 text-sm font-bold flex items-center justify-center gap-2 transition"
            >
              <BookOpen className="w-4 h-4" /> {t('guide.open')}
            </button>
          </div>
        </div>

        {/* Footer. The privacy policy is linked from the first screen because
            both app stores require it to be reachable without signing in — and
            because somebody deciding whether to register should be able to read
            it before they hand over their family's details. */}
        <div className="text-center mt-6 space-y-1">
          <p className="text-[11px] text-slate-600">
            {t('footer.rights', { community: COMMUNITY_NAME })}
          </p>
          <p className="flex items-center justify-center gap-3">
            <a
              href="/install.html"
              className="text-[11px] text-slate-500 hover:text-indigo-400 underline underline-offset-2 transition"
            >
              {t('footer.getApp')}
            </a>
            <span className="text-slate-700" aria-hidden="true">&middot;</span>
            <a
              href="/privacy.html"
              target="_blank"
              rel="noopener noreferrer"
              className="text-[11px] text-slate-500 hover:text-indigo-400 underline underline-offset-2 transition"
            >
              {t('footer.privacy')}
            </a>
          </p>
        </div>
      </div>

      {showGuide && <UserGuide onClose={() => setShowGuide(false)} />}

      {showResend && (
        <ResendConfirmation initialEmail={email} onClose={() => setShowResend(false)} />
      )}

      {/* FORGOT PASSWORD RESET MODAL */}
      {showForgotModal && (
        <div className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-md flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-800 rounded-3xl shadow-2xl border border-slate-200 dark:border-slate-700 w-full max-w-md overflow-hidden animate-in fade-in zoom-in-95 duration-200">
            <div className="flex items-center justify-between p-5 border-b border-slate-100 dark:border-slate-700">
              <h3 className="font-extrabold text-slate-900 dark:text-white text-base flex items-center gap-2">
                <KeyRound className="w-5 h-5 text-indigo-500" /> {t('reset.title')}
              </h3>
              <button
                onClick={() => setShowForgotModal(false)}
                className="text-slate-400 hover:text-slate-600 p-1.5 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-700 transition"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6">
              {!resetSuccess ? (
                <form onSubmit={handleForgotPasswordSubmit} className="space-y-4">
                  <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                    {t('reset.intro')}
                  </p>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                      {t('reset.emailLabel')}
                    </label>
                    <div className="relative">
                      <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
                      <input
                        type="email"
                        required
                        placeholder={t('reset.emailPlaceholder')}
                        value={resetEmail}
                        onChange={e => { setResetEmail(e.target.value); setResetError(null); }}
                        className={`w-full pl-10 pr-4 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-900 border text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 ${
                          resetError ? 'border-rose-500' : 'border-slate-200 dark:border-slate-700'
                        }`}
                      />
                    </div>
                    {resetError && (
                      <p className="text-xs text-rose-500 mt-1 flex items-center gap-1">
                        <AlertCircle className="w-3 h-3" /> {resetError}
                      </p>
                    )}
                  </div>

                  <div className="flex justify-end gap-2 pt-2 border-t border-slate-100 dark:border-slate-700">
                    <button
                      type="button"
                      onClick={() => setShowForgotModal(false)}
                      className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700"
                    >
                      {t('common.cancel')}
                    </button>
                    <button
                      type="submit"
                      disabled={isResetting}
                      className="px-5 py-2 rounded-xl text-xs font-bold bg-indigo-600 hover:bg-indigo-700 text-white shadow-md shadow-indigo-600/20 flex items-center gap-1.5 transition disabled:opacity-70"
                    >
                      {isResetting ? (
                        <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                      ) : (
                        t('reset.send')
                      )}
                    </button>
                  </div>
                </form>
              ) : (
                <div className="text-center py-4 space-y-4">
                  <div className="w-16 h-16 rounded-full bg-emerald-500/10 text-emerald-500 flex items-center justify-center mx-auto">
                    <CheckCircle2 className="w-10 h-10" />
                  </div>
                  <h4 className="font-extrabold text-slate-900 dark:text-white text-base">
                    {t('reset.sentTitle')}
                  </h4>
                  <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                    <Trans
                      i18nKey="reset.sentBody"
                      values={{ email: resetEmail }}
                      components={{
                        1: <strong className="text-indigo-600 dark:text-indigo-400" />,
                      }}
                    />
                  </p>
                  <button
                    onClick={() => setShowForgotModal(false)}
                    className="w-full py-2.5 rounded-xl font-bold text-xs bg-indigo-600 hover:bg-indigo-700 text-white shadow-md transition"
                  >
                    {t('reset.back')}
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

    </div>
  );
};
