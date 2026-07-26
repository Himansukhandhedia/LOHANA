import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { RoleBadge } from '../components/common/RoleBadge';
import { DeclarationModal } from '../components/common/DeclarationModal';
import { validateFamilyMemberForm, calculateAge } from '../lib/validators';
import { Home, Users, Plus, Award, GraduationCap, Edit, Trash2, X, Sparkles, UserCheck, Phone, Briefcase, Heart, Droplets, Calendar, MapPin, Trophy, Shield, AlertCircle } from 'lucide-react';

export const ProfileView = () => {
  const { currentUser, family, familyMembers, awardsHistory, currentRole, addFamilyMember, updateFamilyMember, deleteFamilyMember, setActiveTab } = useAuth();
  const [showMemberModal, setShowMemberModal] = useState(false);
  const [editingMember, setEditingMember] = useState(null);
  const [showDeclaration, setShowDeclaration] = useState(false);
  const [errors, setErrors] = useState({});

  // Enhanced Form State
  const [fullName, setFullName] = useState('');
  const [dateOfBirth, setDateOfBirth] = useState('');
  const [age, setAge] = useState('');
  const [gender, setGender] = useState('Male');
  const [bloodGroup, setBloodGroup] = useState('');
  const [relation, setRelation] = useState('Son');
  const [maritalStatus, setMaritalStatus] = useState('single');
  const [occupation, setOccupation] = useState('');
  const [workplace, setWorkplace] = useState('');
  const [education, setEducation] = useState('');
  const [achievements, setAchievements] = useState('');
  const [rewards, setRewards] = useState('');
  const [mobileNumber, setMobileNumber] = useState('');

  const openAddModal = () => {
    setEditingMember(null);
    setFullName(''); setDateOfBirth(''); setAge(''); setGender('Male');
    setBloodGroup(''); setRelation('Son'); setMaritalStatus('single');
    setOccupation(''); setWorkplace(''); setEducation('');
    setAchievements(''); setRewards(''); setMobileNumber('');
    setErrors({});
    setShowMemberModal(true);
  };

  const openEditModal = (mem) => {
    setEditingMember(mem);
    setFullName(mem.full_name);
    setDateOfBirth(mem.date_of_birth || '');
    setAge(mem.age || '');
    setGender(mem.gender || 'Male');
    setBloodGroup(mem.blood_group || '');
    setRelation(mem.relation);
    setMaritalStatus(mem.marital_status || 'single');
    setOccupation(mem.occupation || '');
    setWorkplace(mem.workplace || '');
    setEducation(mem.education || '');
    setAchievements(mem.achievements || '');
    setRewards(mem.rewards || '');
    setMobileNumber(mem.mobile_number || '');
    setErrors({});
    setShowMemberModal(true);
  };

  const handleDOBChange = (dob) => {
    setDateOfBirth(dob);
    const calcAge = calculateAge(dob);
    if (calcAge !== null) setAge(calcAge);
  };

  const handleFormSubmit = (e) => {
    e.preventDefault();

    const memberData = {
      full_name: fullName,
      date_of_birth: dateOfBirth,
      age: parseInt(age) || 0,
      gender,
      blood_group: bloodGroup,
      relation,
      marital_status: maritalStatus,
      occupation,
      workplace,
      education,
      achievements,
      rewards,
      mobile_number: mobileNumber,
    };

    const { isValid, errors: validationErrors } = validateFamilyMemberForm(memberData);
    if (!isValid) {
      setErrors(validationErrors);
      return;
    }

    if (editingMember) {
      updateFamilyMember(editingMember.id, memberData);
    } else {
      addFamilyMember(memberData);
    }

    setShowMemberModal(false);
    setErrors({});
  };

  const memberAwardsCount = (memberId) =>
    awardsHistory.filter(a => a.family_member_id === memberId).length;

  return (
    <div className="space-y-5 animate-in fade-in duration-200">
      
      {/* Household Header */}
      <div className="bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 rounded-3xl p-5 text-white shadow-xl border border-slate-800 relative overflow-hidden">
        <div className="absolute top-0 right-0 w-72 h-72 bg-indigo-500/5 rounded-full blur-3xl pointer-events-none -mt-20 -mr-20" />
        
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 relative z-10">
          <div className="flex items-center gap-4">
            <img
              src={currentUser.avatar_url}
              alt={currentUser.full_name}
              className="w-16 h-16 rounded-2xl object-cover ring-4 ring-indigo-500/30 shadow-lg"
            />
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h2 className="text-xl font-extrabold text-white">{family?.family_name}</h2>
                <RoleBadge role={currentRole} />
              </div>
              <p className="text-xs text-slate-300 mt-1 font-medium flex items-center gap-1.5">
                <UserCheck className="w-3.5 h-3.5 text-indigo-400" />
                Head: <strong className="text-white">{currentUser.full_name}</strong>
              </p>
              <p className="text-xs text-slate-400 mt-0.5 flex items-center gap-1.5">
                <Home className="w-3.5 h-3.5" /> {family?.address} ({family?.area_zone})
              </p>
              {family?.native_place && (
                <p className="text-xs text-slate-500 mt-0.5 flex items-center gap-1.5">
                  <MapPin className="w-3.5 h-3.5" /> Native: {family.native_place}
                </p>
              )}
            </div>
          </div>

          <div className="flex gap-2 w-full sm:w-auto">
            <button
              onClick={() => setShowDeclaration(true)}
              className="flex-1 sm:flex-none bg-slate-700 hover:bg-slate-600 text-white px-3 py-2.5 rounded-2xl font-bold text-xs flex items-center justify-center gap-1.5 transition border border-slate-600"
            >
              <Shield className="w-3.5 h-3.5" /> Declaration
            </button>
            <button
              onClick={openAddModal}
              className="flex-1 sm:flex-none bg-indigo-600 hover:bg-indigo-700 text-white px-4 py-2.5 rounded-2xl font-bold text-xs flex items-center justify-center gap-1.5 shadow-lg shadow-indigo-600/20 active:scale-95 transition border border-indigo-400/30"
            >
              <Plus className="w-4 h-4" /> Add Member
            </button>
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
          className="p-4 bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 text-left hover:border-amber-300 dark:hover:border-amber-700 transition"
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

      {/* Family Members Grid */}
      <section className="space-y-3">
        <h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-500 dark:text-slate-400 flex items-center gap-1.5 px-1">
          <Users className="w-4 h-4 text-indigo-500" /> Family Roster ({familyMembers.length})
        </h3>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {familyMembers.map(member => (
            <div
              key={member.id}
              className="bg-white dark:bg-slate-800 rounded-3xl p-5 border border-slate-200 dark:border-slate-700/80 shadow-sm hover:shadow-md transition group"
            >
              <div className="flex items-start justify-between mb-3">
                <div>
                  <h4 className="font-extrabold text-slate-900 dark:text-white text-base">{member.full_name}</h4>
                  <div className="flex items-center gap-2 mt-1 flex-wrap">
                    <span className="bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 text-xs font-semibold px-2.5 py-0.5 rounded-full border border-indigo-500/20">{member.relation}</span>
                    <span className="text-xs text-slate-400">{member.age} yrs • {member.gender || '—'}</span>
                    {member.blood_group && (
                      <span className="bg-rose-500/10 text-rose-600 text-[10px] font-bold px-2 py-0.5 rounded-full border border-rose-500/20 flex items-center gap-0.5">
                        <Droplets className="w-3 h-3" /> {member.blood_group}
                      </span>
                    )}
                  </div>
                </div>
                <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition">
                  <button onClick={() => openEditModal(member)} className="p-1.5 rounded-xl text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 dark:hover:bg-indigo-950/40 transition" title="Edit">
                    <Edit className="w-4 h-4" />
                  </button>
                  {member.relation !== 'Self (Head)' && (
                    <button onClick={() => deleteFamilyMember(member.id)} className="p-1.5 rounded-xl text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition" title="Delete">
                      <Trash2 className="w-4 h-4" />
                    </button>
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
                    <span>DOB: {new Date(member.date_of_birth).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })}</span>
                  </div>
                )}
                {member.mobile_number && (
                  <div className="flex items-start gap-2">
                    <Phone className="w-3.5 h-3.5 text-emerald-500 shrink-0 mt-0.5" />
                    <a href={`tel:${member.mobile_number}`} className="text-emerald-600 hover:underline font-medium">{member.mobile_number}</a>
                  </div>
                )}
                {member.achievements && (
                  <div className="flex items-start gap-2">
                    <Sparkles className="w-3.5 h-3.5 text-amber-500 shrink-0 mt-0.5" />
                    <span>{member.achievements}</span>
                  </div>
                )}
                {memberAwardsCount(member.id) > 0 && (
                  <div className="flex items-start gap-2">
                    <Trophy className="w-3.5 h-3.5 text-amber-500 shrink-0 mt-0.5" />
                    <span className="text-amber-600 dark:text-amber-400 font-semibold">{memberAwardsCount(member.id)} Community Award{memberAwardsCount(member.id) > 1 ? 's' : ''}</span>
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* ADD/EDIT MODAL — Enhanced */}
      {showMemberModal && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-800 rounded-3xl shadow-2xl border border-slate-200 dark:border-slate-700 w-full max-w-lg overflow-hidden animate-in fade-in zoom-in-95 duration-200 flex flex-col max-h-[90vh]">
            <div className="flex items-center justify-between p-5 border-b border-slate-100 dark:border-slate-700 shrink-0">
              <h3 className="font-extrabold text-slate-900 dark:text-white text-lg flex items-center gap-2">
                <Users className="w-5 h-5 text-indigo-500" />
                {editingMember ? 'Edit Family Member' : 'Add New Member'}
              </h3>
              <button onClick={() => setShowMemberModal(false)} className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 p-1.5 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-700">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleFormSubmit} className="p-5 space-y-4 overflow-y-auto flex-1">
              {/* Name */}
              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">Full Name *</label>
                <input type="text" required placeholder="e.g. Aarav Shah" value={fullName} onChange={e => { setFullName(e.target.value); setErrors(p => ({...p, full_name: null})); }}
                  className={`w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-900 border text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 ${errors.full_name ? 'border-rose-500' : 'border-slate-200 dark:border-slate-700'}`} />
                {errors.full_name && <p className="text-xs text-rose-500 mt-1 flex items-center gap-1"><AlertCircle className="w-3 h-3" /> {errors.full_name}</p>}
              </div>

              {/* DOB + Age + Gender */}
              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">Date of Birth</label>
                  <input type="date" value={dateOfBirth} onChange={e => handleDOBChange(e.target.value)}
                    className="w-full px-3 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500" />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">Age *</label>
                  <input type="number" required min="0" placeholder="e.g. 17" value={age} onChange={e => { setAge(e.target.value); setErrors(p => ({...p, age: null})); }}
                    className={`w-full px-3 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-900 border text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 ${errors.age ? 'border-rose-500' : 'border-slate-200 dark:border-slate-700'}`} />
                  {errors.age && <p className="text-xs text-rose-500 mt-1"><AlertCircle className="w-3 h-3 inline" /> {errors.age}</p>}
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">Gender</label>
                  <select value={gender} onChange={e => setGender(e.target.value)}
                    className="w-full px-3 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500">
                    <option value="Male">Male</option>
                    <option value="Female">Female</option>
                    <option value="Other">Other</option>
                  </select>
                </div>
              </div>

              {/* Relation + Marital Status + Blood Group */}
              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">Relation *</label>
                  <select value={relation} onChange={e => setRelation(e.target.value)}
                    className="w-full px-3 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500">
                    <option value="Self (Head)">Self (Head)</option>
                    <option value="Spouse">Spouse</option>
                    <option value="Son">Son</option>
                    <option value="Daughter">Daughter</option>
                    <option value="Parent">Parent</option>
                    <option value="Sibling">Sibling</option>
                    <option value="Grandchild">Grandchild</option>
                    <option value="Other">Other</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">Marital Status</label>
                  <select value={maritalStatus} onChange={e => setMaritalStatus(e.target.value)}
                    className="w-full px-3 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500">
                    <option value="single">Single</option>
                    <option value="married">Married</option>
                    <option value="divorced">Divorced</option>
                    <option value="widowed">Widowed</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">Blood Group</label>
                  <select value={bloodGroup} onChange={e => setBloodGroup(e.target.value)}
                    className="w-full px-3 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500">
                    <option value="">Select...</option>
                    {['A+','A-','B+','B-','AB+','AB-','O+','O-'].map(bg => <option key={bg} value={bg}>{bg}</option>)}
                  </select>
                </div>
              </div>

              {/* Occupation + Workplace */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">Occupation</label>
                  <input type="text" placeholder="e.g. Chartered Accountant" value={occupation} onChange={e => setOccupation(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500" />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">Workplace</label>
                  <input type="text" placeholder="e.g. Shah & Associates" value={workplace} onChange={e => setWorkplace(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500" />
                </div>
              </div>

              {/* Education */}
              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">Education</label>
                <input type="text" placeholder="e.g. Grade 12 Science / B.Com / FCA" value={education} onChange={e => setEducation(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500" />
              </div>

              {/* Mobile */}
              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">Mobile Number</label>
                <input type="tel" placeholder="+91 98200 12345" value={mobileNumber} onChange={e => { setMobileNumber(e.target.value); setErrors(p => ({...p, mobile_number: null})); }}
                  className={`w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-900 border text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 ${errors.mobile_number ? 'border-rose-500' : 'border-slate-200 dark:border-slate-700'}`} />
                {errors.mobile_number && <p className="text-xs text-rose-500 mt-1 flex items-center gap-1"><AlertCircle className="w-3 h-3" /> {errors.mobile_number}</p>}
              </div>

              {/* Achievements + Rewards */}
              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">Achievements</label>
                <textarea rows={2} placeholder="Academic marks, sports victories..." value={achievements} onChange={e => setAchievements(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500" />
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t border-slate-100 dark:border-slate-700">
                <button type="button" onClick={() => setShowMemberModal(false)} className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700">Cancel</button>
                <button type="submit" className="px-5 py-2 rounded-xl text-xs font-bold bg-indigo-600 hover:bg-indigo-700 text-white shadow-md shadow-indigo-600/20">
                  {editingMember ? 'Save Changes' : 'Add Member'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Declaration Read-Only Modal */}
      <DeclarationModal isOpen={showDeclaration} onClose={() => setShowDeclaration(false)} readOnly />
    </div>
  );
};
