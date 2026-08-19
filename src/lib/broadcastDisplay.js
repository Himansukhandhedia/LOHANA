// ============================================================
// Announcement scheduling and banner artwork
// ============================================================
// Two jobs the feed used to do badly:
//
//  1. Every announcement looked identical — the same stock photograph on
//     every card, so a condolence and a prize-giving read the same at a
//     glance and people stopped scanning the feed.
//  2. Announcements had no lifetime. An award notice that should show for a
//     month sat at the top for a year.
//
// The columns behind both arrived in migration 013. On a database where it
// has not been applied every one of them reads `undefined`, which must mean
// "no restriction" — never "hidden".

// ---------------------------------------------------------------
// Lifetime
// ---------------------------------------------------------------

const at = (iso) => (iso ? new Date(iso).getTime() : null);

/** Written but not due yet. */
export const isScheduled = (b, now = new Date()) => {
  const publish = at(b?.publish_at);
  return Boolean(publish && publish > now.getTime());
};

/** Its display window has run out. Still in the database, off the feed. */
export const hasExpired = (b, now = new Date()) => {
  const until = at(b?.display_until);
  return Boolean(until && until < now.getTime());
};

export const isArchived = (b) => Boolean(b?.archived_at);

/** What the community should actually see right now. */
export const isLive = (b, now = new Date()) =>
  !isArchived(b) && !isScheduled(b, now) && !hasExpired(b, now);

/** Live announcements, pinned first, newest first — the feed's own order. */
export const liveBroadcasts = (broadcasts = [], now = new Date()) =>
  (broadcasts || [])
    .filter(b => isLive(b, now))
    .sort((a, b) =>
      Number(Boolean(b.is_pinned)) - Number(Boolean(a.is_pinned))
      || new Date(b.created_at) - new Date(a.created_at));

/** One word for the admin list: live, scheduled, expired or archived. */
export const lifecycleOf = (b, now = new Date()) => {
  if (isArchived(b)) return 'archived';
  if (isScheduled(b, now)) return 'scheduled';
  if (hasExpired(b, now)) return 'expired';
  return 'live';
};

/** Days a notice should stay up, offered as presets when it is written. */
export const DISPLAY_WINDOWS = [
  { id: 'forever', days: null },
  { id: 'week', days: 7 },
  { id: 'fortnight', days: 14 },
  { id: 'month', days: 30 },
  { id: 'quarter', days: 90 },
];

/** Turns a preset into the timestamp the column wants. */
export const displayUntilFrom = (windowId, from = new Date()) => {
  const preset = DISPLAY_WINDOWS.find(w => w.id === windowId);
  if (!preset?.days) return null;
  return new Date(from.getTime() + preset.days * 86400000).toISOString();
};

// ---------------------------------------------------------------
// Banners
// ---------------------------------------------------------------

/**
 * Each variant is a full banner treatment, not just a colour: gradient,
 * decorative motif and the tint the title sits on. They are deliberately far
 * apart so two announcements never blur together while scrolling.
 */
export const BANNER_VARIANTS = {
  indigo: { gradient: 'from-indigo-600 via-indigo-800 to-slate-900', motif: 'rings', accent: 'bg-indigo-400/30' },
  violet: { gradient: 'from-violet-600 via-purple-800 to-indigo-950', motif: 'dots', accent: 'bg-violet-400/30' },
  teal: { gradient: 'from-teal-500 via-cyan-700 to-blue-900', motif: 'waves', accent: 'bg-teal-300/30' },
  saffron: { gradient: 'from-amber-500 via-orange-600 to-rose-700', motif: 'rays', accent: 'bg-amber-300/30' },
  gold: { gradient: 'from-yellow-400 via-amber-500 to-orange-700', motif: 'rays', accent: 'bg-yellow-200/40' },
  emerald: { gradient: 'from-emerald-500 via-green-700 to-teal-900', motif: 'dots', accent: 'bg-emerald-300/30' },
  rose: { gradient: 'from-rose-500 via-pink-700 to-purple-900', motif: 'rings', accent: 'bg-rose-300/30' },
  maroon: { gradient: 'from-red-700 via-rose-900 to-slate-950', motif: 'waves', accent: 'bg-rose-400/25' },
  slate: { gradient: 'from-slate-600 via-slate-800 to-slate-950', motif: 'plain', accent: 'bg-slate-400/20' },
};

export const BANNER_IDS = Object.keys(BANNER_VARIANTS);

/**
 * The palette each category may draw from.
 *
 * A condolence is not given a choice. Whatever else the feed does, an
 * obituary must never appear under a festive gradient, so it is pinned to the
 * one sober variant even if somebody picks another from the menu.
 */
const CATEGORY_PALETTE = {
  announcement: ['indigo', 'violet', 'teal', 'saffron'],
  achievement: ['gold', 'saffron', 'maroon'],
  good_news: ['emerald', 'rose', 'teal'],
  condolence: ['slate'],
};

/** Stable across reloads: the same announcement keeps the same banner. */
const hash = (text) => {
  let h = 0;
  for (let i = 0; i < String(text).length; i += 1) {
    h = (h * 31 + String(text).charCodeAt(i)) | 0;
  }
  return Math.abs(h);
};

/**
 * The variant to paint an announcement with.
 *
 * An explicit choice wins, except for condolences. Otherwise the id picks one
 * from the category's palette, so a run of ordinary announcements alternates
 * instead of forming one indigo wall.
 */
export const variantIdFor = (b) => {
  const palette = CATEGORY_PALETTE[b?.category] || CATEGORY_PALETTE.announcement;
  if (b?.category === 'condolence') return 'slate';
  if (b?.banner_variant && BANNER_VARIANTS[b.banner_variant]) return b.banner_variant;
  return palette[hash(b?.id || b?.title || '') % palette.length];
};

export const variantFor = (b) => BANNER_VARIANTS[variantIdFor(b)] || BANNER_VARIANTS.indigo;
