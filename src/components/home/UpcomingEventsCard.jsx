import React, { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../../context/AuthContext';
import { setNavIntent } from '../../lib/navIntent';
import { upcomingEvents, rsvpFor, eventsNeedingResponse } from '../../lib/eventVisibility';
import { CalendarDays, MapPin, CheckCircle2, ChevronRight } from 'lucide-react';

/**
 * The samaj calendar, short form.
 *
 * Deliberately not a second copy of the action list: this shows what is
 * coming whether or not it needs anything, including the events this family
 * has already answered — a household that has said yes still wants the date
 * in front of them. Anything outstanding is marked, so the two panels agree.
 */
export const UpcomingEventsCard = ({ limit = 4, keepSpace = false }) => {
  const { t, i18n } = useTranslation();
  const { events, rsvps, family, setActiveTab } = useAuth();

  // Anything still waiting on this family is already listed above, under a
  // heading that asks for an answer. Repeating it here as "coming up" made the
  // same dinner appear twice on one screen and taught people to skim both.
  const soon = useMemo(() => {
    const waiting = new Set(eventsNeedingResponse(events, rsvps, family?.id).map(e => e.id));
    return upcomingEvents(events).filter(e => !waiting.has(e.id)).slice(0, limit);
  }, [events, rsvps, family?.id, limit]);

  if (soon.length === 0 && !keepSpace) return null;

  const open = (evt) => {
    setNavIntent({ screen: 'events', id: evt.id, action: 'respond' });
    setActiveTab('events');
  };

  return (
    <section className="bg-white dark:bg-slate-800 rounded-3xl border border-slate-200 dark:border-slate-700/80 shadow-sm overflow-hidden">
      <header className="px-4 py-3 border-b border-slate-100 dark:border-slate-700/60 flex items-center justify-between">
        <h2 className="text-[11px] font-extrabold uppercase tracking-wider text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
          <CalendarDays className="w-4 h-4 text-indigo-500" /> {t('home.upcoming.heading')}
        </h2>
        <button
          type="button"
          onClick={() => setActiveTab('events')}
          className="text-[11px] font-bold text-indigo-600 dark:text-indigo-400 hover:underline flex items-center"
        >
          {t('home.upcoming.seeAll')} <ChevronRight className="w-3.5 h-3.5" />
        </button>
      </header>

      {soon.length === 0 && (
        <p className="px-4 py-6 text-center text-[11px] text-slate-400">
          {t('home.upcoming.none')}
        </p>
      )}

      <ul className="divide-y divide-slate-100 dark:divide-slate-700/60">
        {soon.map(evt => {
          const when = new Date(evt.event_date);
          const answered = Boolean(rsvpFor(evt, rsvps, family?.id));
          return (
            <li key={evt.id}>
              <button
                type="button"
                onClick={() => open(evt)}
                className="w-full text-left px-4 py-3 flex items-start gap-3 hover:bg-slate-50 dark:hover:bg-slate-700/40 transition"
              >
                {/* A torn-calendar block reads faster in a narrow rail than a
                    formatted date string that wraps onto two lines. */}
                <span className="shrink-0 w-11 rounded-xl overflow-hidden border border-indigo-200 dark:border-indigo-800/60 text-center">
                  <span className="block bg-indigo-600 text-white text-[9px] font-extrabold uppercase py-0.5">
                    {when.toLocaleDateString(i18n.language, { month: 'short' })}
                  </span>
                  <span className="block bg-white dark:bg-slate-900 text-slate-900 dark:text-white text-base font-extrabold leading-6">
                    {when.getDate()}
                  </span>
                </span>

                <span className="min-w-0 flex-1">
                  <span className="block text-xs font-bold text-slate-900 dark:text-white truncate">
                    {evt.title}
                  </span>
                  <span className="block text-[11px] text-slate-500 dark:text-slate-400 truncate flex items-center gap-1">
                    <MapPin className="w-3 h-3 shrink-0" /> {evt.location}
                  </span>
                  {answered && (
                    <span className="mt-1 inline-flex items-center gap-1 text-[10px] font-bold text-emerald-600 dark:text-emerald-400">
                      <CheckCircle2 className="w-3 h-3" /> {t('home.upcoming.answered')}
                    </span>
                  )}
                </span>
              </button>
            </li>
          );
        })}
      </ul>
    </section>
  );
};
