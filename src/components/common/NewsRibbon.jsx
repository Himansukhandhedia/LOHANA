import React, { useMemo, useRef, useState, useLayoutEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { Megaphone, Pin } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { liveBroadcasts } from '../../lib/broadcastDisplay';

/** Most recent items to scroll. Beyond this the loop grows too long to notice. */
const RIBBON_LIMIT = 8;

/**
 * Scroll speed in pixels per second.
 *
 * The duration has to be derived from the measured width rather than fixed:
 * `translateX(-100%)` moves the track by its own width, so a fixed duration
 * means two headlines crawl while eight race. At 60px/s a headline stays
 * readable and the strip is obviously moving either way.
 */
const RIBBON_SPEED_PX_PER_SEC = 60;

/**
 * Scrolling headline strip: pinned announcements first, then the newest.
 *
 * Clicking a headline scrolls to that broadcast in the feed below and flashes
 * it, rather than opening a separate page — the full text is already there.
 */
export const NewsRibbon = () => {
  const { t } = useTranslation();
  const { broadcasts } = useAuth();
  const trackRef = useRef(null);
  const [duration, setDuration] = useState(30);

  // Scheduled, expired and archived notices are filtered out here for the
  // same reason as in the feed: a headline for something nobody can scroll
  // down and read is worse than no headline.
  const items = useMemo(() => liveBroadcasts(broadcasts).slice(0, RIBBON_LIMIT), [broadcasts]);

  // Measure after paint, and again whenever the width changes — switching to
  // Gujarati or rotating a phone both change how wide the headlines run.
  useLayoutEffect(() => {
    const el = trackRef.current;
    if (!el) return undefined;

    const recalc = () => {
      const width = el.scrollWidth;
      if (width > 0) setDuration(Math.max(12, width / RIBBON_SPEED_PX_PER_SEC));
    };

    recalc();

    if (typeof ResizeObserver === 'undefined') return undefined;
    const observer = new ResizeObserver(recalc);
    observer.observe(el);
    return () => observer.disconnect();
  }, [items]);

  if (items.length === 0) return null;

  const jumpTo = (id) => {
    const el = document.getElementById(`broadcast-${id}`);
    if (!el) return;
    el.scrollIntoView({ behavior: 'smooth', block: 'center' });
    el.classList.add('ring-2', 'ring-indigo-500');
    setTimeout(() => el.classList.remove('ring-2', 'ring-indigo-500'), 2000);
  };

  const Item = ({ b }) => (
    <button
      type="button"
      onClick={() => jumpTo(b.id)}
      className="inline-flex items-center gap-1.5 mx-4 text-xs font-semibold text-white/90 hover:text-white hover:underline whitespace-nowrap transition"
    >
      {b.is_pinned
        ? <Pin className="w-3 h-3 fill-current text-rose-300 shrink-0" />
        : <Megaphone className="w-3 h-3 text-indigo-200 shrink-0" />}
      {b.title}
    </button>
  );

  // The list is rendered twice so the loop has no visible seam; the duplicate
  // is hidden from assistive tech.
  const Track = ({ ariaHidden }) => (
    <div
      ref={ariaHidden ? undefined : trackRef}
      className="flex shrink-0 items-center animate-ribbon"
      aria-hidden={ariaHidden || undefined}
    >
      {items.map(b => <Item key={`${ariaHidden ? 'dup-' : ''}${b.id}`} b={b} />)}
    </div>
  );

  return (
    <div
      className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-slate-900 via-indigo-900 to-slate-900 border border-indigo-500/20 shadow-sm"
      role="region"
      aria-label={t('ribbon.label')}
    >
      <span className="absolute left-0 top-0 bottom-0 z-10 flex items-center gap-1.5 pl-3 pr-4 bg-gradient-to-r from-slate-900 via-slate-900 to-transparent text-[10px] font-extrabold uppercase tracking-wider text-amber-400">
        <Megaphone className="w-3.5 h-3.5" />
        <span className="hidden sm:inline">{t('ribbon.label')}</span>
      </span>

      {/* `group` + hover pause: a member can stop the scroll to read or click. */}
      <div
        className="group flex py-2.5 pl-24 sm:pl-36"
        style={{ '--ribbon-duration': `${duration}s` }}
      >
        <Track />
        <Track ariaHidden />
      </div>
    </div>
  );
};
