import React from 'react';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../../context/AuthContext';
import { Shield, ChevronDown } from 'lucide-react';

/**
 * Says which role the member is currently acting in.
 *
 * The navigation already changes with the active role — administration
 * disappears when a super admin drops to family head — but nothing said so.
 * Someone who had switched, or who never realised they could, had to infer it
 * from which menu items were missing.
 *
 * Hidden for members with only one role, where there is nothing to be confused
 * about, and styled by role so the difference registers before it is read.
 */

const TONES = {
  super_admin: 'bg-rose-600 text-white',
  admin: 'bg-indigo-600 text-white',
  content_manager: 'bg-violet-600 text-white',
  user: 'bg-emerald-600 text-white',
};

export const ActiveRoleBar = () => {
  const { t } = useTranslation();
  const { currentRole, authorizedRoles, switchRole } = useAuth();

  if (!authorizedRoles || authorizedRoles.length <= 1) return null;

  const tone = TONES[currentRole] || TONES.user;

  return (
    <div className={`${tone} px-4 py-1.5`}>
      <div className="max-w-6xl mx-auto flex items-center justify-between gap-3">
        <p className="text-[11px] font-bold flex items-center gap-1.5 min-w-0">
          <Shield className="w-3.5 h-3.5 shrink-0" />
          <span className="opacity-80">{t('roleSwitcher.actingAs')}</span>
          <span className="truncate">{t(`roles.${currentRole}`)}</span>
        </p>

        <div className="relative shrink-0">
          <select
            value={currentRole}
            onChange={(e) => switchRole(e.target.value)}
            aria-label={t('roleSwitcher.title')}
            className="appearance-none bg-white/15 hover:bg-white/25 rounded-lg pl-2.5 pr-6 py-1 text-[11px] font-bold cursor-pointer transition outline-none focus:ring-2 focus:ring-white/50"
          >
            {authorizedRoles.map(r => (
              // The option list is painted by the OS, so it needs a colour of
              // its own rather than inheriting the bar's white-on-colour.
              <option key={r.role} value={r.role} className="text-slate-900 bg-white">
                {t(`roles.${r.role}`, { defaultValue: r.label })}
              </option>
            ))}
          </select>
          <ChevronDown className="w-3.5 h-3.5 absolute right-1.5 top-1/2 -translate-y-1/2 pointer-events-none" />
        </div>
      </div>
    </div>
  );
};
