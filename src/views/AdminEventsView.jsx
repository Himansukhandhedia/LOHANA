import React, { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../context/AuthContext';
import { EventAnalyticsModal } from '../components/events/EventAnalyticsModal';
import { toLocalInput, fromLocalInput } from '../lib/datetimeInput';
import { isAwardProgramme, hasClosed } from '../lib/eventVisibility';
import {
  Calendar, Plus, X, Users, Vote, MapPin, Clock, BarChart3, Pencil, Trash2,
  Archive, ArchiveRestore, ShieldAlert, CheckCircle2, PieChart, Lock,
} from 'lucide-react';

/**
 * Administration → Events & Polls.
 *
 * The form builder used to sit behind a "+" on the events screen, where every
 * member saw a button eleven-twelfths of them could not press. Creating an
 * event is an administrative act; it belongs with the other administrative
 * acts, and the events screen is now purely somewhere to respond.
 *
 * Award programmes are not listed here. They are run from Award Programmes,
 * with their own eligibility rules, entry forms and judging.
 */

const EMPTY_FORM = {
  title: '',
  description: '',
  when: '',
  closesAt: '',
  location: '',
  formType: 'attendance_checklist',
  requireAge: true,
  requireGender: true,
  requireDietary: true,
  pollQuestion: '',
  pollOptions: 'Option A\nOption B\nOption C',
};

const STATE_TONE = {
  open: 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/30',
  closed: 'bg-amber-500/15 text-amber-700 dark:text-amber-300 border-amber-500/30',
  past: 'bg-slate-500/15 text-slate-600 dark:text-slate-300 border-slate-500/30',
  archived: 'bg-slate-500/15 text-slate-600 dark:text-slate-300 border-slate-500/30',
  withdrawn: 'bg-rose-500/15 text-rose-600 dark:text-rose-400 border-rose-500/30',
};

export const AdminEventsView = () => {
  const { t, i18n } = useTranslation();
  const { events, rsvps, currentRole, createEvent, editEvent, removeEvent } = useAuth();

  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [analyticsEvent, setAnalyticsEvent] = useState(null);

  const canManage = ['super_admin', 'admin'].includes(currentRole);

  const rows = useMemo(() => {
    const now = new Date();
    return (events || [])
      .filter(e => !isAwardProgramme(e))
      .map(e => {
        let state = 'open';
        if (e.archived_at) state = 'archived';
        else if (e.is_active === false) state = 'withdrawn';
        else if (hasClosed(e, now)) state = 'closed';
        else if (new Date(e.event_date) < now) state = 'past';
        return { ...e, state };
      })
      .sort((a, b) => new Date(b.event_date) - new Date(a.event_date));
  }, [events]);

  const totals = useMemo(() => ({
    events: rows.length,
    responses: (rsvps || []).length,
    headcount: rows.reduce((sum, e) => sum + (e.total_headcount || 0), 0),
  }), [rows, rsvps]);

  if (!canManage) {
    return (
      <div className="bg-white dark:bg-slate-800 rounded-3xl border border-slate-200 dark:border-slate-700 p-8 text-center">
        <ShieldAlert className="w-10 h-10 mx-auto text-rose-500 mb-3" />
        <h2 className="font-extrabold text-slate-900 dark:text-white">{t('common.accessDenied')}</h2>
        <p className="text-sm text-slate-500 mt-1">{t('adminEvents.deniedBody')}</p>
      </div>
    );
  }

  const set = (key) => (value) => setForm(prev => ({ ...prev, [key]: value }));

  const openNew = () => {
    setEditing(null);
    setForm(EMPTY_FORM);
    setShowForm(true);
  };

  const openEdit = (evt) => {
    setEditing(evt);
    setForm({
      title: evt.title || '',
      description: evt.description || '',
      when: toLocalInput(evt.event_date),
      closesAt: toLocalInput(evt.submission_closes_at),
      location: evt.location || '',
      formType: evt.form_type || 'attendance_checklist',
      requireAge: evt.form_config?.require_age_breakdown !== false,
      requireGender: evt.form_config?.require_gender !== false,
      requireDietary: evt.form_config?.require_dietary !== false,
      pollQuestion: evt.form_config?.poll_question || '',
      pollOptions: (evt.form_config?.poll_options || []).join('\n') || EMPTY_FORM.pollOptions,
    });
    setShowForm(true);
  };

  const submit = async (e) => {
    e.preventDefault();
    if (!form.title.trim() || !form.description.trim() || !form.when) return;

    const pollOptions = form.pollOptions.split('\n').map(o => o.trim()).filter(Boolean);

    const payload = {
      title: form.title.trim(),
      description: form.description.trim(),
      event_date: fromLocalInput(form.when),
      // `location` is NOT NULL in the schema, and a poll has no venue to give.
      location: form.location.trim() || t('events.locationUnspecified'),
      form_type: form.formType,
      form_config: {
        require_age_breakdown: form.requireAge,
        require_gender: form.requireGender,
        require_dietary: form.requireDietary,
        poll_question: form.pollQuestion || form.title.trim(),
        poll_options: pollOptions,
        dietary_options: ['Pure Vegetarian', 'Jain Special', 'Diabetic Special'],
      },
      // Naming a column added by migration 013 fails the whole write on a
      // database where it has not been applied, so an ordinary event is only
      // burdened with it once somebody actually sets a closing date — or once
      // the event already carries one and it is being changed.
      ...(form.closesAt || editing?.submission_closes_at
        ? { submission_closes_at: fromLocalInput(form.closesAt) }
        : {}),
    };

    setSaving(true);
    try {
      const saved = editing ? await editEvent(editing.id, payload) : await createEvent(payload);
      if (saved) {
        setShowForm(false);
        setEditing(null);
        setForm(EMPTY_FORM);
      }
    } finally {
      setSaving(false);
    }
  };

  const closeNow = (evt) => editEvent(evt.id, { submission_closes_at: new Date().toISOString() });
  const reopen = (evt) => editEvent(evt.id, { submission_closes_at: null });
  const setArchived = (evt, on) => editEvent(evt.id, { archived_at: on ? new Date().toISOString() : null });
  const setWithdrawn = (evt, on) => editEvent(evt.id, { is_active: !on });

  const remove = (evt) => {
    // Deleting cascades to the RSVPs. Say so — an organiser reaching for
    // "delete" on a finished dinner usually wants the headcount kept.
    if (!window.confirm(t('adminEvents.confirmDelete', { title: evt.title, count: evt.total_rsvps || 0 }))) return;
    removeEvent(evt.id);
  };

  const dateLabel = (iso) =>
    iso ? new Date(iso).toLocaleDateString(i18n.language, {
      weekday: 'short', day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit',
    }) : null;

  const Stat = ({ icon: Icon, label, value, tone }) => (
    <div className={`p-3 rounded-2xl border ${tone}`}>
      <span className="text-[11px] font-bold flex items-center gap-1.5 opacity-80">
        <Icon className="w-3.5 h-3.5" /> {label}
      </span>
      <span className="text-xl font-extrabold mt-0.5 block">{value}</span>
    </div>
  );

  return (
    <div className="space-y-5 animate-in fade-in duration-200">

      <header className="bg-gradient-to-r from-violet-900 via-indigo-900 to-slate-950 rounded-3xl p-5 text-white shadow-xl flex items-center justify-between gap-4">
        <div className="min-w-0">
          <span className="bg-violet-500/30 text-violet-200 border border-violet-400/30 text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-md">
            {t('sidebar.administration')}
          </span>
          <h1 className="text-xl sm:text-2xl font-extrabold tracking-tight mt-1">{t('adminEvents.title')}</h1>
          <p className="text-xs sm:text-sm text-violet-200 mt-1">{t('adminEvents.subtitle')}</p>
        </div>

        <button
          onClick={openNew}
          className="bg-violet-600 hover:bg-violet-700 border border-violet-400/30 text-white px-4 py-3 rounded-2xl shadow-lg font-bold text-xs flex items-center gap-1.5 shrink-0 transition hover:scale-105 active:scale-95"
        >
          <Plus className="w-4 h-4" />
          <span className="hidden sm:inline">{t('adminEvents.create')}</span>
        </button>
      </header>

      <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
        <Stat icon={Calendar} label={t('events.statEvents')} value={totals.events}
          tone="bg-indigo-50 dark:bg-indigo-950/40 border-indigo-100 dark:border-indigo-800/40 text-indigo-900 dark:text-indigo-200" />
        <Stat icon={PieChart} label={t('events.totalResponses')} value={totals.responses}
          tone="bg-amber-50 dark:bg-amber-950/40 border-amber-100 dark:border-amber-800/40 text-amber-900 dark:text-amber-200" />
        <Stat icon={Users} label={t('events.statConfirmed')} value={totals.headcount}
          tone="col-span-2 sm:col-span-1 bg-emerald-50 dark:bg-emerald-950/40 border-emerald-100 dark:border-emerald-800/40 text-emerald-900 dark:text-emerald-200" />
      </div>

      <div className="space-y-3">
        {rows.map(evt => {
          const isPoll = evt.form_type === 'opinion_poll_feedback';
          return (
            <article key={evt.id} className="bg-white dark:bg-slate-800 rounded-3xl border border-slate-200 dark:border-slate-700/80 shadow-sm p-4 sm:p-5">
              <div className="flex flex-wrap items-center gap-2">
                <span className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold border ${STATE_TONE[evt.state]}`}>
                  {t(`adminEvents.state.${evt.state}`)}
                </span>
                <span className={`px-2.5 py-0.5 rounded-full text-[11px] font-semibold border flex items-center gap-1 ${
                  isPoll
                    ? 'bg-indigo-500/10 text-indigo-600 border-indigo-500/20'
                    : 'bg-violet-500/10 text-violet-600 border-violet-500/20'
                }`}>
                  {isPoll ? <><Vote className="w-3.5 h-3.5" /> {t('events.typePoll')}</> : <><Users className="w-3.5 h-3.5" /> {t('events.typeDinner')}</>}
                </span>
              </div>

              <h2 className="font-extrabold text-slate-900 dark:text-white text-lg mt-1.5">{evt.title}</h2>
              <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-1 line-clamp-2">{evt.description}</p>

              <div className="flex flex-wrap items-center gap-x-4 gap-y-1 mt-2.5 text-[11px] text-slate-500 dark:text-slate-400">
                <span className="flex items-center gap-1"><Calendar className="w-3.5 h-3.5 text-indigo-500" /> {dateLabel(evt.event_date)}</span>
                <span className="flex items-center gap-1"><MapPin className="w-3.5 h-3.5 text-rose-500" /> {evt.location}</span>
                {evt.submission_closes_at && (
                  <span className="flex items-center gap-1 font-semibold text-amber-600 dark:text-amber-400">
                    <Clock className="w-3.5 h-3.5" /> {t('events.closesOn', { date: dateLabel(evt.submission_closes_at) })}
                  </span>
                )}
                <span className="flex items-center gap-1 font-semibold text-emerald-600 dark:text-emerald-400">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  {t('adminEvents.responses', { families: evt.total_rsvps || 0, people: evt.total_headcount || 0 })}
                </span>
              </div>

              <div className="flex flex-wrap gap-2 mt-3.5">
                <button onClick={() => setAnalyticsEvent(evt)} className="px-3 py-1.5 rounded-xl text-[11px] font-bold bg-violet-500/10 text-violet-600 hover:bg-violet-500/20 flex items-center gap-1.5 transition">
                  <BarChart3 className="w-3.5 h-3.5" /> {t('events.analytics')}
                </button>
                <button onClick={() => openEdit(evt)} className="px-3 py-1.5 rounded-xl text-[11px] font-bold bg-slate-100 dark:bg-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-slate-600 flex items-center gap-1.5 transition">
                  <Pencil className="w-3.5 h-3.5" /> {t('common.edit')}
                </button>

                {evt.state === 'closed' ? (
                  <button onClick={() => reopen(evt)} className="px-3 py-1.5 rounded-xl text-[11px] font-bold bg-emerald-500/10 text-emerald-600 hover:bg-emerald-500/20 flex items-center gap-1.5 transition">
                    <CheckCircle2 className="w-3.5 h-3.5" /> {t('adminEvents.reopen')}
                  </button>
                ) : (
                  <button onClick={() => closeNow(evt)} className="px-3 py-1.5 rounded-xl text-[11px] font-bold bg-amber-500/10 text-amber-600 hover:bg-amber-500/20 flex items-center gap-1.5 transition">
                    <Lock className="w-3.5 h-3.5" /> {t('adminEvents.closeNow')}
                  </button>
                )}

                {evt.is_active === false ? (
                  <button onClick={() => setWithdrawn(evt, false)} className="px-3 py-1.5 rounded-xl text-[11px] font-bold bg-emerald-500/10 text-emerald-600 hover:bg-emerald-500/20 flex items-center gap-1.5 transition">
                    <ArchiveRestore className="w-3.5 h-3.5" /> {t('adminEvents.republish')}
                  </button>
                ) : evt.archived_at ? (
                  <button onClick={() => setArchived(evt, false)} className="px-3 py-1.5 rounded-xl text-[11px] font-bold bg-emerald-500/10 text-emerald-600 hover:bg-emerald-500/20 flex items-center gap-1.5 transition">
                    <ArchiveRestore className="w-3.5 h-3.5" /> {t('adminBroadcasts.restore')}
                  </button>
                ) : (
                  <button onClick={() => setArchived(evt, true)} className="px-3 py-1.5 rounded-xl text-[11px] font-bold bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-600 flex items-center gap-1.5 transition">
                    <Archive className="w-3.5 h-3.5" /> {t('adminBroadcasts.archive')}
                  </button>
                )}

                <button onClick={() => remove(evt)} className="px-3 py-1.5 rounded-xl text-[11px] font-bold text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/30 flex items-center gap-1.5 transition">
                  <Trash2 className="w-3.5 h-3.5" /> {t('common.delete')}
                </button>
              </div>
            </article>
          );
        })}

        {rows.length === 0 && (
          <div className="text-center py-12 bg-white dark:bg-slate-800 rounded-3xl border border-slate-200 dark:border-slate-700 p-6">
            <Calendar className="w-10 h-10 mx-auto text-slate-400 mb-2" />
            <p className="text-sm font-semibold text-slate-600 dark:text-slate-300">{t('adminEvents.empty')}</p>
            <p className="text-xs text-slate-400 mt-1">{t('adminEvents.emptyHint')}</p>
          </div>
        )}
      </div>

      {/* -------------------------------------------- Builder ---- */}
      {showForm && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-800 rounded-3xl shadow-2xl border border-slate-200 dark:border-slate-700 w-full max-w-2xl overflow-hidden flex flex-col max-h-[92vh] animate-in fade-in zoom-in-95 duration-200">
            <div className="flex items-center justify-between p-5 border-b border-slate-100 dark:border-slate-700 shrink-0">
              <h2 className="font-extrabold text-slate-900 dark:text-white text-lg flex items-center gap-2">
                <Calendar className="w-5 h-5 text-violet-500" />
                {editing ? t('adminEvents.editTitle') : t('adminEvents.newTitle')}
              </h2>
              <button onClick={() => setShowForm(false)} className="text-slate-400 hover:text-slate-600 p-1.5 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-700">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={submit} className="p-5 space-y-4 overflow-y-auto flex-1">
              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">{t('events.titleLabel')} *</label>
                <input
                  type="text" required value={form.title} onChange={e => set('title')(e.target.value)}
                  placeholder={t('events.modalTitlePlaceholder')}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm focus:outline-none focus:ring-2 focus:ring-violet-500"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">{t('events.whenLabel')} *</label>
                  <input
                    type="datetime-local" required value={form.when} onChange={e => set('when')(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm focus:outline-none focus:ring-2 focus:ring-violet-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                    {form.formType === 'opinion_poll_feedback' ? t('events.closesPoll') : t('events.closesRsvp')}
                  </label>
                  <input
                    type="datetime-local" value={form.closesAt} onChange={e => set('closesAt')(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm focus:outline-none focus:ring-2 focus:ring-violet-500"
                  />
                  <p className="text-[10px] text-slate-400 mt-1">{t('events.closesHint')}</p>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">{t('events.formType')} *</label>
                  <select
                    value={form.formType} onChange={e => set('formType')(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm focus:outline-none focus:ring-2 focus:ring-violet-500"
                  >
                    <option value="attendance_checklist">{t('events.typeDinner')}</option>
                    <option value="opinion_poll_feedback">{t('events.typePoll')}</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">{t('events.location')}</label>
                  <input
                    type="text" value={form.location} onChange={e => set('location')(e.target.value)}
                    placeholder={t('events.locationPlaceholder')}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm focus:outline-none focus:ring-2 focus:ring-violet-500"
                  />
                </div>
              </div>

              {form.formType === 'opinion_poll_feedback' ? (
                <div className="space-y-3 p-4 bg-indigo-50/50 dark:bg-indigo-950/30 rounded-2xl border border-indigo-100 dark:border-indigo-800">
                  <h3 className="font-extrabold text-xs text-indigo-700 dark:text-indigo-300 uppercase tracking-wider flex items-center gap-1.5">
                    <Vote className="w-4 h-4" /> {t('events.pollConfig')}
                  </h3>
                  <div>
                    <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">{t('events.pollQuestion')}</label>
                    <input
                      type="text" value={form.pollQuestion} onChange={e => set('pollQuestion')(e.target.value)}
                      placeholder={t('events.pollQuestionPlaceholder')}
                      className="w-full px-3.5 py-2.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">{t('events.pollOptions')}</label>
                    <textarea
                      rows={4} value={form.pollOptions} onChange={e => set('pollOptions')(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 font-mono"
                    />
                    <p className="text-[10px] text-slate-400 mt-1">{t('adminEvents.pollOptionsHint')}</p>
                  </div>
                </div>
              ) : (
                <div className="space-y-2 p-4 bg-slate-50 dark:bg-slate-900/50 rounded-2xl border border-slate-200 dark:border-slate-700">
                  <h3 className="font-extrabold text-xs text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-2">{t('events.configureData')}</h3>
                  {[
                    ['requireAge', t('events.collectAge')],
                    ['requireGender', t('events.collectGender')],
                    ['requireDietary', t('events.collectDietary')],
                  ].map(([key, label]) => (
                    <label key={key} className="flex items-center gap-2 text-xs font-semibold text-slate-700 dark:text-slate-300 cursor-pointer">
                      <input
                        type="checkbox" checked={form[key]} onChange={e => set(key)(e.target.checked)}
                        className="rounded text-violet-600 focus:ring-violet-500"
                      />
                      {label}
                    </label>
                  ))}
                </div>
              )}

              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">{t('events.descriptionLabel')} *</label>
                <textarea
                  required rows={4} value={form.description} onChange={e => set('description')(e.target.value)}
                  placeholder={t('events.detailsPlaceholder')}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm focus:outline-none focus:ring-2 focus:ring-violet-500"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t border-slate-100 dark:border-slate-700">
                <button type="button" onClick={() => setShowForm(false)} className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700">
                  {t('common.cancel')}
                </button>
                <button
                  type="submit" disabled={saving}
                  className="px-5 py-2 rounded-xl text-xs font-bold bg-violet-600 hover:bg-violet-700 disabled:opacity-60 text-white shadow-md"
                >
                  {editing ? t('common.saveChanges') : t('events.publish')}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <EventAnalyticsModal event={analyticsEvent} onClose={() => setAnalyticsEvent(null)} />
    </div>
  );
};
