import React from 'react';
import { useTranslation } from 'react-i18next';
import { ShieldCheck, ShieldAlert, Edit3, User } from 'lucide-react';

// Colour and icon only; the label comes from the `roles.*` locale keys.
const ROLE_CONFIGS = {
  super_admin: {
    color: 'bg-rose-500/10 text-rose-600 border-rose-200 dark:bg-rose-950/40 dark:text-rose-400 dark:border-rose-800',
    icon: ShieldAlert,
  },
  admin: {
    color: 'bg-indigo-500/10 text-indigo-600 border-indigo-200 dark:bg-indigo-950/40 dark:text-indigo-400 dark:border-indigo-800',
    icon: ShieldCheck,
  },
  content_manager: {
    color: 'bg-amber-500/10 text-amber-600 border-amber-200 dark:bg-amber-950/40 dark:text-amber-400 dark:border-amber-800',
    icon: Edit3,
  },
  user: {
    color: 'bg-emerald-500/10 text-emerald-600 border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-400 dark:border-emerald-800',
    icon: User,
  },
};

export const RoleBadge = ({ role, showIcon = true, className = '' }) => {
  const { t } = useTranslation();
  const key = ROLE_CONFIGS[role] ? role : 'user';
  const config = ROLE_CONFIGS[key];
  const IconComponent = config.icon;

  return (
    <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-semibold rounded-full border ${config.color} ${className}`}>
      {showIcon && <IconComponent className="w-3.5 h-3.5" />}
      {t(`roles.${key}`)}
    </span>
  );
};
