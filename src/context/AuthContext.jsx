import i18n from '../i18n';
import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import * as api from '../lib/api';
import { supabase, isSupabaseConfigured } from '../lib/supabase';
import { initPushNotifications } from '../lib/pushNotifications';
import { eventsNeedingResponse } from '../lib/eventVisibility';
import { liveBroadcasts } from '../lib/broadcastDisplay';

const AuthContext = createContext();

export const INITIAL_SUPER_ADMIN_EMAIL = 'him.chemist@gmail.com';

const LOGO_STORAGE_KEY = 'lohana_logo_image';
const READ_NOTIFICATIONS_KEY = 'lohana_read_notifications';

const EMPTY_DATA = {
  family: null,
  familyMembers: [],
  awardsHistory: [],
  broadcasts: [],
  events: [],
  rsvps: [],
  directory: [],
  registrationRequests: [],
  registeredUsers: [],
  allFamilies: [],
  allFamilyMembers: [],
  celebrationDates: [],
  wishes: [],
  galleryPhotos: [],
  emergencyContacts: [],
  panicAlerts: [],
  committee: [],
  volunteers: [],
  allAwards: [],
  awardSubmissions: [],
  myAwardEntries: [],
};

const ROLE_LABELS = {
  super_admin: 'Super Admin',
  admin: 'Admin',
  content_manager: 'Content Manager',
  user: 'Family Head (User)',
};

const ROLE_HIERARCHY = {
  super_admin: ['super_admin', 'admin', 'content_manager', 'user'],
  admin: ['admin', 'content_manager', 'user'],
  content_manager: ['content_manager', 'user'],
  user: ['user'],
};

/**
 * Which acting roles may open which administrative screen.
 *
 * Dropping to family head is meant to show the app exactly as a family head
 * sees it, so an administrative screen must not sit there refusing to work.
 * The member is taken home instead.
 */
const TAB_REQUIRES = {
  'admin-approvals': ['super_admin', 'admin'],
  'admin-broadcasts': ['super_admin', 'admin', 'content_manager'],
  'admin-events': ['super_admin', 'admin'],
  'admin-awards': ['super_admin', 'admin'],
  'admin-insights': ['super_admin', 'admin'],
  'admin-dashboard': ['super_admin', 'admin'],
  'admin-reports': ['super_admin', 'admin'],
  'admin-users': ['super_admin', 'admin'],
};

export const AuthProvider = ({ children }) => {
  // ------------------------------------------
  // SESSION & PROFILE
  // ------------------------------------------
  const [session, setSession] = useState(null);
  const [currentUser, setCurrentUser] = useState(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [authScreen, setAuthScreen] = useState('login');
  // True from the moment a reset link is opened until a new password is saved.
  const [passwordRecovery, setPasswordRecovery] = useState(false);

  // The role the user is *viewing as*. Never exceeds their real role.
  const [currentRole, setCurrentRole] = useState('user');

  // ------------------------------------------
  // COMMUNITY DATA
  // ------------------------------------------
  const [data, setData] = useState(EMPTY_DATA);
  const [dataLoading, setDataLoading] = useState(false);
  const [dataError, setDataError] = useState(null);

  // ------------------------------------------
  // UI
  // ------------------------------------------
  const [activeTab, setActiveTab] = useState('home');
  const [toast, setToast] = useState(null);
  const [reloadingProfile, setReloadingProfile] = useState(false);
  // Ids the member has already seen, so the bell's dot actually clears.
  const [readNotifications, setReadNotifications] = useState(() => {
    try {
      const raw = localStorage.getItem(READ_NOTIFICATIONS_KEY);
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  });
  const [logoImage, setLogoImage] = useState(
    () => localStorage.getItem(LOGO_STORAGE_KEY) || '/images/jalaram_bapa.png'
  );

  const maxRole = currentUser?.role || 'user';
  const isApproved = Boolean(currentUser?.is_approved);
  const isAuthenticated = Boolean(session && currentUser && isApproved);
  const isHouseholdHead = Boolean(
    currentUser?.id && data.family?.head_user_id === currentUser.id
  );

  const accountStatus = useMemo(() => {
    if (authLoading) return 'loading';
    if (!session) return 'anonymous';
    if (!currentUser) return 'provisioning';
    if (currentUser.registration_status === 'rejected') return 'rejected';
    if (!currentUser.is_approved) return 'pending';
    return 'active';
  }, [authLoading, session, currentUser]);

  const notify = useCallback((message, type = 'error') => {
    setToast({ message, type, id: Date.now() });
  }, []);

  const dismissToast = useCallback(() => setToast(null), []);

  useEffect(() => {
    if (!toast) return undefined;
    const timer = setTimeout(() => setToast(null), toast.type === 'error' ? 7000 : 4000);
    return () => clearTimeout(timer);
  }, [toast]);

  // ------------------------------------------
  // SESSION BOOTSTRAP
  // ------------------------------------------
  const loadProfile = useCallback(async (userId) => {
    try {
      const profile = await api.getProfile(userId);
      setCurrentUser(profile);
      if (profile) setCurrentRole(profile.role);
      return profile;
    } catch (err) {
      notify(err.message);
      setCurrentUser(null);
      return null;
    }
  }, [notify]);

  useEffect(() => {
    if (!isSupabaseConfigured) {
      setAuthLoading(false);
      return undefined;
    }

    let cancelled = false;

    const bootstrap = async () => {
      try {
        const existing = await api.auth.getSession();
        if (cancelled) return;
        setSession(existing);
        if (existing?.user) await loadProfile(existing.user.id);
      } catch (err) {
        if (!cancelled) notify(err.message);
      } finally {
        if (!cancelled) setAuthLoading(false);
      }
    };

    bootstrap();

    const unsubscribe = api.auth.onAuthStateChange(async (nextSession, event) => {
      if (cancelled) return;

      // Arriving from a reset link signs the member in silently. Without this
      // flag they would land on the feed with no way to choose a new password
      // — which is exactly what the old redirect to /reset-password did.
      if (event === 'PASSWORD_RECOVERY') setPasswordRecovery(true);

      setSession(nextSession);
      if (nextSession?.user) {
        await loadProfile(nextSession.user.id);
      } else {
        setCurrentUser(null);
        setData(EMPTY_DATA);
        setActiveTab('home');
      }
      setAuthLoading(false);
    });

    return () => {
      cancelled = true;
      unsubscribe();
    };
  }, [loadProfile, notify]);

  // ------------------------------------------
  // DATA LOADING
  // ------------------------------------------
  const isAdmin = ['super_admin', 'admin'].includes(maxRole);

  const refresh = useCallback(async () => {
    if (!currentUser?.is_approved) return;

    setDataLoading(true);
    setDataError(null);
    try {
      const familyId = currentUser.family_id;

      const [
        family,
        familyMembers,
        allAwards,
        broadcasts,
        events,
        rsvps,
        directory,
        registeredUsers,
        registrationRequests,
        allFamilies,
        allFamilyMembers,
        celebrationDates,
        wishes,
        galleryPhotos,
        emergencyContacts,
        panicAlerts,
        committee,
        volunteers,
        awardSubmissions,
        myAwardEntries,
      ] = await Promise.all([
        familyId ? api.getFamily(familyId) : Promise.resolve(null),
        familyId ? api.listFamilyMembers(familyId) : Promise.resolve([]),
        api.listAwards(),
        api.listBroadcasts(),
        api.listEvents(),
        api.listRsvps(),
        api.listDirectory(),
        api.listProfiles(),
        // Only admins may read the approval queue; skip the request otherwise
        // so a member's dashboard is not littered with permission errors.
        isAdmin ? api.listRegistrationRequests() : Promise.resolve([]),
        isAdmin ? api.listFamilies() : Promise.resolve([]),
        isAdmin ? api.listAllFamilyMembers() : Promise.resolve([]),
        // Every approved member sees the whole samaj here, not just their own
        // household — wishing people is the entire point of the feature.
        api.listCelebrationDates(),
        api.listWishes(),
        api.listGalleryPhotos(),
        api.listEmergencyContacts(familyId),
        api.listPanicAlerts(),
        api.listCommitteePositions(),
        api.listVolunteers(),
        // Committee analytics only; a member's own entries are read per
        // programme by the entry form.
        isAdmin ? api.listAllAwardSubmissions() : Promise.resolve([]),
        // The household's own entries. Restricted by RLS to this family,
        // so a head can review and correct what they submitted.
        api.listMyAwardSubmissions(familyId),
      ]);

      setData({
        family,
        familyMembers: familyMembers || [],
        // Members see their own household's awards; admins get the full set
        // separately for reporting.
        awardsHistory: (allAwards || []).filter((a) => !familyId || a.family_id === familyId),
        allAwards: allAwards || [],
        broadcasts: broadcasts || [],
        events: events || [],
        rsvps: rsvps || [],
        directory: directory || [],
        registeredUsers: registeredUsers || [],
        registrationRequests: registrationRequests || [],
        allFamilies: allFamilies || [],
        allFamilyMembers: allFamilyMembers || [],
        celebrationDates: celebrationDates || [],
        wishes: wishes || [],
        galleryPhotos: galleryPhotos || [],
        emergencyContacts: emergencyContacts || [],
        panicAlerts: panicAlerts || [],
        committee: committee || [],
        volunteers: volunteers || [],
        awardSubmissions: awardSubmissions || [],
        myAwardEntries: myAwardEntries || [],
      });
    } catch (err) {
      setDataError(err.message);
    } finally {
      setDataLoading(false);
    }
  }, [currentUser?.is_approved, currentUser?.family_id, isAdmin]);

  useEffect(() => {
    refresh();
  }, [refresh]);

  // ------------------------------------------
  // REALTIME
  //
  // Shared tables push changes to every signed-in member, so an admin
  // posting an announcement appears on other devices without a reload.
  // Requires Realtime replication to be enabled for these tables.
  // ------------------------------------------
  const refreshRef = useRef(refresh);
  refreshRef.current = refresh;

  useEffect(() => {
    if (!isAuthenticated || !isSupabaseConfigured) return undefined;

    let timer;
    const scheduleRefresh = () => {
      clearTimeout(timer);
      timer = setTimeout(() => refreshRef.current(), 600);
    };

    const channel = supabase.channel('community-changes');
    ['broadcasts', 'events', 'rsvps', 'community_directory', 'awards_history', 'registration_requests'].forEach(
      (table) => {
        channel.on('postgres_changes', { event: '*', schema: 'public', table }, scheduleRefresh);
      }
    );
    channel.subscribe();

    return () => {
      clearTimeout(timer);
      supabase.removeChannel(channel);
    };
  }, [isAuthenticated]);

  /**
   * Runs a write, surfaces any failure as a toast, and refreshes on success.
   * Returns true/false so callers can branch, but callers are free to ignore
   * it — the error is already reported to the user either way.
   */
  const mutate = useCallback(
    async (action, successMessage) => {
      try {
        await action();
        await refreshRef.current();
        if (successMessage) notify(successMessage, 'success');
        return true;
      } catch (err) {
        notify(err.message);
        return false;
      }
    },
    [notify]
  );

  // ------------------------------------------
  // AUTHENTICATION
  // ------------------------------------------
  const login = useCallback(async (email, password) => {
    // Throws on bad credentials — LoginView catches and displays it.
    await api.auth.signIn(email, password);
  }, []);

  /**
   * Saves the new password chosen on the recovery screen and clears the flag,
   * dropping the member into the app already signed in.
   */
  const completePasswordRecovery = useCallback(async (newPassword) => {
    await api.auth.updatePassword(newPassword);
    setPasswordRecovery(false);
  }, []);

  const logout = useCallback(async () => {
    try {
      await api.auth.signOut();
    } catch (err) {
      notify(err.message);
    }
    setAuthScreen('login');
    setPasswordRecovery(false);
  }, [notify]);

  const register = useCallback(async (formData) => {
    // Throws on failure — RegisterView catches and displays it.
    return api.auth.signUp(formData);
  }, []);

  /** Re-reads the profile — used by a pending member polling for approval. */
  const reloadProfile = useCallback(async () => {
    if (!session?.user) return;
    setReloadingProfile(true);
    await loadProfile(session.user.id);
    setReloadingProfile(false);
  }, [loadProfile, session?.user]);

  // ------------------------------------------
  // ROLES
  // ------------------------------------------
  const authorizedRoles = useMemo(
    () => (ROLE_HIERARCHY[maxRole] || ROLE_HIERARCHY.user).map((role) => ({ role, label: ROLE_LABELS[role] })),
    [maxRole]
  );

  const switchRole = useCallback(
    (newRole) => {
      if (!(ROLE_HIERARCHY[maxRole] || ROLE_HIERARCHY.user).includes(newRole)) return;
      setCurrentRole(newRole);
      setActiveTab((tab) => {
        const allowed = TAB_REQUIRES[tab];
        return allowed && !allowed.includes(newRole) ? 'home' : tab;
      });
    },
    [maxRole]
  );

  const updateUserRole = useCallback(
    (userId, newRole) => mutate(() => api.setUserRole(userId, newRole), i18n.t('messages.roleUpdated')),
    [mutate]
  );

  // ------------------------------------------
  // REGISTRATION APPROVAL
  // ------------------------------------------
  const approveRegistration = useCallback(
    (id) => mutate(() => api.approveRegistration(id), i18n.t('messages.regApproved')),
    [mutate]
  );

  const rejectRegistration = useCallback(
    (id, reason) => mutate(() => api.rejectRegistration(id, reason), i18n.t('messages.regRejected')),
    [mutate]
  );

  const acknowledgeAutoApproval = useCallback(
    (id) => mutate(() => api.acknowledgeAutoApproval(id), i18n.t('messages.regReviewed')),
    [mutate]
  );

  // ------------------------------------------
  // FAMILY MEMBERS
  // ------------------------------------------
  const addFamilyMember = useCallback(
    (memberData) => {
      if (!data.family?.id) {
        notify(i18n.t('messages.noHousehold'));
        return Promise.resolve(false);
      }
      return mutate(() => api.createFamilyMember(data.family.id, memberData), i18n.t('messages.memberAdded'));
    },
    [data.family?.id, mutate, notify]
  );

  const updateFamilyMember = useCallback(
    (id, fields) => mutate(() => api.updateFamilyMember(id, fields), i18n.t('messages.memberUpdated')),
    [mutate]
  );

  const deleteFamilyMember = useCallback(
    (id) => mutate(() => api.deleteFamilyMember(id), i18n.t('messages.memberRemoved')),
    [mutate]
  );

  /**
   * Uploads into the household's storage folder and returns
   * { path, previewUrl }. Throws — the modal shows the error inline rather
   * than as a toast, next to the photo field it belongs to.
   */
  const uploadMemberPhoto = useCallback(
    (file) => api.uploadMemberPhoto(file, data.family?.id),
    [data.family?.id]
  );

  // ------------------------------------------
  // AWARDS
  // ------------------------------------------
  const addAward = useCallback(
    (awardData) => {
      const familyId = awardData.family_id || data.family?.id;
      if (!familyId) {
        notify(i18n.t('messages.noHousehold'));
        return Promise.resolve(false);
      }
      return mutate(() => api.createAward({ ...awardData, family_id: familyId }), i18n.t('messages.awardRecorded'));
    },
    [data.family?.id, mutate, notify]
  );

  const deleteAward = useCallback((id) => mutate(() => api.deleteAward(id), i18n.t('messages.awardDeleted')), [mutate]);

  // ------------------------------------------
  // BROADCASTS
  // ------------------------------------------
  // ------------------------------------------
  // WISHES & GALLERY
  // ------------------------------------------

  /**
   * A wish is fire-and-forget from the member's point of view: the button
   * flips to "wished" the moment it succeeds. No toast — a celebration feed
   * with a dozen names would otherwise fire a dozen banners.
   */
  const sendWish = useCallback(
    (memberId, occasion) => mutate(() => api.sendWish({ memberId, occasion })),
    [mutate]
  );

  const addGalleryPhoto = useCallback(
    (photo) => mutate(() => api.createGalleryPhoto(photo), i18n.t('messages.photoAdded')),
    [mutate]
  );

  const removeGalleryPhoto = useCallback(
    (id, photoPath) => mutate(() => api.deleteGalleryPhoto(id, photoPath), i18n.t('messages.photoRemoved')),
    [mutate]
  );

  const uploadGalleryImage = useCallback((file) => api.uploadGalleryPhoto(file), []);

  // ------------------------------------------
  // EMERGENCY CONTACTS (household head only)
  // ------------------------------------------

  const addEmergencyContact = useCallback(
    (contact) => mutate(
      () => api.createEmergencyContact({ ...contact, family_id: currentUser?.family_id }),
      i18n.t('messages.emergencyAdded')
    ),
    [mutate, currentUser?.family_id]
  );

  const editEmergencyContact = useCallback(
    (id, fields) => mutate(() => api.updateEmergencyContact(id, fields), i18n.t('messages.emergencyUpdated')),
    [mutate]
  );

  // ------------------------------------------
  // COMMITTEE & VOLUNTEERS
  // ------------------------------------------

  const addCommitteePosition = useCallback(
    (position) => mutate(() => api.createCommitteePosition(position), i18n.t('messages.committeeSaved')),
    [mutate]
  );

  const editCommitteePosition = useCallback(
    (id, fields) => mutate(() => api.updateCommitteePosition(id, fields), i18n.t('messages.committeeSaved')),
    [mutate]
  );

  const removeCommitteePosition = useCallback(
    (id) => mutate(() => api.deleteCommitteePosition(id), i18n.t('messages.committeeRemoved')),
    [mutate]
  );

  const saveVolunteer = useCallback(
    (fields) => mutate(() => api.saveVolunteer(fields), i18n.t('messages.volunteerSaved')),
    [mutate]
  );

  const withdrawVolunteer = useCallback(
    () => mutate(() => api.withdrawVolunteer(), i18n.t('messages.volunteerWithdrawn')),
    [mutate]
  );

  /** Marks an alert handled; the banner clears for everyone on next load. */
  const resolvePanicAlert = useCallback(
    (id) => mutate(() => api.resolvePanicAlert(id), i18n.t('messages.alertResolved')),
    [mutate]
  );

  const removeEmergencyContact = useCallback(
    (id) => mutate(() => api.deleteEmergencyContact(id), i18n.t('messages.emergencyRemoved')),
    [mutate]
  );

  const createBroadcast = useCallback(
    (broadcastData) => mutate(() => api.createBroadcast(broadcastData, currentUser), i18n.t('messages.broadcastPosted')),
    [currentUser, mutate]
  );

  const editBroadcast = useCallback(
    (id, fields) => mutate(() => api.updateBroadcast(id, fields), i18n.t('messages.broadcastUpdated')),
    [mutate]
  );

  const deleteBroadcast = useCallback(
    (id) => mutate(() => api.deleteBroadcast(id), i18n.t('messages.broadcastDeleted')),
    [mutate]
  );

  // ------------------------------------------
  // EVENTS & RSVPS
  // ------------------------------------------
  const submitAwardEntry = useCallback(
    (entry) => mutate(() => api.createAwardSubmission(entry), i18n.t('messages.awardEntrySaved')),
    [mutate]
  );

  const editAwardEntry = useCallback(
    (id, patch) => mutate(() => api.updateAwardSubmission(id, patch), i18n.t('messages.awardEntrySaved')),
    [mutate]
  );

  const withdrawAwardEntry = useCallback(
    (id, path) => mutate(() => api.deleteAwardSubmission(id, path), i18n.t('messages.awardEntryRemoved')),
    [mutate]
  );

  const declareWinner = useCallback(
    (id, title, category, awardedBy, note) =>
      mutate(() => api.declareAwardWinner(id, title, category, awardedBy, note), i18n.t('messages.awardDeclared')),
    [mutate]
  );

  const createEvent = useCallback(
    (eventData) => mutate(() => api.createEvent(eventData, currentUser?.id), i18n.t('messages.eventCreated')),
    [currentUser?.id, mutate]
  );

  const editEvent = useCallback(
    (id, fields) => mutate(() => api.updateEvent(id, fields), i18n.t('messages.eventUpdated')),
    [mutate]
  );

  const removeEvent = useCallback(
    (id) => mutate(() => api.deleteEvent(id), i18n.t('messages.eventDeleted')),
    [mutate]
  );

  const submitRSVP = useCallback(
    (rsvpData) => {
      if (!data.family?.id) {
        notify(i18n.t('messages.noHousehold'));
        return Promise.resolve(false);
      }
      return mutate(
        () =>
          api.upsertRsvp({
            event_id: rsvpData.event_id,
            family_id: data.family.id,
            submitted_by: currentUser.id,
            attending_count: rsvpData.attending_count ?? 1,
            attendee_member_ids: rsvpData.attendee_member_ids || [],
            response_data: rsvpData.response_data || {},
            status: rsvpData.status || 'attending',
          }),
        i18n.t('messages.rsvpRecorded')
      );
    },
    [currentUser?.id, data.family?.id, mutate, notify]
  );

  // ------------------------------------------
  // DIRECTORY
  // ------------------------------------------
  const addDirectoryItem = useCallback(
    (itemData) => mutate(() => api.createDirectoryItem(itemData), i18n.t('messages.directoryAdded')),
    [mutate]
  );

  const updateDirectoryItem = useCallback(
    (id, fields) => mutate(() => api.updateDirectoryItem(id, fields), i18n.t('messages.directoryUpdated')),
    [mutate]
  );

  const deleteDirectoryItem = useCallback(
    (id) => mutate(() => api.deleteDirectoryItem(id), i18n.t('messages.directoryDeleted')),
    [mutate]
  );

  // ------------------------------------------
  // LOGO
  // ------------------------------------------
  const updateLogoImage = useCallback((newImageUrl) => {
    setLogoImage(newImageUrl);
    try {
      localStorage.setItem(LOGO_STORAGE_KEY, newImageUrl);
    } catch {
      // Quota exceeded (large data: URL) — the logo simply won't persist.
    }
  }, []);

  // Native push registration. Completely inert until Firebase/APNs are
  // configured — see src/lib/pushNotifications.js — so it is safe to ship now.
  useEffect(() => {
    if (!isApproved) return undefined;
    let cleanup = () => {};
    initPushNotifications({
      // A push arriving while the app is open shows no OS banner, so refresh
      // and let the in-app alert banner surface it.
      onAlert: () => refreshRef.current?.(),
    }).then(fn => { cleanup = fn; });
    return () => cleanup();
  }, [isApproved]);

  // Live panic alerts: an open client is pushed the row the instant it lands,
  // rather than waiting for the next refresh. Falls back to the polled list
  // above if realtime is unavailable, so nothing is ever only-realtime.
  useEffect(() => {
    if (!isApproved) return undefined;
    return api.subscribePanicAlerts(alert => {
      setData(prev =>
        prev.panicAlerts.some(a => a.id === alert.id)
          ? prev
          : { ...prev, panicAlerts: [alert, ...prev.panicAlerts] }
      );
    });
  }, [isApproved]);

  // ------------------------------------------
  // DERIVED NOTIFICATIONS
  // ------------------------------------------
  const notifications = useMemo(() => {
    const items = liveBroadcasts(data.broadcasts).slice(0, 3).map((b) => ({
      id: b.id,
      text: b.title,
      unread: !readNotifications.includes(b.id),
    }));

    // An invitation nobody has answered is the one thing here that expires.
    // It goes above the announcements and clears itself once the family
    // responds, rather than sitting in the bell until it is dismissed.
    eventsNeedingResponse(data.events, data.rsvps, data.family?.id)
      .slice(0, 3)
      .reverse()
      .forEach((evt) => {
        const id = `rsvp-${evt.id}`;
        items.unshift({
          id,
          text: i18n.t('notifications.needsResponse', { title: evt.title }),
          unread: !readNotifications.includes(id),
        });
      });

    if (isAdmin) {
      const pending = data.registrationRequests.filter((r) => r.status === 'pending').length;
      if (pending > 0) {
        // Keyed by count, so approving some and leaving others unread marks
        // it new again rather than staying silently dismissed.
        const id = `pending-approvals-${pending}`;
        items.unshift({
          id,
          text: `${pending} registration${pending === 1 ? '' : 's'} awaiting your approval`,
          unread: !readNotifications.includes(id),
        });
      }
    }
    return items;
  }, [data.broadcasts, data.events, data.rsvps, data.family?.id, data.registrationRequests, isAdmin, readNotifications]);

  /** Called when the bell dropdown opens — clears the dot. */
  const markNotificationsRead = useCallback(() => {
    setReadNotifications(prev => {
      const ids = notifications.map(n => n.id);
      const merged = [...new Set([...prev, ...ids])];
      // Keep the list from growing without bound as broadcasts accumulate.
      const trimmed = merged.slice(-100);
      try {
        localStorage.setItem(READ_NOTIFICATIONS_KEY, JSON.stringify(trimmed));
      } catch {
        // Private-mode Safari: the dot still clears for this session.
      }
      return trimmed;
    });
  }, [notifications]);

  const value = useMemo(
    () => ({
      // Auth
      isAuthenticated,
      accountStatus,
      authLoading,
      session,
      authScreen,
      passwordRecovery,
      completePasswordRecovery,
      setAuthScreen,
      login,
      logout,
      register,
      isSupabaseConfigured,
      // Custom Logo
      logoImage,
      updateLogoImage,
      // User & Roles
      currentUser,
      maxRole,
      currentRole,
      authorizedRoles,
      switchRole,
      registeredUsers: data.registeredUsers,
      updateUserRole,
      // Household & Data
      family: data.family,
      familyMembers: data.familyMembers,
      activeTab,
      notifications,
      markNotificationsRead,
      setActiveTab,
      loading: dataLoading,
      error: dataError,
      refresh,
      reloadProfile,
      reloadingProfile,
      toast,
      notify,
      dismissToast,
      // Family member CRUD
      addFamilyMember,
      updateFamilyMember,
      deleteFamilyMember,
      uploadMemberPhoto,
      // Only the household head may edit the roster or record awards; a
      // member with their own login shares the family but not that authority.
      isHouseholdHead,
      // Awards
      awardsHistory: data.awardsHistory,
      allAwards: data.allAwards,
      addAward,
      deleteAward,
      // Registration
      registrationRequests: data.registrationRequests,
      approveRegistration,
      rejectRegistration,
      acknowledgeAutoApproval,
      // Broadcasts
      broadcasts: data.broadcasts,
      createBroadcast,
      editBroadcast,
      deleteBroadcast,
      // Events
      events: data.events,
      createEvent,
      editEvent,
      removeEvent,
      submitAwardEntry,
      editAwardEntry,
      withdrawAwardEntry,
      declareWinner,
      // RSVPs
      rsvps: data.rsvps,
      submitRSVP,
      // Directory
      directory: data.directory,
      addDirectoryItem,
      updateDirectoryItem,
      deleteDirectoryItem,
      // Community-wide datasets (admin reporting)
      allFamilies: data.allFamilies,
      allFamilyMembers: data.allFamilyMembers,
      // Names + dates only, community-wide, for the celebrations feed.
      celebrationDates: data.celebrationDates,
      wishes: data.wishes,
      sendWish,
      galleryPhotos: data.galleryPhotos,
      addGalleryPhoto,
      removeGalleryPhoto,
      uploadGalleryImage,
      emergencyContacts: data.emergencyContacts,
      panicAlerts: data.panicAlerts,
      committee: data.committee,
      awardSubmissions: data.awardSubmissions,
      myAwardEntries: data.myAwardEntries,
      addCommitteePosition,
      editCommitteePosition,
      removeCommitteePosition,
      volunteers: data.volunteers,
      myVolunteer: (data.volunteers || []).find(v => v.profile_id === currentUser?.id) || null,
      saveVolunteer,
      withdrawVolunteer,
      resolvePanicAlert,
      addEmergencyContact,
      editEmergencyContact,
      removeEmergencyContact,
    }),
    [
      isAuthenticated, accountStatus, authLoading, session, authScreen, login, logout, register,
      passwordRecovery, completePasswordRecovery,
      logoImage, updateLogoImage, currentUser, maxRole, currentRole, authorizedRoles, switchRole,
      updateUserRole, data, activeTab, notifications, markNotificationsRead, dataLoading, dataError, refresh,
      reloadProfile, reloadingProfile, toast, uploadMemberPhoto, isHouseholdHead,
      notify, dismissToast, addFamilyMember, updateFamilyMember, deleteFamilyMember, addAward,
      deleteAward, approveRegistration, rejectRegistration, acknowledgeAutoApproval,
      createBroadcast, editBroadcast, deleteBroadcast,
      submitAwardEntry, editAwardEntry, withdrawAwardEntry, declareWinner,
      sendWish, addGalleryPhoto, removeGalleryPhoto, uploadGalleryImage,
      addEmergencyContact, editEmergencyContact, removeEmergencyContact, resolvePanicAlert,
      addCommitteePosition, editCommitteePosition, removeCommitteePosition, saveVolunteer, withdrawVolunteer,
      createEvent, editEvent, removeEvent, submitRSVP, addDirectoryItem, updateDirectoryItem, deleteDirectoryItem,
    ]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used within an AuthProvider');
  return context;
};
