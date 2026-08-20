import { useTranslation } from 'react-i18next';
import React, { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { Award, Trophy, Sparkles, GraduationCap, Dumbbell, Palette, HeartHandshake, Briefcase, Plus, Filter, Calendar, X, AlertCircle } from 'lucide-react';
import { validateAwardForm, optionLabel } from '../lib/validators';
import { AwardEntryForm } from '../components/events/AwardEntryForm';
import { takeNavIntent } from '../lib/navIntent';
import { openAwardProgrammes } from '../lib/eventVisibility';

export const AwardsHistoryView = () => {
  const { t } = useTranslation();
  const {
    awardsHistory, familyMembers, family, events, currentRole, isHouseholdHead,
    addAward, myAwardEntries, withdrawAwardEntry,
  } = useAuth();
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [selectedMember, setSelectedMember] = useState('all');
  const [showAddModal, setShowAddModal] = useState(false);
  const [errors, setErrors] = useState({});
  const [entering, setEntering] = useState(null);

  // Add Award Form
  const [awardTitle, setAwardTitle] = useState('');
  const [category, setCategory] = useState('Academic');
  const [awardedBy, setAwardedBy] = useState('');
  const [awardDate, setAwardDate] = useState('');
  const [description, setDescription] = useState('');
  const [memberId, setMemberId] = useState(familyMembers[0]?.id || '');

  // Awards are a household record: the head keeps it, admins may curate any
  // household's. Enforced by RLS too — this only hides a button that would fail.
  const canManageAwards = isHouseholdHead || ['super_admin', 'admin'].includes(currentRole);

  // Award programmes still open for entry. Members meet awards here rather
  // than in Events: a prize is not a gathering, and the committee runs it.
  // The rule is shared with the home page so the two cannot disagree about
  // whether a programme is still taking entries.
  const openProgrammes = openAwardProgrammes(events);

  /** This family's entries for one programme, newest first. */
  const entriesFor = (eventId) =>
    (myAwardEntries || []).filter(e => e.event_id === eventId);

  const childName = (entry) =>
    familyMembers.find(m => m.id === entry.family_member_id)?.full_name
    || t('awards.unknownChild');

  const withdraw = (entry) => {
    if (!window.confirm(t('awards.confirmWithdraw', { name: childName(entry) }))) return;
    withdrawAwardEntry(entry.id, entry.document_path);
  };

  // Sent here from the home page's "waiting for you" list: open the entry
  // form for that programme rather than making the head find it again.
  useEffect(() => {
    if (!events?.length) return;
    const intent = takeNavIntent('awards');
    if (!intent?.id || !isHouseholdHead) return;
    const programme = openProgrammes.find(p => p.id === intent.id);
    if (programme) setEntering({ event: programme });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [events]);

  const categories = [
    { id: 'all', label: t('awards.allCategories'), icon: Trophy },
    { id: 'Academic', label: optionLabel('awardCategory', 'Academic'), icon: GraduationCap },
    { id: 'Sports', label: optionLabel('awardCategory', 'Sports'), icon: Dumbbell },
    { id: 'Cultural', label: optionLabel('awardCategory', 'Cultural'), icon: Palette },
    { id: 'Service', label: optionLabel('awardCategory', 'Service'), icon: HeartHandshake },
    { id: 'Professional', label: optionLabel('awardCategory', 'Professional'), icon: Briefcase },
  ];

  const getCategoryIcon = (cat) => {
    switch (cat) {
      case 'Academic': return <GraduationCap className="w-4 h-4" />;
      case 'Sports': return <Dumbbell className="w-4 h-4" />;
      case 'Cultural': return <Palette className="w-4 h-4" />;
      case 'Service': return <HeartHandshake className="w-4 h-4" />;
      case 'Professional': return <Briefcase className="w-4 h-4" />;
      default: return <Award className="w-4 h-4" />;
    }
  };

  const getCategoryColor = (cat) => {
    switch (cat) {
      case 'Academic': return 'bg-blue-500/10 text-blue-600 border-blue-500/20 dark:text-blue-400';
      case 'Sports': return 'bg-emerald-500/10 text-emerald-600 border-emerald-500/20 dark:text-emerald-400';
      case 'Cultural': return 'bg-violet-500/10 text-violet-600 border-violet-500/20 dark:text-violet-400';
      case 'Service': return 'bg-rose-500/10 text-rose-600 border-rose-500/20 dark:text-rose-400';
      case 'Professional': return 'bg-amber-500/10 text-amber-600 border-amber-500/20 dark:text-amber-400';
      default: return 'bg-slate-500/10 text-slate-600 border-slate-500/20 dark:text-slate-400';
    }
  };

  const filteredAwards = awardsHistory
    .filter(a => selectedCategory === 'all' || a.category === selectedCategory)
    .filter(a => selectedMember === 'all' || a.family_member_id === selectedMember)
    .sort((a, b) => new Date(b.award_date || b.created_at) - new Date(a.award_date || a.created_at));

  const getMemberName = (memId) => familyMembers.find(m => m.id === memId)?.full_name || 'Unknown';

  const handleAddSubmit = (e) => {
    e.preventDefault();

    const { isValid, errors: validationErrors } = validateAwardForm({
      award_title: awardTitle,
      category,
      awarded_by: awardedBy,
    });

    if (!isValid) {
      setErrors(validationErrors);
      return;
    }

    addAward({
      family_member_id: memberId,
      family_id: family?.id,
      award_title: awardTitle,
      category,
      awarded_by: awardedBy,
      award_date: awardDate || new Date().toISOString().split('T')[0],
      description,
    });

    setAwardTitle('');
    setAwardedBy('');
    setDescription('');
    setAwardDate('');
    setErrors({});
    setShowAddModal(false);
  };

  return (
    <div className="space-y-5 animate-in fade-in duration-200">
      
      {/* Top Banner */}
      <div className="bg-gradient-to-r from-amber-900 via-orange-900 to-slate-900 rounded-3xl p-5 text-white shadow-xl flex items-center justify-between">
        <div>
          <span className="bg-amber-500/30 text-amber-200 border border-amber-400/30 text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-md">
            {t('awards.badge')}
          </span>
          <h2 className="text-xl sm:text-2xl font-extrabold tracking-tight mt-1">
            {t('awards.title')}
          </h2>
          <p className="text-xs sm:text-sm text-amber-200 mt-1">
            {t('awards.subtitle')}
          </p>
        </div>
        {canManageAwards && (
          <button
            onClick={() => setShowAddModal(true)}
            className="bg-amber-600 hover:bg-amber-700 text-white p-3 rounded-2xl shadow-lg font-bold text-xs flex items-center gap-1.5 shrink-0 transition hover:scale-105 active:scale-95 border border-amber-400/30"
          >
            <Plus className="w-4 h-4" />
            <span className="hidden sm:inline">{t('awards.add')}</span>
          </button>
        )}
      </div>

      {/* Open for entry — the head of the family enters a child here. */}
      {openProgrammes.length > 0 && (
        <div className="space-y-2">
          <p className="text-[11px] font-extrabold uppercase tracking-wider text-amber-600 dark:text-amber-400 px-1">
            {t('awards.openForEntry')}
          </p>
          {openProgrammes.map(p => (
            <div key={p.id}
              className="rounded-2xl border border-amber-300 dark:border-amber-800/60 bg-amber-50/70 dark:bg-amber-950/25 p-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="min-w-0">
                <h3 className="font-extrabold text-sm text-amber-900 dark:text-amber-100 truncate">{p.title}</h3>
                <p className="text-[11px] text-amber-800/80 dark:text-amber-200/70 line-clamp-2">{p.description}</p>
                {p.submission_closes_at && (
                  <p className="text-[11px] font-bold text-amber-700 dark:text-amber-300 mt-1">
                    {t('events.closesOn', {
                      date: new Date(p.submission_closes_at).toLocaleDateString(undefined, {
                        month: 'short', day: 'numeric', year: 'numeric', hour: '2-digit', minute: '2-digit',
                      }),
                    })}
                  </p>
                )}
              </div>
              {isHouseholdHead ? (
                <button
                  onClick={() => setEntering({ event: p })}
                  className="shrink-0 px-4 py-2.5 rounded-2xl bg-amber-600 hover:bg-amber-700 text-white text-xs font-bold flex items-center justify-center gap-1.5 transition"
                >
                  <Trophy className="w-4 h-4" /> {t('awards.enterNow')}
                </button>
              ) : (
                <p className="shrink-0 text-[11px] font-semibold text-amber-700/80 dark:text-amber-300/70 max-w-[13rem]">
                  {t('awards.headOnly')}
                </p>
              )}
              </div>

              {/* What this family has already entered. Only they and the
                  committee can see it — every other household's entries are
                  private, and so are theirs. */}
              {entriesFor(p.id).length > 0 && (
                <div className="mt-3 pt-3 border-t border-amber-200 dark:border-amber-800/50 space-y-2">
                  <p className="text-[10px] font-extrabold uppercase tracking-wider text-amber-700/80 dark:text-amber-300/70">
                    {t('awards.yourEntries')}
                  </p>
                  {entriesFor(p.id).map(entry => (
                    <div key={entry.id} className="flex flex-wrap items-center gap-2 bg-white/70 dark:bg-slate-900/40 rounded-xl px-3 py-2">
                      <span className="min-w-0 flex-1">
                        <span className="block text-xs font-bold text-amber-900 dark:text-amber-100 truncate">
                          {childName(entry)}
                        </span>
                        <span className="block text-[11px] text-amber-800/70 dark:text-amber-200/60">
                          {[entry.standard, entry.board, entry.percentage != null ? `${entry.percentage}%` : entry.grade]
                            .filter(Boolean).join(' · ')}
                        </span>
                      </span>

                      <span className="shrink-0 px-2 py-0.5 rounded-full text-[10px] font-extrabold border bg-amber-500/15 text-amber-700 dark:text-amber-300 border-amber-500/30">
                        {t(`awardEntry.status${entry.status.charAt(0).toUpperCase()}${entry.status.slice(1)}`, { defaultValue: entry.status })}
                      </span>

                      {/* Once the committee has ruled, the entry is theirs.
                          A family editing a shortlisted result after judging
                          would change what was judged. */}
                      {isHouseholdHead && entry.status === 'submitted' && (
                        <span className="shrink-0 flex gap-1">
                          <button
                            onClick={() => setEntering({ event: p, existing: entry })}
                            className="px-2.5 py-1 rounded-lg text-[11px] font-bold bg-amber-600/10 text-amber-700 dark:text-amber-300 hover:bg-amber-600/20 transition"
                          >
                            {t('common.edit')}
                          </button>
                          <button
                            onClick={() => withdraw(entry)}
                            className="px-2.5 py-1 rounded-lg text-[11px] font-bold text-slate-500 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/30 transition"
                          >
                            {t('awards.withdraw')}
                          </button>
                        </span>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {/* Filters */}
      <div className="flex flex-col sm:flex-row gap-3">
        {/* Category Chips */}
        <div className="flex items-center gap-2 overflow-x-auto no-scrollbar flex-1">
          {categories.map(cat => (
            <button
              key={cat.id}
              onClick={() => setSelectedCategory(cat.id)}
              className={`px-3 py-2 rounded-xl text-xs font-semibold whitespace-nowrap transition flex items-center gap-1.5 border ${
                selectedCategory === cat.id
                  ? 'bg-amber-600 text-white border-amber-600 shadow-md shadow-amber-600/20'
                  : 'bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-700'
              }`}
            >
              <cat.icon className="w-3.5 h-3.5" />
              {cat.label}
            </button>
          ))}
        </div>

        {/* Member Filter */}
        <select
          value={selectedMember}
          onChange={e => setSelectedMember(e.target.value)}
          className="px-3 py-2 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-amber-500 min-w-[160px]"
        >
          <option value="all">{t('awards.allMembers')}</option>
          {familyMembers.map(m => (
            <option key={m.id} value={m.id}>{m.full_name}</option>
          ))}
        </select>
      </div>

      {/* Awards Timeline */}
      <div className="space-y-4">
        {filteredAwards.map((award, index) => (
          <div
            key={award.id}
            className="bg-white dark:bg-slate-800 rounded-3xl p-5 border border-slate-200 dark:border-slate-700/80 shadow-sm hover:shadow-md transition relative overflow-hidden"
          >
            {/* Gold Accent */}
            <div className="absolute top-0 left-0 w-1.5 h-full bg-gradient-to-b from-amber-500 to-orange-500 rounded-l-3xl" />

            <div className="pl-3">
              <div className="flex items-start justify-between">
                <div className="space-y-2">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold border flex items-center gap-1 ${getCategoryColor(award.category)}`}>
                      {getCategoryIcon(award.category)} {award.category}
                    </span>
                    <span className="text-[11px] text-slate-400 font-medium flex items-center gap-1">
                      <Calendar className="w-3 h-3" />
                      {award.award_date ? new Date(award.award_date).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' }) : '—'}
                    </span>
                  </div>

                  <h3 className="font-extrabold text-slate-900 dark:text-white text-base">
                    {award.award_title}
                  </h3>

                  <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                    {award.description}
                  </p>

                  <div className="flex items-center gap-4 text-xs text-slate-500 dark:text-slate-400 pt-1">
                    <span>
                      <strong className="text-slate-700 dark:text-slate-200">{t('awards.recipient')}</strong>
                      {getMemberName(award.family_member_id)}
                    </span>
                    <span>
                      <strong className="text-slate-700 dark:text-slate-200">{t('awards.awardedBy')}</strong>
                      {award.awarded_by}
                    </span>
                  </div>
                </div>

                <div className="shrink-0 p-2.5 rounded-2xl bg-gradient-to-br from-amber-100 to-amber-200 dark:from-amber-900/30 dark:to-amber-800/20">
                  <Trophy className="w-6 h-6 text-amber-600 dark:text-amber-400" />
                </div>
              </div>
            </div>
          </div>
        ))}

        {filteredAwards.length === 0 && (
          <div className="text-center py-12 bg-white dark:bg-slate-800 rounded-3xl border border-slate-200 dark:border-slate-700">
            <Trophy className="w-10 h-10 mx-auto text-slate-400 mb-2" />
            <p className="text-sm font-semibold text-slate-600 dark:text-slate-300">{t('awards.empty')}</p>
          </div>
        )}
      </div>

      {/* Add Award Modal */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-800 rounded-3xl shadow-2xl border border-slate-200 dark:border-slate-700 w-full max-w-lg overflow-hidden animate-in fade-in zoom-in-95 duration-200">
            <div className="flex items-center justify-between p-5 border-b border-slate-100 dark:border-slate-700">
              <h3 className="font-extrabold text-slate-900 dark:text-white text-lg flex items-center gap-2">
                <Trophy className="w-5 h-5 text-amber-500" /> Add Community Award
              </h3>
              <button
                onClick={() => { setShowAddModal(false); setErrors({}); }}
                className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 p-1.5 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-700"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleAddSubmit} className="p-5 space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                  Family Member *
                </label>
                <select
                  value={memberId}
                  onChange={e => setMemberId(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm focus:outline-none focus:ring-2 focus:ring-amber-500"
                >
                  {familyMembers.map(m => (
                    <option key={m.id} value={m.id}>{m.full_name} ({m.relation})</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                  Award Title *
                </label>
                <input
                  type="text"
                  placeholder={t('awards.titlePlaceholder')}
                  value={awardTitle}
                  onChange={e => { setAwardTitle(e.target.value); setErrors(prev => ({ ...prev, award_title: null })); }}
                  className={`w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-900 border text-sm focus:outline-none focus:ring-2 focus:ring-amber-500 ${
                    errors.award_title ? 'border-rose-500' : 'border-slate-200 dark:border-slate-700'
                  }`}
                />
                {errors.award_title && <p className="text-xs text-rose-500 mt-1 flex items-center gap-1"><AlertCircle className="w-3 h-3" /> {errors.award_title}</p>}
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">Category *</label>
                  <select
                    value={category}
                    onChange={e => setCategory(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm focus:outline-none focus:ring-2 focus:ring-amber-500"
                  >
                    <option value="Academic">{optionLabel('awardCategory', 'Academic')}</option>
                    <option value="Sports">{optionLabel('awardCategory', 'Sports')}</option>
                    <option value="Cultural">{optionLabel('awardCategory', 'Cultural')}</option>
                    <option value="Service">{optionLabel('awardCategory', 'Service')}</option>
                    <option value="Professional">{optionLabel('awardCategory', 'Professional')}</option>
                    <option value="Other">{optionLabel('awardCategory', 'Other')}</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">{t('awards.awardDate')}</label>
                  <input
                    type="date"
                    value={awardDate}
                    onChange={e => setAwardDate(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm focus:outline-none focus:ring-2 focus:ring-amber-500"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                  Awarded By *
                </label>
                <input
                  type="text"
                  placeholder={t('awards.byPlaceholder')}
                  value={awardedBy}
                  onChange={e => { setAwardedBy(e.target.value); setErrors(prev => ({ ...prev, awarded_by: null })); }}
                  className={`w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-900 border text-sm focus:outline-none focus:ring-2 focus:ring-amber-500 ${
                    errors.awarded_by ? 'border-rose-500' : 'border-slate-200 dark:border-slate-700'
                  }`}
                />
                {errors.awarded_by && <p className="text-xs text-rose-500 mt-1 flex items-center gap-1"><AlertCircle className="w-3 h-3" /> {errors.awarded_by}</p>}
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">{t('awards.description')}</label>
                <textarea
                  rows={3}
                  placeholder={t('awards.descPlaceholder')}
                  value={description}
                  onChange={e => setDescription(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm focus:outline-none focus:ring-2 focus:ring-amber-500"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t border-slate-100 dark:border-slate-700">
                <button
                  type="button"
                  onClick={() => { setShowAddModal(false); setErrors({}); }}
                  className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700"
                >
                  {t('common.cancel')}
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl text-xs font-bold bg-amber-600 hover:bg-amber-700 text-white shadow-md shadow-amber-600/20"
                >
                  {t('awards.save')}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
      {entering && (
        <AwardEntryForm
          event={entering.event}
          existing={entering.existing}
          onClose={() => setEntering(null)}
        />
      )}

    </div>
  );
};
