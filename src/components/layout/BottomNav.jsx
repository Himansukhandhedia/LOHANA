import React from 'react';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../../context/AuthContext';
import { eventsNeedingResponse } from '../../lib/eventVisibility';
import { Newspaper, Calendar, BookOpen, UserCheck, Trophy } from 'lucide-react';

export const BottomNav = () => {
  const { t } = useTranslation();
  const { activeTab, setActiveTab, events, rsvps, family } = useAuth();

  // The badge counts what is waiting on this family, not how many events or
  // announcements exist. A number that never goes down is wallpaper; one that
  // clears when you answer is worth glancing at.
  const awaitingResponse = eventsNeedingResponse(events, rsvps, family?.id).length;

  const navItems = [
    { id: 'home', label: t('tabs.home'), icon: Newspaper, badge: null },
    { id: 'events', label: t('tabs.events'), icon: Calendar, badge: awaitingResponse },
    { id: 'awards', label: t('tabs.awards'), icon: Trophy, badge: null },
    { id: 'directory', label: t('tabs.directory'), icon: BookOpen, badge: null },
    { id: 'profile', label: t('tabs.household'), icon: UserCheck, badge: null },
  ];

  return (
    // From `lg` up the sidebar takes over; two navigations at once is noise.
    <nav className="lg:hidden fixed bottom-0 left-0 right-0 z-40 bg-white/95 dark:bg-slate-900/95 backdrop-blur-xl border-t border-slate-200/60 dark:border-slate-800/60 px-2 py-1 shadow-2xl">
      {/* Gradient top line accent */}
      <div className="absolute top-0 left-0 right-0 h-[2px] bg-gradient-to-r from-transparent via-indigo-500/50 to-transparent" />

      <div className="max-w-md mx-auto flex items-center justify-around">
        {navItems.map(item => {
          const Icon = item.icon;
          const isActive = activeTab === item.id;
          return (
            <button
              key={item.id}
              onClick={() => setActiveTab(item.id)}
              className={`relative flex flex-col items-center justify-center py-1.5 px-3 rounded-2xl transition-all duration-300 ${
                isActive
                  ? 'text-indigo-600 dark:text-indigo-400 font-bold'
                  : 'text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200'
              }`}
            >
              {isActive && (
                <span className="absolute inset-0 bg-indigo-50 dark:bg-indigo-950/50 rounded-2xl -z-10 animate-in fade-in zoom-in-90 duration-200" />
              )}

              <div className="relative">
                <Icon className={`w-5 h-5 transition-all duration-200 ${isActive ? 'stroke-[2.5px] scale-110' : 'stroke-2'}`} />
                {item.badge !== null && item.badge > 0 && (
                  <span className="absolute -top-1.5 -right-2.5 min-w-[16px] h-4 px-1 rounded-full bg-amber-500 text-white text-[10px] font-extrabold flex items-center justify-center border-2 border-white dark:border-slate-900">
                    {item.badge}
                  </span>
                )}
              </div>

              <span className={`text-[10px] mt-1 leading-none tracking-tight transition-all ${isActive ? 'font-extrabold' : ''}`}>
                {item.label}
              </span>

              {/* Active indicator dot */}
              {isActive && (
                <span className="absolute -bottom-0.5 w-1 h-1 rounded-full bg-indigo-600 dark:bg-indigo-400" />
              )}
            </button>
          );
        })}
      </div>
    </nav>
  );
};
