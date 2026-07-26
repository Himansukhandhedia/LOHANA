import React, { createContext, useContext, useState } from 'react';
import { INITIAL_MOCK_DATA, isSupabaseConfigured, JALARAM_BAPA_IMAGE_URL } from '../lib/supabase';

const AuthContext = createContext();

export const AuthProvider = ({ children }) => {
  // Auth State
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [authScreen, setAuthScreen] = useState('login');

  // Active Logged In User State
  const [currentUser, setCurrentUser] = useState(INITIAL_MOCK_DATA.profile);
  const [maxRole, setMaxRole] = useState(INITIAL_MOCK_DATA.profile.role); // Highest assigned role
  const [currentRole, setCurrentRole] = useState(INITIAL_MOCK_DATA.profile.role); // Active viewing role

  // Application Data State
  const [family, setFamily] = useState(INITIAL_MOCK_DATA.family);
  const [familyMembers, setFamilyMembers] = useState(INITIAL_MOCK_DATA.familyMembers);
  const [broadcasts, setBroadcasts] = useState(INITIAL_MOCK_DATA.broadcasts);
  const [events, setEvents] = useState(INITIAL_MOCK_DATA.events);
  const [rsvps, setRsvps] = useState(INITIAL_MOCK_DATA.rsvps);
  const [directory, setDirectory] = useState(INITIAL_MOCK_DATA.directory);
  const [awardsHistory, setAwardsHistory] = useState(INITIAL_MOCK_DATA.awardsHistory);
  const [registrationRequests, setRegistrationRequests] = useState(INITIAL_MOCK_DATA.registrationRequests);
  const [activeTab, setActiveTab] = useState('home');
  const [notifications, setNotifications] = useState([
    { id: 1, text: '🌟 LOHANA SAMAJ ANKLESHWAR: Mahotsav 2026 RSVP open', unread: true },
    { id: 2, text: '📋 New Community Poll: Vote for Annual Picnic Destination', unread: true },
  ]);

  // ==========================================
  // AUTHENTICATION FUNCTIONS
  // ==========================================
  const login = (email, password) => {
    const trimmedEmail = email.trim().toLowerCase();
    const isSuperAdminEmail = trimmedEmail === 'him.chemist@gmail.com';
    const roleAssigned = isSuperAdminEmail ? 'super_admin' : 'user';

    const userProfile = {
      id: `user-${Date.now()}`,
      email: trimmedEmail,
      full_name: isSuperAdminEmail ? 'Himanshu Khandhedia' : (trimmedEmail.split('@')[0] || 'Community Member'),
      phone: '+91 98250 12345',
      role: roleAssigned,
      family_id: 'fam-101',
      avatar_url: JALARAM_BAPA_IMAGE_URL,
      registration_status: 'approved',
      is_approved: true,
      declaration_accepted_at: new Date().toISOString(),
    };

    setCurrentUser(userProfile);
    setMaxRole(roleAssigned);
    setCurrentRole(roleAssigned);
    setIsAuthenticated(true);
  };

  const logout = () => {
    setIsAuthenticated(false);
    setAuthScreen('login');
  };

  const register = (formData) => {
    const trimmedEmail = formData.email.trim().toLowerCase();
    const isSuperAdminEmail = trimmedEmail === 'him.chemist@gmail.com';

    const newRequest = {
      id: `reg-${Date.now()}`,
      email: trimmedEmail,
      full_name: formData.full_name,
      phone: formData.phone,
      family_name: formData.family_name,
      address: formData.address,
      house_no: formData.house_no,
      area_zone: formData.area_zone,
      status: isSuperAdminEmail ? 'approved' : 'pending',
      declaration_accepted: formData.declaration_accepted,
      declaration_accepted_at: formData.declaration_accepted_at,
      created_at: new Date().toISOString(),
    };

    setRegistrationRequests(prev => [newRequest, ...prev]);

    // If super admin email registers, grant access immediately
    if (isSuperAdminEmail) {
      login(formData.email, formData.password);
    }
  };

  // ==========================================
  // AUTHORIZED ROLE SWITCHING
  // ==========================================
  const getAuthorizedRoles = () => {
    switch (maxRole) {
      case 'super_admin':
        return [
          { role: 'super_admin', label: 'Super Admin' },
          { role: 'admin', label: 'Admin' },
          { role: 'content_manager', label: 'Content Manager' },
          { role: 'user', label: 'Family Head (User)' },
        ];
      case 'admin':
        return [
          { role: 'admin', label: 'Admin' },
          { role: 'content_manager', label: 'Content Manager' },
          { role: 'user', label: 'Family Head (User)' },
        ];
      case 'content_manager':
        return [
          { role: 'content_manager', label: 'Content Manager' },
          { role: 'user', label: 'Family Head (User)' },
        ];
      default:
        return [
          { role: 'user', label: 'Family Head (User)' },
        ];
    }
  };

  const switchRole = (newRole) => {
    // Only allow switching to authorized roles
    const authorized = getAuthorizedRoles().some(r => r.role === newRole);
    if (authorized) {
      setCurrentRole(newRole);
    }
  };

  // ==========================================
  // REGISTRATION APPROVAL (Admin)
  // ==========================================
  const approveRegistration = (id) => {
    setRegistrationRequests(prev => prev.map(r =>
      r.id === id
        ? { ...r, status: 'approved', reviewed_by: currentUser.id, reviewed_at: new Date().toISOString() }
        : r
    ));
  };

  const rejectRegistration = (id, reason) => {
    setRegistrationRequests(prev => prev.map(r =>
      r.id === id
        ? { ...r, status: 'rejected', rejection_reason: reason, reviewed_by: currentUser.id, reviewed_at: new Date().toISOString() }
        : r
    ));
  };

  // ==========================================
  // FAMILY MEMBERS CRUD
  // ==========================================
  const addFamilyMember = (memberData) => {
    const newMember = { id: `mem-${Date.now()}`, ...memberData };
    setFamilyMembers(prev => [...prev, newMember]);
    return newMember;
  };

  const updateFamilyMember = (id, updatedFields) => {
    setFamilyMembers(prev => prev.map(m => m.id === id ? { ...m, ...updatedFields } : m));
  };

  const deleteFamilyMember = (id) => {
    setFamilyMembers(prev => prev.filter(m => m.id !== id));
  };

  // ==========================================
  // AWARDS HISTORY CRUD
  // ==========================================
  const addAward = (awardData) => {
    const newAward = {
      id: `award-${Date.now()}`,
      created_at: new Date().toISOString(),
      ...awardData,
    };
    setAwardsHistory(prev => [newAward, ...prev]);
  };

  const deleteAward = (id) => {
    setAwardsHistory(prev => prev.filter(a => a.id !== id));
  };

  // ==========================================
  // BROADCASTS CRUD
  // ==========================================
  const createBroadcast = (broadcastData) => {
    const newBroadcast = {
      id: `broad-${Date.now()}`,
      created_at: new Date().toISOString(),
      author_name: currentUser.full_name,
      is_pinned: false,
      ...broadcastData,
    };
    setBroadcasts(prev => [newBroadcast, ...prev]);
  };

  const deleteBroadcast = (id) => {
    setBroadcasts(prev => prev.filter(b => b.id !== id));
  };

  // ==========================================
  // EVENTS CRUD
  // ==========================================
  const createEvent = (eventData) => {
    const newEvent = {
      id: `evt-${Date.now()}`,
      created_at: new Date().toISOString(),
      total_rsvps: 0,
      total_headcount: 0,
      is_active: true,
      ...eventData,
    };
    setEvents(prev => [newEvent, ...prev]);
  };

  // ==========================================
  // RSVP SUBMISSION
  // ==========================================
  const submitRSVP = (rsvpData) => {
    const existingIndex = rsvps.findIndex(r => r.event_id === rsvpData.event_id && r.family_id === family.id);
    const newRsvp = {
      id: existingIndex >= 0 ? rsvps[existingIndex].id : `rsvp-${Date.now()}`,
      family_id: family.id,
      submitted_by: currentUser.id,
      created_at: new Date().toISOString(),
      status: 'attending',
      ...rsvpData,
    };

    if (existingIndex >= 0) {
      const updated = [...rsvps];
      updated[existingIndex] = newRsvp;
      setRsvps(updated);
    } else {
      setRsvps(prev => [...prev, newRsvp]);
    }

    setEvents(prevEvents => prevEvents.map(evt => {
      if (evt.id === rsvpData.event_id) {
        const eventRsvps = rsvps.filter(r => r.event_id === evt.id);
        const totalHead = eventRsvps.reduce((acc, curr) => acc + (curr.attending_count || 1), 0) + (rsvpData.attending_count || 1);
        return {
          ...evt,
          total_rsvps: eventRsvps.length + (existingIndex >= 0 ? 0 : 1),
          total_headcount: totalHead,
        };
      }
      return evt;
    }));
  };

  // ==========================================
  // DIRECTORY CRUD
  // ==========================================
  const addDirectoryItem = (itemData) => {
    const newItem = { id: `dir-${Date.now()}`, created_at: new Date().toISOString(), ...itemData };
    setDirectory(prev => [newItem, ...prev]);
  };

  const deleteDirectoryItem = (id) => {
    setDirectory(prev => prev.filter(d => d.id !== id));
  };

  const value = {
    // Auth
    isAuthenticated,
    authScreen,
    setAuthScreen,
    login,
    logout,
    register,
    isSupabaseConfigured,
    // User & Roles
    currentUser,
    maxRole,
    currentRole,
    authorizedRoles: getAuthorizedRoles(),
    switchRole,
    // Family & Data
    family,
    familyMembers,
    activeTab,
    notifications,
    setActiveTab,
    // CRUD
    addFamilyMember,
    updateFamilyMember,
    deleteFamilyMember,
    // Awards
    awardsHistory,
    addAward,
    deleteAward,
    // Registration
    registrationRequests,
    approveRegistration,
    rejectRegistration,
    // Broadcasts
    broadcasts,
    createBroadcast,
    deleteBroadcast,
    // Events
    events,
    createEvent,
    // RSVPs
    rsvps,
    submitRSVP,
    // Directory
    directory,
    addDirectoryItem,
    deleteDirectoryItem,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used within an AuthProvider');
  return context;
};
