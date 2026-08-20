import React from 'react';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../../context/AuthContext';
import { eventsNeedingResponse } from '../../lib/eventVisibility';
import { liveBroadcasts } from '../../lib/broadcastDisplay';
import {
  Newspaper, Calendar, Trophy, BookOpen, UserCheck, Landmark,
  ShieldCheck, BarChart3, FileSpreadsheet, Users, Megaphone, CalendarPlus, TrendingUp,
} from 'lucide-react';

/**
 * Desktop navigation. The bottom tab bar stays the primary control on phones
 * (and in the Capacitor builds); this replaces it from `lg` up, where a fixed
 * bar across the bottom of a wide window reads as unfinished.
 *
 * The split is by authority, not by subject: Community is what every member
 * reads and responds to, Administration is everything the committee writes.
 * An announcement, an event, a poll and an award are all authored in the
 * second list and met in the first.
 */
export const Sidebar = () => {
  const { t } = useTranslation();
  const {
    activeTab, setActiveTab, currentRole,
    events, rsvps, family, broadcasts, registrationRequests,
  } = useAuth();

  const isAdmin = ['super_admin', 'admin'].includes(currentRole);
  const isEditor = isAdmin || currentRole === 'content_manager';

  // Auto-approved joins are already inside the community, but nobody has looked
  // at them yet — that is still work waiting for an admin, so it belongs in the
  // same badge as the pending queue.
  const pendingRegistrations = registrationRequests.filter(
    r => r.status === 'pending'
      || (r.auto_approved && !r.review_acknowledged_at && r.status !== 'rejected')
  ).length;

  // A badge is a call to act, not a stock count. "Events: 6" meant six events
  // existed and told nobody anything; this is what is waiting on this family.
  const awaitingResponse = eventsNeedingResponse(events, rsvps, family?.id).length;

  const communityItems = [
    { id: 'home', label: t('tabs.home'), icon: Newspaper, badge: null },
    { id: 'events', label: t('tabs.events'), icon: Calendar, badge: awaitingResponse, urgent: true },
    { id: 'awards', label: t('tabs.awards'), icon: Trophy, badge: null },
    { id: 'directory', label: t('tabs.directory'), icon: BookOpen, badge: null },
    { id: 'committee', label: t('nav.committee'), icon: Landmark, badge: null },
    { id: 'profile', label: t('tabs.household'), icon: UserCheck, badge: null },
  ];

  // Content managers write the feed but run nothing else, so they see the one
  // administrative screen that is theirs rather than the whole section.
  const adminItems = isAdmin
    ? [
        { id: 'admin-approvals', label: t('nav.registrationApprovals'), icon: ShieldCheck, badge: pendingRegistrations, urgent: true },
        { id: 'admin-broadcasts', label: t('nav.announcements'), icon: Megaphone, badge: liveBroadcasts(broadcasts).length },
        { id: 'admin-events', label: t('nav.eventsPolls'), icon: CalendarPlus, badge: null },
        { id: 'admin-awards', label: t('nav.awardProgrammes'), icon: Trophy, badge: null },
        { id: 'admin-insights', label: t('nav.insights'), icon: TrendingUp, badge: null },
        { id: 'admin-dashboard', label: t('nav.analyticsDashboard'), icon: BarChart3, badge: null },
        { id: 'admin-reports', label: t('nav.reportsExcel'), icon: FileSpreadsheet, badge: null },
        { id: 'admin-users', label: t('nav.userRoleAccess'), icon: Users, badge: null },
      ]
    : [
        { id: 'admin-broadcasts', label: t('nav.announcements'), icon: Megaphone, badge: liveBroadcasts(broadcasts).length },
      ];

  const renderItem = (item) => {
    const Icon = item.icon;
    const isActive = activeTab === item.id;
    return (
      <button
        key={item.id}
        onClick={() => setActiveTab(item.id)}
        aria-current={isActive ? 'page' : undefined}
        className={`w-full group flex items-center gap-3 px-3 py-2.5 rounded-2xl text-sm font-semibold transition-all duration-200 ${
          isActive
            ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-600/20'
            : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-white'
        }`}
      >
        <Icon className={`w-[18px] h-[18px] shrink-0 transition ${isActive ? 'stroke-[2.5px]' : 'stroke-2'}`} />
        <span className="flex-1 text-left leading-tight">{item.label}</span>
        {item.badge !== null && item.badge > 0 && (
          <span
            className={`min-w-[20px] px-1.5 py-0.5 rounded-full text-[10px] font-extrabold text-center ${
              item.urgent && !isActive
                ? 'bg-amber-500 text-white'
                : isActive
                  ? 'bg-white/20 text-white'
                  : 'bg-slate-200 dark:bg-slate-700 text-slate-600 dark:text-slate-300'
            }`}
          >
            {item.badge}
          </span>
        )}
      </button>
    );
  };

  const sectionLabel = (text) => (
    <p className="px-3 mb-2 text-[10px] font-extrabold uppercase tracking-wider text-slate-400 dark:text-slate-500">
      {text}
    </p>
  );

  return (
    <aside className="hidden lg:block w-60 shrink-0">
      {/* Sticks below the 4rem header rather than scrolling away with the feed. */}
      <nav className="sticky top-20 space-y-6 pb-8">
        <div>
          {sectionLabel(t('sidebar.community'))}
          <div className="space-y-1">{communityItems.map(renderItem)}</div>
        </div>

        {isEditor && (
          <div className="pt-5 border-t border-slate-200 dark:border-slate-800">
            {sectionLabel(t('sidebar.administration'))}
            <div className="space-y-1">{adminItems.map(renderItem)}</div>
          </div>
        )}
      </nav>
    </aside>
  );
};
