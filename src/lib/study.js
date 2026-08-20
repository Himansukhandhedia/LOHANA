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
 * The stages a samaj actually thinks in.
 *
 * Not one row per class: nobody plans anything for "Standard 6" alone, but a
 * prize-giving for SSC students or a career talk for HSC is a real event. The
 * grouping is what reports are broken down by; the individual standard is what
 * a parent recognises when filling it in.
 */
export const STUDY_STAGES = [
  { id: 'kg', standards: ['Nursery', 'Junior KG', 'Senior KG'] },
  { id: 'primary', standards: ['1', '2', '3', '4'] },
  { id: 'upperPrimary', standards: ['5', '6', '7'] },
  { id: 'secondary', standards: ['8', '9'] },
  { id: 'ssc', standards: ['10'] },
  { id: 'hsc', standards: ['11', '12'] },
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

export const STAGES_WITH_STREAM = ['hsc', 'iti', 'diploma', 'graduate', 'postGraduate', 'mphil', 'phd'];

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
 * A different case from a stale one, and the more common at first: migration
 * 016 marked who is a student from the occupation and education already in the
 * directory, but it could not invent a standard nobody had ever been asked for.
 * These are the families worth prompting — and only these, rather than every
 * household in the samaj.
 */
export const studentsNeedingStandard = (members = []) =>
  (members || []).filter(m =>
    m.is_active !== false && m.is_studying === true && !m.current_standard);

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
