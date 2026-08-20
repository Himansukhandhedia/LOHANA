import React, { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Cake, Heart, PartyPopper, ChevronDown, Send, Check } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { COMMUNITY_SHORT_NAME } from '../../lib/supabase';
import { buildCelebrations, UPCOMING_WINDOW_DAYS } from '../../lib/celebrations';
import { activeMembers } from '../../lib/memberStatus';

/**
 * Birthdays and wedding anniversaries across the samaj.
 *
 * Today's celebrations are laid out in full — a banner sentence naming the
 * person and their household, with the wish button beside it. Nothing about
 * today is hidden behind a disclosure; only the two-week look-ahead collapses.
 *
 * An anniversary carries both spouses' names, merged upstream in
 * `buildCelebrations`, so it reads "Ramesh & Meena" rather than twice over.
 */
export const CelebrationsCard = ({ keepSpace = false }) => {
  const { t, i18n } = useTranslation();
  const { celebrationDates, wishes, sendWish, currentUser } = useAuth();
  const [showUpcoming, setShowUpcoming] = useState(false);
  const [sending, setSending] = useState(() => new Set());

  const year = new Date().getFullYear();

  const wishIndex = useMemo(() => {
    const counts = new Map();
    const mine = new Set();
    for (const w of wishes || []) {
      if (w.occasion_year !== year) continue;
      const key = `${w.member_id}|${w.occasion}`;
      counts.set(key, (counts.get(key) || 0) + 1);
      if (w.from_user_id === currentUser?.id) mine.add(key);
    }
    return { counts, mine };
  }, [wishes, currentUser?.id, year]);

  const { today, upcoming } = useMemo(() => {
    // Retired members are dropped before the feed is built. Somebody who
    // has moved away is no longer the samaj's to wish, and somebody who has
    // died must never be wished at all.
    const all = buildCelebrations(activeMembers(celebrationDates));
    return {
      today: all.filter(c => c.daysUntil === 0),
      upcoming: all.filter(c => c.daysUntil > 0),
    };
  }, [celebrationDates]);

  // The home page gives birthdays and anniversaries a section of their own, so
  // it asks for the space to be held even on a quiet fortnight — a heading
  // that vanishes is a heading nobody learns to look for. Everywhere else the
  // card still disappears rather than announcing that nothing is happening.
  if (today.length === 0 && upcoming.length === 0) {
    if (!keepSpace) return null;
    return (
      <section className="rounded-3xl border border-amber-200 dark:border-amber-900/40 bg-gradient-to-br from-amber-500/5 to-transparent px-5 py-6 text-center">
        <PartyPopper className="w-7 h-7 mx-auto text-amber-500/70 mb-2" />
        <p className="text-xs font-semibold text-slate-600 dark:text-slate-300">
          {t('celebrations.noneHeading')}
        </p>
        <p className="text-[11px] text-slate-400 mt-1">
          {t('celebrations.noneHint', { days: UPCOMING_WINDOW_DAYS })}
        </p>
      </section>
    );
  }

  /** Joined names: "Ramesh" or "Ramesh & Meena". */
  const displayNames = (c) =>
    c.names.length > 1
      ? c.names.slice(0, -1).join(', ') + ` ${t('celebrations.and')} ` + c.names[c.names.length - 1]
      : c.names[0];

  /** Every member behind the row counts as wished before the button flips. */
  const rowWished = (c) => c.memberIds.every(id => wishIndex.mine.has(`${id}|${c.type}`));
  const rowCount = (c) =>
    Math.max(...c.memberIds.map(id => wishIndex.counts.get(`${id}|${c.type}`) || 0));
  const rowBusy = (c) => c.memberIds.some(id => sending.has(`${id}|${c.type}`));

  const wish = async (c) => {
    if (rowWished(c) || rowBusy(c)) return;
    const keys = c.memberIds.map(id => `${id}|${c.type}`);
    setSending(prev => new Set([...prev, ...keys]));
    try {
      // A couple's anniversary records a wish against each spouse, so both
      // see it on their own card.
      for (const id of c.memberIds) await sendWish(id, c.type);
    } finally {
      setSending(prev => {
        const next = new Set(prev);
        keys.forEach(k => next.delete(k));
        return next;
      });
    }
  };

  const dayLabel = (days) =>
    days === 1 ? t('celebrations.tomorrow') : t('celebrations.inDays', { count: days });

  const dateLabel = (iso) =>
    new Date(`${String(iso).slice(0, 10)}T00:00:00`).toLocaleDateString(i18n.language, {
      day: 'numeric',
      month: 'short',
    });

  const WishButton = ({ c, big }) => {
    const wished = rowWished(c);
    return (
      <button
        type="button"
        onClick={() => wish(c)}
        disabled={wished || rowBusy(c)}
        className={`shrink-0 rounded-xl font-bold flex items-center gap-1.5 transition active:scale-95 ${
          big ? 'px-4 py-2.5 text-xs' : 'px-3 py-2 text-[11px]'
        } ${
          wished
            ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-400 cursor-default'
            : 'bg-gradient-to-r from-amber-500 to-rose-500 text-white shadow-md hover:brightness-110 disabled:opacity-60'
        }`}
      >
        {wished
          ? <><Check className="w-3.5 h-3.5" /> {t('celebrations.wished')}</>
          : <><Send className="w-3.5 h-3.5" /> {t('celebrations.sendWishes')}</>}
      </button>
    );
  };

  return (
    <section className="rounded-3xl border border-amber-200 dark:border-amber-900/40 shadow-sm overflow-hidden">

      {/* ---- Today: full announcement, never collapsed ---- */}
      {today.length > 0 && (
        <div className="bg-gradient-to-br from-amber-500/10 via-rose-500/10 to-transparent px-5 py-4">
          <h3 className="text-xs font-extrabold uppercase tracking-wider text-amber-700 dark:text-amber-400 flex items-center gap-1.5 mb-3">
            <PartyPopper className="w-4 h-4" /> {t('celebrations.todayHeading')}
          </h3>

          <div className="space-y-3">
            {today.map(c => {
              const Icon = c.type === 'birthday' ? Cake : Heart;
              const count = rowCount(c);
              return (
                <div
                  key={c.id}
                  className="bg-white dark:bg-slate-800 rounded-2xl p-4 border border-amber-200/70 dark:border-amber-900/40 flex flex-col sm:flex-row sm:items-center gap-3"
                >
                  <span className={`p-2.5 rounded-2xl shrink-0 self-start ${
                    c.type === 'birthday'
                      ? 'bg-amber-500/15 text-amber-600 dark:text-amber-400'
                      : 'bg-rose-500/15 text-rose-600 dark:text-rose-400'
                  }`}>
                    <Icon className="w-5 h-5" />
                  </span>

                  <div className="min-w-0 flex-1">
                    {/* The full sentence, so the feed reads as an announcement
                        from the samaj rather than a bare list of names. */}
                    <p className="text-sm text-slate-800 dark:text-slate-100 leading-snug">
                      {t(
                        c.type === 'birthday'
                          ? 'celebrations.announceBirthday'
                          : 'celebrations.announceAnniversary',
                        {
                          samaj: COMMUNITY_SHORT_NAME,
                          names: displayNames(c),
                          family: c.familyName || '',
                        }
                      )}
                    </p>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1">
                      {c.type === 'birthday'
                        ? (c.years ? t('celebrations.turningAge', { count: c.years }) : t('celebrations.birthday'))
                        : (c.years ? t('celebrations.anniversaryYears', { count: c.years }) : t('celebrations.anniversary'))}
                      {count > 0 && <> · <span className="font-semibold">{t('celebrations.wishCount', { count })}</span></>}
                    </p>
                  </div>

                  <WishButton c={c} big />
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* ---- Look-ahead: the only part that collapses ---- */}
      {upcoming.length > 0 && (
        <div className="bg-white dark:bg-slate-800 px-5 py-3 border-t border-amber-200/60 dark:border-amber-900/30">
          <button
            type="button"
            onClick={() => setShowUpcoming(v => !v)}
            aria-expanded={showUpcoming}
            className="w-full flex items-center justify-between gap-2 text-xs font-extrabold uppercase tracking-wider text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 transition"
          >
            <span>{t('celebrations.upcomingHeading', { count: upcoming.length })}</span>
            <ChevronDown className={`w-4 h-4 transition ${showUpcoming ? 'rotate-180' : ''}`} />
          </button>

          {showUpcoming && (
            <div className="mt-2 divide-y divide-slate-100 dark:divide-slate-700/60">
              {upcoming.map(c => {
                const Icon = c.type === 'birthday' ? Cake : Heart;
                return (
                  <div key={c.id} className="flex items-center gap-3 py-2">
                    <span className={`p-1.5 rounded-xl shrink-0 ${
                      c.type === 'birthday'
                        ? 'bg-amber-500/10 text-amber-600 dark:text-amber-400'
                        : 'bg-rose-500/10 text-rose-600 dark:text-rose-400'
                    }`}>
                      <Icon className="w-4 h-4" />
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="font-semibold text-xs text-slate-900 dark:text-white truncate">
                        {displayNames(c)}
                      </p>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                        {c.familyName || (c.type === 'birthday' ? t('celebrations.birthday') : t('celebrations.anniversary'))}
                      </p>
                    </div>
                    <span className="text-[11px] font-semibold text-slate-400 shrink-0 text-right">
                      {dayLabel(c.daysUntil)}
                      <span className="block text-[10px] font-normal">{dateLabel(c.date)}</span>
                    </span>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}
    </section>
  );
};

export { UPCOMING_WINDOW_DAYS };
