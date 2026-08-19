// ============================================================
// "Take me there and open it"
// ============================================================
// Navigation is a tab name held in state, not a route, so a screen has no way
// to say *which* item it wants opened when it hands over. Sending someone from
// the home page to Events and leaving them to find the dinner again is the
// kind of small friction that stops people responding at all.
//
// One value, written by the sender and consumed exactly once by the receiver.
// It is deliberately module state rather than context: a stale intent must not
// survive a re-render and re-open a form somebody just closed.

let pending = null;

/** @param {{screen: string, id?: string, action?: string}} intent */
export const setNavIntent = (intent) => {
  pending = intent || null;
};

/**
 * Reads and clears the intent, but only if it was meant for this screen.
 * Anything addressed elsewhere is left alone for its own receiver.
 */
export const takeNavIntent = (screen) => {
  if (!pending || pending.screen !== screen) return null;
  const intent = pending;
  pending = null;
  return intent;
};
