import React, { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../context/AuthContext';
import { CelebrationsCard } from '../components/common/CelebrationsCard';
import { PanicAlertBanner } from '../components/common/PanicAlertBanner';
import { InstallPrompt } from '../components/common/InstallPrompt';
import { StudyYearReminder } from '../components/home/StudyYearReminder';
import { NewsRibbon } from '../components/common/NewsRibbon';
import { PhotoGallery } from '../components/common/PhotoGallery';
import { BroadcastCard } from '../components/common/BroadcastCard';
import { ActionRequiredCard } from '../components/home/ActionRequiredCard';
import { UpcomingEventsCard } from '../components/home/UpcomingEventsCard';
import { QuickLinksCard } from '../components/home/QuickLinksCard';
import { liveBroadcasts } from '../lib/broadcastDisplay';
import { eventsNeedingResponse, upcomingEvents, openAwardProgrammes } from '../lib/eventVisibility';
import { buildCelebrations } from '../lib/celebrations';
import { COMMUNITY_SHORT_NAME } from '../lib/supabase';
import { Megaphone, Trophy, Sparkles, HeartHandshake, PartyPopper, Bell, CalendarDays, Newspaper } from 'lucide-react';

/**
 * The home page.
 *
 * It is built around a single question — *is anything waiting for me?* —
 * because that is what a member opens the app to find out. The order below is
 * deliberate and answers it from the top down:
 *
 *   1. an emergency, if there is one;
 *   2. what this family still has to respond to;
 *   3. who in the samaj is celebrating;
 *   4. the announcement feed.
 *
 * Nothing here writes anything. Announcements are composed, scheduled and
 * archived in Administration → Announcements, so an admin reading the feed
 * reads it exactly as every other member does — which is also the only way to
 * notice when a notice reads badly.
 */

const CATEGORY_TABS = [
  { id: 'all', icon: Newspaper },
  { id: 'announcement', icon: Megaphone },
  { id: 'achievement', icon: Trophy },
  { id: 'good_news', icon: Sparkles },
  { id: 'condolence', icon: HeartHandshake },
];

/** Section rule used down the page so the blocks read as separate things. */
const SectionHeading = ({ icon: Icon, title, hint, tone = 'text-indigo-500' }) => (
  <div className="flex items-baseline justify-between gap-3 mb-3 px-1">
    <h2 className="text-sm font-extrabold text-slate-900 dark:text-white flex items-center gap-2">
      <Icon className={`w-4 h-4 ${tone}`} />
      {title}
    </h2>
    {hint && <span className="text-[11px] font-semibold text-slate-400 shrink-0">{hint}</span>}
  </div>
);

export const HomeView = () => {
  const { t, i18n } = useTranslation();
  const { broadcasts, events, rsvps, family, currentUser, celebrationDates, isHouseholdHead } = useAuth();
  const [selectedCategory, setSelectedCategory] = useState('all');

  // Scheduled, expired and archived notices never reach the feed. The filter
  // lives in one helper so the ribbon, the feed and the admin console cannot
  // disagree about what "live" means.
  const live = useMemo(() => liveBroadcasts(broadcasts), [broadcasts]);

  const filtered = useMemo(
    () => (selectedCategory === 'all' ? live : live.filter(b => b.category === selectedCategory)),
    [live, selectedCategory]
  );

  // Counts exactly what the panel below lists, awards included for the head
  // of the family — a chip saying nothing is pending above a panel listing
  // three things is worse than no chip at all.
  const pendingCount = useMemo(() => {
    const replies = eventsNeedingResponse(events, rsvps, family?.id).length;
    return replies + (isHouseholdHead ? openAwardProgrammes(events).length : 0);
  }, [events, rsvps, family?.id, isHouseholdHead]);

  const nextEvent = useMemo(() => upcomingEvents(events)[0] || null, [events]);

  const celebratingToday = useMemo(
    () => buildCelebrations(celebrationDates || []).filter(c => c.daysUntil === 0).length,
    [celebrationDates]
  );

  const firstName = (currentUser?.full_name || '').trim().split(/\s+/)[0];
  const today = new Date().toLocaleDateString(i18n.language, {
    weekday: 'long', day: 'numeric', month: 'long', year: 'numeric',
  });

  const Chip = ({ icon: Icon, children, tone }) => (
    <span className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-[11px] font-bold border backdrop-blur-sm ${tone}`}>
      <Icon className="w-3.5 h-3.5 shrink-0" />
      <span className="truncate">{children}</span>
    </span>
  );

  return (
    <div className="space-y-6 animate-in fade-in duration-200">

      {/* Above everything, including the page heading: somebody needs help. */}
      <PanicAlertBanner />

      {/* Renders only in a phone browser, and only until dismissed. */}
      <InstallPrompt />

      {/* ---------------------------------------------- Welcome ---- */}
      <section className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-indigo-900 via-indigo-800 to-slate-950 p-5 sm:p-6 text-white shadow-xl">
        <div aria-hidden="true" className="absolute -top-16 -right-12 w-64 h-64 rounded-full bg-indigo-500/20 blur-3xl" />
        <div aria-hidden="true" className="absolute -bottom-24 -left-16 w-72 h-72 rounded-full border-[20px] border-white/[0.04]" />

        <div className="relative">
          <p className="text-[11px] font-extrabold uppercase tracking-[0.2em] text-indigo-300">
            {firstName ? t('home.greetingNamed', { name: firstName }) : t('home.greeting')}
          </p>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight mt-1.5">
            {COMMUNITY_SHORT_NAME}
          </h1>
          <p className="text-xs sm:text-sm text-indigo-200 mt-1">{today}</p>

          {/* The summary a member would otherwise have to scroll for. Each chip
              is only drawn when it has something to say. */}
          <div className="flex flex-wrap gap-2 mt-4">
            {pendingCount > 0 && (
              <Chip icon={Bell} tone="bg-amber-400/20 border-amber-300/40 text-amber-100">
                {t('home.summary.waiting', { count: pendingCount })}
              </Chip>
            )}
            {celebratingToday > 0 && (
              <Chip icon={PartyPopper} tone="bg-rose-400/20 border-rose-300/40 text-rose-100">
                {t('home.summary.celebrating', { count: celebratingToday })}
              </Chip>
            )}
            {nextEvent && (
              <Chip icon={CalendarDays} tone="bg-white/10 border-white/25 text-indigo-50">
                {t('home.summary.next', {
                  title: nextEvent.title,
                  date: new Date(nextEvent.event_date).toLocaleDateString(i18n.language, {
                    day: 'numeric', month: 'short',
                  }),
                })}
              </Chip>
            )}
            {pendingCount === 0 && celebratingToday === 0 && !nextEvent && (
              <Chip icon={Sparkles} tone="bg-white/10 border-white/25 text-indigo-50">
                {t('home.summary.allClear')}
              </Chip>
            )}
          </div>
        </div>
      </section>

      {/* Headlines sit under the heading, not above it — the page identifies
          itself first. Clicking one jumps to that post in the feed below. */}
      <NewsRibbon />

      {/* ------------------------------------ Body: feed + rail ---- */}
      <div className="grid grid-cols-1 xl:grid-cols-[minmax(0,1fr)_19rem] gap-6 items-start">

        <div className="min-w-0 space-y-6">
          <ActionRequiredCard />

          {/* Only when a child's class is recorded for an earlier year. */}
          <StudyYearReminder />

          {/* Birthdays and anniversaries hold their own section rather than
              sharing the announcement feed, where a wedding day slid past
              between a notice about parking and a condolence. */}
          <section>
            <SectionHeading
              icon={PartyPopper}
              tone="text-amber-500"
              title={t('home.celebrations.heading')}
              hint={t('home.celebrations.hint')}
            />
            <CelebrationsCard keepSpace />
          </section>

          <section>
            <SectionHeading
              icon={Megaphone}
              title={t('home.feedHeading')}
              hint={t('home.noticeCount', { count: live.length })}
            />

            <div className="flex items-center gap-2 overflow-x-auto pb-2 no-scrollbar">
              {CATEGORY_TABS.map(cat => {
                const Icon = cat.icon;
                const isOn = selectedCategory === cat.id;
                return (
                  <button
                    key={cat.id}
                    onClick={() => setSelectedCategory(cat.id)}
                    aria-pressed={isOn}
                    className={`px-3.5 py-2 rounded-xl text-xs font-semibold whitespace-nowrap transition flex items-center gap-1.5 border ${
                      isOn
                        ? 'bg-indigo-600 text-white border-indigo-600 shadow-md shadow-indigo-600/20'
                        : 'bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-700'
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5" />
                    {t(`home.categories.${cat.id}`)}
                  </button>
                );
              })}
            </div>

            <div className="space-y-4 mt-4">
              {filtered.map(item => <BroadcastCard key={item.id} broadcast={item} />)}

              {filtered.length === 0 && (
                <div className="text-center py-12 bg-white dark:bg-slate-800 rounded-3xl border border-slate-200 dark:border-slate-700 p-6">
                  <Megaphone className="w-10 h-10 mx-auto text-slate-400 mb-2" />
                  <p className="text-sm font-semibold text-slate-600 dark:text-slate-300">{t('home.empty')}</p>
                </div>
              )}
            </div>
          </section>
        </div>

        {/* Sticks alongside the feed on a wide window; falls in underneath on
            a phone, where everything above it matters more. */}
        <aside className="space-y-5 xl:sticky xl:top-20">
          <UpcomingEventsCard />
          <QuickLinksCard />
        </aside>
      </div>

      <PhotoGallery />
    </div>
  );
};
