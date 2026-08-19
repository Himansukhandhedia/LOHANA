import React, { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../context/AuthContext';
import { BroadcastBanner } from '../components/common/BroadcastBanner';
import {
  BANNER_IDS, DISPLAY_WINDOWS, displayUntilFrom, lifecycleOf, variantIdFor,
} from '../lib/broadcastDisplay';
import { toLocalInput, fromLocalInput } from '../lib/datetimeInput';
import {
  Megaphone, Plus, X, Pin, PinOff, Archive, ArchiveRestore, Trash2, Pencil,
  ShieldAlert, Clock, Link2, Image as ImageIcon, Eye,
} from 'lucide-react';

/**
 * Administration → Announcements.
 *
 * Writing an announcement is an administrative act, so it lives with the
 * other administrative acts rather than behind a "+" on the feed everyone
 * reads. The feed is now purely something to read; this is where notices are
 * composed, given a banner, scheduled, retired and — rarely — deleted.
 *
 * Archiving is offered before deleting throughout. A notice the samaj has
 * already read is a record of what was said, and rows in `broadcasts` cost
 * nothing; deleting is kept for the notice posted by mistake.
 */

const CATEGORIES = ['announcement', 'achievement', 'good_news', 'condolence'];
const LIFECYCLES = ['live', 'scheduled', 'expired', 'archived'];

const LIFECYCLE_TONE = {
  live: 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/30',
  scheduled: 'bg-sky-500/15 text-sky-700 dark:text-sky-300 border-sky-500/30',
  expired: 'bg-amber-500/15 text-amber-700 dark:text-amber-300 border-amber-500/30',
  archived: 'bg-slate-500/15 text-slate-600 dark:text-slate-300 border-slate-500/30',
};

const EMPTY_FORM = {
  title: '',
  content: '',
  category: 'announcement',
  bannerVariant: 'auto',
  imageUrl: '',
  linkUrl: '',
  publishAt: '',
  displayWindow: 'forever',
  displayUntil: '',
  isPinned: false,
};

export const AdminBroadcastsView = () => {
  const { t, i18n } = useTranslation();
  const { broadcasts, currentRole, createBroadcast, editBroadcast, deleteBroadcast } = useAuth();

  const [filter, setFilter] = useState('all');
  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);

  // Content managers write the feed; that is the whole point of the role.
  const canPost = ['super_admin', 'admin', 'content_manager'].includes(currentRole);

  const rows = useMemo(() => {
    const now = new Date();
    const withState = (broadcasts || []).map(b => ({ ...b, state: lifecycleOf(b, now) }));
    const list = filter === 'all' ? withState : withState.filter(b => b.state === filter);
    return list.sort((a, b) =>
      Number(Boolean(b.is_pinned)) - Number(Boolean(a.is_pinned))
      || new Date(b.created_at) - new Date(a.created_at));
  }, [broadcasts, filter]);

  const counts = useMemo(() => {
    const now = new Date();
    const tally = { all: (broadcasts || []).length };
    LIFECYCLES.forEach(k => { tally[k] = 0; });
    (broadcasts || []).forEach(b => { tally[lifecycleOf(b, now)] += 1; });
    return tally;
  }, [broadcasts]);

  if (!canPost) {
    return (
      <div className="bg-white dark:bg-slate-800 rounded-3xl border border-slate-200 dark:border-slate-700 p-8 text-center">
        <ShieldAlert className="w-10 h-10 mx-auto text-rose-500 mb-3" />
        <h2 className="font-extrabold text-slate-900 dark:text-white">{t('common.accessDenied')}</h2>
        <p className="text-sm text-slate-500 mt-1">{t('adminBroadcasts.deniedBody')}</p>
      </div>
    );
  }

  const set = (key) => (value) => setForm(prev => ({ ...prev, [key]: value }));

  const openNew = () => {
    setEditing(null);
    setForm(EMPTY_FORM);
    setShowForm(true);
  };

  const openEdit = (b) => {
    setEditing(b);
    setForm({
      title: b.title || '',
      content: b.content || '',
      category: b.category || 'announcement',
      bannerVariant: b.banner_variant || 'auto',
      imageUrl: b.image_url || '',
      linkUrl: b.link_url || '',
      publishAt: toLocalInput(b.publish_at),
      // Editing shows the exact date already stored rather than guessing which
      // preset produced it — "one month" from a fortnight ago is not a month.
      displayWindow: b.display_until ? 'custom' : 'forever',
      displayUntil: toLocalInput(b.display_until),
      isPinned: Boolean(b.is_pinned),
    });
    setShowForm(true);
  };

  const submit = async (e) => {
    e.preventDefault();
    if (!form.title.trim() || !form.content.trim()) return;

    const displayUntil = form.displayWindow === 'custom'
      ? fromLocalInput(form.displayUntil)
      : displayUntilFrom(form.displayWindow);

    const core = {
      title: form.title.trim(),
      content: form.content.trim(),
      category: form.category,
      is_pinned: form.isPinned,
      // No stock photograph fallback any more: without an image the card is
      // given a drawn banner, which is what stops the feed looking identical.
      image_url: form.imageUrl.trim() || null,
    };

    // Columns added by migration 013. Naming one fails the whole write on a
    // database where it has not been applied, so a plain announcement with no
    // schedule and an automatic banner never mentions them. An edit always
    // sends them: clearing a schedule means writing null back.
    const scheduling = {
      link_url: form.linkUrl.trim() || null,
      publish_at: fromLocalInput(form.publishAt),
      display_until: displayUntil,
      banner_variant: form.bannerVariant === 'auto' ? null : form.bannerVariant,
    };

    const payload = editing
      ? { ...core, ...scheduling }
      : { ...core, ...Object.fromEntries(Object.entries(scheduling).filter(([, v]) => v !== null)) };

    setSaving(true);
    try {
      // `mutate` reports failures through a toast and returns false. Closing
      // regardless would dismiss the toast along with the form, which is how
      // "nothing happened" gets reported as a bug.
      const saved = editing
        ? await editBroadcast(editing.id, payload)
        : await createBroadcast(payload);
      if (saved) {
        setShowForm(false);
        setEditing(null);
        setForm(EMPTY_FORM);
      }
    } finally {
      setSaving(false);
    }
  };

  const togglePin = (b) => editBroadcast(b.id, { is_pinned: !b.is_pinned });
  const setArchived = (b, on) => editBroadcast(b.id, { archived_at: on ? new Date().toISOString() : null });

  const remove = (b) => {
    if (!window.confirm(t('adminBroadcasts.confirmDelete', { title: b.title }))) return;
    deleteBroadcast(b.id);
  };

  const dateLabel = (iso) =>
    iso ? new Date(iso).toLocaleDateString(i18n.language, {
      day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit',
    }) : null;

  // Shown live inside the form so the banner is chosen by looking at it.
  const preview = {
    id: editing?.id || 'preview',
    title: form.title || t('adminBroadcasts.previewTitle'),
    category: form.category,
    banner_variant: form.bannerVariant === 'auto' ? null : form.bannerVariant,
    is_pinned: form.isPinned,
  };

  return (
    <div className="space-y-5 animate-in fade-in duration-200">

      <header className="bg-gradient-to-r from-indigo-900 via-indigo-800 to-slate-900 rounded-3xl p-5 text-white shadow-xl flex items-center justify-between gap-4">
        <div className="min-w-0">
          <span className="bg-indigo-500/30 text-indigo-200 border border-indigo-400/30 text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-md">
            {t('sidebar.administration')}
          </span>
          <h1 className="text-xl sm:text-2xl font-extrabold tracking-tight mt-1">{t('adminBroadcasts.title')}</h1>
          <p className="text-xs sm:text-sm text-indigo-200 mt-1">{t('adminBroadcasts.subtitle')}</p>
        </div>

        <button
          onClick={openNew}
          className="bg-indigo-500 hover:bg-indigo-600 border border-indigo-400/30 text-white px-4 py-3 rounded-2xl shadow-lg font-bold text-xs flex items-center gap-1.5 shrink-0 transition hover:scale-105 active:scale-95"
        >
          <Plus className="w-4 h-4" />
          <span className="hidden sm:inline">{t('adminBroadcasts.create')}</span>
        </button>
      </header>

      {/* Lifecycle filter */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1 no-scrollbar">
        {['all', ...LIFECYCLES].map(id => (
          <button
            key={id}
            onClick={() => setFilter(id)}
            className={`px-3.5 py-2 rounded-xl text-xs font-semibold whitespace-nowrap transition border flex items-center gap-1.5 ${
              filter === id
                ? 'bg-indigo-600 text-white border-indigo-600 shadow-md shadow-indigo-600/20'
                : 'bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-700'
            }`}
          >
            {t(`adminBroadcasts.filter.${id}`)}
            <span className={`px-1.5 rounded-full text-[10px] font-extrabold ${
              filter === id ? 'bg-white/20' : 'bg-slate-100 dark:bg-slate-700'
            }`}>
              {counts[id] || 0}
            </span>
          </button>
        ))}
      </div>

      <div className="space-y-3">
        {rows.map(b => (
          <article
            key={b.id}
            className="bg-white dark:bg-slate-800 rounded-3xl border border-slate-200 dark:border-slate-700/80 shadow-sm overflow-hidden flex flex-col sm:flex-row"
          >
            {/* The strip is the banner the community sees, at a glance. */}
            <div className="sm:w-40 shrink-0">
              <BroadcastBanner broadcast={b} height="h-20 sm:h-full sm:min-h-[7rem]">
                <span className="text-[10px] font-extrabold uppercase tracking-wider opacity-90">
                  {t(`home.badge.${b.category || 'announcement'}`)}
                </span>
              </BroadcastBanner>
            </div>

            <div className="flex-1 min-w-0 p-4">
              <div className="flex flex-wrap items-center gap-2">
                <span className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold border ${LIFECYCLE_TONE[b.state]}`}>
                  {t(`adminBroadcasts.filter.${b.state}`)}
                </span>
                {b.is_pinned && (
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-extrabold border bg-rose-500/15 text-rose-600 border-rose-500/30 flex items-center gap-1">
                    <Pin className="w-3 h-3 fill-current" /> {t('home.pinned')}
                  </span>
                )}
                <span className="text-[10px] font-semibold text-slate-400">
                  {t('adminBroadcasts.banner')}: {t(`adminBroadcasts.variants.${variantIdFor(b)}`)}
                </span>
              </div>

              <h2 className="font-extrabold text-slate-900 dark:text-white mt-1.5 leading-snug">{b.title}</h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 line-clamp-2">{b.content}</p>

              <div className="flex flex-wrap gap-x-4 gap-y-1 mt-2 text-[11px] text-slate-400">
                <span>{t('adminBroadcasts.posted', { date: dateLabel(b.created_at) })}</span>
                {b.publish_at && (
                  <span className="flex items-center gap-1 text-sky-600 dark:text-sky-400 font-semibold">
                    <Clock className="w-3 h-3" /> {t('adminBroadcasts.showsFrom', { date: dateLabel(b.publish_at) })}
                  </span>
                )}
                {b.display_until && (
                  <span className="flex items-center gap-1 text-amber-600 dark:text-amber-400 font-semibold">
                    <Eye className="w-3 h-3" /> {t('adminBroadcasts.showsUntil', { date: dateLabel(b.display_until) })}
                  </span>
                )}
                {b.link_url && (
                  <span className="flex items-center gap-1"><Link2 className="w-3 h-3" /> {t('adminBroadcasts.hasLink')}</span>
                )}
                {b.image_url && (
                  <span className="flex items-center gap-1"><ImageIcon className="w-3 h-3" /> {t('adminBroadcasts.hasPhoto')}</span>
                )}
              </div>

              <div className="flex flex-wrap gap-2 mt-3">
                <button onClick={() => openEdit(b)} className="px-3 py-1.5 rounded-xl text-[11px] font-bold bg-slate-100 dark:bg-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-slate-600 flex items-center gap-1.5 transition">
                  <Pencil className="w-3.5 h-3.5" /> {t('common.edit')}
                </button>
                <button onClick={() => togglePin(b)} className="px-3 py-1.5 rounded-xl text-[11px] font-bold bg-rose-500/10 text-rose-600 hover:bg-rose-500/20 flex items-center gap-1.5 transition">
                  {b.is_pinned ? <><PinOff className="w-3.5 h-3.5" /> {t('adminBroadcasts.unpin')}</> : <><Pin className="w-3.5 h-3.5" /> {t('adminBroadcasts.pin')}</>}
                </button>
                {b.archived_at ? (
                  <button onClick={() => setArchived(b, false)} className="px-3 py-1.5 rounded-xl text-[11px] font-bold bg-emerald-500/10 text-emerald-600 hover:bg-emerald-500/20 flex items-center gap-1.5 transition">
                    <ArchiveRestore className="w-3.5 h-3.5" /> {t('adminBroadcasts.restore')}
                  </button>
                ) : (
                  <button onClick={() => setArchived(b, true)} className="px-3 py-1.5 rounded-xl text-[11px] font-bold bg-amber-500/10 text-amber-600 hover:bg-amber-500/20 flex items-center gap-1.5 transition">
                    <Archive className="w-3.5 h-3.5" /> {t('adminBroadcasts.archive')}
                  </button>
                )}
                <button onClick={() => remove(b)} className="px-3 py-1.5 rounded-xl text-[11px] font-bold text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/30 flex items-center gap-1.5 transition">
                  <Trash2 className="w-3.5 h-3.5" /> {t('common.delete')}
                </button>
              </div>
            </div>
          </article>
        ))}

        {rows.length === 0 && (
          <div className="text-center py-12 bg-white dark:bg-slate-800 rounded-3xl border border-slate-200 dark:border-slate-700 p-6">
            <Megaphone className="w-10 h-10 mx-auto text-slate-400 mb-2" />
            <p className="text-sm font-semibold text-slate-600 dark:text-slate-300">{t('adminBroadcasts.empty')}</p>
            <p className="text-xs text-slate-400 mt-1">{t('adminBroadcasts.emptyHint')}</p>
          </div>
        )}
      </div>

      {/* ------------------------------------------- Compose ---- */}
      {showForm && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-800 rounded-3xl shadow-2xl border border-slate-200 dark:border-slate-700 w-full max-w-2xl overflow-hidden flex flex-col max-h-[92vh] animate-in fade-in zoom-in-95 duration-200">
            <div className="flex items-center justify-between p-5 border-b border-slate-100 dark:border-slate-700 shrink-0">
              <h2 className="font-extrabold text-slate-900 dark:text-white text-lg flex items-center gap-2">
                <Megaphone className="w-5 h-5 text-indigo-500" />
                {editing ? t('adminBroadcasts.editTitle') : t('adminBroadcasts.newTitle')}
              </h2>
              <button onClick={() => setShowForm(false)} className="text-slate-400 hover:text-slate-600 p-1.5 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-700">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={submit} className="p-5 space-y-4 overflow-y-auto flex-1">
              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">{t('home.modal.titleLabel')}</label>
                <input
                  type="text" required value={form.title} onChange={e => set('title')(e.target.value)}
                  placeholder={t('home.modal.titlePlaceholder')}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">{t('home.modal.categoryLabel')}</label>
                  <select
                    value={form.category} onChange={e => set('category')(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  >
                    {CATEGORIES.map(c => <option key={c} value={c}>{t(`home.badge.${c}`)}</option>)}
                  </select>
                </div>
                <div className="flex items-end">
                  <label className="flex items-center gap-2 text-xs font-semibold text-slate-700 dark:text-slate-300 cursor-pointer px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 w-full">
                    <input type="checkbox" checked={form.isPinned} onChange={e => set('isPinned')(e.target.checked)} className="rounded text-rose-600 focus:ring-rose-500" />
                    <Pin className="w-3.5 h-3.5 text-rose-500" /> {t('adminBroadcasts.pinToTop')}
                  </label>
                </div>
              </div>

              {/* ---- Banner ---- */}
              <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-700 space-y-3">
                <h3 className="text-[11px] font-extrabold uppercase tracking-wider text-slate-500">
                  {t('adminBroadcasts.bannerHeading')}
                </h3>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-relaxed">
                  {t('adminBroadcasts.bannerIntro')}
                </p>

                <div className="rounded-2xl overflow-hidden border border-slate-200 dark:border-slate-700">
                  <BroadcastBanner broadcast={preview} height="h-28">
                    <span className="font-extrabold text-base leading-snug drop-shadow-sm line-clamp-2">{preview.title}</span>
                  </BroadcastBanner>
                </div>

                <div className="flex flex-wrap gap-1.5">
                  {['auto', ...BANNER_IDS].map(id => (
                    <button
                      key={id}
                      type="button"
                      onClick={() => set('bannerVariant')(id)}
                      className={`px-2.5 py-1.5 rounded-xl text-[11px] font-bold border transition ${
                        form.bannerVariant === id
                          ? 'bg-indigo-600 text-white border-indigo-600'
                          : 'bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-700'
                      }`}
                    >
                      {t(`adminBroadcasts.variants.${id}`)}
                    </button>
                  ))}
                </div>

                {form.category === 'condolence' && (
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 italic">
                    {t('adminBroadcasts.condolenceLocked')}
                  </p>
                )}
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">{t('home.modal.contentLabel')}</label>
                <textarea
                  required rows={5} value={form.content} onChange={e => set('content')(e.target.value)}
                  placeholder={t('home.modal.contentPlaceholder')}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">{t('home.modal.imageUrlLabel')}</label>
                  <input
                    type="url" value={form.imageUrl} onChange={e => set('imageUrl')(e.target.value)} placeholder="https://…"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  />
                  <p className="text-[10px] text-slate-400 mt-1">{t('adminBroadcasts.imageHint')}</p>
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">{t('adminBroadcasts.linkLabel')}</label>
                  <input
                    type="url" value={form.linkUrl} onChange={e => set('linkUrl')(e.target.value)} placeholder="https://…"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  />
                  <p className="text-[10px] text-slate-400 mt-1">{t('adminBroadcasts.linkHint')}</p>
                </div>
              </div>

              {/* ---- Scheduling ---- */}
              <div className="p-4 rounded-2xl bg-sky-50/60 dark:bg-sky-950/25 border border-sky-200 dark:border-sky-800/50 space-y-3">
                <h3 className="text-[11px] font-extrabold uppercase tracking-wider text-sky-700 dark:text-sky-300 flex items-center gap-1.5">
                  <Clock className="w-4 h-4" /> {t('adminBroadcasts.scheduleHeading')}
                </h3>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-300 mb-1">{t('adminBroadcasts.publishAt')}</label>
                    <input
                      type="datetime-local" value={form.publishAt} onChange={e => set('publishAt')(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm focus:outline-none focus:ring-2 focus:ring-sky-500"
                    />
                    <p className="text-[10px] text-slate-400 mt-1">{t('adminBroadcasts.publishHint')}</p>
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-300 mb-1">{t('adminBroadcasts.showFor')}</label>
                    <select
                      value={form.displayWindow} onChange={e => set('displayWindow')(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm focus:outline-none focus:ring-2 focus:ring-sky-500"
                    >
                      {DISPLAY_WINDOWS.map(w => (
                        <option key={w.id} value={w.id}>{t(`adminBroadcasts.windows.${w.id}`)}</option>
                      ))}
                      <option value="custom">{t('adminBroadcasts.windows.custom')}</option>
                    </select>

                    {form.displayWindow === 'custom' && (
                      <input
                        type="datetime-local" value={form.displayUntil} onChange={e => set('displayUntil')(e.target.value)}
                        className="mt-2 w-full px-3 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm focus:outline-none focus:ring-2 focus:ring-sky-500"
                      />
                    )}
                    <p className="text-[10px] text-slate-400 mt-1">{t('adminBroadcasts.showForHint')}</p>
                  </div>
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t border-slate-100 dark:border-slate-700">
                <button type="button" onClick={() => setShowForm(false)} className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700">
                  {t('common.cancel')}
                </button>
                <button
                  type="submit" disabled={saving}
                  className="px-5 py-2 rounded-xl text-xs font-bold bg-indigo-600 hover:bg-indigo-700 disabled:opacity-60 text-white shadow-md shadow-indigo-600/20"
                >
                  {editing ? t('common.saveChanges') : t('home.modal.publish')}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
