// ============================================================
// Community directory — categories and standard helplines
// ============================================================

/**
 * Directory categories. The key is stored in the database; the label is
 * translated at render time via `directory.categories.<key>`.
 *
 * `emergency` is styled separately in the UI — those entries surface in the
 * red block at the top rather than the general list.
 */
export const DIRECTORY_CATEGORIES = [
  'emergency',
  'police',
  'fire',
  'hospital',
  'school',
  'government',
  'utility',
  'transport',
  'committee',
  'facility',
  'website',
];

/** Categories that belong in the urgent block, whatever `is_emergency` says. */
export const URGENT_CATEGORIES = new Set(['emergency', 'police', 'fire', 'hospital']);

/**
 * Nationally standardised Indian helplines.
 *
 * Deliberately limited to numbers that are the same everywhere in India (and
 * Gujarat's 108 ambulance service). Local numbers — Ankleshwar police station,
 * Bharuch Civil Hospital, DGVCL's area office, individual schools — are NOT
 * here: those change, and a wrong number in an emergency directory is worse
 * than an absent one. An admin adds those from a verified source.
 *
 * `titleKey` resolves against `seedContacts.<key>` so the seeded entries read
 * in the member's own language.
 */
export const STANDARD_HELPLINES = [
  { key: 'allEmergency', number: '112', category: 'emergency' },
  { key: 'police', number: '100', category: 'police' },
  { key: 'fire', number: '101', category: 'fire' },
  { key: 'ambulance', number: '108', category: 'hospital' },
  { key: 'medicalAmbulance', number: '102', category: 'hospital' },
  { key: 'womenHelpline', number: '1091', category: 'emergency' },
  { key: 'childHelpline', number: '1098', category: 'emergency' },
  { key: 'cyberFraud', number: '1930', category: 'emergency' },
  { key: 'gasLeak', number: '1906', category: 'utility' },
  { key: 'electricity', number: '1912', category: 'utility' },
];
