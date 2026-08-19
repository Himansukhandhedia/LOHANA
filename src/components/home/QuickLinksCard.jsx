import React from 'react';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../../context/AuthContext';
import { Home, BookOpen, Landmark, Trophy, UserCheck, ChevronRight } from 'lucide-react';

/**
 * Where this family stands, and the four places they most often want next.
 *
 * The counts are the household's own — every member of the samaj can see
 * these numbers about themselves, unlike the community-wide totals, which
 * only admins are allowed to read.
 */
export const QuickLinksCard = () => {
  const { t } = useTranslation();
  const { family, familyMembers, isHouseholdHead, setActiveTab } = useAuth();

  // `is_active` arrives with migration 013; before it lands every member
  // counts, which is what the roster showed anyway.
  const activeCount = (familyMembers || []).filter(m => m.is_active !== false).length;

  const links = [
    { id: 'profile', label: t('nav.householdProfile'), icon: UserCheck },
    { id: 'directory', label: t('tabs.directory'), icon: BookOpen },
    { id: 'committee', label: t('nav.committee'), icon: Landmark },
    { id: 'awards', label: t('tabs.awards'), icon: Trophy },
  ];

  return (
    <section className="bg-white dark:bg-slate-800 rounded-3xl border border-slate-200 dark:border-slate-700/80 shadow-sm overflow-hidden">
      <div className="bg-gradient-to-br from-slate-800 to-slate-950 dark:from-slate-900 dark:to-black px-4 py-4 text-white">
        <p className="text-[10px] font-extrabold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
          <Home className="w-3.5 h-3.5" /> {t('home.family.heading')}
        </p>
        <h2 className="font-extrabold text-base mt-1 truncate">
          {family?.family_name || t('home.family.unnamed')}
        </h2>
        <p className="text-[11px] text-slate-300 mt-0.5">
          {t('home.family.memberCount', { count: activeCount })}
          {isHouseholdHead && <> · {t('home.family.youAreHead')}</>}
        </p>
      </div>

      <ul className="divide-y divide-slate-100 dark:divide-slate-700/60">
        {links.map(({ id, label, icon: Icon }) => (
          <li key={id}>
            <button
              type="button"
              onClick={() => setActiveTab(id)}
              className="w-full px-4 py-2.5 flex items-center gap-2.5 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700/40 transition"
            >
              <Icon className="w-4 h-4 text-indigo-500 shrink-0" />
              <span className="flex-1 text-left truncate">{label}</span>
              <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
};
