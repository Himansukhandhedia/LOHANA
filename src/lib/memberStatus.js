// ============================================================
// Retiring a member from the household
// ============================================================
// A directory of 250 families is never static. A daughter marries into another
// samaj, a son moves to Surat, an elder passes away. None of those should mean
// deleting a person: their awards, the events they attended and the household
// history they are part of all remain true.
//
// So a member is retired rather than removed — and the distinction that makes
// this work is between what is **forward-looking** and what is **historical**:
//
//   forward   who is coming to the dinner, whose birthday to wish, who appears
//             in the directory. A retired member is excluded.
//   historical  last year's attendance sheet, awards already won. A retired
//             member stays exactly where they were. Filtering them out would
//             silently change a report that has already been printed and acted
//             on, which is worse than showing a name that has moved away.

/**
 * Why a member is no longer counted.
 *
 * `deceased` is deliberately one of these and not a separate mechanism.
 * Without it the only way to stop the app wishing a happy birthday to somebody
 * who has died is to delete them, which takes their whole history with them.
 * The reason is never shown outside the household and the committee.
 */
export const INACTIVE_REASONS = ['moved', 'married', 'deceased', 'other'];

/** Anyone still part of the household for anything happening from now on. */
export const isActiveMember = (member) => member?.is_active !== false;

export const activeMembers = (members = []) =>
  (members || []).filter(isActiveMember);

export const inactiveMembers = (members = []) =>
  (members || []).filter(m => m?.is_active === false);

/**
 * The patch that retires somebody.
 *
 * `inactive_at` is stamped here rather than defaulted in the database so that
 * restoring and retiring again records the later date, which is the one that
 * describes the current state.
 */
export const retirePatch = (reason, note = '') => ({
  is_active: false,
  inactive_reason: [reason, note.trim()].filter(Boolean).join(': '),
  inactive_at: new Date().toISOString(),
});

/** Bringing somebody back clears the reason with them. */
export const restorePatch = () => ({
  is_active: true,
  inactive_reason: null,
  inactive_at: null,
});

/** The reason id, from a stored value that may carry a note after it. */
export const reasonOf = (member) => {
  const stored = String(member?.inactive_reason || '').split(':')[0].trim();
  return INACTIVE_REASONS.includes(stored) ? stored : 'other';
};

/** Anything the family typed after the reason, or ''. */
export const reasonNote = (member) => {
  const parts = String(member?.inactive_reason || '').split(':');
  return parts.length > 1 ? parts.slice(1).join(':').trim() : '';
};
