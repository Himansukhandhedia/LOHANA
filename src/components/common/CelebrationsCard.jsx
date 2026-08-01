import React, { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Cake, Heart, PartyPopper, ChevronDown, Send, Check } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { buildCelebrations, UPCOMING_WINDOW_DAYS } from '../../lib/celebrations';

/**
 * Birthdays and wedding anniversaries across the whole samaj — today's shown
 * prominently, the next two weeks collapsed beneath.
 *
 * Renders nothing at all when there is nothing to celebrate: an empty card
 * every day would train members to ignore the space.
 */
export const CelebrationsCard = () => {
  const { t, i18n } = useTranslation();
  const { celebrationDates, wishes, sendWish, currentUser } = useAuth();
  const [showUpcoming, setShowUpcoming] = useState(false);
  // Ids being written right now, so a double-tap cannot fire two inserts.
  const [sending, setSending] = useState(() => new Set());

  const year = new Date().getFullYear();

  /** Wish counts and "did I already wish" flags, keyed `memberId|occasion`. */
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
    const all = buildCelebrations(celebrationDates || []);
    return {
      today: all.filter(c => c.daysUntil === 0),
      upcoming: all.filter(c => c.daysUntil > 0),
    };
  }, [celebrationDates]);

  if (today.length === 0 && upcoming.length === 0) return null;

  const dayLabel = (days) =>
    days === 1 ? t('celebrations.tomorrow') : t('celebrations.inDays', { count: days });

  const dateLabel = (iso) =>
    new Date(`${String(iso).slice(0, 10)}T00:00:00`).toLocaleDateString(i18n.language, {
      day: 'numeric',
      month: 'short',
    });

  const wish = async (c) => {
    const key = `${c.memberId}|${c.type}`;
    if (sending.has(key) || wishIndex.mine.has(key)) return;
    setSending(prev => new Set(prev).add(key));
    try {
      await sendWish(c.memberId, c.type);
    } finally {
      setSending(prev => {
        const next = new Set(prev);
        next.delete(key);
        return next;
      });
    }
  };

  const Row = ({ c, prominent }) => {
    const Icon = c.type === 'birthday' ? Cake : Heart;
    const tone = c.type === 'birthday'
      ? 'text-amber-600 dark:text-amber-400 bg-amber-500/10'
      : 'text-rose-600 dark:text-rose-400 bg-rose-500/10';

    const key = `${c.memberId}|${c.type}`;
    const count = wishIndex.counts.get(key) || 0;
    const alreadyWished = wishIndex.mine.has(key);
    const busy = sending.has(key);

    return (
      <div className={`flex items-center gap-3 ${prominent ? 'py-2.5' : 'py-1.5'}`}>
        <span className={`p-2 rounded-xl shrink-0 ${tone}`}>
          <Icon className={prominent ? 'w-4.5 h-4.5' : 'w-4 h-4'} />
        </span>
        <div className="min-w-0 flex-1">
          <p className={`truncate ${prominent ? 'font-extrabold text-sm' : 'font-semibold text-xs'} text-slate-900 dark:text-white`}>
            {c.name}
          </p>
          <p className="text-[11px] text-slate-500 dark:text-slate-400">
            {c.type === 'birthday'
              ? (c.years ? t('celebrations.turningAge', { count: c.years }) : t('celebrations.birthday'))
              : (c.years ? t('celebrations.anniversaryYears', { count: c.years }) : t('celebrations.anniversary'))}
            {count > 0 && (
              <> · <span className="font-semibold">{t('celebrations.wishCount', { count })}</span></>
            )}
          </p>
        </div>

        {prominent ? (
          <button
            type="button"
            onClick={() => wish(c)}
            disabled={alreadyWished || busy}
            className={`shrink-0 px-3 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 transition active:scale-95 ${
              alreadyWished
                ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 cursor-default'
                : 'bg-gradient-to-r from-amber-500 to-rose-500 text-white shadow-md hover:brightness-110 disabled:opacity-60'
            }`}
          >
            {alreadyWished
              ? <><Check className="w-3.5 h-3.5" /> {t('celebrations.wished')}</>
              : <><Send className="w-3.5 h-3.5" /> {t('celebrations.sendWishes')}</>}
          </button>
        ) : (
          <span className="text-[11px] font-semibold text-slate-400 shrink-0 text-right">
            {dayLabel(c.daysUntil)}
            <span className="block text-[10px] font-normal">{dateLabel(c.date)}</span>
          </span>
        )}
      </div>
    );
  };

  return (
    <section className="bg-white dark:bg-slate-800 rounded-3xl border border-slate-200 dark:border-slate-700 shadow-sm overflow-hidden">
      {today.length > 0 && (
        <div className="bg-gradient-to-r from-amber-500/10 via-rose-500/10 to-transparent px-5 pt-4 pb-3 border-b border-slate-100 dark:border-slate-700">
          <h3 className="text-xs font-extrabold uppercase tracking-wider text-amber-700 dark:text-amber-400 flex items-center gap-1.5 mb-1">
            <PartyPopper className="w-4 h-4" /> {t('celebrations.todayHeading')}
          </h3>
          <div className="divide-y divide-slate-100 dark:divide-slate-700/60">
            {today.map(c => <Row key={c.id} c={c} prominent />)}
          </div>
        </div>
      )}

      {upcoming.length > 0 && (
        <div className="px-5 py-3">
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
              {upcoming.map(c => <Row key={c.id} c={c} />)}
            </div>
          )}
        </div>
      )}
    </section>
  );
};

export { UPCOMING_WINDOW_DAYS };
