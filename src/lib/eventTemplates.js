// ============================================================
// What a samaj event needs to ask
// ============================================================
// The old RSVP form asked three fixed questions and offered three fixed meal
// choices — "Pure Vegetarian", "Jain Special", "Diabetic Special" — written
// into the code. In a community that is vegetarian to begin with, "Pure
// Vegetarian" is not a choice, and the distinctions that actually matter to
// the kitchen (no onion or garlic, farali for those fasting, mild food for
// the elderly) could not be asked at all.
//
// So nothing here is fixed. A template is a **starting point** the organiser
// edits: every question, every option, whether it is asked at all, and whether
// it is asked once per family or of each person attending. An organiser who
// wants no choices simply deletes the question.
//
// Labels and options are stored in the event as plain text in the organiser's
// own words. They are resolved from these keys once, when the template is
// picked, and never translated again — an option somebody has already chosen
// must not change meaning underneath their answer.

/**
 * How an answer is collected.
 *
 * `count` is separate from `text` because a number of seats or prasad boxes
 * has to be added up in the report, and "two" cannot be.
 */
export const QUESTION_TYPES = ['single', 'multi', 'count', 'yesno', 'text'];

/** A blank question, ready for the organiser to fill in. */
export const blankQuestion = (id) => ({
  id,
  label: '',
  type: 'single',
  options: [],
  required: false,
  perMember: false,
  helpText: '',
});

// ---------------------------------------------------------------
// Option libraries
// ---------------------------------------------------------------
// Offered as one-tap suggestions in the builder. The organiser can drop any
// of them, reorder them, or type something these lists never anticipated.

export const MEAL_OPTION_KEYS = [
  'regular', 'jain', 'noOnionGarlic', 'farali', 'diabetic', 'mild', 'childPortion', 'none',
];

export const SEVA_OPTION_KEYS = [
  'kitchen', 'serving', 'parking', 'decoration', 'cleaning', 'registration',
];

export const CHECKUP_OPTION_KEYS = [
  'bp', 'sugar', 'eye', 'dental', 'ecg', 'bone', 'general',
];

export const TRAVEL_OPTION_KEYS = ['samajBus', 'ownVehicle', 'willArrange'];

export const SITTING_OPTION_KEYS = ['first', 'second', 'either'];

export const PARKING_OPTION_KEYS = ['twoWheeler', 'fourWheeler', 'none'];

export const SHIRT_SIZE_OPTIONS = ['S', 'M', 'L', 'XL', 'XXL'];

/** Not translated: a blood group is written the same in every language. */
export const BLOOD_GROUP_OPTIONS = ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'];

// ---------------------------------------------------------------
// Templates
// ---------------------------------------------------------------

const q = (id, type, over = {}) => ({
  id,
  type,
  labelKey: `eventKit.q.${id}`,
  required: false,
  perMember: false,
  optionKeys: [],
  optionValues: null,
  optionPrefix: null,
  ...over,
});

/**
 * The kinds of gathering this samaj actually runs.
 *
 * Ordered by how often they come round: a community meal happens many times a
 * year, a blood donation camp once. `custom` is last and deliberately empty —
 * an organiser who knows exactly what they want should not have to delete
 * somebody else's questions first.
 */
export const EVENT_TEMPLATES = [
  {
    id: 'bhojan',
    icon: 'Utensils',
    formType: 'attendance_checklist',
    questions: [
      q('meal', 'single', { perMember: true, required: true, optionKeys: MEAL_OPTION_KEYS, optionPrefix: 'meal' }),
      q('sitting', 'single', { optionKeys: SITTING_OPTION_KEYS, optionPrefix: 'sitting' }),
      q('seatingHelp', 'yesno'),
    ],
  },
  {
    id: 'religious',
    icon: 'Flame',
    formType: 'attendance_checklist',
    questions: [
      q('prasadBoxes', 'count'),
      q('seva', 'multi', { optionKeys: SEVA_OPTION_KEYS, optionPrefix: 'seva' }),
    ],
  },
  {
    id: 'festival',
    icon: 'PartyPopper',
    formType: 'attendance_checklist',
    questions: [
      q('passes', 'count'),
      q('parking', 'single', { optionKeys: PARKING_OPTION_KEYS, optionPrefix: 'parking' }),
      q('competition', 'yesno'),
    ],
  },
  {
    id: 'trip',
    icon: 'Bus',
    formType: 'attendance_checklist',
    questions: [
      q('travel', 'single', { required: true, optionKeys: TRAVEL_OPTION_KEYS, optionPrefix: 'travel' }),
      q('busSeats', 'count'),
      q('boarding', 'text'),
      q('meal', 'single', { perMember: true, optionKeys: MEAL_OPTION_KEYS, optionPrefix: 'meal' }),
    ],
  },
  {
    id: 'medical',
    icon: 'HeartPulse',
    formType: 'attendance_checklist',
    questions: [
      q('checkups', 'multi', { perMember: true, optionKeys: CHECKUP_OPTION_KEYS, optionPrefix: 'checkup' }),
      q('slot', 'single', { optionKeys: ['morning', 'afternoon'], optionPrefix: 'slot' }),
    ],
  },
  {
    id: 'blood',
    icon: 'Droplet',
    formType: 'attendance_checklist',
    questions: [
      q('willDonate', 'yesno', { perMember: true, required: true }),
      q('bloodGroup', 'single', { perMember: true, optionValues: BLOOD_GROUP_OPTIONS }),
      q('donatedRecently', 'yesno', { perMember: true }),
    ],
  },
  {
    id: 'sports',
    icon: 'Trophy',
    formType: 'attendance_checklist',
    questions: [
      q('sportsEntry', 'text', { perMember: true }),
      q('shirtSize', 'single', { perMember: true, optionValues: SHIRT_SIZE_OPTIONS }),
    ],
  },
  {
    id: 'education',
    icon: 'GraduationCap',
    formType: 'attendance_checklist',
    questions: [
      q('standard', 'text', { perMember: true }),
      q('interest', 'text', { perMember: true }),
    ],
  },
  {
    id: 'poll',
    icon: 'Vote',
    formType: 'opinion_poll_feedback',
    questions: [],
  },
  {
    id: 'custom',
    icon: 'Sparkles',
    formType: 'attendance_checklist',
    questions: [],
  },
];

/**
 * Turns a template into concrete questions in the organiser's language.
 *
 * Called once, when the template is chosen. Everything after that is the
 * organiser's own text — including anything they rewrite — so the strings are
 * resolved here and never looked up again.
 */
export const buildTemplateQuestions = (template, t) =>
  (template?.questions || []).map(spec => ({
    id: spec.id,
    label: t(spec.labelKey),
    type: spec.type,
    required: spec.required,
    perMember: spec.perMember,
    helpText: '',
    options: spec.optionValues
      ? [...spec.optionValues]
      : (spec.optionKeys || []).map(key => t(`eventKit.opt.${spec.optionPrefix || spec.id}.${key}`)),
  }));

/** The suggestion chips offered beside a question the organiser is editing. */
export const suggestionsFor = (questionId, t) => {
  const byId = {
    meal: MEAL_OPTION_KEYS.map(k => t(`eventKit.opt.meal.${k}`)),
    seva: SEVA_OPTION_KEYS.map(k => t(`eventKit.opt.seva.${k}`)),
    checkups: CHECKUP_OPTION_KEYS.map(k => t(`eventKit.opt.checkup.${k}`)),
    travel: TRAVEL_OPTION_KEYS.map(k => t(`eventKit.opt.travel.${k}`)),
    sitting: SITTING_OPTION_KEYS.map(k => t(`eventKit.opt.sitting.${k}`)),
    parking: PARKING_OPTION_KEYS.map(k => t(`eventKit.opt.parking.${k}`)),
    bloodGroup: BLOOD_GROUP_OPTIONS,
    shirtSize: SHIRT_SIZE_OPTIONS,
  };
  // A question the organiser invented gets the meal list anyway — it is by far
  // the most reached-for, and unwanted chips are ignored, not in the way.
  return byId[questionId] || byId.meal;
};
