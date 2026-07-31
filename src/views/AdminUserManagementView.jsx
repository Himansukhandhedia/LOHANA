import { useTranslation } from 'react-i18next';
import { matchesAny } from '../lib/textSearch';
import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { RoleBadge } from '../components/common/RoleBadge';
import { ShieldCheck, ShieldAlert, UserCog, Search, Lock, AlertCircle, CheckCircle } from 'lucide-react';

export const INITIAL_SUPER_ADMIN_EMAIL = 'him.chemist@gmail.com';

export const AdminUserManagementView = () => {
  const { t } = useTranslation();
  const { currentRole, currentUser, registeredUsers, updateUserRole, notify } = useAuth();
  const [searchTerm, setSearchTerm] = useState('');
  const [feedbackMsg, setFeedbackMsg] = useState(null);

  if (!['super_admin', 'admin'].includes(currentRole)) {
    return (
      <div className="text-center py-16">
        <ShieldAlert className="w-12 h-12 mx-auto text-slate-400 mb-3" />
        <h3 className="font-bold text-slate-600 dark:text-slate-300">{t('userMgmt.restricted')}</h3>
        <p className="text-sm text-slate-500 mt-1">{t('userMgmt.restrictedBody')}</p>
      </div>
    );
  }

  const isSuperAdmin = currentRole === 'super_admin';

  const filteredUsers = registeredUsers.filter(u =>
    matchesAny([u.full_name, u.email], searchTerm)
  );

  // These checks mirror the rules enforced by the set_user_role() database
  // function. They exist for immediate feedback only — the server decides.
  const handleRoleChange = async (targetUser, newRole) => {
    const isRootSuperAdmin = targetUser.email.toLowerCase() === INITIAL_SUPER_ADMIN_EMAIL.toLowerCase();

    // Protection Rule 1: Root Super Admin role cannot be changed by anyone
    if (isRootSuperAdmin) {
      notify(`The role of the founding Super Admin (${INITIAL_SUPER_ADMIN_EMAIL}) is permanent and cannot be altered.`);
      return;
    }

    // Protection Rule 2: Nobody edits their own role — this is what stops an
    // admin from self-promoting, and stops the last super admin locking out.
    if (targetUser.id === currentUser?.id) {
      notify('You cannot change your own role. Ask another Super Admin.');
      return;
    }

    // Protection Rule 3: Only Super Admins manage admin-level roles
    if (!isSuperAdmin && (newRole === 'super_admin' || newRole === 'admin' || ['super_admin', 'admin'].includes(targetUser.role))) {
      notify('Only a Super Admin may grant or revoke admin-level roles.');
      return;
    }

    const ok = await updateUserRole(targetUser.id, newRole);
    if (ok) {
      setFeedbackMsg(`Updated ${targetUser.full_name}'s role to ${newRole.replace('_', ' ').toUpperCase()}`);
      setTimeout(() => setFeedbackMsg(null), 3000);
    }
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-200">
      
      {/* Top Banner */}
      <div className="bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 rounded-3xl p-5 text-white shadow-xl flex items-center justify-between">
        <div>
          <span className="bg-indigo-500/30 text-indigo-200 border border-indigo-400/30 text-[10px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-md">
            {t('userMgmt.badge')}
          </span>
          <h2 className="text-xl sm:text-2xl font-extrabold tracking-tight mt-1 flex items-center gap-2">
            <UserCog className="w-6 h-6 text-indigo-400" /> {t('userMgmt.title')}
          </h2>
          <p className="text-xs sm:text-sm text-slate-300 mt-1">
            {t('userMgmt.subtitle')}
          </p>
        </div>
      </div>

      {feedbackMsg && (
        <div className="p-4 bg-emerald-500/10 border border-emerald-500/30 text-emerald-600 dark:text-emerald-400 rounded-2xl text-xs font-bold flex items-center gap-2 animate-in fade-in">
          <CheckCircle className="w-4 h-4 shrink-0" />
          <span>{feedbackMsg}</span>
        </div>
      )}

      {/* Security Rule Warning Box */}
      <div className="bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800/40 rounded-2xl p-4 text-xs space-y-1.5 text-amber-900 dark:text-amber-300">
        <div className="font-extrabold flex items-center gap-1.5 text-amber-700 dark:text-amber-400">
          <Lock className="w-4 h-4" /> Role Security Policy Rules:
        </div>
        <ul className="list-disc pl-5 space-y-1 text-[11px] text-amber-800 dark:text-amber-300/80">
          <li><strong>{t('userMgmt.rootProtection')}</strong>: Initial Super Admin (<code>{INITIAL_SUPER_ADMIN_EMAIL}</code>) role is immutable and protected against demotion.</li>
          <li><strong>{t('userMgmt.superAuthority')}</strong>: Super Admins can promote any member to <em>{t('roles.super_admin')}</em>, <em>{t('roles.admin')}</em>, <em>{t('roles.content_manager')}</em>, or <em>{t('roles.user')}</em>.</li>
          <li><strong>{t('userMgmt.adminConstraint')}</strong>: Admins can assign <em>{t('roles.content_manager')}</em> or <em>{t('roles.user')}</em> roles only, and <strong>cannot</strong> grant or revoke admin-level roles.</li>
          <li><strong>{t('userMgmt.noSelfEditing')}</strong>: Nobody can change their own role — ask another Super Admin.</li>
          <li className="text-amber-700 dark:text-amber-400/90">{t('userMgmt.enforcedNote')}</li>
        </ul>
      </div>

      {/* Search Bar */}
      <div className="relative">
        <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
        <input
          type="text"
          placeholder={t('userMgmt.searchPlaceholder')}
          value={searchTerm}
          onChange={e => setSearchTerm(e.target.value)}
          className="w-full pl-10 pr-4 py-2.5 rounded-2xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
        />
      </div>

      {/* Users Role Roster Table */}
      <div className="bg-white dark:bg-slate-800 rounded-3xl p-5 border border-slate-200 dark:border-slate-700 shadow-sm space-y-4">
        <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-700 pb-3">
          <h3 className="font-extrabold text-slate-900 dark:text-white text-base">{t('userMgmt.registeredUsers')}</h3>
          <span className="text-xs font-semibold text-indigo-600 dark:text-indigo-400">{filteredUsers.length} Users</span>
        </div>

        <div className="space-y-3">
          {filteredUsers.map(user => {
            const isRootSuperAdmin = user.email.toLowerCase() === INITIAL_SUPER_ADMIN_EMAIL.toLowerCase();
            const isProtected = isRootSuperAdmin || (!isSuperAdmin && user.role === 'super_admin');

            return (
              <div
                key={user.id}
                className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-700/40 border border-slate-100 dark:border-slate-700 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <div className="space-y-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="font-extrabold text-slate-900 dark:text-white text-sm">{user.full_name}</span>
                    <RoleBadge role={user.role} />
                    {isRootSuperAdmin && (
                      <span className="bg-amber-500/10 text-amber-600 border border-amber-500/20 px-2 py-0.5 rounded-full text-[10px] font-extrabold flex items-center gap-1">
                        <Lock className="w-3 h-3" /> Initial Root Super Admin
                      </span>
                    )}
                  </div>
                  <div className="text-xs text-slate-500 dark:text-slate-400">
                    Email: <strong className="text-slate-700 dark:text-slate-200">{user.email}</strong> • Household: {user.family_name || 'Ankleshwar Household'}
                  </div>
                </div>

                {/* Role Selector Dropdown */}
                <div className="shrink-0">
                  {isProtected ? (
                    <div className="px-3.5 py-2 rounded-xl bg-slate-200 dark:bg-slate-800 text-slate-500 dark:text-slate-400 text-xs font-bold flex items-center gap-1.5 cursor-not-allowed">
                      <Lock className="w-3.5 h-3.5 text-amber-500" /> Protected Role
                    </div>
                  ) : (
                    <select
                      value={user.role}
                      onChange={e => handleRoleChange(user, e.target.value)}
                      className="px-3.5 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs font-extrabold focus:outline-none focus:ring-2 focus:ring-indigo-500 cursor-pointer"
                    >
                      {isSuperAdmin && <option value="super_admin">{t('roles.super_admin')}</option>}
                      <option value="admin">{t('roles.admin')}</option>
                      <option value="content_manager">{t('roles.content_manager')}</option>
                      <option value="user">{t('userMgmt.userFamilyHead')}</option>
                    </select>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>

    </div>
  );
};
