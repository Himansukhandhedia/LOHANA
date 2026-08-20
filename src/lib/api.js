/**
 * Data access layer.
 *
 * Every Supabase call in the app lives here. Views and context talk to
 * these functions, never to the client directly, so query shape and error
 * handling stay in one place.
 *
 * All functions throw on failure with a message fit for display.
 */
import i18n from '../i18n';
import { supabase } from './supabase';
import { compressImage } from './imageCompression';
import { authRedirectUrl } from './publicUrl';

const unwrap = async (query, action) => {
  const { data, error } = await query;
  if (error) throw new Error(friendlyMessage(error, action));
  return data;
};

// `action` is kept for call-site readability but no longer interpolated: a
// half-translated sentence ("પરવાનગી નથી to update the roster") reads worse
// than a fully translated generic one.
const friendlyMessage = (error, action) => {
  void action;
  const raw = error?.message || i18n.t('messages.unknown');

  // Postgres "insufficient privilege" — RLS or a grant rejected the write.
  if (error?.code === '42501' || /row-level security/i.test(raw)) {
    return i18n.t('messages.noPermission');
  }
  if (error?.code === '23505') {
    return i18n.t('messages.duplicate');
  }
  // PostgREST could not find a column. Almost always a migration that has been
  // written but not run — worth saying so rather than showing the raw name.
  if (error?.code === 'PGRST204' || /could not find the .* column/i.test(raw)) {
    return i18n.t('messages.schemaOutOfDate');
  }
  // NOT NULL violation. The raw message names the column, which is more use to
  // whoever is filling the form in than "something went wrong".
  if (error?.code === '23502') {
    return i18n.t('messages.missingRequired', { detail: raw });
  }
  if (/failed to fetch|networkerror/i.test(raw)) {
    return i18n.t('messages.network');
  }
  return i18n.t('messages.generic', { detail: raw });
};

// ==========================================
// AUTH
// ==========================================
export const auth = {
  async getSession() {
    const { data, error } = await supabase.auth.getSession();
    if (error) throw new Error(friendlyMessage(error, 'restore your session'));
    return data.session;
  },

  /**
   * `event` is passed through, not swallowed: PASSWORD_RECOVERY is the only
   * signal that a session came from a reset link rather than a normal login,
   * and the app has to show a "set a new password" screen instead of the feed.
   */
  onAuthStateChange(callback) {
    const { data } = supabase.auth.onAuthStateChange((event, session) => callback(session, event));
    return () => data.subscription.unsubscribe();
  },

  async signIn(email, password) {
    const { data, error } = await supabase.auth.signInWithPassword({
      email: email.trim().toLowerCase(),
      password,
    });
    if (error) {
      if (/invalid login credentials/i.test(error.message)) {
        throw new Error(i18n.t('messages.wrongCredentials'));
      }
      if (/email not confirmed/i.test(error.message)) {
        throw new Error(i18n.t('messages.confirmFirst'));
      }
      throw new Error(friendlyMessage(error, 'sign in'));
    }
    return data.session;
  },

  /**
   * Creates the auth user. The database trigger `handle_new_user` then
   * creates the profile and the pending registration request from this
   * metadata — the client never writes those tables itself.
   */
  async signUp(formData) {
    const { data, error } = await supabase.auth.signUp({
      email: formData.email.trim().toLowerCase(),
      password: formData.password,
      options: {
        // Without this Supabase uses the project's Site URL, so the confirm
        // link ignores the domain the member actually registered from.
        emailRedirectTo: authRedirectUrl(),
        data: {
          full_name: formData.full_name,
          phone: formData.phone,
          family_name: formData.family_name,
          address: formData.address,
          house_no: formData.house_no,
          village: formData.village,
          taluka: formData.taluka,
          declaration_accepted: Boolean(formData.declaration_accepted),
          declaration_accepted_at: formData.declaration_accepted_at,
        },
      },
    });
    if (error) {
      if (/already registered|already exists/i.test(error.message)) {
        throw new Error(i18n.t('messages.emailExists'));
      }
      throw new Error(friendlyMessage(error, 'create your account'));
    }
    // Supabase does not report an error when the address is already taken — it
    // returns a decoy success so nobody can probe who is a member. The only
    // tell is an empty identities array. Without this check the member is told
    // their registration was submitted when nothing happened at all: no user
    // is created, no confirmation email is sent, and no request reaches the
    // committee for approval.
    if (Array.isArray(data.user?.identities) && data.user.identities.length === 0) {
      throw new Error(i18n.t('messages.emailAlreadyRegistered'));
    }

    // No session means the project requires email confirmation.
    return { user: data.user, needsEmailConfirmation: !data.session };
  },

  /**
   * Sends the confirmation email again.
   *
   * Without this a member whose first email never arrives — spam filter, a
   * mistyped address, a provider hiccup — is stuck forever: they cannot sign
   * in until confirmed, and nothing in the app offers another copy.
   *
   * Supabase answers identically whether or not the address exists, so no
   * error here reveals who is registered. Rate limits are enforced server
   * side and surface as an ordinary message.
   */
  async resendConfirmation(email) {
    const { error } = await supabase.auth.resend({
      type: 'signup',
      email: email.trim().toLowerCase(),
    });
    if (error) throw new Error(friendlyMessage(error, 'resend the confirmation email'));
  },

  async signOut() {
    const { error } = await supabase.auth.signOut();
    if (error) throw new Error(friendlyMessage(error, 'sign out'));
  },

  async resetPassword(email) {
    const { error } = await supabase.auth.resetPasswordForEmail(email.trim().toLowerCase(), {
      redirectTo: authRedirectUrl('/reset-password'),
    });
    if (error) throw new Error(friendlyMessage(error, 'send the reset email'));
  },

  async updatePassword(newPassword) {
    const { error } = await supabase.auth.updateUser({ password: newPassword });
    if (error) throw new Error(friendlyMessage(error, 'update your password'));
  },
};

// ==========================================
// PROFILE & HOUSEHOLD
// ==========================================
export const getProfile = (userId) =>
  unwrap(
    supabase.from('profiles').select('*').eq('id', userId).maybeSingle(),
    'load your profile'
  );

export const updateProfile = (userId, fields) =>
  unwrap(
    supabase.from('profiles').update(fields).eq('id', userId).select().single(),
    'update your profile'
  );

export const getFamily = (familyId) =>
  unwrap(
    supabase.from('families').select('*').eq('id', familyId).maybeSingle(),
    'load your family'
  );

export const updateFamily = (familyId, fields) =>
  unwrap(
    supabase.from('families').update(fields).eq('id', familyId).select().single(),
    'update family details'
  );

export const listFamilies = () =>
  unwrap(
    supabase.from('families').select('*').order('family_name'),
    'load families'
  );

// ==========================================
// FAMILY MEMBERS
// ==========================================
/**
 * Empty form fields arrive as '' but the columns are typed (DATE, INT, and
 * CHECK-constrained enums like blood_group). '' fails those; NULL does not.
 */
const nullifyEmpty = (record) =>
  Object.fromEntries(
    Object.entries(record).map(([key, value]) => [key, value === '' ? null : value])
  );

/**
 * Strips the form-only fields the member modal carries around and
 * normalises the email, which the invite lookup matches case-insensitively.
 */
const MEMBER_FORM_ONLY_FIELDS = ['wants_own_login', 'photo_preview_url'];

const cleanMemberRecord = (member) => {
  const record = nullifyEmpty(member);
  MEMBER_FORM_ONLY_FIELDS.forEach(field => delete record[field]);
  if (record.email) record.email = String(record.email).trim().toLowerCase();
  return record;
};

export const MEMBER_PHOTO_BUCKET = 'member-photos';
const PHOTO_URL_TTL_SECONDS = 60 * 60; // matches a typical session of use

/**
 * Photographs live in a private bucket, so a stored `photo_path` has to be
 * exchanged for a short-lived signed URL before it can be rendered. Done in
 * one batch call per list, and written onto `photo_url` so components stay
 * unaware of the difference between an uploaded photo and an external one.
 */
const withSignedPhotos = async (members) => {
  const paths = [...new Set((members || []).map(m => m.photo_path).filter(Boolean))];
  if (!paths.length) return members || [];

  const { data, error } = await supabase.storage
    .from(MEMBER_PHOTO_BUCKET)
    .createSignedUrls(paths, PHOTO_URL_TTL_SECONDS);

  // A failure here must not take the roster down with it — the UI falls
  // back to the default avatar.
  if (error) return members;

  const urlByPath = new Map(
    (data || []).filter(entry => entry.signedUrl).map(entry => [entry.path, entry.signedUrl])
  );

  return members.map(m =>
    m.photo_path && urlByPath.has(m.photo_path)
      ? { ...m, photo_url: urlByPath.get(m.photo_path) }
      : m
  );
};

export const listFamilyMembers = async (familyId) =>
  withSignedPhotos(
    await unwrap(
      supabase
        .from('family_members')
        .select('*')
        .eq('family_id', familyId)
        .order('created_at'),
      'load family members'
    )
  );

export const listAllFamilyMembers = async () =>
  withSignedPhotos(
    await unwrap(
      supabase.from('family_members').select('*').order('full_name'),
      'load community members'
    )
  );

/**
 * Names and dates for the celebrations feed — every household, not just your
 * own, since the point is wishing the wider samaj.
 *
 * Deliberately narrow: only the four columns the feed renders. Every approved
 * member can read this, so it must not carry mobile numbers, income brackets
 * or anything else the directory keeps behind a household boundary. Photos are
 * skipped too — signing a URL per member would be a needless round trip for a
 * list that is mostly empty on any given day.
 */
export const listCelebrationDates = async () => {
  const rows = await unwrap(
    supabase
      .from('family_members')
      // `family_id` pairs spouses onto one anniversary row; the joined name
      // lets the announcement say which household is celebrating.
      // `is_active` is selected because the feed filters on it. Without the
      // column the filter sees `undefined`, reads every retired member as
      // active, and the samaj goes on wishing a happy birthday to somebody
      // who has died.
      .select('id, full_name, family_id, date_of_birth, wedding_anniversary, is_active, families(family_name)')
      .or('date_of_birth.not.is.null,wedding_anniversary.not.is.null'),
    'load celebrations'
  );

  // Flatten the join so consumers see a plain `family_name`.
  return (rows || []).map(r => ({
    ...r,
    family_name: r.families?.family_name ?? null,
    families: undefined,
  }));
};

// ==========================================
// COMMITTEE STRUCTURE
// ==========================================

export const listCommitteePositions = () =>
  unwrap(
    supabase
      .from('committee_positions')
      .select('*')
      .order('rank')
      .order('title'),
    'load the committee'
  );

export const createCommitteePosition = (position) =>
  unwrap(
    supabase.from('committee_positions').insert(nullifyEmpty(position)).select().single(),
    'add this committee position'
  );

export const updateCommitteePosition = (id, fields) =>
  unwrap(
    supabase.from('committee_positions').update(nullifyEmpty(fields)).eq('id', id).select().single(),
    'update this committee position'
  );

export const deleteCommitteePosition = (id) =>
  unwrap(
    supabase.from('committee_positions').delete().eq('id', id),
    'remove this committee position'
  );

// ==========================================
// VOLUNTEERS
// ==========================================

export const listVolunteers = () =>
  unwrap(
    supabase.from('volunteers').select('*').eq('is_active', true),
    'load volunteers'
  );

/**
 * One registration per member — upsert rather than insert, so a member
 * editing their offer updates it instead of tripping the unique constraint.
 */
export const saveVolunteer = async (fields) => {
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) throw new Error(i18n.t('messages.noPermission'));

  return unwrap(
    supabase
      .from('volunteers')
      .upsert(
        { ...nullifyEmpty(fields), profile_id: user.id, updated_at: new Date().toISOString() },
        { onConflict: 'profile_id' }
      )
      .select()
      .single(),
    'save your volunteer details'
  );
};

export const withdrawVolunteer = async () => {
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return null;
  return unwrap(
    supabase.from('volunteers').delete().eq('profile_id', user.id),
    'withdraw your volunteer registration'
  );
};

// ==========================================
// PUSH DEVICE TOKENS
// ==========================================

/**
 * Records the device so an alert can reach it.
 *
 * Called by the native apps after Firebase/APNs hand over a token. Harmless
 * to call repeatedly — the unique constraint on `token` makes it idempotent,
 * and re-registering refreshes `last_seen_at`.
 */
export const registerDeviceToken = async (token, platform) => {
  const { data: { user } } = await supabase.auth.getUser();
  if (!user || !token) return null;

  return unwrap(
    supabase
      .from('device_tokens')
      .upsert(
        { profile_id: user.id, token, platform, last_seen_at: new Date().toISOString() },
        { onConflict: 'token' }
      )
      .select()
      .single(),
    'register this device'
  );
};

export const unregisterDeviceToken = (token) =>
  token
    ? unwrap(supabase.from('device_tokens').delete().eq('token', token), 'unregister this device')
    : Promise.resolve(null);

// ==========================================
// PANIC ALERTS
// ==========================================

/** Open alerts plus recent history, newest first. */
export const listPanicAlerts = () =>
  unwrap(
    supabase
      .from('panic_alerts')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(50),
    'load emergency alerts'
  );

/** Any member may mark one handled — the responder is not always an admin. */
export const resolvePanicAlert = async (id) => {
  const { data: { user } } = await supabase.auth.getUser();
  return unwrap(
    supabase
      .from('panic_alerts')
      .update({ resolved_at: new Date().toISOString(), resolved_by: user?.id ?? null })
      .eq('id', id)
      .select()
      .single(),
    'update this alert'
  );
};

/**
 * Live subscription so an open client is pushed the alert immediately.
 * Returns an unsubscribe function.
 */
export const subscribePanicAlerts = (onInsert) => {
  const channel = supabase
    .channel('panic-alerts')
    .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'panic_alerts' }, payload => {
      onInsert(payload.new);
    })
    .subscribe();
  return () => supabase.removeChannel(channel);
};

// ==========================================
// EMERGENCY CONTACTS
// ==========================================

/**
 * The household's emergency numbers, most important first.
 *
 * Several rather than one, deliberately: if the person carrying the ID card
 * is the one in trouble, their own number is exactly the one that will not
 * be answered.
 */
export const listEmergencyContacts = (familyId) =>
  familyId
    ? unwrap(
        supabase
          .from('emergency_contacts')
          .select('*')
          .eq('family_id', familyId)
          .order('priority')
          .order('created_at'),
        'load emergency contacts'
      )
    : Promise.resolve([]);

export const createEmergencyContact = (contact) =>
  unwrap(
    supabase.from('emergency_contacts').insert(nullifyEmpty(contact)).select().single(),
    'add this emergency contact'
  );

export const updateEmergencyContact = (id, fields) =>
  unwrap(
    supabase.from('emergency_contacts').update(nullifyEmpty(fields)).eq('id', id).select().single(),
    'update this emergency contact'
  );

export const deleteEmergencyContact = (id) =>
  unwrap(
    supabase.from('emergency_contacts').delete().eq('id', id),
    'remove this emergency contact'
  );

// ==========================================
// WISHES
// ==========================================

export const GALLERY_BUCKET = 'gallery';

/**
 * Every wish for the current occasion year, community-wide.
 *
 * Loaded whole rather than per-member: the celebrations feed needs a count
 * for each name it renders, and one small query beats a dozen.
 */
export const listWishes = (year = new Date().getFullYear()) =>
  unwrap(
    supabase
      .from('member_wishes')
      .select('id, member_id, from_user_id, occasion, occasion_year, created_at')
      .eq('occasion_year', year),
    'load wishes'
  );

/**
 * Record one wish. The database enforces one per person, per occasion, per
 * year; a second attempt trips the unique constraint, which is treated as
 * success rather than an error — the wish this member wanted to send exists.
 */
export const sendWish = async ({ memberId, occasion, year = new Date().getFullYear() }) => {
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) throw new Error(i18n.t('messages.noPermission'));

  const { data, error } = await supabase
    .from('member_wishes')
    .insert({
      member_id: memberId,
      from_user_id: user.id,
      occasion,
      occasion_year: year,
    })
    .select()
    .single();

  if (error) {
    if (error.code === '23505') return null; // already wished — not a failure
    throw new Error(friendlyMessage(error, 'send your wishes'));
  }
  return data;
};

// ==========================================
// PHOTO GALLERY
// ==========================================

/** Signs uploaded gallery objects; rows carrying an external URL pass through. */
const withSignedGallery = async (photos) => {
  const list = photos || [];
  const paths = [...new Set(list.map(p => p.photo_path).filter(Boolean))];

  let urlByPath = new Map();

  // Only ask storage to sign anything when there is an upload to sign. Rows
  // holding an external URL still have to come back with `display_url` set,
  // so this cannot short-circuit the mapping below — returning early here is
  // what left <img src={undefined}> rendering a broken-image placeholder.
  if (paths.length) {
    const { data, error } = await supabase.storage
      .from(GALLERY_BUCKET)
      .createSignedUrls(paths, PHOTO_URL_TTL_SECONDS);

    if (!error) {
      urlByPath = new Map(
        (data || []).filter(e => e.signedUrl).map(e => [e.path, e.signedUrl])
      );
    }
  }

  // Every row leaves with `display_url` resolved, or an explicit null the UI
  // can render a placeholder for — never undefined.
  return list.map(p => ({
    ...p,
    display_url: (p.photo_path && urlByPath.get(p.photo_path)) || p.image_url || null,
  }));
};

export const listGalleryPhotos = async () =>
  withSignedGallery(
    await unwrap(
      supabase
        .from('gallery_photos')
        .select('*')
        .order('sort_order', { ascending: true })
        .order('created_at', { ascending: false }),
      'load the gallery'
    )
  );

/**
 * Shrinks a chosen photograph, then reports what should actually be uploaded.
 *
 * The size ceiling deliberately applies to the *compressed* payload, not the
 * member's original: a 12 MB photo from a modern phone is a perfectly ordinary
 * thing to pick, and it lands well under the limit once resized. Only when
 * compression is impossible does the original get measured, which is the same
 * rule that applied before compression existed.
 */
const preparePhotoUpload = async (file, preset) => {
  if (!file.type?.startsWith('image/')) throw new Error(i18n.t('messages.notImage'));

  const compressed = await compressImage(file, preset);
  const payload = compressed?.blob ?? file;

  if (payload.size > 5 * 1024 * 1024) throw new Error(i18n.t('messages.imageTooBig'));

  const extension = compressed
    ? compressed.extension
    : (file.name.split('.').pop() || 'jpg').toLowerCase().replace(/[^a-z0-9]/g, '');

  return {
    payload,
    extension,
    // Explicit, because a resized Blob carries no filename for Supabase to
    // infer the type from.
    contentType: compressed?.contentType ?? file.type,
  };
};

export const uploadGalleryPhoto = async (file) => {
  const { payload, extension, contentType } = await preparePhotoUpload(file, 'gallery');
  const path = `${crypto.randomUUID()}.${extension}`;

  const { error } = await supabase.storage
    .from(GALLERY_BUCKET)
    .upload(path, payload, { cacheControl: '3600', upsert: false, contentType });
  if (error) throw new Error(friendlyMessage(error, 'upload this photograph'));

  const { data, error: signError } = await supabase.storage
    .from(GALLERY_BUCKET)
    .createSignedUrl(path, PHOTO_URL_TTL_SECONDS);
  if (signError) throw new Error(friendlyMessage(signError, 'display this photograph'));

  return { path, previewUrl: data.signedUrl };
};

export const createGalleryPhoto = async (photo) => {
  const { data: { user } } = await supabase.auth.getUser();
  return unwrap(
    supabase
      .from('gallery_photos')
      .insert({ ...nullifyEmpty(photo), created_by: user?.id ?? null })
      .select()
      .single(),
    'add this photograph'
  );
};

export const deleteGalleryPhoto = async (id, photoPath) => {
  // Row first: an orphaned object is harmless, a row pointing at a deleted
  // object renders as a broken image for every member.
  await unwrap(supabase.from('gallery_photos').delete().eq('id', id), 'remove this photograph');
  if (photoPath) {
    await supabase.storage.from(GALLERY_BUCKET).remove([photoPath]);
  }
};

/**
 * Uploads a photograph into the household's folder. The path prefix is not
 * cosmetic — the storage policies key on it to decide who may write here.
 */
export const uploadMemberPhoto = async (file, familyId) => {
  if (!familyId) throw new Error(i18n.t('messages.noHousehold'));

  const { payload, extension, contentType } = await preparePhotoUpload(file, 'member');
  const path = `${familyId}/${crypto.randomUUID()}.${extension}`;

  const { error } = await supabase.storage
    .from(MEMBER_PHOTO_BUCKET)
    .upload(path, payload, { cacheControl: '3600', upsert: false, contentType });

  if (error) throw new Error(friendlyMessage(error, 'upload this photograph'));

  const { data, error: signError } = await supabase.storage
    .from(MEMBER_PHOTO_BUCKET)
    .createSignedUrl(path, PHOTO_URL_TTL_SECONDS);

  if (signError) throw new Error(friendlyMessage(signError, 'display this photograph'));

  return { path, previewUrl: data.signedUrl };
};

export const deleteMemberPhoto = async (path) => {
  if (!path) return;
  const { error } = await supabase.storage.from(MEMBER_PHOTO_BUCKET).remove([path]);
  if (error) throw new Error(friendlyMessage(error, 'remove this photograph'));
};

export const createFamilyMember = (familyId, member) =>
  unwrap(
    supabase
      .from('family_members')
      .insert({ ...cleanMemberRecord(member), family_id: familyId })
      .select()
      .single(),
    'add this family member'
  );

export const updateFamilyMember = (id, fields) =>
  unwrap(
    supabase.from('family_members').update(cleanMemberRecord(fields)).eq('id', id).select().single(),
    'update this family member'
  );

export const deleteFamilyMember = (id) =>
  unwrap(
    supabase.from('family_members').delete().eq('id', id),
    'remove this family member'
  );

// ==========================================
// AWARDS
// ==========================================
export const listAwards = () =>
  unwrap(
    supabase.from('awards_history').select('*').order('award_date', { ascending: false }),
    'load awards'
  );

export const createAward = (award) =>
  unwrap(
    supabase.from('awards_history').insert(nullifyEmpty(award)).select().single(),
    'record this award'
  );

export const deleteAward = (id) =>
  unwrap(
    supabase.from('awards_history').delete().eq('id', id),
    'delete this award'
  );

// ==========================================
// BROADCASTS
// ==========================================
export const listBroadcasts = () =>
  unwrap(
    supabase
      .from('broadcasts')
      .select('*')
      .order('is_pinned', { ascending: false })
      .order('created_at', { ascending: false }),
    'load announcements'
  );

export const createBroadcast = (broadcast, author) =>
  unwrap(
    supabase
      .from('broadcasts')
      .insert({ ...broadcast, author_id: author.id, author_name: author.full_name })
      .select()
      .single(),
    'post this announcement'
  );

/**
 * Edits an announcement in place: correcting a typo, pinning it, changing how
 * long it shows, or archiving it. Archiving is an update rather than a delete
 * because a notice the samaj has already read is a record, not a mistake.
 */
export const updateBroadcast = (id, fields) =>
  unwrap(
    supabase.from('broadcasts').update(fields).eq('id', id).select().single(),
    'update this announcement'
  );

export const deleteBroadcast = (id) =>
  unwrap(
    supabase.from('broadcasts').delete().eq('id', id),
    'delete this announcement'
  );

// ==========================================
// EVENTS
// ==========================================
/**
 * Events carry `total_rsvps` / `total_headcount` from the `event_stats`
 * view. The view is fetched separately and merged: it has no foreign key,
 * so PostgREST cannot embed it.
 */
export const listEvents = async () => {
  const [events, stats] = await Promise.all([
    unwrap(
      supabase.from('events').select('*').order('event_date', { ascending: true }),
      'load events'
    ),
    unwrap(supabase.from('event_stats').select('*'), 'load event totals'),
  ]);

  const statsById = new Map((stats || []).map((s) => [s.event_id, s]));
  return (events || []).map((event) => ({
    ...event,
    total_rsvps: statsById.get(event.id)?.total_rsvps ?? 0,
    total_headcount: statsById.get(event.id)?.total_headcount ?? 0,
  }));
};

export const createEvent = (event, createdBy) =>
  unwrap(
    supabase
      .from('events')
      .insert({ ...event, created_by: createdBy })
      .select()
      .single(),
    'create this event'
  );

// ==========================================
// AWARD SUBMISSIONS
// ==========================================

const AWARD_BUCKET = 'award-documents';

/**
 * Entries for one award, best result first.
 *
 * `percentage` is a generated column, so this ordering is the same one the
 * export and the committee's shortlist use — they cannot disagree.
 */
export const listAwardSubmissions = (eventId) =>
  unwrap(
    supabase
      .from('award_submissions')
      .select('*')
      .eq('event_id', eventId)
      .order('percentage', { ascending: false, nullsFirst: false })
      .order('created_at', { ascending: true }),
    'load award entries'
  );

/**
 * This family's own award entries.
 *
 * Since migration 014 an entry is readable only by the committee and by the
 * family that made it, so this returns exactly the household's own rows. It
 * matters as much as the restriction does: a family locked out of the record
 * they created cannot check what was entered, correct a mistyped mark, or
 * withdraw a child — and would have no way of telling whether the entry
 * arrived at all.
 */
export const listMyAwardSubmissions = (familyId) =>
  familyId
    ? unwrap(
        supabase
          .from('award_submissions')
          .select('*')
          .eq('family_id', familyId)
          .order('created_at', { ascending: false }),
        'load your award entries'
      )
    : Promise.resolve([]);

/**
 * Every entry across every award programme, for the committee's analytics.
 *
 * Deliberately unfiltered by event: the questions worth asking of this data —
 * which standards enter, how results are spread, whether the same households
 * win repeatedly — are the ones that only appear once several years of
 * programmes are read together.
 */
export const listAllAwardSubmissions = () =>
  unwrap(
    supabase
      .from('award_submissions')
      .select('id, event_id, family_id, family_member_id, standard, board, exam_name, exam_year, measurement, percentage, grade, status, created_at')
      .order('created_at', { ascending: false }),
    'load award entries'
  );

/**
 * Uploads a marksheet into the family's folder.
 *
 * The path prefix is not cosmetic: the storage policies key on it to decide
 * who may read the document. Images are shrunk first — a photograph of a
 * marksheet taken on a phone is several megabytes and needs to be legible,
 * not full resolution. PDFs are left exactly as they are.
 */
export const uploadAwardDocument = async (file, familyId) => {
  if (!familyId) throw new Error(i18n.t('messages.noHousehold'));

  const isPdf = file.type === 'application/pdf';
  if (!isPdf && !file.type?.startsWith('image/')) {
    throw new Error(i18n.t('messages.notImageOrPdf'));
  }

  const compressed = isPdf ? null : await compressImage(file, 'gallery');
  const payload = compressed?.blob ?? file;
  if (payload.size > 10 * 1024 * 1024) throw new Error(i18n.t('messages.fileTooBig'));

  const extension = isPdf
    ? 'pdf'
    : compressed?.extension
      ?? (file.name.split('.').pop() || 'jpg').toLowerCase().replace(/[^a-z0-9]/g, '');

  const path = `${familyId}/${crypto.randomUUID()}.${extension}`;
  const contentType = isPdf ? 'application/pdf' : (compressed?.contentType ?? file.type);

  const { error } = await supabase.storage
    .from(AWARD_BUCKET)
    .upload(path, payload, { cacheControl: '3600', upsert: false, contentType });
  if (error) throw new Error(friendlyMessage(error, 'upload this document'));

  return path;
};

/** Short-lived link to a marksheet. Never a public URL — it names a child. */
export const signAwardDocument = async (path) => {
  if (!path) return null;
  const { data, error } = await supabase.storage
    .from(AWARD_BUCKET)
    .createSignedUrl(path, PHOTO_URL_TTL_SECONDS);
  if (error) throw new Error(friendlyMessage(error, 'open this document'));
  return data.signedUrl;
};

export const createAwardSubmission = async (entry) => {
  const { data: { user } } = await supabase.auth.getUser();
  return unwrap(
    supabase
      .from('award_submissions')
      .insert({ ...nullifyEmpty(entry), submitted_by: user?.id ?? null })
      .select()
      .single(),
    'submit this entry'
  );
};

export const updateAwardSubmission = (id, patch) =>
  unwrap(
    supabase.from('award_submissions').update(nullifyEmpty(patch)).eq('id', id).select().single(),
    'update this entry'
  );

export const deleteAwardSubmission = async (id, documentPath) => {
  // Row first: an orphaned document is harmless, a row pointing at a deleted
  // one shows the committee a broken link at the moment they are judging.
  await unwrap(supabase.from('award_submissions').delete().eq('id', id), 'withdraw this entry');
  if (documentPath) {
    await supabase.storage.from(AWARD_BUCKET).remove([documentPath]);
  }
};

/**
 * Server-side RPC: marks the entry awarded and writes the prize onto the
 * child's profile in one transaction, so the two can never disagree.
 */
export const declareAwardWinner = (submissionId, title, category, awardedBy, note) =>
  unwrap(
    supabase.rpc('award_submission_winner', {
      p_submission_id: submissionId,
      p_title: title,
      p_category: category,
      p_awarded_by: awardedBy ?? null,
      p_note: note ?? null,
    }),
    'declare this award'
  );

/**
 * Edits an event: a moved venue, a corrected time, closing entries early, or
 * archiving it once it is over.
 *
 * Deleting takes the RSVPs with it — `ON DELETE CASCADE` on `rsvps.event_id` —
 * so an organiser who simply wants an old dinner off the list should archive
 * it and keep the headcount that was collected.
 */
export const updateEvent = (id, fields) =>
  unwrap(
    supabase.from('events').update(fields).eq('id', id).select().single(),
    'update this event'
  );

export const deleteEvent = (id) =>
  unwrap(
    supabase.from('events').delete().eq('id', id),
    'delete this event'
  );

// ==========================================
// RSVPS
// ==========================================
/** RLS scopes this: members see their own household, admins see everything. */
export const listRsvps = () =>
  unwrap(
    supabase.from('rsvps').select('*').order('created_at', { ascending: false }),
    'load RSVPs'
  );

/** One RSVP per household per event — upsert on that unique pair. */
export const upsertRsvp = (rsvp) =>
  unwrap(
    supabase
      .from('rsvps')
      .upsert(rsvp, { onConflict: 'event_id,family_id' })
      .select()
      .single(),
    'submit your RSVP'
  );

// ==========================================
// COMMUNITY DIRECTORY
// ==========================================
export const listDirectory = () =>
  unwrap(
    supabase
      .from('community_directory')
      .select('*')
      .order('is_emergency', { ascending: false })
      .order('title'),
    'load the directory'
  );

export const createDirectoryItem = (item) =>
  unwrap(
    supabase.from('community_directory').insert(item).select().single(),
    'add this directory entry'
  );

export const updateDirectoryItem = (id, fields) =>
  unwrap(
    supabase
      .from('community_directory')
      .update(nullifyEmpty(fields))
      .eq('id', id)
      .select()
      .single(),
    'update this directory entry'
  );

export const deleteDirectoryItem = (id) =>
  unwrap(
    supabase.from('community_directory').delete().eq('id', id),
    'delete this directory entry'
  );

// ==========================================
// MEMBER ADMINISTRATION
// ==========================================
export const listProfiles = () =>
  unwrap(
    supabase.from('profiles').select('*').order('full_name'),
    'load community members'
  );

export const listRegistrationRequests = () =>
  unwrap(
    supabase
      .from('registration_requests')
      .select('*')
      .order('created_at', { ascending: false }),
    'load registration requests'
  );

/**
 * Marks an auto-approved join as reviewed. The member is already in — this
 * records that a human looked. Removing them instead is `rejectRegistration`,
 * which clears their approval.
 */
export const acknowledgeAutoApproval = (requestId) =>
  unwrap(
    supabase.rpc('acknowledge_auto_approval', { request_id: requestId }),
    'mark this registration as reviewed'
  );

/** Server-side RPC: creates the household, links the profile, marks approved. */
export const approveRegistration = (requestId) =>
  unwrap(
    supabase.rpc('approve_registration', { request_id: requestId }),
    'approve this registration'
  );

export const rejectRegistration = (requestId, reason) =>
  unwrap(
    supabase.rpc('reject_registration', { request_id: requestId, reason: reason || null }),
    'reject this registration'
  );

/** Server-side RPC: enforces who may grant which role. */
export const setUserRole = (userId, role) =>
  unwrap(
    supabase.rpc('set_user_role', { target_user_id: userId, new_role: role }),
    'change this member’s role'
  );
