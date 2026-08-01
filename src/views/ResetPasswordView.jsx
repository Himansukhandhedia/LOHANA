import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { validatePassword, validateConfirmPassword } from '../lib/validators';
import { COMMUNITY_NAME, JALARAM_BAPA_IMAGE_URL } from '../lib/supabase';
import { useAuth } from '../context/AuthContext';
import { LanguageSwitcher } from '../components/common/LanguageSwitcher';
import { KeyRound, Eye, EyeOff, AlertCircle, CheckCircle2 } from 'lucide-react';

/**
 * Shown when a member arrives from a password-reset link.
 *
 * Supabase consumes the recovery token on load and signs them in silently, so
 * without this screen they would land on the feed having never chosen a new
 * password — and be locked out again next time.
 */
export const ResetPasswordView = () => {
  const { t } = useTranslation();
  const { completePasswordRecovery, logout } = useAuth();

  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);
  const [done, setDone] = useState(false);

  const submit = async (e) => {
    e.preventDefault();

    const next = {};
    const pwErr = validatePassword(password);
    if (pwErr) next.password = pwErr;
    const confirmErr = validateConfirmPassword(password, confirm);
    if (confirmErr) next.confirm = confirmErr;

    if (Object.keys(next).length) {
      setErrors(next);
      return;
    }

    setErrors({});
    setSaving(true);
    try {
      await completePasswordRecovery(password);
      setDone(true);
    } catch (err) {
      setErrors({ form: err.message });
      setSaving(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-950 via-indigo-950 to-slate-900 flex items-center justify-center p-4">
      <div className="w-full max-w-md">
        <div className="flex justify-end mb-3">
          <LanguageSwitcher variant="dark" />
        </div>

        <div className="text-center mb-6">
          <div className="w-20 h-20 mx-auto mb-4 bg-white/90 p-1.5 rounded-3xl ring-4 ring-amber-500/50 shadow-2xl flex items-center justify-center overflow-hidden">
            <img
              src={JALARAM_BAPA_IMAGE_URL}
              alt={t('alt.jalaramBapa')}
              onError={e => { e.target.onerror = null; e.target.src = '/images/jalaram_bapa.svg'; }}
              className="w-full h-full object-contain rounded-2xl"
            />
          </div>
          <h1 className="text-lg font-black text-white uppercase tracking-tight">{COMMUNITY_NAME}</h1>
        </div>

        <div className="bg-white/5 backdrop-blur-2xl rounded-3xl border border-white/10 shadow-2xl p-7">
          {done ? (
            <div className="text-center space-y-4">
              <div className="w-16 h-16 rounded-full bg-emerald-500/10 text-emerald-400 flex items-center justify-center mx-auto">
                <CheckCircle2 className="w-10 h-10" />
              </div>
              <h2 className="text-lg font-extrabold text-white">{t('resetPassword.doneTitle')}</h2>
              <p className="text-xs text-slate-400 leading-relaxed">{t('resetPassword.doneBody')}</p>
            </div>
          ) : (
            <>
              <div className="mb-6">
                <h2 className="text-xl font-extrabold text-white flex items-center gap-2">
                  <KeyRound className="w-5 h-5 text-indigo-400" /> {t('resetPassword.title')}
                </h2>
                <p className="text-xs text-slate-400 mt-1">{t('resetPassword.subtitle')}</p>
              </div>

              <form onSubmit={submit} className="space-y-4">
                {errors.form && (
                  <div role="alert" className="flex items-start gap-2 rounded-xl border border-rose-500/30 bg-rose-500/10 px-3 py-2.5">
                    <AlertCircle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
                    <p className="text-xs text-rose-300 font-semibold">{errors.form}</p>
                  </div>
                )}

                <div>
                  <label className="block text-xs font-bold text-slate-300 mb-1.5">
                    {t('resetPassword.newPassword')}
                  </label>
                  <div className="relative">
                    <input
                      type={showPassword ? 'text' : 'password'}
                      autoComplete="new-password"
                      placeholder={t('register.account.passwordPlaceholder')}
                      value={password}
                      onChange={e => { setPassword(e.target.value); setErrors(p => ({ ...p, password: null })); }}
                      className={`w-full px-4 py-3 pr-12 rounded-xl bg-white/5 border text-sm text-white placeholder:text-slate-500 focus:outline-none focus:ring-2 transition ${
                        errors.password ? 'border-rose-500 focus:ring-rose-500/40' : 'border-white/10 focus:ring-indigo-500/40'
                      }`}
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(v => !v)}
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

                <div>
                  <label className="block text-xs font-bold text-slate-300 mb-1.5">
                    {t('resetPassword.confirmPassword')}
                  </label>
                  <input
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="new-password"
                    placeholder={t('register.account.confirmPlaceholder')}
                    value={confirm}
                    onChange={e => { setConfirm(e.target.value); setErrors(p => ({ ...p, confirm: null })); }}
                    className={`w-full px-4 py-3 rounded-xl bg-white/5 border text-sm text-white placeholder:text-slate-500 focus:outline-none focus:ring-2 transition ${
                      errors.confirm ? 'border-rose-500 focus:ring-rose-500/40' : 'border-white/10 focus:ring-indigo-500/40'
                    }`}
                  />
                  {errors.confirm && (
                    <p className="text-xs text-rose-400 mt-1 flex items-center gap-1">
                      <AlertCircle className="w-3 h-3" /> {errors.confirm}
                    </p>
                  )}
                </div>

                <button
                  type="submit"
                  disabled={saving}
                  className="w-full py-3 rounded-xl font-bold text-sm bg-gradient-to-r from-indigo-600 to-violet-600 hover:from-indigo-500 hover:to-violet-500 text-white shadow-xl flex items-center justify-center gap-2 transition active:scale-[0.98] disabled:opacity-70"
                >
                  {saving
                    ? <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                    : <><KeyRound className="w-4 h-4" /> {t('resetPassword.submit')}</>}
                </button>
              </form>

              <button
                type="button"
                onClick={logout}
                className="w-full mt-4 text-xs font-semibold text-slate-400 hover:text-slate-200 transition"
              >
                {t('resetPassword.cancel')}
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
};
