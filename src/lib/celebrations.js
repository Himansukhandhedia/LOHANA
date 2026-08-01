// ============================================================
// Birthday & anniversary matching
// ============================================================
// Recurring dates are compared on month+day only — the stored year is the
// year of birth or of the wedding, never the year of the next occurrence.

/** Days ahead (beyond today) that the feed looks. */
export const UPCOMING_WINDOW_DAYS = 14;

/**
 * Parse a `YYYY-MM-DD` column into local parts.
 *
 * `new Date('1985-04-12')` parses as UTC midnight, which in India (UTC+5:30)
 * is still 12 April locally — but west of UTC it lands on the 11th, and the
 * birthday shows a day early. Splitting the string sidesteps timezones.
 */
const parts = (iso) => {
  if (!iso) return null;
  const [y, m, d] = String(iso).slice(0, 10).split('-').map(Number);
  if (!y || !m || !d) return null;
  return { year: y, month: m, day: d };
};

/** Midnight today, local. */
const startOfDay = (d) => new Date(d.getFullYear(), d.getMonth(), d.getDate());

/**
 * The next date this month/day falls on, at or after today.
 *
 * Both `daysUntil` and `yearsAt` derive from this single function — deciding
 * the occurrence year in two places is how "turns 41" becomes "turns 42".
 */
const nextOccurrence = (p, today) => {
  const t = startOfDay(today);

  const on = (year) => {
    const d = new Date(year, p.month - 1, p.day);
    // 29 February in a common year rolls to 1 March; pull it back to the 28th
    // so the date is never skipped entirely.
    return p.month === 2 && p.day === 29 && d.getMonth() !== 1
      ? new Date(year, 1, 28)
      : d;
  };

  const thisYear = on(t.getFullYear());
  return thisYear < t ? on(t.getFullYear() + 1) : thisYear;
};

/**
 * Whole days from `today` until the next occurrence of month/day.
 * 0 = today, 1 = tomorrow. Rolls into next year around 31 December.
 */
export const daysUntil = (iso, today = new Date()) => {
  const p = parts(iso);
  if (!p) return null;
  return Math.round((nextOccurrence(p, today) - startOfDay(today)) / 86400000);
};

/** Years being completed at the next occurrence — the "turning 41" number. */
export const yearsAt = (iso, today = new Date()) => {
  const p = parts(iso);
  if (!p) return null;
  const years = nextOccurrence(p, today).getFullYear() - p.year;
  return years > 0 && years < 130 ? years : null;
};

/**
 * Build the feed: every birthday and anniversary falling today or within the
 * window, nearest first.
 *
 * A married couple usually both carry the same wedding date, which would list
 * the same anniversary twice. Entries are de-duplicated on date + names.
 */
export const buildCelebrations = (members = [], today = new Date(), windowDays = UPCOMING_WINDOW_DAYS) => {
  const out = [];

  for (const m of members) {
    if (!m?.full_name) continue;

    for (const [type, iso] of [['birthday', m.date_of_birth], ['anniversary', m.wedding_anniversary]]) {
      if (!iso) continue;
      const days = daysUntil(iso, today);
      if (days === null || days > windowDays) continue;
      out.push({
        id: `${m.id}-${type}`,
        memberId: m.id,
        memberIds: [m.id],
        name: m.full_name,
        names: [m.full_name],
        familyId: m.family_id ?? null,
        familyName: m.family_name ?? null,
        type,
        date: iso,
        daysUntil: days,
        years: yearsAt(iso, today),
      });
    }
  }

  // A married couple each carry the same wedding date in the same household.
  // That is one anniversary with two names — "Ramesh & Meena" — not two
  // separate entries, and both should be wishable from the single row.
  const merged = [];
  const byCouple = new Map();

  for (const c of out) {
    if (c.type !== 'anniversary') {
      merged.push(c);
      continue;
    }
    const key = `${c.date}|${c.familyId ?? c.memberId}`;
    const existing = byCouple.get(key);
    if (existing) {
      if (!existing.names.includes(c.name)) {
        existing.names.push(c.name);
        existing.memberIds.push(c.memberId);
      }
    } else {
      const copy = { ...c, names: [...c.names], memberIds: [...c.memberIds] };
      byCouple.set(key, copy);
      merged.push(copy);
    }
  }

  return merged.sort((a, b) => a.daysUntil - b.daysUntil || a.name.localeCompare(b.name));
};

/** Only those falling today — the ones worth a prominent banner. */
export const todaysCelebrations = (members, today = new Date()) =>
  buildCelebrations(members, today, 0);
