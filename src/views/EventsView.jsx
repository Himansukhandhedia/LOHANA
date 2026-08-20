import React, { useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../context/AuthContext';
import { takeNavIntent } from '../lib/navIntent';
import { QuestionField } from '../components/events/QuestionField';
import { activeMembers } from '../lib/memberStatus';
import { familyQuestions, memberQuestions, familyAnswer, memberAnswer } from '../lib/eventForm';
import {
  eventsNeedingResponse, upcomingEvents, pastEvents, rsvpFor, hasClosed, isOpenForResponse, daysAway,
} from '../lib/eventVisibility';
import {
  Calendar, Clock, Users, MapPin, CheckCircle, ChevronRight, X, Vote, Bell, History, Lock,
} from 'lucide-react';

/**
 * Events, as a member meets them.
 *
 * Read and respond only. Creating an event, editing it, closing entries and
 * reading the demographics are all administrative acts and live in
 * Administration → Events & Polls — this screen no longer shows a "+" that
 * eleven families in twelve are not allowed to press.
 *
 * The order answers the only question a member has: three groups, with
 * anything still waiting on this household first.
 */
export const EventsView = () => {
  const { t, i18n } = useTranslation();
  const { events, rsvps, family, familyMembers, submitRSVP } = useAuth();

  const [selectedEvent, setSelectedEvent] = useState(null);
  const [showPast, setShowPast] = useState(false);

  // RSVP form state
  const [selectedMemberIds, setSelectedMemberIds] = useState([]);
  const [attendingCount, setAttendingCount] = useState(1);
  const [comments, setComments] = useState('');
  const [selectedPollOption, setSelectedPollOption] = useState('');
  // Whatever this event asks. `answers` is keyed by question id; per-person
  // answers are nested one level deeper, under the member id.
  const [answers, setAnswers] = useState({});
  const [memberAnswers, setMemberAnswers] = useState({});

  const waiting = useMemo(
    () => eventsNeedingResponse(events, rsvps, family?.id),
    [events, rsvps, family?.id]
  );

  // Upcoming minus the ones already listed above, so nothing appears twice.
  const upcoming = useMemo(() => {
    const waitingIds = new Set(waiting.map(e => e.id));
    return upcomingEvents(events).filter(e => !waitingIds.has(e.id));
  }, [events, waiting]);

  const past = useMemo(() => pastEvents(events), [events]);

  // Who this household can bring. A member who has moved away or died is
  // not offered — but their name stays on the sheet for any event they
  // actually attended, which is what the report reads.
  const attending = useMemo(() => activeMembers(familyMembers), [familyMembers]);

  const openRSVPModal = (evt) => {
    setSelectedEvent(evt);
    const existing = rsvpFor(evt, rsvps, family?.id);

    if (!existing) {
      setSelectedMemberIds(attending.map(m => m.id));
      setAttendingCount(attending.length || 1);
      setComments('');
      setSelectedPollOption(evt.form_config?.poll_options?.[0] || '');
      setAnswers({});
      setMemberAnswers({});
      return;
    }

    setSelectedMemberIds(existing.attendee_member_ids || []);
    setAttendingCount(existing.attending_count || 1);
    setComments(existing.response_data?.comments || '');
    setSelectedPollOption(existing.response_data?.selected_poll_option || evt.form_config?.poll_options?.[0] || '');

    // Read back through the same helpers the report uses, so a household that
    // replied before the builder existed reopens its own answer rather than a
    // blank form that would overwrite it.
    const restored = {};
    for (const question of familyQuestions(evt)) {
      const v = familyAnswer(existing, question);
      if (v !== undefined) restored[question.id] = v;
    }
    setAnswers(restored);

    const perMember = {};
    for (const id of existing.attendee_member_ids || []) {
      for (const question of memberQuestions(evt)) {
        const v = memberAnswer(existing, question, id);
        if (v !== undefined) perMember[id] = { ...(perMember[id] || {}), [question.id]: v };
      }
    }
    setMemberAnswers(perMember);
  };

  // Arriving from the home page's "waiting for you" list: open that event's
  // form directly rather than dropping the member here to find it again.
  useEffect(() => {
    if (!events?.length) return;
    const intent = takeNavIntent('events');
    if (!intent?.id) return;
    const evt = events.find(e => e.id === intent.id);
    if (evt && isOpenForResponse(evt)) openRSVPModal(evt);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [events]);

  const toggleMemberSelection = (memId) => {
    const updated = selectedMemberIds.includes(memId)
      ? selectedMemberIds.filter(id => id !== memId)
      : [...selectedMemberIds, memId];
    setSelectedMemberIds(updated);
    setAttendingCount(updated.length);
  };

  const handleRSVPSubmit = async (e) => {
    e.preventDefault();
    if (!selectedEvent) return;

    const isPoll = selectedEvent.form_type === 'opinion_poll_feedback';

    const saved = await submitRSVP(
      isPoll
        ? {
            event_id: selectedEvent.id,
            attending_count: 1,
            attendee_member_ids: [familyMembers[0]?.id].filter(Boolean),
            response_data: { selected_poll_option: selectedPollOption, comments },
          }
        : {
            event_id: selectedEvent.id,
            attending_count: attendingCount,
            attendee_member_ids: selectedMemberIds,
            response_data: {
              answers,
              // Only the people actually coming. Leaving an answer behind for
              // somebody who was unticked would put them in the kitchen's
              // count without ever appearing on the attendee sheet.
              memberAnswers: Object.fromEntries(
                Object.entries(memberAnswers).filter(([id]) => selectedMemberIds.includes(id))
              ),
              comments,
            },
          }
    );

    // A failed write reports itself through a toast; closing the form here
    // would dismiss that toast and leave the member thinking it worked.
    if (saved) setSelectedEvent(null);
  };

  const dateLabel = (iso) => new Date(iso).toLocaleDateString(i18n.language, {
    weekday: 'short', month: 'short', day: 'numeric', year: 'numeric', hour: '2-digit', minute: '2-digit',
  });

  const whenChip = (evt) => {
    const days = daysAway(evt);
    if (days === 0) return t('home.action.today');
    if (days === 1) return t('home.action.tomorrow');
    if (days > 1 && days <= 14) return t('home.action.inDays', { count: days });
    return null;
  };

  const EventCard = ({ evt, urgent = false }) => {
    const isPoll = evt.form_type === 'opinion_poll_feedback';
    const answered = Boolean(rsvpFor(evt, rsvps, family?.id));
    const closed = hasClosed(evt);
    const soon = whenChip(evt);

    // Only the rules the organiser filled in are shown; a list padded with
    // "any" and "no limit" reads as red tape.
    const criteria = evt.form_config?.criteria || null;
    const criteriaLines = criteria
      ? [
          criteria.min_percentage != null && t('events.criteriaMin', { value: criteria.min_percentage }),
          criteria.standards?.length && t('events.criteriaStandards', { value: criteria.standards.join(', ') }),
          criteria.boards?.length && t('events.criteriaBoards', { value: criteria.boards.join(', ') }),
          criteria.extra_rules,
        ].filter(Boolean)
      : [];

    return (
      <article
        className={`bg-white dark:bg-slate-800 rounded-3xl p-5 border shadow-sm hover:shadow-md transition ${
          urgent
            ? 'border-amber-300 dark:border-amber-700/60 ring-1 ring-amber-400/30'
            : 'border-slate-200 dark:border-slate-700/80'
        }`}
      >
        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
          <div className="space-y-2 min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <span className={`text-xs font-semibold px-2.5 py-0.5 rounded-full border flex items-center gap-1 ${
                isPoll
                  ? 'bg-indigo-500/10 text-indigo-600 border-indigo-500/20'
                  : 'bg-violet-500/10 text-violet-600 border-violet-500/20'
              }`}>
                {isPoll ? <><Vote className="w-3.5 h-3.5" /> {t('events.typePoll')}</> : <><Users className="w-3.5 h-3.5" /> {t('events.typeDinner')}</>}
              </span>

              {answered && (
                <span className="bg-emerald-500/10 text-emerald-600 border border-emerald-500/20 text-xs font-bold px-2.5 py-0.5 rounded-full flex items-center gap-1">
                  <CheckCircle className="w-3.5 h-3.5" /> {isPoll ? t('events.voted') : t('events.rsvpSubmitted')}
                </span>
              )}

              {soon && !closed && (
                <span className="bg-amber-500/15 text-amber-700 dark:text-amber-300 border border-amber-500/30 text-xs font-bold px-2.5 py-0.5 rounded-full">
                  {soon}
                </span>
              )}

              {closed && (
                <span className="bg-slate-500/10 text-slate-500 border border-slate-500/20 text-xs font-bold px-2.5 py-0.5 rounded-full flex items-center gap-1">
                  <Lock className="w-3.5 h-3.5" /> {t('events.closed')}
                </span>
              )}
            </div>

            <h3 className="font-extrabold text-slate-900 dark:text-white text-lg">{evt.title}</h3>
            <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 whitespace-pre-line">{evt.description}</p>

            {criteriaLines.length > 0 && (
              <div className="rounded-2xl border border-amber-200 dark:border-amber-800/50 bg-amber-50/70 dark:bg-amber-950/25 px-3 py-2 mt-1">
                <p className="text-[10px] font-extrabold uppercase tracking-wider text-amber-700 dark:text-amber-300 mb-1">
                  {t('events.criteriaCardTitle')}
                </p>
                <ul className="space-y-0.5">
                  {criteriaLines.map((line, i) => (
                    <li key={i} className="text-[11px] text-amber-800 dark:text-amber-200/90 leading-snug flex gap-1.5">
                      <span aria-hidden="true">&bull;</span><span>{line}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            <div className="flex flex-wrap items-center gap-4 text-xs text-slate-500 dark:text-slate-400 pt-1">
              <span className="flex items-center gap-1">
                <Calendar className="w-3.5 h-3.5 text-indigo-500" /> {dateLabel(evt.event_date)}
              </span>
              {evt.submission_closes_at && !closed && (
                <span className="flex items-center gap-1 font-semibold text-amber-600 dark:text-amber-400">
                  <Clock className="w-3.5 h-3.5" /> {t('events.closesOn', { date: dateLabel(evt.submission_closes_at) })}
                </span>
              )}
              <span className="flex items-center gap-1">
                <MapPin className="w-3.5 h-3.5 text-rose-500" /> {evt.location}
              </span>
            </div>
          </div>

          <div className="flex flex-col sm:items-end justify-between gap-3 shrink-0 pt-2 sm:pt-0 border-t sm:border-t-0 border-slate-100 dark:border-slate-700">
            <div className="text-left sm:text-right">
              <span className="text-[11px] font-medium text-slate-400">{t('events.totalResponses')}</span>
              <div className="text-sm font-bold text-slate-700 dark:text-slate-200">
                {evt.total_rsvps || 0} {t('events.families')}
                {!isPoll && ` (${evt.total_headcount || 0} ${t('events.attending')})`}
              </div>
            </div>

            <button
              onClick={() => openRSVPModal(evt)}
              disabled={closed && !answered}
              className={`w-full sm:w-auto px-5 py-2.5 rounded-2xl font-bold text-xs flex items-center justify-center gap-1.5 transition shadow-sm disabled:opacity-50 disabled:cursor-not-allowed ${
                answered
                  ? 'bg-slate-100 dark:bg-slate-700 text-slate-800 dark:text-slate-100 hover:bg-slate-200'
                  : 'bg-indigo-600 hover:bg-indigo-700 text-white shadow-indigo-600/20'
              }`}
            >
              <span>
                {closed && !answered
                  ? t('events.closed')
                  : answered
                    ? (isPoll ? t('events.changeVote') : t('events.editRsvp'))
                    : (isPoll ? t('events.castVote') : t('events.submitRsvp'))}
              </span>
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </article>
    );
  };

  const SectionHeading = ({ icon: Icon, title, count, tone = 'text-indigo-500' }) => (
    <div className="flex items-baseline gap-2 mb-3 px-1">
      <h2 className="text-sm font-extrabold text-slate-900 dark:text-white flex items-center gap-2">
        <Icon className={`w-4 h-4 ${tone}`} /> {title}
      </h2>
      <span className="text-[11px] font-bold text-slate-400">{count}</span>
    </div>
  );

  const selectedIsPoll = selectedEvent?.form_type === 'opinion_poll_feedback';
  const askedOfFamily = selectedEvent ? familyQuestions(selectedEvent) : [];
  const askedOfEach = selectedEvent ? memberQuestions(selectedEvent) : [];

  const setAnswer = (id, value) => setAnswers(prev => ({ ...prev, [id]: value }));
  const setMemberAnswer = (memberId, id, value) =>
    setMemberAnswers(prev => ({ ...prev, [memberId]: { ...(prev[memberId] || {}), [id]: value } }));

  /** Every required question, asked of everyone it is asked of, answered. */
  const isBlank = (v) => v === undefined || v === null || v === '' || (Array.isArray(v) && v.length === 0);
  const missingRequired = selectedEvent && !selectedIsPoll && (
    askedOfFamily.some(q => q.required && isBlank(answers[q.id]))
    || askedOfEach.some(q => q.required && selectedMemberIds.some(id => isBlank(memberAnswers[id]?.[q.id])))
  );

  return (
    <div className="space-y-6 animate-in fade-in duration-200">

      <header className="bg-gradient-to-r from-violet-900 via-indigo-900 to-slate-950 rounded-3xl p-5 text-white shadow-xl">
        <span className="bg-violet-500/30 text-violet-200 border border-violet-400/30 text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-md">
          {t('events.badge')}
        </span>
        <h1 className="text-xl sm:text-2xl font-extrabold tracking-tight mt-1">{t('events.title')}</h1>
        <p className="text-xs sm:text-sm text-violet-200 mt-1">{t('events.subtitle')}</p>
      </header>

      {waiting.length > 0 && (
        <section>
          <SectionHeading icon={Bell} tone="text-amber-500" title={t('events.waitingHeading')} count={waiting.length} />
          <div className="space-y-4">
            {waiting.map(evt => <EventCard key={evt.id} evt={evt} urgent />)}
          </div>
        </section>
      )}

      <section>
        <SectionHeading icon={Calendar} title={t('events.upcomingHeading')} count={upcoming.length} />
        <div className="space-y-4">
          {upcoming.map(evt => <EventCard key={evt.id} evt={evt} />)}

          {upcoming.length === 0 && waiting.length === 0 && (
            <div className="text-center py-12 bg-white dark:bg-slate-800 rounded-3xl border border-slate-200 dark:border-slate-700 p-6">
              <Calendar className="w-10 h-10 mx-auto text-slate-400 mb-2" />
              <p className="text-sm font-semibold text-slate-600 dark:text-slate-300">{t('events.noneUpcoming')}</p>
            </div>
          )}
        </div>
      </section>

      {past.length > 0 && (
        <section>
          <button
            type="button"
            onClick={() => setShowPast(v => !v)}
            aria-expanded={showPast}
            className="w-full flex items-center justify-between gap-2 px-1 mb-3 text-sm font-extrabold text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-100 transition"
          >
            <span className="flex items-center gap-2">
              <History className="w-4 h-4" /> {t('events.pastHeading')}
            </span>
            <span className="text-[11px] font-bold">{past.length}</span>
          </button>

          {showPast && (
            <div className="space-y-4">
              {past.map(evt => <EventCard key={evt.id} evt={evt} />)}
            </div>
          )}
        </section>
      )}

      {/* ------------------------------------- RSVP / vote ---- */}
      {selectedEvent && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-800 rounded-3xl shadow-2xl border border-slate-200 dark:border-slate-700 w-full max-w-lg overflow-hidden animate-in fade-in zoom-in-95 duration-200">
            <div className="flex items-center justify-between p-5 border-b border-slate-100 dark:border-slate-700">
              <div className="min-w-0">
                <span className="text-[10px] font-bold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">
                  {selectedIsPoll ? t('events.pollHeader') : t('events.rsvpHeader')}
                </span>
                <h2 className="font-extrabold text-slate-900 dark:text-white text-lg truncate">{selectedEvent.title}</h2>
              </div>
              <button onClick={() => setSelectedEvent(null)} className="text-slate-400 hover:text-slate-600 p-1.5 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-700">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleRSVPSubmit} className="p-5 space-y-4 max-h-[80vh] overflow-y-auto">
              {selectedIsPoll ? (
                <div className="space-y-3">
                  <label className="block text-xs font-extrabold text-slate-800 dark:text-slate-200">
                    {selectedEvent.form_config?.poll_question || selectedEvent.title}
                  </label>

                  <div className="space-y-2">
                    {(selectedEvent.form_config?.poll_options || []).map((opt, idx) => {
                      const isSelected = selectedPollOption === opt;
                      return (
                        <button
                          key={idx}
                          type="button"
                          onClick={() => setSelectedPollOption(opt)}
                          className={`w-full p-3.5 rounded-2xl transition flex items-center justify-between border text-left ${
                            isSelected
                              ? 'bg-indigo-50 dark:bg-indigo-950/40 border-indigo-500 text-indigo-950 dark:text-indigo-100 font-bold'
                              : 'bg-slate-50 dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
                          }`}
                        >
                          <span className="text-xs">{opt}</span>
                          <span className={`w-5 h-5 rounded-full flex items-center justify-center border shrink-0 ${isSelected ? 'bg-indigo-600 border-indigo-600 text-white' : 'border-slate-300'}`}>
                            {isSelected && <CheckCircle className="w-3.5 h-3.5 fill-current" />}
                          </span>
                        </button>
                      );
                    })}
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">{t('events.feedback')}</label>
                    <input
                      type="text" placeholder={t('events.feedbackPlaceholder')} value={comments}
                      onChange={e => setComments(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                    />
                  </div>
                </div>
              ) : (
                <>
                  <div>
                    <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-2">{t('events.selectMembers')}</label>
                    <div className="space-y-2">
                      {attending.map(mem => {
                        const isSelected = selectedMemberIds.includes(mem.id);
                        return (
                          <button
                            key={mem.id}
                            type="button"
                            onClick={() => toggleMemberSelection(mem.id)}
                            className={`w-full p-3 rounded-2xl transition flex items-center justify-between border text-left ${
                              isSelected
                                ? 'bg-indigo-50 dark:bg-indigo-950/40 border-indigo-500 text-indigo-950 dark:text-indigo-100'
                                : 'bg-slate-50 dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-600'
                            }`}
                          >
                            <span>
                              <span className="block text-xs font-bold">{mem.full_name}</span>
                              <span className="block text-[11px] text-slate-500">
                                {mem.relation} ({mem.age} {t('events.years')} &bull; {mem.gender || '—'})
                              </span>
                            </span>
                            <span className={`w-5 h-5 rounded-lg flex items-center justify-center border shrink-0 ${isSelected ? 'bg-indigo-600 border-indigo-600 text-white' : 'border-slate-300'}`}>
                              {isSelected && <CheckCircle className="w-3.5 h-3.5 fill-current" />}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">{t('events.headcount')}</label>
                    <input
                      type="number" min="1" value={attendingCount}
                      onChange={e => setAttendingCount(parseInt(e.target.value, 10) || 1)}
                      className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 font-bold text-center"
                    />
                  </div>

                  {/* Whatever this event asks of the household as a whole. */}
                  {askedOfFamily.map(question => (
                    <QuestionField
                      key={question.id}
                      question={question}
                      value={answers[question.id]}
                      onChange={v => setAnswer(question.id, v)}
                    />
                  ))}

                  {/* Asked of each person coming — a meal choice made once for
                      the whole family is no use to a kitchen where one member
                      is fasting and another is diabetic. */}
                  {askedOfEach.length > 0 && selectedMemberIds.length > 0 && (
                    <div className="space-y-3">
                      <p className="text-[11px] font-extrabold uppercase tracking-wider text-slate-500">
                        {t('events.forEachPerson')}
                      </p>
                      {selectedMemberIds.map(id => {
                        const member = attending.find(m => m.id === id);
                        if (!member) return null;
                        return (
                          <div key={id} className="p-3 rounded-2xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-700 space-y-3">
                            <p className="text-xs font-extrabold text-slate-900 dark:text-white">
                              {member.full_name}
                              <span className="font-normal text-slate-400"> · {member.relation}</span>
                            </p>
                            {askedOfEach.map(question => (
                              <QuestionField
                                key={question.id}
                                question={question}
                                compact
                                value={memberAnswers[id]?.[question.id]}
                                onChange={v => setMemberAnswer(id, question.id, v)}
                              />
                            ))}
                          </div>
                        );
                      })}
                    </div>
                  )}

                  <div>
                    <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">{t('events.seating')}</label>
                    <input
                      type="text" placeholder={t('events.seatingPlaceholder')} value={comments}
                      onChange={e => setComments(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                    />
                  </div>
                </>
              )}

              <div className="flex justify-end gap-2 pt-3 border-t border-slate-100 dark:border-slate-700">
                <button type="button" onClick={() => setSelectedEvent(null)} className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700">
                  {t('common.cancel')}
                </button>
                <button
                  type="submit"
                  disabled={hasClosed(selectedEvent) || missingRequired}
                  title={missingRequired ? t('events.answerRequired') : undefined}
                  className="px-6 py-2.5 rounded-xl text-xs font-bold bg-indigo-600 text-white hover:bg-indigo-700 disabled:opacity-50 shadow-md"
                >
                  {selectedIsPoll ? t('events.castVote') : t('events.confirmSubmit')}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
