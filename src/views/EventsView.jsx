import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../context/AuthContext';
import { optionLabel } from '../lib/validators';
import { EventAnalyticsModal } from '../components/events/EventAnalyticsModal';
import { AwardEntryForm } from '../components/events/AwardEntryForm';
import { AwardReviewModal } from '../components/events/AwardReviewModal';
import { Calendar, Clock, Users, Award, Trophy, MapPin, CheckCircle, Plus, FileText, Upload, ChevronRight, X, Sparkles, PieChart, Vote, BarChart3, CheckSquare } from 'lucide-react';

export const EventsView = () => {
  const { t } = useTranslation();
  const { events, rsvps, family, familyMembers, currentRole, submitRSVP, createEvent } = useAuth();
  const [selectedEvent, setSelectedEvent] = useState(null);
  const [analyticsEvent, setAnalyticsEvent] = useState(null);
  // Award entries are not RSVPs: they carry a marksheet and a declaration, and
  // live in their own table. They get their own form rather than a branch of
  // the attendance one.
  const [awardEntryEvent, setAwardEntryEvent] = useState(null);
  const [awardReviewEvent, setAwardReviewEvent] = useState(null);
  const [showCreateModal, setShowCreateModal] = useState(false);

  // Structured RSVP Form state
  const [selectedMemberIds, setSelectedMemberIds] = useState([]);
  const [attendingCount, setAttendingCount] = useState(1);
  const [dietaryPreference, setDietaryPreference] = useState('Pure Vegetarian');
  const [comments, setComments] = useState('');

  // Student Awards form state
  const [selectedChildId, setSelectedChildId] = useState('');
  const [examResult, setExamResult] = useState('');
  const [awardCategory, setAwardCategory] = useState('Grade 10 Board');
  const [docFileName, setDocFileName] = useState('');

  // Poll Form State (Voting)
  const [selectedPollOption, setSelectedPollOption] = useState('');

  // Create Event Form state (Admin Builder)
  const [eventTitle, setEventTitle] = useState('');
  const [eventDesc, setEventDesc] = useState('');
  const [eventDate, setEventDate] = useState('');
  // Optional. A dinner closes RSVPs, a poll closes voting, an award closes
  // entries — all the same field, labelled for the kind of event.
  const [closesAt, setClosesAt] = useState('');
  // Award eligibility, entered once when the award is announced so families
  // can see what qualifies before they enter, instead of asking the committee.
  const [minPercentage, setMinPercentage] = useState('');
  const [eligibleStandards, setEligibleStandards] = useState('');
  const [eligibleBoards, setEligibleBoards] = useState('');
  const [examYear, setExamYear] = useState('');
  const [maxPerFamily, setMaxPerFamily] = useState('');
  const [awardsCount, setAwardsCount] = useState('');
  const [extraRules, setExtraRules] = useState('');
  const [eventLocation, setEventLocation] = useState('');
  const [formType, setFormType] = useState('attendance_checklist');
  const [requireAgeBreakdown, setRequireAgeBreakdown] = useState(true);
  const [requireGender, setRequireGender] = useState(true);
  const [requireDietary, setRequireDietary] = useState(true);
  const [pollQuestion, setPollQuestion] = useState('');
  const [pollOptionsText, setPollOptionsText] = useState('Option A: Venue 1\nOption B: Venue 2\nOption C: Venue 3');

  const canManageEvents = ['super_admin', 'admin'].includes(currentRole);

  const openRSVPModal = (evt) => {
    if (evt.form_type === 'student_awards') {
      setAwardEntryEvent(evt);
      return;
    }
    setSelectedEvent(evt);
    const existing = rsvps.find(r => r.event_id === evt.id && r.family_id === family?.id);
    if (existing) {
      setSelectedMemberIds(existing.attendee_member_ids || []);
      setAttendingCount(existing.attending_count || 1);
      if (existing.response_data?.dietary_preference) setDietaryPreference(existing.response_data.dietary_preference);
      if (existing.response_data?.comments) setComments(existing.response_data.comments);
      if (existing.response_data?.selected_child_id) setSelectedChildId(existing.response_data.selected_child_id);
      if (existing.response_data?.exam_result) setExamResult(existing.response_data.exam_result);
      if (existing.response_data?.selected_poll_option) setSelectedPollOption(existing.response_data.selected_poll_option);
    } else {
      setSelectedMemberIds(familyMembers.map(m => m.id));
      setAttendingCount(familyMembers.length || 1);
      setDietaryPreference('Pure Vegetarian');
      setComments('');
      setSelectedChildId(familyMembers[2]?.id || familyMembers[0]?.id || '');
      setExamResult('96.4%');
      setSelectedPollOption(evt.form_config?.poll_options?.[0] || '');
    }
  };

  const toggleMemberSelection = (memId) => {
    let updated;
    if (selectedMemberIds.includes(memId)) {
      updated = selectedMemberIds.filter(id => id !== memId);
    } else {
      updated = [...selectedMemberIds, memId];
    }
    setSelectedMemberIds(updated);
    setAttendingCount(updated.length);
  };

  const handleRSVPSubmit = (e) => {
    e.preventDefault();
    if (!selectedEvent) return;

    if (selectedEvent.form_type === 'opinion_poll_feedback') {
      submitRSVP({
        event_id: selectedEvent.id,
        attending_count: 1,
        attendee_member_ids: [familyMembers[0]?.id],
        response_data: {
          selected_poll_option: selectedPollOption,
          comments: comments,
        },
      });
    } else if (selectedEvent.form_type === 'student_awards') {
      submitRSVP({
        event_id: selectedEvent.id,
        attending_count: 1,
        attendee_member_ids: [selectedChildId],
        response_data: {
          selected_child_id: selectedChildId,
          child_name: familyMembers.find(m => m.id === selectedChildId)?.full_name || '',
          exam_result: examResult,
          award_category: awardCategory,
          doc_file_name: docFileName || 'marksheet_grade10_verified.pdf',
        },
      });
    } else {
      submitRSVP({
        event_id: selectedEvent.id,
        attending_count: attendingCount,
        attendee_member_ids: selectedMemberIds,
        response_data: {
          dietary_preference: dietaryPreference,
          comments: comments,
        },
      });
    }

    setSelectedEvent(null);
  };

  const handleCreateEventSubmit = (e) => {
    e.preventDefault();
    if (!eventTitle || !eventDesc || !eventDate) return;

    const pollOptionsArray = pollOptionsText.split('\n').map(o => o.trim()).filter(Boolean);

    // Split on commas so "10, 12, Graduation" becomes three entries rather
    // than one string nobody can filter on.
    const listOf = (text) => text.split(',').map(v => v.trim()).filter(Boolean);
    const numberOr = (text) => (text.trim() === '' ? null : Number(text));

    createEvent({
      title: eventTitle,
      description: eventDesc,
      event_date: new Date(eventDate).toISOString(),
      // location is NOT NULL in the schema, and a poll has no venue to give.
      location: eventLocation.trim() || t('events.locationUnspecified'),
      form_type: formType,
      // Only sent when actually set. Naming the column at all fails the whole
      // insert on a database where migration 013 has not been applied, so an
      // organiser creating an ordinary event must not depend on it.
      ...(closesAt ? { submission_closes_at: new Date(closesAt).toISOString() } : {}),
      form_config: {
        require_age_breakdown: requireAgeBreakdown,
        require_gender: requireGender,
        require_dietary: requireDietary,
        poll_question: pollQuestion || eventTitle,
        poll_options: pollOptionsArray,
        dietary_options: ['Pure Vegetarian', 'Jain Special', 'Diabetic Special'],
        criteria: formType === 'student_awards' ? {
          min_percentage: numberOr(minPercentage),
          standards: listOf(eligibleStandards),
          boards: listOf(eligibleBoards),
          exam_year: numberOr(examYear),
          max_per_family: numberOr(maxPerFamily),
          awards_count: numberOr(awardsCount),
          extra_rules: extraRules.trim() || null,
        } : null,
      },
    });

    setEventTitle('');
    setEventDesc('');
    setEventDate('');
    setClosesAt('');
    setEventLocation('');
    setMinPercentage('');
    setEligibleStandards('');
    setEligibleBoards('');
    setExamYear('');
    setMaxPerFamily('');
    setAwardsCount('');
    setExtraRules('');
    setShowCreateModal(false);
  };

  return (
    <div className="space-y-5 animate-in fade-in duration-200">
      
      {/* Top Banner */}
      <div className="bg-gradient-to-r from-violet-900 via-indigo-900 to-slate-900 rounded-3xl p-5 text-white shadow-xl flex items-center justify-between">
        <div>
          <span className="bg-violet-500/30 text-violet-200 border border-violet-400/30 text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-md">
            {t('events.badge')}
          </span>
          <h2 className="text-xl sm:text-2xl font-extrabold tracking-tight mt-1">
            {t('events.title')}
          </h2>
          <p className="text-xs sm:text-sm text-violet-200 mt-1">
            {t('events.subtitle')}
          </p>
        </div>

        {canManageEvents && (
          <button
            onClick={() => setShowCreateModal(true)}
            className="bg-violet-600 hover:bg-violet-700 text-white p-3 rounded-2xl shadow-lg font-bold text-xs flex items-center gap-1.5 shrink-0 transition hover:scale-105 active:scale-95 border border-violet-400/30"
          >
            <Plus className="w-4 h-4" />
            <span className="hidden sm:inline">{t('events.create')}</span>
          </button>
        )}
      </div>

      {/* Admin Analytics Overview */}
      {canManageEvents && (
        <div className="bg-white dark:bg-slate-800 rounded-2xl p-4 border border-slate-200 dark:border-slate-700 grid grid-cols-2 sm:grid-cols-3 gap-3">
          <div className="p-3 bg-indigo-50 dark:bg-indigo-950/40 rounded-xl border border-indigo-100 dark:border-indigo-800/40">
            <span className="text-xs font-semibold text-indigo-600 dark:text-indigo-400 flex items-center gap-1">
              <Calendar className="w-3.5 h-3.5" /> {t('events.statEvents')}
            </span>
            <span className="text-xl font-extrabold text-indigo-950 dark:text-indigo-200 mt-0.5 block">{events.length}</span>
          </div>

          <div className="p-3 bg-emerald-50 dark:bg-emerald-950/40 rounded-xl border border-emerald-100 dark:border-emerald-800/40">
            <span className="text-xs font-semibold text-emerald-600 dark:text-emerald-400 flex items-center gap-1">
              <Users className="w-3.5 h-3.5" /> {t('events.statConfirmed')}
            </span>
            <span className="text-xl font-extrabold text-emerald-950 dark:text-emerald-200 mt-0.5 block">
              {events.reduce((acc, e) => acc + (e.total_headcount || 0), 0)} Headcount
            </span>
          </div>

          <div className="col-span-2 sm:col-span-1 p-3 bg-amber-50 dark:bg-amber-950/40 rounded-xl border border-amber-100 dark:border-amber-800/40">
            <span className="text-xs font-semibold text-amber-600 dark:text-amber-400 flex items-center gap-1">
              <PieChart className="w-3.5 h-3.5" /> {t('events.totalResponses')}
            </span>
            <span className="text-xl font-extrabold text-amber-950 dark:text-amber-200 mt-0.5 block">{rsvps.length} Submitted</span>
          </div>
        </div>
      )}

      {/* Events List */}
      <div className="space-y-4">
        {events.map(evt => {
          const userRsvp = rsvps.find(r => r.event_id === evt.id && r.family_id === family?.id);
          const isPoll = evt.form_type === 'opinion_poll_feedback';
          const isAward = evt.form_type === 'student_awards';

          const formattedDate = new Date(evt.event_date).toLocaleDateString(undefined, {
            weekday: 'short', month: 'short', day: 'numeric', year: 'numeric', hour: '2-digit', minute: '2-digit'
          });

          const closesAtDate = evt.submission_closes_at ? new Date(evt.submission_closes_at) : null;
          const hasClosed = Boolean(closesAtDate && closesAtDate.getTime() < Date.now());
          const formattedCloses = closesAtDate
            ? closesAtDate.toLocaleDateString(undefined, {
                month: 'short', day: 'numeric', year: 'numeric', hour: '2-digit', minute: '2-digit',
              })
            : null;

          // Only the rules the organiser actually filled in are shown; a list
          // padded with "any" and "no limit" reads as red tape.
          const criteria = evt.form_config?.criteria || null;
          const criteriaLines = criteria
            ? [
                criteria.min_percentage != null && t('events.criteriaMin', { value: criteria.min_percentage }),
                criteria.standards?.length && t('events.criteriaStandards', { value: criteria.standards.join(', ') }),
                criteria.boards?.length && t('events.criteriaBoards', { value: criteria.boards.join(', ') }),
                criteria.exam_year != null && t('events.criteriaYear', { value: criteria.exam_year }),
                criteria.max_per_family != null && t('events.criteriaMaxFamily', { value: criteria.max_per_family }),
                criteria.awards_count != null && t('events.criteriaAwards', { value: criteria.awards_count }),
                criteria.extra_rules,
              ].filter(Boolean)
            : [];

          return (
            <div
              key={evt.id}
              className="bg-white dark:bg-slate-800 rounded-3xl p-5 border border-slate-200 dark:border-slate-700/80 shadow-sm hover:shadow-md transition"
            >
              <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                <div className="space-y-2">
                  <div className="flex items-center gap-2 flex-wrap">
                    {isPoll ? (
                      <span className="bg-indigo-500/10 text-indigo-600 border border-indigo-500/20 text-xs font-semibold px-2.5 py-0.5 rounded-full flex items-center gap-1">
                        <Vote className="w-3.5 h-3.5" /> Opinion Poll / Voting
                      </span>
                    ) : isAward ? (
                      <span className="bg-amber-500/10 text-amber-600 border border-amber-500/20 text-xs font-semibold px-2.5 py-0.5 rounded-full flex items-center gap-1">
                        <Award className="w-3.5 h-3.5" /> Academic Awards Form
                      </span>
                    ) : (
                      <span className="bg-violet-500/10 text-violet-600 border border-violet-500/20 text-xs font-semibold px-2.5 py-0.5 rounded-full flex items-center gap-1">
                        <Users className="w-3.5 h-3.5" /> Family Attendance Checklist
                      </span>
                    )}

                    {userRsvp && (
                      <span className="bg-emerald-500/10 text-emerald-600 border border-emerald-500/20 text-xs font-bold px-2.5 py-0.5 rounded-full flex items-center gap-1">
                        <CheckCircle className="w-3.5 h-3.5" /> {isPoll ? t('events.voted') : t('events.rsvpSubmitted')}
                      </span>
                    )}
                  </div>

                  <h3 className="font-extrabold text-slate-900 dark:text-white text-lg">{evt.title}</h3>
                  <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300">{evt.description}</p>

                  {criteriaLines.length > 0 && (
                    <div className="rounded-2xl border border-amber-200 dark:border-amber-800/50 bg-amber-50/70 dark:bg-amber-950/25 px-3 py-2 mt-1">
                      <p className="text-[10px] font-extrabold uppercase tracking-wider text-amber-700 dark:text-amber-300 mb-1">
                        {t('events.criteriaCardTitle')}
                      </p>
                      <ul className="space-y-0.5">
                        {criteriaLines.map((line, i) => (
                          <li key={i} className="text-[11px] text-amber-800 dark:text-amber-200/90 leading-snug flex gap-1.5">
                            <span aria-hidden="true">&bull;</span>
                            <span>{line}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}

                  <div className="flex flex-wrap items-center gap-4 text-xs text-slate-500 dark:text-slate-400 pt-1">
                    <span className="flex items-center gap-1">
                      <Calendar className="w-3.5 h-3.5 text-indigo-500" /> {formattedDate}
                    </span>
                    {formattedCloses && (
                      <span
                        className={`flex items-center gap-1 font-semibold ${
                          hasClosed ? 'text-rose-600 dark:text-rose-400' : 'text-amber-600 dark:text-amber-400'
                        }`}
                      >
                        <Clock className="w-3.5 h-3.5" />
                        {hasClosed ? t('events.closed') : t('events.closesOn', { date: formattedCloses })}
                      </span>
                    )}
                    <span className="flex items-center gap-1">
                      <MapPin className="w-3.5 h-3.5 text-rose-500" /> {evt.location}
                    </span>
                  </div>
                </div>

                {/* RSVP / Organizer Actions */}
                <div className="flex flex-col sm:items-end justify-between gap-3 shrink-0 pt-2 sm:pt-0 border-t sm:border-t-0 border-slate-100 dark:border-slate-700">
                  <div className="text-left sm:text-right">
                    <span className="text-[11px] font-medium text-slate-400">{t('events.totalResponses')}</span>
                    <div className="text-sm font-bold text-slate-700 dark:text-slate-200">
                      {evt.total_rsvps || 0} {t('events.families')} {isPoll ? t('events.voted') : `(${evt.total_headcount || 0} ${t('events.attending')})`}
                    </div>
                  </div>

                  <div className="flex flex-wrap sm:flex-col gap-2 w-full sm:w-auto">
                    <button
                      onClick={() => openRSVPModal(evt)}
                      className={`w-full sm:w-auto px-5 py-2.5 rounded-2xl font-bold text-xs flex items-center justify-center gap-1.5 transition shadow-sm ${
                        userRsvp
                          ? 'bg-slate-100 dark:bg-slate-700 text-slate-800 dark:text-slate-100 hover:bg-slate-200'
                          : 'bg-indigo-600 hover:bg-indigo-700 text-white shadow-indigo-600/20'
                      }`}
                    >
                      <span>{userRsvp ? (isPoll ? t('events.changeVote') : t('events.editRsvp')) : (isPoll ? t('events.castVote') : t('events.submitRsvp'))}</span>
                      <ChevronRight className="w-4 h-4" />
                    </button>

                    {canManageEvents && (
                      <button
                        onClick={() => setAnalyticsEvent(evt)}
                        className="w-full sm:w-auto px-3.5 py-2 rounded-2xl font-bold text-xs bg-violet-500/10 hover:bg-violet-500/20 text-violet-600 dark:text-violet-400 border border-violet-500/20 flex items-center justify-center gap-1.5 transition"
                      >
                        <BarChart3 className="w-3.5 h-3.5" /> {t('events.analytics')}
                      </button>
                    )}

                    {canManageEvents && isAward && (
                      <button
                        onClick={() => setAwardReviewEvent(evt)}
                        className="w-full sm:w-auto px-3.5 py-2 rounded-2xl font-bold text-xs bg-amber-500/10 hover:bg-amber-500/20 text-amber-600 dark:text-amber-400 border border-amber-500/20 flex items-center justify-center gap-1.5 transition"
                      >
                        <Trophy className="w-3.5 h-3.5" /> {t('awardReview.open')}
                      </button>
                    )}
                  </div>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* RSVP / VOTING FORM MODAL */}
      {selectedEvent && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-800 rounded-3xl shadow-2xl border border-slate-200 dark:border-slate-700 w-full max-w-lg overflow-hidden animate-in fade-in zoom-in-95 duration-200">
            <div className="flex items-center justify-between p-5 border-b border-slate-100 dark:border-slate-700">
              <div>
                <span className="text-[10px] font-bold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">
                  {selectedEvent.form_type === 'opinion_poll_feedback' ? t('events.pollHeader') : t('events.rsvpHeader')}
                </span>
                <h3 className="font-extrabold text-slate-900 dark:text-white text-lg">{selectedEvent.title}</h3>
              </div>
              <button onClick={() => setSelectedEvent(null)} className="text-slate-400 hover:text-slate-600 p-1.5 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-700">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleRSVPSubmit} className="p-5 space-y-4 max-h-[80vh] overflow-y-auto">
              
              {/* VOTING POLL FORM */}
              {selectedEvent.form_type === 'opinion_poll_feedback' ? (
                <div className="space-y-3">
                  <label className="block text-xs font-extrabold text-slate-800 dark:text-slate-200">
                    {selectedEvent.form_config?.poll_question || 'Cast Your Vote:'}
                  </label>

                  <div className="space-y-2">
                    {(selectedEvent.form_config?.poll_options || []).map((opt, idx) => {
                      const isSelected = selectedPollOption === opt;
                      return (
                        <div
                          key={idx}
                          onClick={() => setSelectedPollOption(opt)}
                          className={`p-3.5 rounded-2xl cursor-pointer transition flex items-center justify-between border ${
                            isSelected
                              ? 'bg-indigo-50 dark:bg-indigo-950/40 border-indigo-500 text-indigo-950 dark:text-indigo-100 font-bold'
                              : 'bg-slate-50 dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
                          }`}
                        >
                          <span className="text-xs">{opt}</span>
                          <div className={`w-5 h-5 rounded-full flex items-center justify-center border ${isSelected ? 'bg-indigo-600 border-indigo-600 text-white' : 'border-slate-300'}`}>
                            {isSelected && <CheckCircle className="w-3.5 h-3.5 fill-current" />}
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">{t('events.feedback')}</label>
                    <input type="text" placeholder={t('events.feedbackPlaceholder')} value={comments} onChange={e => setComments(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500" />
                  </div>
                </div>
              ) : selectedEvent.form_type !== 'student_awards' ? (
                /* DINNER / ATTENDANCE CHECKLIST FORM */
                <>
                  <div>
                    <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-2">{t('events.selectMembers')}</label>
                    <div className="space-y-2">
                      {familyMembers.map(mem => {
                        const isSelected = selectedMemberIds.includes(mem.id);
                        return (
                          <div
                            key={mem.id}
                            onClick={() => toggleMemberSelection(mem.id)}
                            className={`p-3 rounded-2xl cursor-pointer transition flex items-center justify-between border ${
                              isSelected
                                ? 'bg-indigo-50 dark:bg-indigo-950/40 border-indigo-500 text-indigo-950 dark:text-indigo-100'
                                : 'bg-slate-50 dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-600'
                            }`}
                          >
                            <div>
                              <div className="text-xs font-bold">{mem.full_name}</div>
                              <div className="text-[11px] text-slate-500">{mem.relation} ({mem.age} yrs • {mem.gender || '—'})</div>
                            </div>
                            <div className={`w-5 h-5 rounded-lg flex items-center justify-center border ${isSelected ? 'bg-indigo-600 border-indigo-600 text-white' : 'border-slate-300'}`}>
                              {isSelected && <CheckCircle className="w-3.5 h-3.5 fill-current" />}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">{t('events.headcount')}</label>
                      <input type="number" min="1" value={attendingCount} onChange={e => setAttendingCount(parseInt(e.target.value) || 1)}
                        className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 font-bold text-center" />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">{t('events.dietary')}</label>
                      <select value={dietaryPreference} onChange={e => setDietaryPreference(e.target.value)}
                        className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500">
                        <option value="Pure Vegetarian">{optionLabel('diet', 'Pure Vegetarian')}</option>
                        <option value="Jain Special">{optionLabel('diet', 'Jain Special')}</option>
                        <option value="Diabetic Special">{optionLabel('diet', 'Diabetic Special')}</option>
                      </select>
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">{t('events.seating')}</label>
                    <input type="text" placeholder={t('events.seatingPlaceholder')} value={comments} onChange={e => setComments(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500" />
                  </div>
                </>
              ) : (
                /* STUDENT AWARDS FORM */
                <>
                  <div>
                    <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">{t('events.selectStudent')}</label>
                    <select value={selectedChildId} onChange={e => setSelectedChildId(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 font-semibold">
                      {familyMembers.map(m => (
                        <option key={m.id} value={m.id}>{m.full_name} ({m.relation}, {m.age} yrs)</option>
                      ))}
                    </select>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">{t('events.awardCategory')}</label>
                      <select value={awardCategory} onChange={e => setAwardCategory(e.target.value)}
                        className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500">
                        <option value="Grade 10 Board">{optionLabel('award', 'Grade 10 Board')}</option>
                        <option value="Grade 12 Board">{optionLabel('award', 'Grade 12 Board')}</option>
                        <option value="Undergraduate Degree">{optionLabel('award', 'Undergraduate Degree')}</option>
                        <option value="Postgraduate">{optionLabel('award', 'Postgraduate')}</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">{t('events.examResult')}</label>
                      <input type="text" required placeholder={t('events.examPlaceholder')} value={examResult} onChange={e => setExamResult(e.target.value)}
                        className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 font-bold" />
                    </div>
                  </div>
                </>
              )}

              <div className="flex justify-end gap-2 pt-3 border-t border-slate-100 dark:border-slate-700">
                <button type="button" onClick={() => setSelectedEvent(null)} className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-600 hover:bg-slate-100">{t('common.cancel')}</button>
                <button type="submit" className="px-6 py-2.5 rounded-xl text-xs font-bold bg-indigo-600 text-white hover:bg-indigo-700 shadow-md">
                  {selectedEvent.form_type === 'opinion_poll_feedback' ? t('events.castVote') : t('events.confirmSubmit')}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* CREATE EVENT MODAL WITH CUSTOM FORM BUILDER */}
      {showCreateModal && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-800 rounded-3xl shadow-2xl border border-slate-200 dark:border-slate-700 w-full max-w-lg overflow-hidden animate-in fade-in zoom-in-95 duration-200 flex flex-col max-h-[90vh]">
            <div className="flex items-center justify-between p-5 border-b border-slate-100 dark:border-slate-700 shrink-0">
              <h3 className="font-extrabold text-slate-900 dark:text-white text-lg flex items-center gap-2">
                <Calendar className="w-5 h-5 text-violet-500" /> Event & Poll Form Builder
              </h3>
              <button onClick={() => setShowCreateModal(false)} className="text-slate-400 hover:text-slate-600 p-1.5 rounded-xl hover:bg-slate-100">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreateEventSubmit} className="p-5 space-y-4 overflow-y-auto flex-1">
              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">{t('events.titleLabel')} *</label>
                <input type="text" required placeholder={t('events.modalTitlePlaceholder')} value={eventTitle} onChange={e => setEventTitle(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm focus:outline-none focus:ring-2 focus:ring-violet-500" />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                    {t('events.whenLabel')} *
                  </label>
                  <input
                    type="datetime-local"
                    required
                    value={eventDate}
                    onChange={e => setEventDate(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm focus:outline-none focus:ring-2 focus:ring-violet-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                    {formType === 'opinion_poll_feedback'
                      ? t('events.closesPoll')
                      : formType === 'student_awards'
                        ? t('events.closesAward')
                        : t('events.closesRsvp')}
                  </label>
                  <input
                    type="datetime-local"
                    value={closesAt}
                    onChange={e => setClosesAt(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm focus:outline-none focus:ring-2 focus:ring-violet-500"
                  />
                  <p className="text-[10px] text-slate-400 mt-1">{t('events.closesHint')}</p>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">{t('events.formType')} *</label>
                  <select value={formType} onChange={e => setFormType(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm focus:outline-none focus:ring-2 focus:ring-violet-500">
                    <option value="attendance_checklist">{t('events.typeDinner')}</option>
                    <option value="opinion_poll_feedback">{t('events.typePoll')}</option>
                    <option value="student_awards">{t('events.typeAwards')}</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">{t('events.location')}</label>
                  <input type="text" placeholder={t('events.locationPlaceholder')} value={eventLocation} onChange={e => setEventLocation(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm focus:outline-none focus:ring-2 focus:ring-violet-500" />
                </div>
              </div>

              {/* AWARD ELIGIBILITY — what qualifies someone to win */}
              {formType === 'student_awards' && (
                <div className="space-y-3 p-4 bg-amber-50/60 dark:bg-amber-950/25 rounded-2xl border border-amber-200 dark:border-amber-800/50">
                  <h4 className="font-extrabold text-xs text-amber-700 dark:text-amber-300 uppercase tracking-wider flex items-center gap-1.5">
                    <Award className="w-4 h-4" /> {t('events.criteriaHeading')}
                  </h4>
                  <p className="text-[11px] text-amber-700/80 dark:text-amber-300/70 leading-relaxed">
                    {t('events.criteriaIntro')}
                  </p>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-300 mb-1">{t('events.minPercentage')}</label>
                      <input
                        type="number" min="0" max="100" step="0.01" placeholder="75"
                        value={minPercentage} onChange={e => setMinPercentage(e.target.value)}
                        className="w-full px-3 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm focus:outline-none focus:ring-2 focus:ring-amber-500"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-300 mb-1">{t('events.examYearLabel')}</label>
                      <input
                        type="number" min="1950" max="2200" placeholder="2026"
                        value={examYear} onChange={e => setExamYear(e.target.value)}
                        className="w-full px-3 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm focus:outline-none focus:ring-2 focus:ring-amber-500"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-300 mb-1">{t('events.eligibleStandards')}</label>
                    <input
                      type="text" placeholder={t('events.standardsPlaceholder')}
                      value={eligibleStandards} onChange={e => setEligibleStandards(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm focus:outline-none focus:ring-2 focus:ring-amber-500"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-300 mb-1">{t('events.eligibleBoards')}</label>
                    <input
                      type="text" placeholder={t('events.boardsPlaceholder')}
                      value={eligibleBoards} onChange={e => setEligibleBoards(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm focus:outline-none focus:ring-2 focus:ring-amber-500"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-300 mb-1">{t('events.maxPerFamily')}</label>
                      <input
                        type="number" min="1" placeholder="2"
                        value={maxPerFamily} onChange={e => setMaxPerFamily(e.target.value)}
                        className="w-full px-3 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm focus:outline-none focus:ring-2 focus:ring-amber-500"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-300 mb-1">{t('events.awardsCount')}</label>
                      <input
                        type="number" min="1" placeholder="5"
                        value={awardsCount} onChange={e => setAwardsCount(e.target.value)}
                        className="w-full px-3 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm focus:outline-none focus:ring-2 focus:ring-amber-500"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-300 mb-1">{t('events.extraRules')}</label>
                    <textarea
                      rows={2} placeholder={t('events.extraRulesPlaceholder')}
                      value={extraRules} onChange={e => setExtraRules(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm focus:outline-none focus:ring-2 focus:ring-amber-500"
                    />
                  </div>
                </div>
              )}

              {/* POLL CREATOR OPTIONS */}
              {formType === 'opinion_poll_feedback' ? (
                <div className="space-y-3 p-4 bg-indigo-50/50 dark:bg-indigo-950/30 rounded-2xl border border-indigo-100 dark:border-indigo-800">
                  <h4 className="font-extrabold text-xs text-indigo-700 dark:text-indigo-300 uppercase tracking-wider flex items-center gap-1.5">
                    <Vote className="w-4 h-4" /> {t('events.pollConfig')}
                  </h4>
                  <div>
                    <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">{t('events.pollQuestion')}</label>
                    <input type="text" placeholder={t('events.pollQuestionPlaceholder')} value={pollQuestion} onChange={e => setPollQuestion(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500" />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">{t('events.pollOptions')}</label>
                    <textarea rows={3} value={pollOptionsText} onChange={e => setPollOptionsText(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 font-mono" />
                  </div>
                </div>
              ) : (
                /* EVENT LOGISTICS TOGGLES */
                <div className="space-y-2 p-4 bg-slate-50 dark:bg-slate-900/50 rounded-2xl border border-slate-200 dark:border-slate-700">
                  <h4 className="font-extrabold text-xs text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-2">{t('events.configureData')}</h4>
                  <label className="flex items-center gap-2 text-xs font-semibold text-slate-700 dark:text-slate-300 cursor-pointer">
                    <input type="checkbox" checked={requireAgeBreakdown} onChange={e => setRequireAgeBreakdown(e.target.checked)} className="rounded text-violet-600 focus:ring-violet-500" />
                    {t('events.collectAge')}
                  </label>
                  <label className="flex items-center gap-2 text-xs font-semibold text-slate-700 dark:text-slate-300 cursor-pointer">
                    <input type="checkbox" checked={requireGender} onChange={e => setRequireGender(e.target.checked)} className="rounded text-violet-600 focus:ring-violet-500" />
                    {t('events.collectGender')}
                  </label>
                  <label className="flex items-center gap-2 text-xs font-semibold text-slate-700 dark:text-slate-300 cursor-pointer">
                    <input type="checkbox" checked={requireDietary} onChange={e => setRequireDietary(e.target.checked)} className="rounded text-violet-600 focus:ring-violet-500" />
                    {t('events.collectDietary')}
                  </label>
                </div>
              )}

              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">{t('events.descriptionLabel')} *</label>
                <textarea required rows={3} placeholder={t('events.detailsPlaceholder')} value={eventDesc} onChange={e => setEventDesc(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm focus:outline-none focus:ring-2 focus:ring-violet-500" />
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t border-slate-100 dark:border-slate-700">
                <button type="button" onClick={() => setShowCreateModal(false)} className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-600 hover:bg-slate-100">{t('common.cancel')}</button>
                <button type="submit" className="px-5 py-2 rounded-xl text-xs font-bold bg-violet-600 text-white hover:bg-violet-700 shadow-md">
                  {t('events.publish')}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ORGANIZER DEMOGRAPHIC ANALYTICS MODAL */}
      <EventAnalyticsModal
        event={analyticsEvent}
        onClose={() => setAnalyticsEvent(null)}
      />

      {awardEntryEvent && (
        <AwardEntryForm
          event={awardEntryEvent}
          onClose={() => setAwardEntryEvent(null)}
        />
      )}

      {awardReviewEvent && (
        <AwardReviewModal
          event={awardReviewEvent}
          onClose={() => setAwardReviewEvent(null)}
        />
      )}

    </div>
  );
};
