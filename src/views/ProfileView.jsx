import { useTranslation } from 'react-i18next';
import React, { useRef, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { RoleBadge } from '../components/common/RoleBadge';
import { DeclarationModal } from '../components/common/DeclarationModal';
import { MemberWishes } from '../components/common/MemberWishes';
import { EmergencyContactsPanel } from '../components/common/EmergencyContactsPanel';
import { MemberIdCard } from '../components/common/MemberIdCard';
import { MemberStatusModal } from '../components/common/MemberStatusModal';
import {
  validateFamilyMemberForm,
  calculateAge,
  degreesForLevel,
  specializationsForDegree,
  formatEducation,
  EDUCATION_LEVELS,
  OCCUPATION_CATEGORIES,
  RELATION_OPTIONS,
  optionLabel,
} from '../lib/validators';
import { DEFAULT_AVATAR_URL } from '../lib/supabase';
import {
  activeMembers, inactiveMembers, restorePatch, reasonOf, reasonNote,
} from '../lib/memberStatus';
import {
  STUDY_STAGES, STUDY_BOARDS, STUDY_STREAMS, stageTakesStream,
  academicYearOf, recentAcademicYears, isStudying, educationLevelForStandard,
} from '../lib/study';
import { Home, Users, Plus, Award, GraduationCap, School, Edit, Trash2, X, Sparkles, UserCheck, Phone, Briefcase, Heart, Droplets, Calendar, Shield, AlertCircle, Camera, Mail, KeyRound, Loader2, Lock, IdCard, UserMinus, UserPlus, ChevronDown } from 'lucide-react';

const EMPTY_FORM = {
  full_name: '',
  date_of_birth: '',
  age: '',
  gender: 'Male',
  blood_group: '',
  relation: RELATION_OPTIONS[2], // Son
  marital_status: 'single',
  wedding_anniversary: '',
  occupation_category: '',
  occupation: '',
  workplace: '',
  education_level: '',
  education_degree: '',
  education_specialization: '',
  education_other: '',
  is_studying: false,
  institution: '',
  current_standard: '',
  study_board: '',
  study_stream: '',
  academic_year: '',
  achievements: '',
  rewards: '',
  mobile_number: '',
  email: '',
  wants_own_login: false,
  photo_path: '',
  photo_preview: '',
};

export const ProfileView = () => {
  const { t, i18n } = useTranslation();
  const {
    currentUser, family, familyMembers, awardsHistory, currentRole, isHouseholdHead,
    addFamilyMember, updateFamilyMember, deleteFamilyMember, uploadMemberPhoto, setActiveTab,
  } = useAuth();
  const [showMemberModal, setShowMemberModal] = useState(false);
  const [editingMember, setEditingMember] = useState(null);
  const [showDeclaration, setShowDeclaration] = useState(false);
  const [idCardMember, setIdCardMember] = useState(null);
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const photoInputRef = useRef(null);

  const [form, setForm] = useState(EMPTY_FORM);

  // A member with their own login may edit only their own entry.
  const canEditMember = (member) => isHouseholdHead || member.user_id === currentUser?.id;

  const set = (field, value) => {
    setForm(prev => ({ ...prev, [field]: value }));
    setErrors(prev => ({ ...prev, [field]: null }));
  };

  const openAddModal = () => {
    setEditingMember(null);
    setForm(EMPTY_FORM);
    setErrors({});
    setShowMemberModal(true);
  };

  const openEditModal = (mem) => {
    setEditingMember(mem);
    setForm({
      ...EMPTY_FORM,
      full_name: mem.full_name || '',
      date_of_birth: mem.date_of_birth || '',
      age: mem.age ?? '',
      gender: mem.gender || 'Male',
      blood_group: mem.blood_group || '',
      relation: mem.relation || RELATION_OPTIONS[2],
      marital_status: mem.marital_status || 'single',
      wedding_anniversary: mem.wedding_anniversary || '',
      occupation_category: mem.occupation_category || '',
      occupation: mem.occupation || '',
      workplace: mem.workplace || '',
      // Records written before education became structured kept a single
      // string; show it in the free-text box rather than losing it.
      education_level: mem.education_level || '',
      education_degree: mem.education_degree || '',
      education_specialization: mem.education_specialization || '',
      education_other: mem.education_level ? '' : (mem.education || ''),
      is_studying: isStudying(mem),
      institution: mem.institution || '',
      current_standard: mem.current_standard || '',
      study_board: mem.study_board || '',
      study_stream: mem.study_stream || '',
      // A blank year on an existing record means it predates this field, which
      // is exactly the case the reminder is for — so it is left blank rather
      // than being filled in with a year nobody confirmed.
      academic_year: mem.academic_year || '',
      achievements: mem.achievements || '',
      rewards: mem.rewards || '',
      mobile_number: mem.mobile_number || '',
      email: mem.email || '',
      wants_own_login: Boolean(mem.email),
      photo_path: mem.photo_path || '',
      photo_preview: mem.photo_url || '',
    });
    setErrors({});
    setShowMemberModal(true);
  };

  const handleDOBChange = (dob) => {
    const calcAge = calculateAge(dob);
    setForm(prev => ({ ...prev, date_of_birth: dob, age: calcAge ?? prev.age }));
  };

  // Changing a level invalidates the degree beneath it, and likewise the
  // specialisation — otherwise you can save "Graduate / M.Sc".
  const handleLevelChange = (level) => {
    setForm(prev => ({ ...prev, education_level: level, education_degree: '', education_specialization: '' }));
  };

  /**
   * Picking a class also settles the qualification.
   *
   * The degree and specialisation are cleared with it: a member moving from
   * Standard 12 to a degree course should not keep "Science" from their
   * higher secondary stream sitting under "Graduate".
   */
  const handleStandardChange = (standard) => {
    const level = educationLevelForStandard(standard);
    setForm(prev => ({
      ...prev,
      current_standard: standard,
      // An unrecognised class leaves the education section alone rather than
      // blanking a level somebody chose by hand.
      ...(level ? { education_level: level, education_degree: '', education_specialization: '' } : {}),
    }));
  };

  // Retiring somebody is not deleting them: their awards, the events they
  // attended and their place in the household's history all stay.
  const [retiring, setRetiring] = useState(null);
  const [showRetired, setShowRetired] = useState(false);

  const roster = activeMembers(familyMembers);
  const retired = inactiveMembers(familyMembers);

  const handleDegreeChange = (degree) => {
    setForm(prev => ({ ...prev, education_degree: degree, education_specialization: '' }));
  };

  const handlePhotoSelected = async (event) => {
    const file = event.target.files?.[0];
    event.target.value = ''; // let the same file be re-picked after an error
    if (!file) return;

    setUploadingPhoto(true);
    setErrors(prev => ({ ...prev, photo: null }));
    try {
      const { path, previewUrl } = await uploadMemberPhoto(file);
      setForm(prev => ({ ...prev, photo_path: path, photo_preview: previewUrl }));
    } catch (err) {
      setErrors(prev => ({ ...prev, photo: err.message }));
    } finally {
      setUploadingPhoto(false);
    }
  };

  const handleFormSubmit = async (e) => {
    e.preventDefault();

    const wantsLogin = form.wants_own_login;
    const memberData = {
      full_name: form.full_name,
      date_of_birth: form.date_of_birth,
      age: parseInt(form.age) || 0,
      gender: form.gender,
      blood_group: form.blood_group,
      relation: form.relation,
      marital_status: form.marital_status,
      // Cleared when the member is no longer recorded as married, so a stale
      // date cannot keep surfacing in the celebrations feed.
      wedding_anniversary: form.marital_status === 'married' ? form.wedding_anniversary : null,
      occupation_category: form.occupation_category,
      occupation: form.occupation,
      workplace: form.workplace,
      education_level: form.education_level,
      education_degree: form.education_degree,
      education_specialization: form.education_specialization,
      // The flattened string is what the directory, reports and exports read.
      education: form.education_level
        ? formatEducation({
            level: form.education_level,
            degree: form.education_degree,
            specialization: form.education_specialization,
          }) || form.education_other
        : form.education_other,
      is_studying: form.is_studying,
      // Cleared when the member is not recorded as studying, so an old class
      // cannot keep appearing in reports about this year's students.
      institution: form.is_studying ? form.institution : null,
      current_standard: form.is_studying ? form.current_standard : null,
      study_board: form.is_studying ? form.study_board : null,
      study_stream: form.is_studying && stageTakesStream(form.current_standard)
        ? form.study_stream
        : null,
      // Stamped on save. The point of the column is to know which year the
      // standard was confirmed for, and saving the form is that confirmation.
      academic_year: form.is_studying && form.current_standard
        ? (form.academic_year || academicYearOf())
        : null,
      achievements: form.achievements,
      rewards: form.rewards,
      mobile_number: form.mobile_number,
      email: form.email,
      photo_path: form.photo_path,
      wants_own_login: wantsLogin,
    };

    const { isValid, errors: validationErrors } = validateFamilyMemberForm(memberData);
    if (!isValid) {
      setErrors(validationErrors);
      return;
    }

    // Clearing the toggle withdraws the invitation.
    if (!wantsLogin) memberData.email = '';

    setSaving(true);
    const ok = editingMember
      ? await updateFamilyMember(editingMember.id, memberData)
      : await addFamilyMember(memberData);
    setSaving(false);

    if (ok) {
      setShowMemberModal(false);
      setErrors({});
    }
  };

  const degreeOptions = degreesForLevel(form.education_level);
  const specializationOptions = specializationsForDegree(form.education_degree);

  // The head is whoever the household points at — not necessarily the
  // person looking at this page, now that members can sign in themselves.
  const householdHeadName =
    familyMembers.find(m => m.user_id && m.user_id === family?.head_user_id)?.full_name
    || familyMembers.find(m => m.relation === 'Self (Head)')?.full_name
    || (isHouseholdHead ? currentUser.full_name : '—');

  const memberAwardsCount = (memberId) =>
    awardsHistory.filter(a => a.family_member_id === memberId).length;

  return (
    <div className="space-y-5 animate-in fade-in duration-200">
      
      {/* Household Header */}
      <div className="bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 rounded-3xl p-5 text-white shadow-xl border border-slate-800 relative overflow-hidden">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 relative z-10">
          <div className="flex items-center gap-4">
            <img
              src={currentUser.avatar_url || DEFAULT_AVATAR_URL}
              alt={currentUser.full_name}
              className="w-16 h-16 rounded-2xl object-cover ring-4 ring-indigo-500/30 shadow-lg"
              onError={e => { e.currentTarget.src = DEFAULT_AVATAR_URL; }}
            />
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h2 className="text-xl font-extrabold text-white">{family?.family_name}</h2>
                <RoleBadge role={currentRole} />
              </div>
              <p className="text-xs text-slate-300 mt-1 font-medium flex items-center gap-1.5">
                <UserCheck className="w-3.5 h-3.5 text-indigo-400" />
                Head: <strong className="text-white">{householdHeadName}</strong>
                {!isHouseholdHead && <span className="text-slate-400">• you are {currentUser.full_name}</span>}
              </p>
              <p className="text-xs text-slate-400 mt-0.5 flex items-center gap-1.5">
                <Home className="w-3.5 h-3.5" />
                <span className="truncate">{family?.address || 'No address on file'}</span>
                {family?.village && <span className="text-slate-500 shrink-0">• {family.village}</span>}
              </p>
            </div>
          </div>

          <div className="flex gap-2 w-full sm:w-auto">
            <button
              onClick={() => setShowDeclaration(true)}
              className="flex-1 sm:flex-none bg-slate-700 hover:bg-slate-600 text-white px-3 py-2.5 rounded-2xl font-bold text-xs flex items-center justify-center gap-1.5 transition border border-slate-600"
            >
              <Shield className="w-3.5 h-3.5" /> Privacy Policy
            </button>
            {isHouseholdHead && (
              <button
                onClick={openAddModal}
                className="flex-1 sm:flex-none bg-indigo-600 hover:bg-indigo-700 text-white px-4 py-2.5 rounded-2xl font-bold text-xs flex items-center justify-center gap-1.5 shadow-lg shadow-indigo-600/20 active:scale-95 transition border border-indigo-400/30"
              >
                <Plus className="w-4 h-4" /> Add Member
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-3 gap-3">
        <div className="p-4 bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700">
          <span className="text-xs font-semibold text-slate-500 dark:text-slate-400 flex items-center gap-1">
            <Users className="w-3.5 h-3.5 text-indigo-500" /> Members
          </span>
          <span className="text-2xl font-extrabold text-slate-900 dark:text-white mt-1 block">{familyMembers.length}</span>
        </div>
        <button
          onClick={() => setActiveTab('awards')}
          className="p-4 bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 text-left hover:border-amber-300 transition"
        >
          <span className="text-xs font-semibold text-slate-500 dark:text-slate-400 flex items-center gap-1">
            <Award className="w-3.5 h-3.5 text-amber-500" /> Awards
          </span>
          <span className="text-2xl font-extrabold text-slate-900 dark:text-white mt-1 block">{awardsHistory.length}</span>
        </button>
        <div className="p-4 bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700">
          <span className="text-xs font-semibold text-slate-500 dark:text-slate-400 flex items-center gap-1">
            <Sparkles className="w-3.5 h-3.5 text-emerald-500" /> Status
          </span>
          <span className="text-xs font-extrabold text-emerald-600 dark:text-emerald-400 mt-2 block">Verified ✓</span>
        </div>
      </div>

      {/* Family Roster */}
      <section className="space-y-3">
        <h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-500 dark:text-slate-400 flex items-center gap-1.5 px-1">
          <Users className="w-4 h-4 text-indigo-500" /> {t('profile.rosterTitle', { count: roster.length })}
        </h3>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {roster.map(member => (
            <div
              key={member.id}
              className="bg-white dark:bg-slate-800 rounded-3xl p-5 border border-slate-200 dark:border-slate-700/80 shadow-sm hover:shadow-md transition group"
            >
              <div className="flex items-start justify-between mb-3 gap-3">
                <div className="flex items-start gap-3 min-w-0">
                  <img
                    src={member.photo_url || DEFAULT_AVATAR_URL}
                    alt=""
                    className="w-12 h-12 rounded-2xl object-cover bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 shrink-0"
                    onError={e => { e.currentTarget.src = DEFAULT_AVATAR_URL; }}
                  />
                  <div className="min-w-0">
                    <h4 className="font-extrabold text-slate-900 dark:text-white text-base truncate">{member.full_name}</h4>
                    <div className="flex items-center gap-2 mt-1 flex-wrap">
                      <span className="bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 text-xs font-semibold px-2.5 py-0.5 rounded-full border border-indigo-500/20">{member.relation}</span>
                      <span className="text-xs text-slate-400">{member.age} yrs • {member.gender || '—'}</span>
                      {member.blood_group && (
                        <span className="bg-rose-500/10 text-rose-600 text-[10px] font-bold px-2 py-0.5 rounded-full border border-rose-500/20 flex items-center gap-0.5">
                          <Droplets className="w-3 h-3" /> {member.blood_group}
                        </span>
                      )}
                      {member.user_id ? (
                        <span className="bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 text-[10px] font-bold px-2 py-0.5 rounded-full border border-emerald-500/20 flex items-center gap-0.5" title={t('profile.hasOwnLogin')}>
                          <KeyRound className="w-3 h-3" /> Has login
                        </span>
                      ) : member.email ? (
                        <span className="bg-amber-500/10 text-amber-600 dark:text-amber-400 text-[10px] font-bold px-2 py-0.5 rounded-full border border-amber-500/20 flex items-center gap-0.5" title="Invited — they can register with this email to sign in">
                          <Mail className="w-3 h-3" /> Invited
                        </span>
                      ) : null}
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-1 shrink-0 opacity-0 group-hover:opacity-100 focus-within:opacity-100 transition">
                  {canEditMember(member) ? (
                    <>
                      <button onClick={() => openEditModal(member)} className="p-1.5 rounded-xl text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 transition" title={t('directory.edit')}>
                        <Edit className="w-4 h-4" />
                      </button>
                      {/* Every member gets a card, the head included — they
                          carry one too. Not gated behind the delete rule. */}
                      <button
                        onClick={() => setIdCardMember(member)}
                        title={t('idCard.open')}
                        aria-label={t('idCard.open')}
                        className="p-1.5 rounded-xl text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 dark:hover:bg-indigo-950/30 transition"
                      >
                        <IdCard className="w-4 h-4" />
                      </button>
                      {isHouseholdHead && member.relation !== 'Self (Head)' && (
                        <>
                          {/* Offered before delete, and deliberately the
                              gentler-looking of the two: a member who has
                              married out or passed away should be retired, not
                              erased along with everything they did. */}
                          <button
                            onClick={() => setRetiring(member)}
                            className="p-1.5 rounded-xl text-slate-400 hover:text-amber-600 hover:bg-amber-50 dark:hover:bg-amber-950/30 transition"
                            title={t('memberStatus.retire')}
                            aria-label={t('memberStatus.retire')}
                          >
                            <UserMinus className="w-4 h-4" />
                          </button>
                          <button onClick={() => deleteFamilyMember(member.id)} className="p-1.5 rounded-xl text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition" title={t('profile.delete')}>
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </>
                      )}
                    </>
                  ) : (
                    <span className="p-1.5 text-slate-300 dark:text-slate-600" title={t('profile.headOnly')}>
                      <Lock className="w-4 h-4" />
                    </span>
                  )}
                </div>
              </div>

              <div className="space-y-2 text-xs text-slate-600 dark:text-slate-300 border-t border-slate-100 dark:border-slate-700/60 pt-3">
                {member.marital_status && member.marital_status !== 'single' && (
                  <div className="flex items-start gap-2">
                    <Heart className="w-3.5 h-3.5 text-rose-400 shrink-0 mt-0.5" />
                    <span className="capitalize">{member.marital_status}</span>
                  </div>
                )}
                {member.occupation && (
                  <div className="flex items-start gap-2">
                    <Briefcase className="w-3.5 h-3.5 text-indigo-500 shrink-0 mt-0.5" />
                    <span><strong className="text-slate-700 dark:text-slate-200">{member.occupation}</strong>{member.workplace ? ` — ${member.workplace}` : ''}</span>
                  </div>
                )}
                {member.education && (
                  <div className="flex items-start gap-2">
                    <GraduationCap className="w-3.5 h-3.5 text-blue-500 shrink-0 mt-0.5" />
                    <span>{member.education}</span>
                  </div>
                )}
                {member.date_of_birth && (
                  <div className="flex items-start gap-2">
                    <Calendar className="w-3.5 h-3.5 text-slate-400 shrink-0 mt-0.5" />
                    <span>{t('profile.dob')}: {new Date(`${String(member.date_of_birth).slice(0, 10)}T00:00:00`).toLocaleDateString(i18n.language, { month: 'short', day: 'numeric', year: 'numeric' })}</span>
                  </div>
                )}
                {member.wedding_anniversary && (
                  <div className="flex items-start gap-2">
                    <Heart className="w-3.5 h-3.5 text-rose-400 shrink-0 mt-0.5" />
                    <span>{t('profile.anniversary')}: {new Date(`${String(member.wedding_anniversary).slice(0, 10)}T00:00:00`).toLocaleDateString(i18n.language, { month: 'short', day: 'numeric', year: 'numeric' })}</span>
                  </div>
                )}
                <MemberWishes memberId={member.id} />
                {member.mobile_number && (
                  <div className="flex items-start gap-2">
                    <Phone className="w-3.5 h-3.5 text-emerald-500 shrink-0 mt-0.5" />
                    <a href={`tel:${member.mobile_number}`} className="text-emerald-600 font-semibold hover:underline">{member.mobile_number}</a>
                  </div>
                )}
                {member.achievements && (
                  <div className="flex items-start gap-2">
                    <Sparkles className="w-3.5 h-3.5 text-amber-500 shrink-0 mt-0.5" />
                    <span>{member.achievements}</span>
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* ADD/EDIT MODAL */}
      {showMemberModal && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-800 rounded-3xl shadow-2xl border border-slate-200 dark:border-slate-700 w-full max-w-lg overflow-hidden animate-in fade-in zoom-in-95 duration-200 flex flex-col max-h-[90vh]">
            <div className="flex items-center justify-between p-5 border-b border-slate-100 dark:border-slate-700 shrink-0">
              <h3 className="font-extrabold text-slate-900 dark:text-white text-lg flex items-center gap-2">
                <Users className="w-5 h-5 text-indigo-500" />
                {editingMember ? 'Edit Member Details' : 'Add New Family Member'}
              </h3>
              <button onClick={() => setShowMemberModal(false)} className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 p-1.5 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-700">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleFormSubmit} className="p-5 space-y-4 overflow-y-auto flex-1">
              {/* Photograph */}
              <div className="flex items-center gap-4">
                <div className="relative shrink-0">
                  <img
                    src={form.photo_preview || DEFAULT_AVATAR_URL}
                    alt=""
                    className="w-20 h-20 rounded-2xl object-cover bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-700"
                    onError={e => { e.currentTarget.src = DEFAULT_AVATAR_URL; }}
                  />
                  {uploadingPhoto && (
                    <div className="absolute inset-0 rounded-2xl bg-slate-900/60 flex items-center justify-center">
                      <Loader2 className="w-5 h-5 text-white animate-spin" />
                    </div>
                  )}
                </div>
                <div className="flex-1 min-w-0">
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">{t('profile.photograph')}</label>
                  <input
                    ref={photoInputRef}
                    type="file"
                    accept="image/jpeg,image/png,image/webp,image/heic"
                    onChange={handlePhotoSelected}
                    className="hidden"
                  />
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => photoInputRef.current?.click()}
                      disabled={uploadingPhoto}
                      className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold bg-slate-100 dark:bg-slate-700 hover:bg-slate-200 dark:hover:bg-slate-600 text-slate-700 dark:text-slate-200 transition disabled:opacity-50"
                    >
                      <Camera className="w-3.5 h-3.5" /> {form.photo_path ? 'Replace' : 'Upload'}
                    </button>
                    {form.photo_path && (
                      <button
                        type="button"
                        onClick={() => setForm(prev => ({ ...prev, photo_path: '', photo_preview: '' }))}
                        className="px-3 py-2 rounded-xl text-xs font-semibold text-slate-500 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/30 transition"
                      >
                        Remove
                      </button>
                    )}
                  </div>
                  <p className="text-[10px] text-slate-400 mt-1.5">{t('profile.photoHint')}</p>
                  {errors.photo && <p className="text-xs text-rose-500 mt-1 flex items-center gap-1"><AlertCircle className="w-3 h-3" /> {errors.photo}</p>}
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">Full Name *</label>
                <input type="text" required placeholder={t('profile.namePlaceholder')} value={form.full_name} onChange={e => set('full_name', e.target.value)}
                  className={`w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-900 border text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 ${errors.full_name ? 'border-rose-500' : 'border-slate-200 dark:border-slate-700'}`} />
                {errors.full_name && <p className="text-xs text-rose-500 mt-1 flex items-center gap-1"><AlertCircle className="w-3 h-3" /> {errors.full_name}</p>}
              </div>

              {/* DOB + Age + Gender */}
              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">{t('profile.dob')}</label>
                  <input type="date" value={form.date_of_birth} onChange={e => handleDOBChange(e.target.value)}
                    className="w-full px-3 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500" />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">{t('profile.age')} *</label>
                  <input type="number" required min="0" placeholder={t('profile.agePlaceholder')} value={form.age} onChange={e => set('age', e.target.value)}
                    className={`w-full px-3 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-900 border text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 ${errors.age ? 'border-rose-500' : 'border-slate-200 dark:border-slate-700'}`} />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">{t('profile.gender')}</label>
                  <select value={form.gender} onChange={e => set('gender', e.target.value)}
                    className="w-full px-3 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500">
                    <option value="Male">{t('profile.male')}</option>
                    <option value="Female">{t('profile.female')}</option>
                    <option value="Other">{t('profile.other')}</option>
                  </select>
                </div>
              </div>

              {/* Relation Dropdown + Marital + Blood */}
              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">{t('profile.relationship')} *</label>
                  <select value={form.relation} onChange={e => set('relation', e.target.value)}
                    className="w-full px-3 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500">
                    {/* Value stays English so the directory and exports keep one vocabulary. */}
                    {RELATION_OPTIONS.map(r => (
                      <option key={r} value={r}>{optionLabel('relation', r)}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">{t('profile.maritalStatus')}</label>
                  <select value={form.marital_status} onChange={e => set('marital_status', e.target.value)}
                    className="w-full px-3 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500">
                    <option value="single">{t('profile.single')}</option>
                    <option value="married">{t('profile.married')}</option>
                    <option value="divorced">{t('profile.divorced')}</option>
                    <option value="widowed">{t('profile.widowed')}</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">{t('profile.bloodGroup')}</label>
                  <select value={form.blood_group} onChange={e => set('blood_group', e.target.value)}
                    className="w-full px-3 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500">
                    <option value="">{t('profile.select')}</option>
                    {['A+','A-','B+','B-','AB+','AB-','O+','O-'].map(bg => <option key={bg} value={bg}>{bg}</option>)}
                  </select>
                </div>
              </div>

              {/* Only asked of married members — the celebrations feed reads it. */}
              {form.marital_status === 'married' && (
                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                    {t('profile.anniversary')}
                  </label>
                  <input
                    type="date"
                    value={form.wedding_anniversary}
                    onChange={e => set('wedding_anniversary', e.target.value)}
                    className="w-full px-3 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  />
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1">
                    {t('profile.anniversaryHint')}
                  </p>
                </div>
              )}

              {/* Education — level narrows the degree, degree narrows the subject */}
              {/* Currently studying — the master record every event report and
                  award entry reads, so none of them has to ask again. */}
              <fieldset className="rounded-2xl border border-slate-200 dark:border-slate-700 p-4 space-y-3">
                <legend className="px-2 text-xs font-extrabold text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
                  <School className="w-3.5 h-3.5 text-emerald-500" /> {t('profile.studySection')}
                </legend>

                <label className="flex items-center gap-2 text-xs font-semibold text-slate-700 dark:text-slate-300 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={form.is_studying}
                    onChange={e => set('is_studying', e.target.checked)}
                    className="rounded text-emerald-600 focus:ring-emerald-500"
                  />
                  {t('profile.isStudying')}
                </label>

                {form.is_studying && (
                  <>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-relaxed">
                      {t('profile.studyIntro')}
                    </p>

                    <div>
                      <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                        {t('profile.standard')}
                      </label>
                      {/* Grouped by stage so a parent finds their child's class
                          in the part of the list they already think in. */}
                      <select
                        value={form.current_standard}
                        onChange={e => handleStandardChange(e.target.value)}
                        className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
                      >
                        <option value="">{t('profile.select')}</option>
                        {STUDY_STAGES.map(stage => (
                          <optgroup key={stage.id} label={t(`study.stages.${stage.id}`)}>
                            {stage.standards.map(std => (
                              <option key={std} value={std}>
                                {t(`study.standard.${std}`, { defaultValue: std })}
                              </option>
                            ))}
                          </optgroup>
                        ))}
                      </select>
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                          {t('profile.academicYear')}
                        </label>
                        <select
                          value={form.academic_year || academicYearOf()}
                          onChange={e => set('academic_year', e.target.value)}
                          className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
                        >
                          {recentAcademicYears().map(year => (
                            <option key={year} value={year}>{year}</option>
                          ))}
                        </select>
                        <p className="text-[10px] text-slate-400 mt-1">{t('profile.academicYearHint')}</p>
                      </div>

                      <div>
                        <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                          {t('profile.board')}
                        </label>
                        <select
                          value={form.study_board}
                          onChange={e => set('study_board', e.target.value)}
                          className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
                        >
                          <option value="">{t('profile.select')}</option>
                          {STUDY_BOARDS.map(board => (
                            <option key={board} value={board}>{board}</option>
                          ))}
                        </select>
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                        {t('profile.institution')}
                      </label>
                      <input
                        type="text"
                        placeholder={t('profile.institutionPlaceholder')}
                        value={form.institution}
                        onChange={e => set('institution', e.target.value)}
                        className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
                      />
                    </div>

                    {/* A stream means nothing below Standard 11, so it is not
                        offered there rather than sitting empty. */}
                    {stageTakesStream(form.current_standard) && (
                      <div>
                        <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                          {t('profile.stream')}
                        </label>
                        <select
                          value={form.study_stream}
                          onChange={e => set('study_stream', e.target.value)}
                          className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
                        >
                          <option value="">{t('profile.select')}</option>
                          {STUDY_STREAMS.map(stream => (
                            <option key={stream} value={stream}>{stream}</option>
                          ))}
                        </select>
                      </div>
                    )}
                  </>
                )}
              </fieldset>

              <fieldset className="rounded-2xl border border-slate-200 dark:border-slate-700 p-4 space-y-3">
                <legend className="px-2 text-xs font-extrabold text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
                  <GraduationCap className="w-3.5 h-3.5 text-blue-500" /> {t('profile.eduSection')}
                </legend>

                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">{t('profile.level')}</label>
                {/* Filled in from the class above, and still editable: a
                    member studying for an M.Com already holds a B.Com, and the
                    committee may prefer to record the one they have. */}
                {form.is_studying && form.current_standard && (
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-relaxed">
                    {t('profile.autoFromStudy')}
                  </p>
                )}

                  <select value={form.education_level} onChange={e => handleLevelChange(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500">
                    <option value="">{t('profile.selectLevel')}</option>
                    {EDUCATION_LEVELS.map(level => (
                      <option key={level} value={level}>{optionLabel('educationLevel', level)}</option>
                    ))}
                  </select>
                </div>

                {degreeOptions.length > 0 && (
                  <div>
                    <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                      {form.education_level === 'Higher Secondary (Grade 11-12)' ? 'Stream' : 'Degree'}
                    </label>
                    <select value={form.education_degree} onChange={e => handleDegreeChange(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500">
                      <option value="">{t('profile.select')}</option>
                      {degreeOptions.map(degree => (
                        <option key={degree} value={degree}>{degree}</option>
                      ))}
                    </select>
                  </div>
                )}

                {specializationOptions.length > 0 && (
                  <div>
                    <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">{t('profile.specialisation')}</label>
                    <select value={form.education_specialization} onChange={e => set('education_specialization', e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500">
                      <option value="">{t('profile.selectSubject')}</option>
                      {specializationOptions.map(subject => (
                        <option key={subject} value={subject}>{subject}</option>
                      ))}
                    </select>
                  </div>
                )}

                {(form.education_level === 'Other'
                  || form.education_degree === 'Other'
                  || form.education_specialization === 'Other'
                  || (!form.education_level && form.education_other)) && (
                  <div>
                    <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">{t('profile.pleaseSpecify')}</label>
                    <input type="text" placeholder={t('profile.specialisationPlaceholder')} value={form.education_other} onChange={e => set('education_other', e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500" />
                  </div>
                )}
              </fieldset>

              {/* Occupation */}
              <fieldset className="rounded-2xl border border-slate-200 dark:border-slate-700 p-4 space-y-3">
                <legend className="px-2 text-xs font-extrabold text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
                  <Briefcase className="w-3.5 h-3.5 text-indigo-500" /> {t('profile.occSection')}
                </legend>

                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">{t('profile.category')}</label>
                  <select value={form.occupation_category} onChange={e => set('occupation_category', e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500">
                    <option value="">{t('profile.selectCategory')}</option>
                    {OCCUPATION_CATEGORIES.map(cat => (
                      <option key={cat} value={cat}>{optionLabel('occupation', cat)}</option>
                    ))}
                  </select>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">{t('profile.designation')}</label>
                    <input type="text" placeholder={t('profile.designationPlaceholder')} value={form.occupation} onChange={e => set('occupation', e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500" />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">{t('profile.workplace')}</label>
                    <input type="text" placeholder={t('profile.workplacePlaceholder')} value={form.workplace} onChange={e => set('workplace', e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500" />
                  </div>
                </div>
              </fieldset>

              {/* Contact — both optional */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                    Mobile Number <span className="font-normal text-slate-400">(optional)</span>
                  </label>
                  <input type="tel" placeholder={t('profile.phonePlaceholder')} value={form.mobile_number} onChange={e => set('mobile_number', e.target.value)}
                    className={`w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-900 border text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 ${errors.mobile_number ? 'border-rose-500' : 'border-slate-200 dark:border-slate-700'}`} />
                  {errors.mobile_number && <p className="text-xs text-rose-500 mt-1 flex items-center gap-1"><AlertCircle className="w-3 h-3" /> {errors.mobile_number}</p>}
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                    Email Address <span className="font-normal text-slate-400">(optional)</span>
                  </label>
                  <input type="email" placeholder={t('profile.emailPlaceholder')} value={form.email} onChange={e => set('email', e.target.value)}
                    className={`w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-900 border text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 ${errors.email ? 'border-rose-500' : 'border-slate-200 dark:border-slate-700'}`} />
                  {errors.email && <p className="text-xs text-rose-500 mt-1 flex items-center gap-1"><AlertCircle className="w-3 h-3" /> {errors.email}</p>}
                </div>
              </div>

              {/* Own login */}
              <div className={`rounded-2xl border p-4 transition ${form.wants_own_login ? 'border-indigo-300 dark:border-indigo-700 bg-indigo-50/60 dark:bg-indigo-950/20' : 'border-slate-200 dark:border-slate-700'}`}>
                <label className="flex items-start gap-3 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={form.wants_own_login}
                    onChange={e => set('wants_own_login', e.target.checked)}
                    className="mt-0.5 w-4 h-4 rounded accent-indigo-600 shrink-0"
                  />
                  <span>
                    <span className="block text-xs font-extrabold text-slate-800 dark:text-slate-100 flex items-center gap-1.5">
                      <KeyRound className="w-3.5 h-3.5 text-indigo-500" /> Let this member sign in on their own
                    </span>
                    <span className="block text-[11px] text-slate-500 dark:text-slate-400 mt-1 leading-relaxed">
                      {editingMember?.user_id
                        ? 'This member has already set up their login and can sign in with the email above.'
                        : 'They register on the login screen using the email address above and choose their own password — nobody else sets it for them. They join this family automatically, and can view community news, events and the directory, but only the family head can edit the roster.'}
                    </span>
                  </span>
                </label>
              </div>

              {/* Achievements */}
              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">{t('profile.achievements')}</label>
                <textarea rows={2} placeholder={t('profile.achievementsPlaceholder')} value={form.achievements} onChange={e => set('achievements', e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500" />
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t border-slate-100 dark:border-slate-700">
                <button type="button" onClick={() => setShowMemberModal(false)} className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700">{t('common.cancel')}</button>
                <button type="submit" disabled={saving || uploadingPhoto} className="px-5 py-2 rounded-xl text-xs font-bold bg-indigo-600 hover:bg-indigo-700 text-white shadow-md shadow-indigo-600/20 disabled:opacity-60 flex items-center gap-1.5">
                  {saving && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  {editingMember ? 'Save Changes' : 'Add Member'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Emergency numbers the ID card QR resolves to. */}
      <EmergencyContactsPanel />

      {/* Declaration Read-Only Modal */}
      <DeclarationModal isOpen={showDeclaration} onClose={() => setShowDeclaration(false)} readOnly />

      {/* Retired members, kept rather than deleted. They no longer appear in
          headcounts, celebrations or the directory, but every event they
          attended and every award they won still names them. */}
      {retired.length > 0 && (
        <section className="mt-6">
          <button
            type="button"
            onClick={() => setShowRetired(v => !v)}
            aria-expanded={showRetired}
            className="w-full flex items-center justify-between gap-2 px-1 text-xs font-extrabold text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-100 transition"
          >
            <span>{t('memberStatus.retiredHeading', { count: retired.length })}</span>
            <ChevronDown className={`w-4 h-4 transition ${showRetired ? 'rotate-180' : ''}`} />
          </button>

          {showRetired && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mt-3">
              {retired.map(member => (
                <div
                  key={member.id}
                  className="bg-slate-50 dark:bg-slate-900/60 rounded-2xl p-4 border border-slate-200 dark:border-slate-700 flex items-center gap-3"
                >
                  <img
                    src={member.photo_url || DEFAULT_AVATAR_URL}
                    alt=""
                    className="w-10 h-10 rounded-xl object-cover grayscale opacity-70 shrink-0"
                    onError={e => { e.currentTarget.src = DEFAULT_AVATAR_URL; }}
                  />
                  <div className="min-w-0 flex-1">
                    <p className="text-xs font-bold text-slate-700 dark:text-slate-200 truncate">
                      {member.full_name}
                    </p>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                      {t(`memberStatus.reasons.${reasonOf(member)}`)}
                      {reasonNote(member) && ` · ${reasonNote(member)}`}
                    </p>
                  </div>

                  {isHouseholdHead && (
                    <button
                      onClick={() => updateFamilyMember(member.id, restorePatch())}
                      className="shrink-0 px-2.5 py-1.5 rounded-xl text-[11px] font-bold bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 hover:bg-emerald-500/20 flex items-center gap-1.5 transition"
                    >
                      <UserPlus className="w-3.5 h-3.5" /> {t('memberStatus.restore')}
                    </button>
                  )}
                </div>
              ))}
            </div>
          )}
        </section>
      )}

      {retiring && (
        <MemberStatusModal
          member={retiring}
          onConfirm={(patch) => updateFamilyMember(retiring.id, patch)}
          onClose={() => setRetiring(null)}
        />
      )}

      {idCardMember && (
        <MemberIdCard
          member={idCardMember}
          familyName={family?.family_name}
          onClose={() => setIdCardMember(null)}
        />
      )}
    </div>
  );
};
