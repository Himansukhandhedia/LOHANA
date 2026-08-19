// ============================================================
// When an event is open, and when it is waiting on you
// ============================================================
// The home page, the events screen, the sidebar badge and the bell all have
// to agree on what "needs your response" means. When each screen decided for
// itself, the badge said 4 and the list showed 2. One set of rules, here.
//
// Every column added by migration 013 is read defensively: on a database
// where it has not been applied the value is `undefined`, which must mean
// "no restriction" rather than "closed".

/** Awards are run by the committee on their own screen, not as gatherings. */
export const isAwardProgramme = (evt) => evt?.form_type === 'student_awards';

/** Withdrawn or archived by an organiser — gone from every members' screen. */
export const isRetired = (evt) => Boolean(evt?.archived_at) || evt?.is_active === false;

/** The moment after which no further responses are accepted, or null. */
export const closesAt = (evt) =>
  evt?.submission_closes_at ? new Date(evt.submission_closes_at) : null;

export const hasClosed = (evt, now = new Date()) => {
  const closes = closesAt(evt);
  return Boolean(closes && closes.getTime() < now.getTime());
};

/** Entry opens later — announced, but not yet accepting responses. */
export const notYetOpen = (evt, now = new Date()) =>
  Boolean(evt?.submission_opens_at && new Date(evt.submission_opens_at).getTime() > now.getTime());

/**
 * Still accepting responses.
 *
 * The event date itself is deliberately not a cut-off: a family arriving on
 * the morning of a dinner should still be able to say they are coming.
 * Organisers who want a hard stop set a closing date.
 */
export const isOpenForResponse = (evt, now = new Date()) =>
  !isRetired(evt) && !hasClosed(evt, now) && !notYetOpen(evt, now);

/** This household's response to one event, or undefined. */
export const rsvpFor = (evt, rsvps = [], familyId) =>
  familyId ? (rsvps || []).find(r => r.event_id === evt?.id && r.family_id === familyId) : undefined;

/**
 * Open, and this household has not answered yet.
 *
 * Award programmes are excluded: an award is entered per child by the head of
 * the family, and a family with no eligible child is not being asked for
 * anything. Nagging every household about a prize they cannot enter would
 * train people to ignore the badge.
 *
 * A member not yet attached to a family is asked nothing at all. An RSVP is
 * recorded against a household, so without one there is no answer they could
 * give — the submit would be refused, and a badge counting invitations they
 * cannot accept is worse than silence.
 */
export const needsResponse = (evt, rsvps, familyId, now = new Date()) =>
  Boolean(familyId)
  && !isAwardProgramme(evt)
  && isOpenForResponse(evt, now)
  && !rsvpFor(evt, rsvps, familyId);

/** Everything still waiting on this household, soonest event first. */
export const eventsNeedingResponse = (events = [], rsvps = [], familyId, now = new Date()) =>
  (events || [])
    .filter(evt => needsResponse(evt, rsvps, familyId, now))
    .sort((a, b) => new Date(a.event_date) - new Date(b.event_date));

/**
 * Gatherings and polls yet to happen, soonest first.
 *
 * A response already given does not remove it — a family that has said yes
 * still wants to see the date.
 */
export const upcomingEvents = (events = [], now = new Date()) =>
  (events || [])
    .filter(evt => !isAwardProgramme(evt) && !isRetired(evt) && new Date(evt.event_date).getTime() >= now.getTime())
    .sort((a, b) => new Date(a.event_date) - new Date(b.event_date));

/** Already held, most recent first — the events screen's lower half. */
export const pastEvents = (events = [], now = new Date()) =>
  (events || [])
    .filter(evt => !isAwardProgramme(evt) && !isRetired(evt) && new Date(evt.event_date).getTime() < now.getTime())
    .sort((a, b) => new Date(b.event_date) - new Date(a.event_date));

/** Award programmes a family can still enter. */
export const openAwardProgrammes = (events = [], now = new Date()) =>
  (events || []).filter(evt => isAwardProgramme(evt) && isOpenForResponse(evt, now));

/** Whole days from now until the event, negative once it has passed. */
export const daysAway = (evt, now = new Date()) => {
  const when = new Date(evt?.event_date);
  if (Number.isNaN(when.getTime())) return null;
  const midnight = (d) => new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
  return Math.round((midnight(when) - midnight(now)) / 86400000);
};
