import React from 'react';
import { useTranslation } from 'react-i18next';
import { Megaphone, Trophy, Sparkles, HeartHandshake, Pin, ExternalLink, CalendarClock } from 'lucide-react';
import { BroadcastBanner } from './BroadcastBanner';

/**
 * One announcement in the feed.
 *
 * Read-only by design. Writing, scheduling and archiving an announcement all
 * happen in Administration → Announcements; a member's feed carries no
 * controls they are not meant to use, and an admin reading the feed is
 * reading it as a member.
 */

const BADGE = {
  achievement: { icon: Trophy, tone: 'bg-amber-500/15 text-amber-700 dark:text-amber-300 border-amber-500/30' },
  good_news: { icon: Sparkles, tone: 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/30' },
  condolence: { icon: HeartHandshake, tone: 'bg-slate-500/15 text-slate-700 dark:text-slate-300 border-slate-500/30' },
  announcement: { icon: Megaphone, tone: 'bg-indigo-500/15 text-indigo-700 dark:text-indigo-300 border-indigo-500/30' },
};

export const CategoryBadge = ({ category, onDark = false }) => {
  const { t } = useTranslation();
  const { icon: Icon, tone } = BADGE[category] || BADGE.announcement;
  return (
    <span
      className={`px-2.5 py-1 rounded-full text-[11px] font-bold border flex items-center gap-1 w-fit ${
        onDark ? 'bg-white/15 text-white border-white/25 backdrop-blur-sm' : tone
      }`}
    >
      <Icon className="w-3.5 h-3.5" /> {t(`home.badge.${category || 'announcement'}`)}
    </span>
  );
};

export const BroadcastCard = ({ broadcast: item }) => {
  const { t, i18n } = useTranslation();

  const hasPhoto = Boolean(item.image_url);
  const postedOn = new Date(item.created_at).toLocaleDateString(i18n.language, {
    day: 'numeric', month: 'short', year: 'numeric',
  });
  const showingUntil = item.display_until
    ? new Date(item.display_until).toLocaleDateString(i18n.language, { day: 'numeric', month: 'short' })
    : null;

  const PinnedFlag = () => (
    <span className="bg-rose-600 text-white text-[11px] font-bold px-2.5 py-1 rounded-full shadow-lg flex items-center gap-1 border border-rose-400/40 w-fit">
      <Pin className="w-3 h-3 fill-current" /> {t('home.pinned')}
    </span>
  );

  return (
    <article
      id={`broadcast-${item.id}`}
      className="bg-white dark:bg-slate-800 rounded-3xl overflow-hidden border border-slate-200 dark:border-slate-700/80 shadow-sm hover:shadow-lg hover:-translate-y-0.5 transition duration-200 scroll-mt-24"
    >
      {hasPhoto ? (
        <div className="relative h-48 sm:h-56 w-full overflow-hidden bg-slate-900">
          <img src={item.image_url} alt="" className="w-full h-full object-cover hover:scale-105 transition duration-500" />
          <div className="absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-slate-950/80 to-transparent pointer-events-none" />
          <div className="absolute top-3 left-3 flex flex-wrap gap-2">
            <CategoryBadge category={item.category} onDark />
            {item.is_pinned && <PinnedFlag />}
          </div>
          <h3 className="absolute bottom-3 left-4 right-4 font-extrabold text-white text-lg leading-snug drop-shadow">
            {item.title}
          </h3>
        </div>
      ) : (
        // No photograph: the banner is drawn from the category instead of
        // falling back to the one stock image every notice used to share.
        <BroadcastBanner broadcast={item}>
          <div className="flex flex-wrap gap-2 mb-2">
            <CategoryBadge category={item.category} onDark />
            {item.is_pinned && <PinnedFlag />}
          </div>
          <h3 className="font-extrabold text-lg sm:text-xl leading-snug drop-shadow-sm">{item.title}</h3>
        </BroadcastBanner>
      )}

      <div className="p-5">
        <p className="text-slate-600 dark:text-slate-300 text-sm leading-relaxed whitespace-pre-line">
          {item.content}
        </p>

        {item.link_url && (
          <a
            href={item.link_url}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-4 inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold transition shadow-sm"
          >
            {t('home.openLink')} <ExternalLink className="w-3.5 h-3.5" />
          </a>
        )}

        <div className="mt-4 pt-3 border-t border-slate-100 dark:border-slate-700/60 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-400">
          <span className="font-medium">
            {t('home.issuedBy')}{' '}
            <strong className="text-slate-700 dark:text-slate-200">{item.author_name}</strong>
          </span>
          <span className="flex items-center gap-3">
            {showingUntil && (
              <span className="flex items-center gap-1 text-amber-600 dark:text-amber-400 font-semibold">
                <CalendarClock className="w-3.5 h-3.5" /> {t('home.showingUntil', { date: showingUntil })}
              </span>
            )}
            <span>{postedOn}</span>
          </span>
        </div>
      </div>
    </article>
  );
};
