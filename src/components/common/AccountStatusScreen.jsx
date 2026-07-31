import React from 'react';
import { useTranslation, Trans } from 'react-i18next';
import { Clock, ShieldX, Loader2, LogOut, RefreshCw } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { COMMUNITY_NAME } from '../../lib/supabase';

// Icon and tone only — the copy lives in the locale files, keyed by status.
const STATES = {
  pending: { icon: Clock, tone: 'text-amber-400' },
  rejected: { icon: ShieldX, tone: 'text-rose-400' },
  provisioning: { icon: Loader2, tone: 'text-indigo-400' },
};

/**
 * Shown when someone is signed in but is not (yet) an approved member.
 * Signing up and being let in are deliberately two different things.
 */
export const AccountStatusScreen = ({ status }) => {
  const { t } = useTranslation();
  const { logout, reloadProfile, reloadingProfile, currentUser, logoImage } = useAuth();
  const key = STATES[status] ? status : 'pending';
  const state = STATES[key];
  const Icon = state.icon;

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex items-center justify-center px-6">
      <div className="w-full max-w-md text-center">
        <img
          src={logoImage}
          alt=""
          className="w-20 h-20 rounded-2xl object-cover mx-auto mb-6 ring-2 ring-white/10"
          onError={(e) => {
            e.currentTarget.style.display = 'none';
          }}
        />

        <Icon
          className={`w-12 h-12 mx-auto mb-4 ${state.tone} ${status === 'provisioning' ? 'animate-spin' : ''}`}
        />

        <h1 className="text-xl font-bold mb-2">{t(`account.${key}Title`)}</h1>
        <p className="text-xs uppercase tracking-widest text-slate-500 mb-5">{COMMUNITY_NAME}</p>
        <p className="text-sm text-slate-400 leading-relaxed mb-2">{t(`account.${key}Body`)}</p>

        {currentUser?.email && (
          <p className="text-xs text-slate-500 mb-8">
            <Trans
              i18nKey="account.signedInAs"
              values={{ email: currentUser.email }}
              components={{ 1: <span className="text-slate-300" /> }}
            />
          </p>
        )}

        <div className="flex items-center justify-center gap-3">
          <button
            onClick={reloadProfile}
            disabled={reloadingProfile}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-sm font-semibold transition disabled:opacity-50"
          >
            <RefreshCw className={`w-4 h-4 ${reloadingProfile ? 'animate-spin' : ''}`} /> {t('account.checkAgain')}
          </button>
          <button
            onClick={logout}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-sm font-semibold transition"
          >
            <LogOut className="w-4 h-4" /> {t('account.signOut')}
          </button>
        </div>
      </div>
    </div>
  );
};
