import React, { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../../context/AuthContext';
import { setNavIntent } from '../../lib/navIntent';
import { eventsNeedingResponse, openAwardProgrammes, daysAway } from '../../lib/eventVisibility';
import { Users, Vote, Trophy, ChevronRight, Bell, MapPin, CalendarClock } from 'lucide-react';

/**
 * Everything the samaj is still waiting on this family for.
 *
 * This is the reason the home page exists. An invitation that needs an answer
 * used to look exactly like an invitation already answered, three screens
 * down a list — so organisers chased people by phone. Anything unanswered is
 * now the first thing on the page, and each row goes straight into its own
 * form rather than dropping the member on the events screen to hunt for it.
 *
 * It renders nothing at all when there is nothing outstanding. An empty
 * "nothing to do" panel every day teaches people to skip past the space where
 * the urgent thing will eventually appear.
 */
export const ActionRequiredCard = () => {
  const { t, i18n } = useTranslation();
  const { events, rsvps, family, isHouseholdHead, setActiveTab } = useAuth();

  const items = useMemo(() => {
    const now = new Date();

    const pending = eventsNeedingResponse(events, rsvps, family?.id, now).map(evt => ({
      key: `evt-${evt.id}`,
      kind: evt.form_type === 'opinion_poll_feedback' ? 'poll' : 'rsvp',
      event: evt,
    }));

    // Award entries belong to the head of the family, so nobody else is asked.
    const awards = isHouseholdHead
      ? openAwardProgrammes(events, now).map(evt => ({ key: `award-${evt.id}`, kind: 'award', event: evt }))
      : [];

    return [...pending, ...awards];
  }, [events, rsvps, family?.id, isHouseholdHead]);

  if (items.length === 0) return null;

  const KIND = {
    rsvp: { icon: Users, cta: t('home.action.respond'), tone: 'bg-indigo-500' },
    poll: { icon: Vote, cta: t('home.action.vote'), tone: 'bg-violet-500' },
    award: { icon: Trophy, cta: t('home.action.enter'), tone: 'bg-amber-500' },
  };

  const whenLabel = (evt) => {
    const days = daysAway(evt);
    if (days === 0) return t('home.action.today');
    if (days === 1) return t('home.action.tomorrow');
    if (days > 1) return t('home.action.inDays', { count: days });
    return new Date(evt.event_date).toLocaleDateString(i18n.language, { day: 'numeric', month: 'short' });
  };

  const open = (item) => {
    if (item.kind === 'award') {
      setNavIntent({ screen: 'awards', id: item.event.id, action: 'enter' });
      setActiveTab('awards');
      return;
    }
    setNavIntent({ screen: 'events', id: item.event.id, action: 'respond' });
    setActiveTab('events');
  };

  return (
    <section className="rounded-3xl overflow-hidden border border-amber-300 dark:border-amber-800/60 shadow-lg shadow-amber-500/5">
      <header className="bg-gradient-to-r from-amber-500 to-orange-600 px-5 py-3 flex items-center justify-between gap-3 text-white">
        <h2 className="font-extrabold text-sm flex items-center gap-2">
          <Bell className="w-4 h-4" /> {t('home.action.heading')}
        </h2>
        <span className="bg-white/20 border border-white/30 rounded-full px-2.5 py-0.5 text-[11px] font-extrabold">
          {items.length}
        </span>
      </header>

      <div className="bg-white dark:bg-slate-800 divide-y divide-slate-100 dark:divide-slate-700/60">
        {items.map(item => {
          const { icon: Icon, cta, tone } = KIND[item.kind];
          const evt = item.event;
          return (
            <button
              key={item.key}
              type="button"
              onClick={() => open(item)}
              className="w-full text-left px-4 py-3.5 flex items-center gap-3 hover:bg-amber-50/60 dark:hover:bg-amber-950/20 transition group"
            >
              <span className={`${tone} text-white p-2.5 rounded-2xl shrink-0 shadow-sm`}>
                <Icon className="w-4 h-4" />
              </span>

              <span className="min-w-0 flex-1">
                <span className="block font-bold text-sm text-slate-900 dark:text-white truncate">
                  {evt.title}
                </span>
                <span className="flex flex-wrap items-center gap-x-3 gap-y-0.5 text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                  <span className="flex items-center gap-1 font-semibold text-amber-600 dark:text-amber-400">
                    <CalendarClock className="w-3 h-3" /> {whenLabel(evt)}
                  </span>
                  {evt.location && (
                    <span className="flex items-center gap-1 truncate">
                      <MapPin className="w-3 h-3" /> {evt.location}
                    </span>
                  )}
                </span>
              </span>

              <span className="shrink-0 flex items-center gap-1 text-[11px] font-extrabold text-indigo-600 dark:text-indigo-400 group-hover:gap-2 transition-all">
                {cta} <ChevronRight className="w-4 h-4" />
              </span>
            </button>
          );
        })}
      </div>
    </section>
  );
};
