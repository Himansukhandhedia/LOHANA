// ============================================================
// Volunteer skills
// ============================================================
// What a member can actually do, grouped so the register reads as a set of
// offers rather than a flat checklist.
//
// Keys are stored in `volunteers.skills` and never translated — the label a
// member reads is looked up from `volunteerSkills.<key>`, the same rule the
// rest of the app follows so reports and filters keep one vocabulary.

/**
 * `emergency: true` marks a skill worth surfacing when an alert is raised.
 * A doctor, an ambulance owner or a police contact changes the outcome of an
 * accident; a photographer does not, however willing they are.
 */
export const VOLUNTEER_SKILL_GROUPS = [
  {
    key: 'medical',
    skills: [
      { key: 'doctor', emergency: true },
      { key: 'nurse', emergency: true },
      { key: 'paramedic', emergency: true },
      { key: 'ambulance', emergency: true },
      { key: 'bloodDonor', emergency: true },
      { key: 'pharmacist', emergency: true },
      { key: 'physiotherapist' },
      { key: 'elderCare' },
    ],
  },
  {
    key: 'official',
    skills: [
      { key: 'police', emergency: true },
      { key: 'government', emergency: true },
      { key: 'lawyer', emergency: true },
      { key: 'fireSafety', emergency: true },
      { key: 'accountant' },
      { key: 'insurance' },
    ],
  },
  {
    key: 'practical',
    skills: [
      { key: 'driver', emergency: true },
      { key: 'electrician' },
      { key: 'plumber' },
      { key: 'carpenter' },
      { key: 'security' },
      { key: 'catering' },
    ],
  },
  {
    key: 'community',
    skills: [
      { key: 'eventManagement' },
      { key: 'teaching' },
      { key: 'counselling' },
      { key: 'itSupport' },
      { key: 'photography' },
      { key: 'translation' },
    ],
  },
];

/** Flat list of every skill key, in display order. */
export const ALL_VOLUNTEER_SKILLS = VOLUNTEER_SKILL_GROUPS.flatMap(g =>
  g.skills.map(s => s.key)
);

/** Keys that matter when somebody is hurt. */
export const EMERGENCY_SKILLS = new Set(
  VOLUNTEER_SKILL_GROUPS.flatMap(g => g.skills.filter(s => s.emergency).map(s => s.key))
);

/** True when this volunteer offers anything useful in an emergency. */
export const hasEmergencySkill = (skills = []) =>
  skills.some(s => EMERGENCY_SKILLS.has(s));
