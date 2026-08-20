// ============================================================
// Reading the samaj's own record back to it
// ============================================================
// One event's report answers "what did this event collect?". These answer the
// questions a committee actually argues about between events:
//
//   Which families never reply, and how many are we losing?
//   How much farali should we cook before anybody has replied?
//   Did that poll actually settle anything, or was the turnout too thin?
//   Are the same three families winning the prize every year?
//
// Everything here is pure. No React, no Supabase — these are numbers people
// will make decisions with, so they can be checked against worked examples.

import { questionsOf, familyAnswer, memberAnswer, attendeeIds } from './eventForm';
import { isAwardProgramme, isRetired } from './eventVisibility';

const pct = (part, whole) => (whole ? Math.round((part / whole) * 100) : 0);

/**
 * A number, or null.
 *
 * `Number(null)` is 0 and `Number.isFinite(0)` is true, so a plain
 * `Number.isFinite(Number(x))` check silently turns a missing result into a
 * score of zero — which drags a median down and files a child who submitted a
 * grade instead of marks under "below 35%".
 */
const numberOrNull = (value) => {
  if (value === null || value === undefined || value === '') return null;
  const n = Number(value);
  return Number.isFinite(n) ? n : null;
};

/** Events worth counting: real gatherings and polls, not award programmes. */
export const countableEvents = (events = [], since = null) =>
  (events || [])
    .filter(e => !isAwardProgramme(e) && !isRetired(e))
    .filter(e => !since || new Date(e.event_date) >= since)
    .sort((a, b) => new Date(a.event_date) - new Date(b.event_date));

// ---------------------------------------------------------------
// Engagement
// ---------------------------------------------------------------

/**
 * Reply rate per event, oldest first.
 *
 * The denominator is every family in the samaj, not every family who replied —
 * a 100% rate among the six households who answered is the flattering number
 * and the useless one.
 */
export const engagementByEvent = ({ events = [], rsvps = [], familyCount = 0, since = null }) => {
  const byEvent = new Map();
  for (const r of rsvps || []) {
    byEvent.set(r.event_id, (byEvent.get(r.event_id) || 0) + 1);
  }

  return countableEvents(events, since).map(evt => {
    const replied = byEvent.get(evt.id) || 0;
    return {
      id: evt.id,
      title: evt.title,
      date: evt.event_date,
      isPoll: evt.form_type === 'opinion_poll_feedback',
      replied,
      rate: pct(replied, familyCount),
      headcount: evt.total_headcount || 0,
    };
  });
};

/**
 * Every family sorted by how often they answer.
 *
 * `never` is the list the committee wants: households the app is not reaching
 * at all. It is deliberately reported even when it is long — a directory that
 * quietly stops mentioning the disengaged is how they stay disengaged.
 *
 * Families are only judged on events that existed while they did. A household
 * that registered last month has not "missed" a dinner held last year, and
 * counting it that way would put new members straight into the chase list.
 */
export const engagementByFamily = ({ events = [], rsvps = [], families = [], since = null }) => {
  const countable = countableEvents(events, since);
  const answered = new Set((rsvps || []).map(r => `${r.event_id}|${r.family_id}`));

  const rows = (families || []).map(family => {
    const joined = family.created_at ? new Date(family.created_at) : null;
    const eligible = countable.filter(e => !joined || new Date(e.event_date) >= joined);
    const replied = eligible.filter(e => answered.has(`${e.id}|${family.id}`)).length;

    return {
      id: family.id,
      name: family.family_name,
      village: family.village || family.city || '',
      phone: family.contact_phone || '',
      eligible: eligible.length,
      replied,
      rate: pct(replied, eligible.length),
      // A family with nothing to have replied to yet is not disengaged.
      band: eligible.length === 0
        ? 'new'
        : replied === 0
          ? 'never'
          : replied === eligible.length
            ? 'always'
            : 'sometimes',
    };
  });

  const bands = { always: [], sometimes: [], never: [], new: [] };
  for (const row of rows) bands[row.band].push(row);

  // Worst first: the chase list is the point of this table.
  bands.never.sort((a, b) => b.eligible - a.eligible || a.name.localeCompare(b.name));
  bands.sometimes.sort((a, b) => a.rate - b.rate || a.name.localeCompare(b.name));

  return {
    rows,
    ...bands,
    reachable: rows.length - bands.new.length,
  };
};

// ---------------------------------------------------------------
// Questions asked more than once
// ---------------------------------------------------------------

/**
 * Questions that recur across events — the ones worth a trend.
 *
 * Matched on question id rather than wording, because an organiser who
 * rewrites "Which meal?" as "Meal preference" has not asked a new question.
 */
export const recurringQuestions = (events = [], since = null) => {
  const seen = new Map();
  for (const evt of countableEvents(events, since)) {
    for (const question of questionsOf(evt)) {
      if (question.type !== 'single' && question.type !== 'multi' && question.type !== 'yesno') continue;
      const found = seen.get(question.id) || {
        id: question.id, label: question.label, perMember: question.perMember, events: [],
      };
      // The most recent wording wins — it is what the committee last chose.
      found.label = question.label;
      found.events.push(evt.id);
      seen.set(question.id, found);
    }
  }
  return [...seen.values()]
    .map(q => ({ ...q, eventCount: q.events.length }))
    .sort((a, b) => b.eventCount - a.eventCount || a.label.localeCompare(b.label));
};

/**
 * How one recurring question has been answered, event by event and overall.
 *
 * The overall share is the number a kitchen plans with: "farali has been 12%
 * of plates across five dinners" turns into a quantity before a single reply
 * to the next dinner has arrived.
 */
export const questionTrend = ({ events = [], rsvps = [], questionId, since = null }) => {
  const byEvent = [];
  const overall = new Map();
  let overallTotal = 0;
  let perMember = false;

  for (const evt of countableEvents(events, since)) {
    const question = questionsOf(evt).find(q => q.id === questionId);
    if (!question) continue;
    perMember = perMember || Boolean(question.perMember);

    const replies = (rsvps || []).filter(r => r.event_id === evt.id);
    const counts = new Map();
    for (const option of question.options || []) counts.set(option, 0);
    if (question.type === 'yesno') { counts.set('yes', 0); counts.set('no', 0); }

    let total = 0;
    const record = (value) => {
      const values = Array.isArray(value) ? value : [value];
      for (const v of values) {
        if (v === undefined || v === null || v === '') continue;
        counts.set(String(v), (counts.get(String(v)) || 0) + 1);
        overall.set(String(v), (overall.get(String(v)) || 0) + 1);
        total += 1;
        overallTotal += 1;
      }
    };

    for (const r of replies) {
      if (question.perMember) {
        for (const id of attendeeIds(r)) record(memberAnswer(r, question, id));
      } else {
        record(familyAnswer(r, question));
      }
    }

    byEvent.push({
      id: evt.id,
      title: evt.title,
      date: evt.event_date,
      total,
      rows: [...counts.entries()]
        .map(([label, count]) => ({ label, count, share: pct(count, total) }))
        .sort((a, b) => b.count - a.count || a.label.localeCompare(b.label)),
    });
  }

  return {
    perMember,
    byEvent,
    total: overallTotal,
    overall: [...overall.entries()]
      .map(([label, count]) => ({ label, count, share: pct(count, overallTotal) }))
      .sort((a, b) => b.count - a.count || a.label.localeCompare(b.label)),
  };
};

/**
 * What to cook for an expected turnout, from the historical mix.
 *
 * Rounds each share up. Over-catering by a plate or two is a nuisance;
 * under-catering means somebody in the samaj does not eat.
 */
export const forecastFromMix = (overall = [], expectedPeople = 0) =>
  overall.map(row => ({
    label: row.label,
    share: row.share,
    // Multiplied before dividing on purpose. `(14 / 100) * 100` is
    // 14.000000000000002 in binary floating point, and rounding that up orders
    // an extra plate of everything, every time.
    expected: Math.ceil((row.share * expectedPeople) / 100),
  }));

// ---------------------------------------------------------------
// Polls
// ---------------------------------------------------------------

/** Below this share of the samaj, a poll result is not worth acting on. */
export const POLL_QUORUM_PCT = 33;
/** Two options within this many points of each other is not a decision. */
export const POLL_NARROW_MARGIN_PCT = 10;

/**
 * A poll result, and whether it actually settled anything.
 *
 * The verdict is the point. A committee reading "Option B, 41%" cannot tell
 * whether that is a mandate or a coin toss between four choices that 19
 * families bothered to answer, and acting on the second as though it were the
 * first is how a decision gets reopened three months later.
 */
export const pollInsight = ({ event, rsvps = [], familyCount = 0 }) => {
  const options = event?.form_config?.poll_options || [];
  const replies = (rsvps || []).filter(r => r.event_id === event?.id);

  const counts = new Map(options.map(o => [o, 0]));
  for (const r of replies) {
    const choice = r.response_data?.selected_poll_option
      ?? r.response_data?.answers?.selected_poll_option;
    if (choice === undefined || choice === null || choice === '') continue;
    counts.set(String(choice), (counts.get(String(choice)) || 0) + 1);
  }

  const votes = replies.length;
  const rows = [...counts.entries()]
    .map(([label, count]) => ({ label, count, share: pct(count, votes) }))
    .sort((a, b) => b.count - a.count || a.label.localeCompare(b.label));

  const turnout = pct(votes, familyCount);
  const winner = rows[0] || null;
  const runnerUp = rows[1] || null;
  const margin = winner && runnerUp ? winner.share - runnerUp.share : (winner ? 100 : 0);

  let verdict = 'clear';
  if (votes === 0) verdict = 'noVotes';
  else if (winner && runnerUp && winner.count === runnerUp.count) verdict = 'tied';
  else if (turnout < POLL_QUORUM_PCT) verdict = 'lowTurnout';
  else if (margin < POLL_NARROW_MARGIN_PCT) verdict = 'narrow';

  return {
    id: event?.id,
    title: event?.title,
    question: event?.form_config?.poll_question || event?.title,
    date: event?.event_date,
    rows, votes, turnout, winner, runnerUp, margin, verdict,
  };
};

// ---------------------------------------------------------------
// Awards
// ---------------------------------------------------------------

/** Result bands, coarse enough that one mark does not move a child a band. */
export const PERCENT_BANDS = [
  { id: 'distinction', min: 90 },
  { id: 'first', min: 75 },
  { id: 'second', min: 60 },
  { id: 'pass', min: 35 },
  { id: 'below', min: 0 },
];

export const bandOfPercent = (value) => {
  const n = numberOrNull(value);
  if (n === null) return 'unknown';
  return PERCENT_BANDS.find(b => n >= b.min)?.id || 'below';
};

const tallyBy = (rows, pick) => {
  const counts = new Map();
  for (const row of rows) {
    const key = pick(row);
    if (key === undefined || key === null || key === '') continue;
    counts.set(String(key), (counts.get(String(key)) || 0) + 1);
  }
  return [...counts.entries()]
    .map(([label, count]) => ({ label, count }))
    .sort((a, b) => b.count - a.count || a.label.localeCompare(b.label));
};

/**
 * The shape of the award programme across every entry.
 *
 * `repeatWinners` exists because it is the question nobody wants to ask out
 * loud: are the same households taking the prize every year? Reporting it is
 * not an accusation — a samaj where three families genuinely have the strongest
 * students should know that too — but a committee that cannot see it cannot
 * decide anything about it.
 */
export const awardInsight = ({ submissions = [], familyById = new Map() }) => {
  const entries = submissions || [];
  // An entry recorded as a grade has no percentage. It is counted in the total
  // and reported separately, never as a zero.
  const withPercent = entries.filter(e => numberOrNull(e.percentage) !== null);

  const percentages = withPercent.map(e => numberOrNull(e.percentage)).sort((a, b) => a - b);
  const median = percentages.length
    ? (percentages.length % 2
        ? percentages[(percentages.length - 1) / 2]
        : Math.round(((percentages[percentages.length / 2 - 1] + percentages[percentages.length / 2]) / 2) * 10) / 10)
    : null;

  const winners = entries.filter(e => e.status === 'winner');
  const winsByFamily = new Map();
  for (const w of winners) {
    const key = w.family_id;
    winsByFamily.set(key, (winsByFamily.get(key) || 0) + 1);
  }

  const bands = PERCENT_BANDS.map(band => ({
    id: band.id,
    count: withPercent.filter(e => bandOfPercent(e.percentage) === band.id).length,
  }));

  return {
    total: entries.length,
    byStatus: tallyBy(entries, e => e.status),
    byStandard: tallyBy(entries, e => e.standard),
    byBoard: tallyBy(entries, e => e.board),
    byYear: tallyBy(entries, e => e.exam_year).sort((a, b) => b.label.localeCompare(a.label)),
    bands,
    scored: withPercent.length,
    unscored: entries.length - withPercent.length,
    median,
    best: withPercent.length ? Math.max(...withPercent.map(e => numberOrNull(e.percentage))) : null,
    winners: winners.length,
    repeatWinners: [...winsByFamily.entries()]
      .filter(([, count]) => count > 1)
      .map(([familyId, count]) => ({
        familyId,
        name: familyById.get(familyId)?.family_name || '—',
        wins: count,
      }))
      .sort((a, b) => b.wins - a.wins),
    // Households that entered but have never won — the other half of fairness.
    familiesEntered: new Set(entries.map(e => e.family_id)).size,
  };
};
