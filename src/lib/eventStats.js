// ============================================================
// One event, analysed properly
// ============================================================
// The report used to answer each question separately: gender here, ages there,
// meals in a third list. That tells an organiser how many children are coming
// and how many need farali, but never how many *children* need farali — which
// is the number the kitchen actually cooks to.
//
// So the unit of analysis here is a **person**, and every attribute of that
// person is a dimension that can be crossed with any other: gender, age band,
// village, and every question the organiser asked. A family-level answer is
// inherited by each person that household is bringing, because a household
// that asked for the second sitting is bringing four people to it.
//
// Pure, and tested. These are the numbers food is ordered against.

import {
  questionsOf, familyAnswer, memberAnswer, attendeeIds,
  AGE_BANDS, bandOfMember, genderOf, ageOf,
} from './eventForm';
import { stageOf, isStudying, STUDY_STAGES, ALL_STANDARDS } from './study';

const UNKNOWN = 'unknown';

/**
 * One row per named attendee, with every dimension already resolved.
 *
 * People a household counted but never named cannot appear: there is nothing
 * to say about their age or gender, and inventing a row for them would put
 * guesses into a contingency table. They are reported as a gap instead.
 */
export const attendeeRecords = ({ event, rsvps = [], memberById = new Map(), familyById = new Map() }) => {
  const questions = questionsOf(event);
  const records = [];

  for (const r of rsvps) {
    const family = familyById.get(r.family_id) || null;

    // Answers the household gave once, on behalf of everybody it is bringing.
    const shared = {};
    for (const q of questions) {
      if (q.perMember) continue;
      const v = familyAnswer(r, q);
      if (v !== undefined) shared[q.id] = Array.isArray(v) ? v : [v];
    }

    for (const id of attendeeIds(r)) {
      const member = memberById.get(id);
      if (!member) continue;

      const own = {};
      for (const q of questions) {
        if (!q.perMember) continue;
        const v = memberAnswer(r, q, id);
        if (v !== undefined) own[q.id] = Array.isArray(v) ? v : [v];
      }

      records.push({
        memberId: id,
        name: member.full_name,
        relation: member.relation,
        // Computed from the date of birth, not read from the column that was
        // filled in when the member was added and has been wrong ever since.
        age: ageOf(member),
        gender: genderOf(member),
        band: bandOfMember(member),
        // Master data, so no event form has to ask for any of it.
        standard: member.current_standard || null,
        stage: stageOf(member.current_standard),
        institution: member.institution || null,
        board: member.study_board || null,
        stream: member.study_stream || null,
        studying: isStudying(member),
        educationLevel: member.education_level || null,
        occupation: member.occupation_category || null,
        bloodGroup: member.blood_group || null,
        maritalStatus: member.marital_status || null,
        familyId: r.family_id,
        familyName: family?.family_name || '—',
        village: family?.village || family?.city || UNKNOWN,
        // Merged so a dimension lookup does not care which kind of question
        // it came from; both are already normalised to arrays.
        answers: { ...shared, ...own },
      });
    }
  }

  return records;
};

// ---------------------------------------------------------------
// Dimensions
// ---------------------------------------------------------------

/**
 * Everything the master already knows, offered for analysis without any event
 * ever having asked for it.
 *
 * This is the point of holding it centrally: a family ticks who is coming, and
 * the report can still break that attendance down by standard, by school, by
 * occupation — because the samaj knew all of it already.
 */
export const BUILT_IN_DIMENSIONS = [
  'gender', 'ageBand', 'stage', 'standard', 'institution', 'board',
  'village', 'relation', 'educationLevel', 'occupation', 'bloodGroup',
];

/** Everything this event can be sliced by, including its own questions. */
export const availableDimensions = (event) => [
  ...BUILT_IN_DIMENSIONS.map(id => ({ id, kind: 'builtin' })),
  ...questionsOf(event)
    .filter(q => q.type === 'single' || q.type === 'multi' || q.type === 'yesno')
    .map(q => ({ id: q.id, kind: 'question', label: q.label, perMember: q.perMember })),
];

/**
 * The value(s) one person takes on one dimension.
 *
 * An array, because a multi-choice answer genuinely puts one person in more
 * than one column — somebody who wants both an eye test and a sugar test is
 * two check-ups and one person, and a table that hides that is lying about
 * how many appointments to book.
 */
export const valuesFor = (record, dimensionId) => {
  switch (dimensionId) {
    case 'gender': return [record.gender];
    case 'ageBand': return [record.band];
    case 'village': return [record.village || UNKNOWN];
    case 'relation': return [record.relation || UNKNOWN];
    // Master data. A member with nothing recorded lands in `unknown`, which
    // the report keeps visible rather than dropping — an empty field is a
    // directory to be filled in, not a person to be hidden.
    case 'stage': return [record.stage || UNKNOWN];
    case 'standard': return [record.standard || UNKNOWN];
    case 'institution': return [record.institution || UNKNOWN];
    case 'board': return [record.board || UNKNOWN];
    case 'educationLevel': return [record.educationLevel || UNKNOWN];
    case 'occupation': return [record.occupation || UNKNOWN];
    case 'bloodGroup': return [record.bloodGroup || UNKNOWN];
    default: {
      const answer = record.answers?.[dimensionId];
      return answer && answer.length ? answer.map(String) : [UNKNOWN];
    }
  }
};

/**
 * Age bands read in life order, genders in a fixed order, everything else
 * biggest first.
 *
 * An age table sorted by size would run "adults, children, seniors, teens",
 * which is unreadable as a distribution however accurate each number is.
 */
const CANONICAL = {
  ageBand: [...AGE_BANDS.map(b => b.id), UNKNOWN],
  gender: ['Male', 'Female', 'Other', UNKNOWN],
  // KG through Ph.D. A stage table sorted by size would run "SSC, primary,
  // graduate, HSC", which is unreadable as a progression.
  stage: [...STUDY_STAGES.map(s => s.id), UNKNOWN],
  standard: [...ALL_STANDARDS, UNKNOWN],
};

const orderKeys = (keys, dimensionId, totalOf) => {
  const canonical = CANONICAL[dimensionId];
  if (canonical) {
    return keys.slice().sort((a, b) => {
      const ai = canonical.indexOf(a);
      const bi = canonical.indexOf(b);
      // Anything unexpected sorts after the known values rather than first.
      return (ai === -1 ? 99 : ai) - (bi === -1 ? 99 : bi);
    });
  }
  return keys.slice().sort((a, b) =>
    (totalOf(b) - totalOf(a)) || String(a).localeCompare(String(b)));
};

/**
 * A contingency table: rows × columns, with margins.
 *
 * This is the whole point of the rewrite. "How many children need farali",
 * "how many women from Valia are coming to the first sitting" — questions the
 * old report could not answer at all, because it counted each attribute in a
 * separate list.
 *
 * `unknown` buckets are kept rather than dropped. A column of twelve people
 * whose age was never recorded is a fact about the directory that somebody
 * should go and fix, and hiding it makes the table look tidier than the data.
 */
export const crossTab = ({ records = [], rowDim, colDim }) => {
  const cells = new Map();       // `${row}|${col}` -> count
  const rowTotals = new Map();
  const colTotals = new Map();
  let total = 0;

  for (const record of records) {
    const rowValues = valuesFor(record, rowDim);
    const colValues = colDim ? valuesFor(record, colDim) : ['all'];

    for (const row of rowValues) {
      for (const col of colValues) {
        cells.set(`${row}|${col}`, (cells.get(`${row}|${col}`) || 0) + 1);
        colTotals.set(col, (colTotals.get(col) || 0) + 1);
        total += 1;
      }
      // The row margin is the sum of that row's cells, so the table adds up
      // in both directions. Where a multi-choice question spreads one person
      // across several columns the grand total therefore exceeds the
      // headcount — correct, and said plainly in the report rather than
      // hidden by quietly counting them once.
      rowTotals.set(row, (rowTotals.get(row) || 0) + colValues.length);
    }
  }

  const rowTotal = (row) => rowTotals.get(row) || 0;
  const colTotal = (col) => colTotals.get(col) || 0;

  return {
    rows: orderKeys([...rowTotals.keys()], rowDim, rowTotal),
    cols: orderKeys([...colTotals.keys()], colDim, colTotal),
    get: (row, col) => cells.get(`${row}|${col}`) || 0,
    rowTotal,
    colTotal,
    total,
    // True when a multi-choice dimension has counted somebody twice, so the
    // report can say so instead of leaving a total that does not match the
    // headcount looking like an error.
    countsExceedPeople: total > records.length,
    people: records.length,
  };
};

// ---------------------------------------------------------------
// Composition
// ---------------------------------------------------------------

/**
 * Adults and children, the split every caterer and hall booking needs first.
 *
 * "Child" is the 0–12 band: the age at which a smaller plate and a separate
 * sitting actually matter. Teenagers eat as adults.
 */
export const adultsAndChildren = (records = []) => {
  const children = records.filter(r => r.band === 'child').length;
  const unknownAge = records.filter(r => r.band === UNKNOWN).length;
  return {
    children,
    adults: records.length - children - unknownAge,
    unknownAge,
    total: records.length,
  };
};

/** How many households are bringing one person, two, three, four or more. */
export const householdSizes = (rsvps = []) => {
  const buckets = new Map();
  for (const r of rsvps) {
    const n = r.attending_count ?? 0;
    const key = n >= 5 ? '5+' : String(n);
    buckets.set(key, (buckets.get(key) || 0) + 1);
  }
  const order = ['0', '1', '2', '3', '4', '5+'];
  return order
    .filter(k => buckets.has(k))
    .map(k => ({ size: k, families: buckets.get(k) }));
};

/** Ages one year at a time, for a distribution rather than five buckets. */
export const ageHistogram = (records = [], bucketYears = 5) => {
  const buckets = new Map();
  for (const r of records) {
    if (r.age === null) continue;
    const floor = Math.floor(r.age / bucketYears) * bucketYears;
    buckets.set(floor, (buckets.get(floor) || 0) + 1);
  }
  return [...buckets.entries()]
    .sort((a, b) => a[0] - b[0])
    .map(([from, count]) => ({ from, to: from + bucketYears - 1, count }));
};

// ---------------------------------------------------------------
// Response behaviour
// ---------------------------------------------------------------

/**
 * When the replies arrived, day by day and cumulatively.
 *
 * Shows an organiser whether a reminder worked, and whether replies had
 * stopped coming before they closed entries — the difference between "nobody
 * else is interested" and "we closed too early".
 */
export const responseTimeline = ({ event, rsvps = [] }) => {
  const day = (iso) => String(iso).slice(0, 10);
  const counts = new Map();

  for (const r of rsvps) {
    if (!r.created_at) continue;
    const key = day(r.created_at);
    counts.set(key, (counts.get(key) || 0) + 1);
  }

  const days = [...counts.keys()].sort();
  if (days.length === 0) return { days: [], peak: 0, lastReplyOn: null, quietDaysBeforeClose: null };

  let running = 0;
  const series = days.map(date => {
    running += counts.get(date);
    return { date, replies: counts.get(date), cumulative: running };
  });

  const lastReplyOn = days[days.length - 1];
  const closesAt = event?.submission_closes_at || event?.event_date;
  const quietDaysBeforeClose = closesAt
    ? Math.max(0, Math.round(
        (new Date(`${day(closesAt)}T00:00:00`) - new Date(`${lastReplyOn}T00:00:00`)) / 86400000
      ))
    : null;

  return {
    days: series,
    peak: Math.max(...series.map(s => s.replies)),
    lastReplyOn,
    quietDaysBeforeClose,
  };
};

/**
 * This event against the organiser's own track record.
 *
 * A 38% reply rate means nothing on its own. Against an average of 31% for the
 * same kind of event it means the announcement worked.
 */
export const comparedToUsual = ({ event, events = [], rsvps = [], familyCount = 0 }) => {
  const sameKind = (events || []).filter(e =>
    e.id !== event?.id
    && e.form_type === event?.form_type
    && !e.archived_at
    && new Date(e.event_date) < new Date(event?.event_date));

  if (sameKind.length === 0 || !familyCount) return null;

  const repliesFor = (id) => (rsvps || []).filter(r => r.event_id === id).length;
  const rates = sameKind.map(e => (repliesFor(e.id) / familyCount) * 100);
  const average = rates.reduce((a, b) => a + b, 0) / rates.length;
  const thisRate = (repliesFor(event.id) / familyCount) * 100;

  return {
    comparedWith: sameKind.length,
    averageRate: Math.round(average),
    thisRate: Math.round(thisRate),
    differencePoints: Math.round(thisRate - average),
  };
};

// ---------------------------------------------------------------
// Planning
// ---------------------------------------------------------------

/**
 * The arithmetic an organiser would otherwise do on the back of an envelope.
 *
 * Tables round up — nine people at a table of eight need two tables, not one
 * and an apology.
 */
export const planningNumbers = ({ headcount = 0, perTable = 8, childrenCount = 0 }) => ({
  headcount,
  tables: perTable > 0 ? Math.ceil(headcount / perTable) : 0,
  perTable,
  adultPlates: Math.max(0, headcount - childrenCount),
  childPlates: childrenCount,
});
