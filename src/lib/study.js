// ============================================================
// What a member is studying, held once in the master
// ============================================================
// The samaj already knows every member's age, gender and relation. It should
// know where its children study too — so that no event form and no award entry
// ever asks for it again, and every report can break its figures down by
// standard without anybody having been asked twice.
//
// Two things make that work:
//
//   * A standard is stored with the **academic year it applies to**. Without
//     that, "Standard 10" is silently wrong from the following June onwards,
//     and a report on this year's SSC students quietly mixes in last year's.
//   * The **group** is derived from the standard, never stored beside it.
//     Two columns that can disagree eventually do.

// ---------------------------------------------------------------
// Academic year
// ---------------------------------------------------------------

/** Gujarat school years begin in June. */
export const ACADEMIC_YEAR_STARTS_MONTH = 6;

/**
 * The academic year a date falls in, as "2026-27".
 *
 * March 2026 is still 2025-26; June 2026 begins 2026-27. Getting this wrong by
 * one boundary would ask every family to update their children in April, three
 * months before anybody had actually moved up.
 */
export const academicYearOf = (date = new Date()) => {
  const year = date.getFullYear();
  const startYear = date.getMonth() + 1 >= ACADEMIC_YEAR_STARTS_MONTH ? year : year - 1;
  return `${startYear}-${String((startYear + 1) % 100).padStart(2, '0')}`;
};

/** The last few years, newest first, for a picker. */
export const recentAcademicYears = (date = new Date(), count = 4) => {
  const [start] = academicYearOf(date).split('-').map(Number);
  return Array.from({ length: count }, (_, i) => {
    const y = start - i;
    return `${y}-${String((y + 1) % 100).padStart(2, '0')}`;
  });
};

// ---------------------------------------------------------------
// Standards, and the groups they fall into
// ---------------------------------------------------------------

/**
 * The stages, following the Government of India's own classification.
 *
 * NEP 2020 replaced the old 10+2 structure with **5+3+3+4**, and the Ministry
 * of Education's UDISE+ system — the register every school in the country
 * reports into — was restructured to match it. Using anything else would mean
 * the samaj's figures could never be set beside a district or state one.
 *
 *   Foundational   3 years pre-school + Classes 1–2   ages 3–8
 *   Preparatory    Classes 3–5                        ages 8–11
 *   Middle         Classes 6–8                        ages 11–14
 *   Secondary      Classes 9–12                       ages 14–18
 *
 * With one departure, and NEP itself supplies the warrant: it describes the
 * secondary stage as "divided into two parts". Classes 9–10 end at the SSC
 * board exam and 11–12 at HSC, the samaj announces prizes for exactly those
 * two moments, and a single nine-to-twelve bucket could not tell them apart.
 * So secondary is carried as its two halves, which stays NEP-compatible and
 * is what a Gujarati parent says out loud.
 *
 * Higher education continues past where NEP's school stages stop.
 */
export const STUDY_STAGES = [
  { id: 'foundational', standards: ['Nursery', 'Junior KG', 'Senior KG', '1', '2'] },
  { id: 'preparatory', standards: ['3', '4', '5'] },
  { id: 'middle', standards: ['6', '7', '8'] },
  { id: 'secondary', standards: ['9', '10'] },
  { id: 'higherSecondary', standards: ['11', '12'] },
  { id: 'iti', standards: ['ITI year 1', 'ITI year 2'] },
  { id: 'diploma', standards: ['Diploma year 1', 'Diploma year 2', 'Diploma year 3'] },
  { id: 'graduate', standards: ['Degree year 1', 'Degree year 2', 'Degree year 3', 'Degree year 4', 'Degree year 5'] },
  { id: 'postGraduate', standards: ['Post-graduate year 1', 'Post-graduate year 2'] },
  { id: 'mphil', standards: ['M.Phil'] },
  { id: 'phd', standards: ['Ph.D.'] },
  { id: 'other', standards: ['Other'] },
];

/** Every standard in stage order, for a grouped picker. */
export const ALL_STANDARDS = STUDY_STAGES.flatMap(s => s.standards);

const STAGE_BY_STANDARD = new Map(
  STUDY_STAGES.flatMap(stage => stage.standards.map(std => [std, stage.id]))
);

/**
 * Which stage a standard belongs to.
 *
 * Derived rather than stored, so a standard and its group can never disagree.
 * Anything unrecognised — a standard typed before this list existed, or one
 * from a system it does not cover — returns 'other' rather than vanishing.
 */
export const stageOf = (standard) => {
  if (!standard) return null;
  const exact = STAGE_BY_STANDARD.get(String(standard).trim());
  if (exact) return exact;

  // "Std 10", "10th", "Class 10" all mean Standard 10 to a parent, and old
  // award entries are full of them.
  const digits = String(standard).match(/\d{1,2}/);
  if (digits) {
    const n = Number(digits[0]);
    const numeric = STUDY_STAGES.find(s => s.standards.includes(String(n)));
    if (numeric) return numeric.id;
  }
  return 'other';
};

// ---------------------------------------------------------------
// The qualification a standard implies
// ---------------------------------------------------------------

/**
 * The education level a member is at, worked out from the class they are in.
 *
 * Without this the form asks the same thing twice: a parent picks "Standard 10"
 * under study, then picks "Secondary School (Grade 6-10)" under education —
 * two fields describing one fact, free to drift apart the moment one is edited.
 *
 * Note the boundaries do not line up with the NEP stages above, and must not
 * be made to. NEP groups by how children learn — Classes 1–2 with pre-school,
 * 3–5 together — while a qualification is the certificate somebody holds, and
 * those are still issued on the old 10+2 lines. Class 2 is therefore
 * foundational as a stage and primary school as a qualification, and both are
 * correct. `EDUCATION_LEVELS` is left exactly as it is for the same reason:
 * its values are already stored against members, and renaming them would
 * orphan every record in the directory.
 *
 * Values are the exact strings in `EDUCATION_LEVELS` (validators.js). A test
 * asserts every one of them still exists there, so a rename cannot silently
 * leave this writing a level no dropdown offers.
 */
const LEVEL_FOR_STANDARD = {
  // Pre-primary has no qualification, and inventing one would put toddlers
  // in the directory as having completed primary school.
  Nursery: '', 'Junior KG': '', 'Senior KG': '',

  1: 'Primary School (Grade 1-5)',
  2: 'Primary School (Grade 1-5)',
  3: 'Primary School (Grade 1-5)',
  4: 'Primary School (Grade 1-5)',
  5: 'Primary School (Grade 1-5)',

  6: 'Secondary School (Grade 6-10)',
  7: 'Secondary School (Grade 6-10)',
  8: 'Secondary School (Grade 6-10)',
  9: 'Secondary School (Grade 6-10)',
  10: 'Secondary School (Grade 6-10)',

  11: 'Higher Secondary (Grade 11-12)',
  12: 'Higher Secondary (Grade 11-12)',

  'ITI year 1': 'Diploma / Vocational Training',
  'ITI year 2': 'Diploma / Vocational Training',
  'Diploma year 1': 'Diploma / Vocational Training',
  'Diploma year 2': 'Diploma / Vocational Training',
  'Diploma year 3': 'Diploma / Vocational Training',

  'Degree year 1': 'Graduate',
  'Degree year 2': 'Graduate',
  'Degree year 3': 'Graduate',
  'Degree year 4': 'Graduate',
  'Degree year 5': 'Graduate',

  'Post-graduate year 1': 'Post Graduate',
  'Post-graduate year 2': 'Post Graduate',

  'M.Phil': 'Doctorate',
  'Ph.D.': 'Doctorate',

  Other: 'Other',
};

/**
 * The education level implied by a class, or '' when none is.
 *
 * Returns the level being *worked towards*, not one already completed — a
 * member in Degree year 2 reads as Graduate. For a community directory that is
 * the useful answer, and the study fields alongside it say plainly that the
 * course is still in progress.
 */
export const educationLevelForStandard = (standard) => {
  if (!standard) return '';
  const exact = LEVEL_FOR_STANDARD[String(standard).trim()];
  if (exact !== undefined) return exact;

  // "Std 10", "10th", "Class 7" — the forms a parent actually types.
  const digits = String(standard).match(/\d{1,2}/);
  if (digits) {
    const byNumber = LEVEL_FOR_STANDARD[Number(digits[0])];
    if (byNumber !== undefined) return byNumber;
  }
  return '';
};

/** Every standard this mapping covers, for the test that checks it is total. */
export const STANDARDS_WITH_LEVEL = Object.keys(LEVEL_FOR_STANDARD);

// ---------------------------------------------------------------
// Boards
// ---------------------------------------------------------------

export const STUDY_BOARDS = [
  'GSEB (Gujarat)',
  'CBSE',
  'ICSE / ISC',
  'NIOS',
  'IB',
  'Other state board',
  'University',
  'Other',
];

/** Streams, which only mean anything from Standard 11 upwards. */
export const STUDY_STREAMS = ['Science', 'Commerce', 'Arts', 'Vocational', 'Other'];

export const STAGES_WITH_STREAM = [
  'higherSecondary', 'iti', 'diploma', 'graduate', 'postGraduate', 'mphil', 'phd',
];

export const stageTakesStream = (standard) => STAGES_WITH_STREAM.includes(stageOf(standard));

// ---------------------------------------------------------------
// Staleness
// ---------------------------------------------------------------

/**
 * A member whose class was recorded for an earlier academic year.
 *
 * The whole point of storing the year: rather than trusting a value that may
 * be two years old, the app can say which children need checking and leave the
 * rest alone.
 */
export const isStudyStale = (member, date = new Date()) =>
  Boolean(member?.current_standard)
  && member.academic_year !== academicYearOf(date);

/** Everyone in a household whose class needs confirming for this year. */
export const staleStudents = (members = [], date = new Date()) =>
  (members || []).filter(m => m.is_active !== false && isStudyStale(m, date));

/**
 * Members recorded as studying who have no class on file at all.
 *
 * `is_studying === true` and nothing else. It is never inferred from a low
 * education level: that column records the highest qualification somebody has
 * **attained**, and reading it as "currently in primary school" put elderly
 * members on this list and asked their families which class they were in.
 * Someone who left school seventy years ago has no current class, and being
 * asked implies the samaj thinks they might.
 */
export const studentsNeedingStandard = (members = []) =>
  (members || []).filter(m =>
    m.is_active !== false && m.is_studying === true && !m.current_standard);

/**
 * Members with no education recorded at all.
 *
 * Worth a gentle, general nudge — "update this where it applies" — and nothing
 * more. It carries no claim about whether they are studying, because a blank
 * field says only that nobody has filled it in.
 */
export const membersMissingEducation = (members = []) =>
  (members || []).filter(m =>
    m.is_active !== false
    && !m.education_level
    && !m.current_standard
    && !m.occupation_category);

/**
 * Everything about this household's education that is worth asking about,
 * with the reason, so the card can say the right sentence.
 *
 * Ordered by how specific the ask is. Confirming a class the family already
 * gave is a smaller favour than filling in a blank record, so it is asked
 * first and alone — one card, one job.
 */
export const educationReview = (members = [], date = new Date()) => {
  const stale = staleStudents(members, date);
  if (stale.length) return { reason: 'confirmClass', members: stale };

  const noClass = studentsNeedingStandard(members);
  if (noClass.length) return { reason: 'addClass', members: noClass };

  const blank = membersMissingEducation(members);
  if (blank.length) return { reason: 'addEducation', members: blank };

  return null;
};

/**
 * True when this member's study details are worth asking for at all.
 *
 * Recorded explicitly rather than guessed from age: a 40-year-old doing a
 * part-time degree is studying, and a 20-year-old in the family business is
 * not. Where nothing has been said, having a standard on file counts as yes.
 */
export const isStudying = (member) =>
  member?.is_studying === true
  || (member?.is_studying !== false && Boolean(member?.current_standard));
