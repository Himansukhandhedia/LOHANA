import React, { useState } from 'react';
import { useTranslation, Trans } from 'react-i18next';
import { auth } from '../../lib/api';
import { validateEmail } from '../../lib/validators';
import { MailCheck, X, CheckCircle2, AlertCircle } from 'lucide-react';

/**
 * "Send the confirmation email again."
 *
 * A member cannot sign in until they confirm their address, so if that first
 * email is filtered, delayed or sent to a mistyped address, they are stuck with
 * no way forward and no way to tell anyone. This is that way forward.
 *
 * Supabase answers the same whether or not the address is registered, so the
 * success message deliberately says "if that address is registered" rather
 * than confirming one exists.
 */
export const ResendConfirmation = ({ initialEmail = '', onClose }) => {
  const { t } = useTranslation();
  const [email, setEmail] = useState(initialEmail);
  const [error, setError] = useState(null);
  const [sent, setSent] = useState(false);
  const [busy, setBusy] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    const invalid = validateEmail(email);
    if (invalid) {
      setError(invalid);
      return;
    }
    setBusy(true);
    setError(null);
    try {
      await auth.resendConfirmation(email);
      setSent(true);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[85] bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4">
      <div
        role="dialog"
        aria-modal="true"
        aria-label={t('resend.title')}
        className="w-full max-w-sm rounded-3xl bg-white dark:bg-slate-900 shadow-2xl overflow-hidden"
      >
        <div className="flex items-center justify-between px-5 py-3 border-b border-slate-200 dark:border-slate-800">
          <h3 className="text-sm font-extrabold text-slate-900 dark:text-white">
            {t('resend.title')}
          </h3>
          <button
            type="button"
            onClick={onClose}
            aria-label={t('common.close')}
            className="p-2 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-500 hover:text-slate-900 dark:hover:text-white transition"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5">
          {sent ? (
            <div className="text-center py-2 space-y-3">
              <div className="w-14 h-14 rounded-full bg-emerald-500/10 text-emerald-500 flex items-center justify-center mx-auto">
                <CheckCircle2 className="w-8 h-8" />
              </div>
              <h4 className="font-extrabold text-slate-900 dark:text-white text-sm">
                {t('resend.sentTitle')}
              </h4>
              <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                <Trans
                  i18nKey="resend.sentBody"
                  values={{ email }}
                  components={{ 1: <strong className="text-indigo-600 dark:text-indigo-400" /> }}
                />
              </p>
              <p className="text-[11px] text-amber-600 dark:text-amber-400 leading-relaxed">
                {t('resend.spamHint')}
              </p>
              <button
                type="button"
                onClick={onClose}
                className="w-full py-2.5 rounded-xl font-bold text-xs bg-indigo-600 hover:bg-indigo-700 text-white shadow-md transition"
              >
                {t('resend.back')}
              </button>
            </div>
          ) : (
            <form onSubmit={submit} className="space-y-3">
              <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                {t('resend.intro')}
              </p>

              <input
                type="email"
                value={email}
                onChange={(e) => { setEmail(e.target.value); setError(null); }}
                placeholder={t('login.emailPlaceholder')}
                autoComplete="email"
                className="w-full px-3 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm text-slate-900 dark:text-white outline-none focus:ring-2 focus:ring-indigo-500 transition"
              />

              {error && (
                <p className="flex items-start gap-1.5 text-[11px] font-semibold text-rose-600 dark:text-rose-400">
                  <AlertCircle className="w-3.5 h-3.5 shrink-0 mt-px" /> {error}
                </p>
              )}

              <button
                type="submit"
                disabled={busy}
                className="w-full py-2.5 rounded-xl font-bold text-xs bg-indigo-600 hover:bg-indigo-700 disabled:opacity-60 text-white shadow-md flex items-center justify-center gap-2 transition"
              >
                {busy ? (
                  <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                ) : (
                  <><MailCheck className="w-4 h-4" /> {t('resend.send')}</>
                )}
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};
