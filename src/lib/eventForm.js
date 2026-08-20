// ============================================================
// Reading an event's form, and adding the answers up
// ============================================================
// One module decides what an event asks and what the replies mean, so the
// form a family fills in and the report the committee reads can never drift
// apart. Everything here is pure — no React, no Supabase — because these are
// the numbers the kitchen orders food against.

// ---------------------------------------------------------------
// Questions
// ---------------------------------------------------------------

/**
 * The questions an event asks.
 *
 * Events created before the builder existed carry three boolean flags instead
 * of a question list. Rather than migrate their rows — and rather than show a
 * blank form for an event with replies already in it — the old flags are read
 * as the questions they used to stand for.
 */
export const questionsOf = (event) => {
  const configured = event?.form_config?.questions;
  if (Array.isArray(configured)) return configured;

  // A poll asks its own question and nothing else. Without this the legacy
  // fallback below hands every poll a meal question nobody wrote, which then
  // appears in the catering trend as an event that asked about food.
  if (event?.form_type === 'opinion_poll_feedback') return [];

  // Legacy: `require_dietary` meant one family-level meal question with three
  // fixed options, which is exactly what this reconstructs.
  const legacy = [];
  if (event?.form_config?.require_dietary !== false) {
    legacy.push({
      id: 'dietary_preference',
      label: 'Meal preference',
      type: 'single',
      options: event?.form_config?.dietary_options || ['Pure Vegetarian', 'Jain Special', 'Diabetic Special'],
      required: false,
      perMember: false,
      helpText: '',
      legacy: true,
    });
  }
  return legacy;
};

export const familyQuestions = (event) => questionsOf(event).filter(q => !q.perMember);
export const memberQuestions = (event) => questionsOf(event).filter(q => q.perMember);

/** True when this event needs a per-person section in the reply form. */
export const asksPerMember = (event) => memberQuestions(event).length > 0;

// ---------------------------------------------------------------
// Answers
// ---------------------------------------------------------------

/**
 * One household's answer to a family-level question.
 *
 * Falls back to a value stored directly on `response_data` under the same id.
 * That is where replies collected before the builder existed put
 * `dietary_preference` and `selected_poll_option`, and reading them keeps
 * every reply already given inside the catering count and the poll result
 * instead of silently turning it into "not answered".
 */
export const familyAnswer = (rsvp, question) => {
  if (!rsvp || !question) return undefined;
  const stored = rsvp.response_data?.answers?.[question.id];
  if (stored !== undefined && stored !== null && stored !== '') return stored;
  const legacy = rsvp.response_data?.[question.id];
  return legacy === '' || legacy === null ? undefined : legacy;
};

/** One person's answer, when the question is asked of each attendee. */
export const memberAnswer = (rsvp, question, memberId) => {
  const stored = rsvp?.response_data?.memberAnswers?.[memberId]?.[question?.id];
  return stored === '' ? undefined : stored;
};

/** Ids of the people this household said were coming. */
export const attendeeIds = (rsvp) => rsvp?.attendee_member_ids || [];

/** Answers are arrays for `multi` and single values otherwise; normalise. */
const asList = (value) => {
  if (value === undefined || value === null || value === '') return [];
  return Array.isArray(value) ? value.filter(v => v !== '' && v !== null) : [value];
};

// ---------------------------------------------------------------
// Demographics
// ---------------------------------------------------------------

/**
 * A number, or null — never a silent zero.
 *
 * `Number(null)` is 0 and `Number.isFinite(0)` is true, so the obvious check
 * turns every missing value into a real reading. A member with no age recorded
 * becomes a newborn; an award entry with a grade instead of marks becomes 0%.
 * Both of those shipped before this existed, which is why it is exported
 * rather than copied.
 *
 * Zero itself is kept: an infant really is age 0.
 */
export const numberOrNull = (value) => {
  if (value === null || value === undefined || value === '') return null;
  const n = Number(value);
  return Number.isFinite(n) ? n : null;
};

/**
 * Age bands.
 *
 * Chosen for how a samaj actually plans: children need a separate sitting and
 * smaller plates, seniors need seating near the front and milder food, and
 * the youth wing counts itself separately from the working adults.
 */
export const AGE_BANDS = [
  { id: 'child', min: 0, max: 12 },
  { id: 'teen', min: 13, max: 19 },
  { id: 'youth', min: 20, max: 35 },
  { id: 'adult', min: 36, max: 59 },
  { id: 'senior', min: 60, max: 200 },
];

export const bandOf = (age) => {
  const n = numberOrNull(age);
  if (n === null) return 'unknown';
  return AGE_BANDS.find(b => n >= b.min && n <= b.max)?.id || 'unknown';
};

/**
 * A member's age today, from their date of birth.
 *
 * The `age` column is filled in once, when the member is added, and then never
 * changes — so a child entered at 9 in 2024 is still 9 in the reports today.
 * The date of birth is the durable fact, and every report that says "children"
 * has to be counting from it.
 *
 * The stored column is still the fallback, for members added before dates of
 * birth were collected. It is better than nothing and it is all there is.
 */
export const ageOf = (member, today = new Date()) => {
  const dob = member?.date_of_birth;
  if (dob) {
    const [y, m, d] = String(dob).slice(0, 10).split('-').map(Number);
    if (y && m && d) {
      let age = today.getFullYear() - y;
      // Not had this year's birthday yet.
      const beforeBirthday =
        today.getMonth() + 1 < m || (today.getMonth() + 1 === m && today.getDate() < d);
      if (beforeBirthday) age -= 1;
      if (age >= 0 && age < 130) return age;
    }
  }
  return numberOrNull(member?.age);
};

/** The band a member falls in today, rather than when they were entered. */
export const bandOfMember = (member, today = new Date()) => bandOf(ageOf(member, today));

export const genderOf = (member) => {
  const g = member?.gender;
  return g === 'Male' || g === 'Female' || g === 'Other' ? g : 'unknown';
};

/** The dimensions a report can be broken down by. */
export const DIMENSIONS = ['none', 'gender', 'ageBand', 'village'];

export const dimensionKeyFor = (dimension, { member, family }) => {
  switch (dimension) {
    case 'gender': return genderOf(member);
    case 'ageBand': return bandOf(member?.age);
    case 'village': return family?.village || family?.city || 'unknown';
    default: return 'all';
  }
};

// ---------------------------------------------------------------
// Headline numbers
// ---------------------------------------------------------------

/**
 * The summary at the top of every event report.
 *
 * `people` counts the individuals a household actually named. Where a reply
 * gave only a headcount, those people are counted in `headcount` but cannot
 * appear in any breakdown — an incomplete breakdown beats an invented one, so
 * the gap is reported rather than filled in.
 */
export const summarise = ({ rsvps = [], memberById = new Map(), totalFamilies = 0 }) => {
  const named = [];
  let headcount = 0;

  for (const r of rsvps) {
    headcount += r.attending_count ?? 0;
    for (const id of attendeeIds(r)) {
      const m = memberById.get(id);
      if (m) named.push(m);
    }
  }

  const byGender = { Male: 0, Female: 0, Other: 0, unknown: 0 };
  const byBand = Object.fromEntries([...AGE_BANDS.map(b => [b.id, 0]), ['unknown', 0]]);

  for (const m of named) {
    byGender[genderOf(m)] += 1;
    byBand[bandOfMember(m)] += 1;
  }

  return {
    responded: rsvps.length,
    totalFamilies,
    pending: Math.max(0, totalFamilies - rsvps.length),
    responseRate: totalFamilies ? Math.round((rsvps.length / totalFamilies) * 100) : 0,
    headcount,
    namedCount: named.length,
    // Everyone counted in the headcount but never named — the part of the
    // breakdown that is genuinely unknown.
    unnamedCount: Math.max(0, headcount - named.length),
    byGender,
    byBand,
  };
};

// ---------------------------------------------------------------
// Tallies
// ---------------------------------------------------------------

/**
 * Counts one question's answers, optionally split by a second dimension.
 *
 * The primary number means different things by design, and the report says
 * which: a question asked of each person counts **people**, a question asked
 * once per household counts **households**, and carries the headcount those
 * households represent alongside — the kitchen needs plates, not families.
 *
 * Options that nobody chose are kept at zero. "Farali: 0" is the answer the
 * kitchen needs; a missing row looks like a question that was never asked.
 */
export const tallyQuestion = ({
  question,
  rsvps = [],
  memberById = new Map(),
  familyById = new Map(),
  dimension = 'none',
}) => {
  if (!question) return { rows: [], dimensionKeys: [], perMember: false, unanswered: 0 };

  const rows = new Map();
  const dimensionKeys = new Set();
  let unanswered = 0;

  const bump = (label, { people = 0, families = 0, dimKey = 'all' }) => {
    if (!rows.has(label)) rows.set(label, { label, people: 0, families: 0, split: {} });
    const row = rows.get(label);
    row.people += people;
    row.families += families;
    row.split[dimKey] = (row.split[dimKey] || 0) + (question.perMember ? people : families);
    dimensionKeys.add(dimKey);
  };

  // Seed the declared options so an unchosen one still shows as zero.
  for (const opt of question.options || []) {
    rows.set(opt, { label: opt, people: 0, families: 0, split: {} });
  }
  if (question.type === 'yesno') {
    for (const opt of ['yes', 'no']) {
      if (!rows.has(opt)) rows.set(opt, { label: opt, people: 0, families: 0, split: {} });
    }
  }

  for (const r of rsvps) {
    const family = familyById.get(r.family_id) || null;

    if (question.perMember) {
      for (const id of attendeeIds(r)) {
        const member = memberById.get(id);
        const values = asList(memberAnswer(r, question, id));
        if (values.length === 0) { unanswered += 1; continue; }
        const dimKey = dimensionKeyFor(dimension, { member, family });
        // A `multi` answer counts once under each option chosen, so the
        // column totals exceed the headcount on purpose.
        for (const v of values) bump(String(v), { people: 1, dimKey });
      }
      continue;
    }

    const values = asList(familyAnswer(r, question));
    if (values.length === 0) { unanswered += 1; continue; }

    if (dimension === 'village' || dimension === 'none') {
      const dimKey = dimensionKeyFor(dimension, { family });
      for (const v of values) bump(String(v), { families: 1, people: r.attending_count ?? 0, dimKey });
      continue;
    }

    // Splitting a household's single answer by gender or age means spreading
    // it across the people that household is bringing — which is what a
    // caterer actually wants from "this family eats farali".
    const attendees = attendeeIds(r).map(id => memberById.get(id)).filter(Boolean);
    for (const v of values) {
      bump(String(v), { families: 1, people: r.attending_count ?? 0, dimKey: 'all' });
      for (const m of attendees) {
        const dimKey = dimensionKeyFor(dimension, { member: m, family });
        const row = rows.get(String(v));
        row.split[dimKey] = (row.split[dimKey] || 0) + 1;
        dimensionKeys.add(dimKey);
      }
    }
  }

  const ordered = [...rows.values()].sort((a, b) => {
    const primary = question.perMember ? b.people - a.people : b.families - a.families;
    return primary || a.label.localeCompare(b.label);
  });

  return {
    rows: ordered,
    // 'all' is the bucket used when nothing is being split by; it is never a
    // column of its own.
    dimensionKeys: [...dimensionKeys].filter(k => k !== 'all').sort(),
    perMember: Boolean(question.perMember),
    unanswered,
  };
};

/** Totals a `count` question — seats, passes, prasad boxes. */
export const sumCounts = ({ question, rsvps = [] }) => {
  let total = 0;
  let answered = 0;
  for (const r of rsvps) {
    const raw = familyAnswer(r, question);
    const n = Number(raw);
    if (raw !== undefined && !Number.isNaN(n)) { total += n; answered += 1; }
  }
  return { total, answered };
};

/**
 * One row per attending person, for the export and the printed sheet.
 *
 * This is the sheet the kitchen and the registration desk actually carry, so
 * it is built from named attendees only and says plainly where a household
 * gave a headcount without names.
 */
export const attendeeRows = ({ event, rsvps = [], memberById = new Map(), familyById = new Map() }) => {
  const perMember = memberQuestions(event);
  const perFamily = familyQuestions(event);
  const out = [];

  for (const r of rsvps) {
    const family = familyById.get(r.family_id);
    const ids = attendeeIds(r);

    const familyAnswers = {};
    for (const question of perFamily) {
      const v = familyAnswer(r, question);
      familyAnswers[question.label] = Array.isArray(v) ? v.join('; ') : (v ?? '');
    }

    if (ids.length === 0) {
      out.push({
        family: family?.family_name || '—',
        village: family?.village || family?.city || '',
        name: '',
        relation: '',
        age: '',
        gender: '',
        headcountOnly: r.attending_count ?? 0,
        ...familyAnswers,
      });
      continue;
    }

    for (const id of ids) {
      const m = memberById.get(id);
      const answers = { ...familyAnswers };
      for (const question of perMember) {
        const v = memberAnswer(r, question, id);
        answers[question.label] = Array.isArray(v) ? v.join('; ') : (v ?? '');
      }
      out.push({
        family: family?.family_name || '—',
        village: family?.village || family?.city || '',
        name: m?.full_name || '—',
        relation: m?.relation || '',
        age: m?.age ?? '',
        gender: m?.gender || '',
        headcountOnly: '',
        ...answers,
      });
    }
  }

  return out;
};
