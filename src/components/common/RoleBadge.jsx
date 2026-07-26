import React from 'react';
import { ShieldCheck, ShieldAlert, Edit3, User } from 'lucide-react';

export const RoleBadge = ({ role, showIcon = true, className = '' }) => {
  const roleConfigs = {
    super_admin: {
      label: 'Super Admin',
      color: 'bg-rose-500/10 text-rose-600 border-rose-200 dark:bg-rose-950/40 dark:text-rose-400 dark:border-rose-800',
      icon: ShieldAlert,
    },
    admin: {
      label: 'Admin',
      color: 'bg-indigo-500/10 text-indigo-600 border-indigo-200 dark:bg-indigo-950/40 dark:text-indigo-400 dark:border-indigo-800',
      icon: ShieldCheck,
    },
    content_manager: {
      label: 'Content Manager',
      color: 'bg-amber-500/10 text-amber-600 border-amber-200 dark:bg-amber-950/40 dark:text-amber-400 dark:border-amber-800',
      icon: Edit3,
    },
    user: {
      label: 'Family Head',
      color: 'bg-emerald-500/10 text-emerald-600 border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-400 dark:border-emerald-800',
      icon: User,
    },
  };

  const config = roleConfigs[role] || roleConfigs.user;
  const IconComponent = config.icon;

  return (
    <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-semibold rounded-full border ${config.color} ${className}`}>
      {showIcon && <IconComponent className="w-3.5 h-3.5" />}
      {config.label}
    </span>
  );
};
