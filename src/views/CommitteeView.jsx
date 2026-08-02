import React, { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  Landmark, Plus, Pencil, Trash2, X, Phone, Siren, Loader2, ShieldCheck, UserRound,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { toDialable, formatPhone } from '../lib/phone';
import { VolunteerPanel } from '../components/common/VolunteerPanel';
import { VolunteerDirectory } from '../components/common/VolunteerDirectory';

const EMPTY = {
  title: '', rank: 10, responsibilities: '', authority: '',
  holder_name: '', holder_phone: '', term_start: '', term_end: '',
  notify_on_emergency: false, is_active: true,
};

/**
 * The samaj's office structure, and the register of members offering help.
 *
 * Visible to every member — the community should be able to see who holds
 * which office, what they are responsible for and what they may decide.
 * Only admins may change it.
 */
export const CommitteeView = () => {
  const { t } = useTranslation();
  const {
    committee, currentRole,
    addCommitteePosition, editCommitteePosition, removeCommitteePosition,
  } = useAuth();

  const canManage = ['super_admin', 'admin'].includes(currentRole);
  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(EMPTY);
  const [saving, setSaving] = useState(false);

  // Grouped by rank so the hierarchy reads as tiers rather than a flat list.
  const tiers = useMemo(() => {
    const active = (committee || []).filter(p => p.is_active);
    const byRank = new Map();
    for (const p of active) {
      if (!byRank.has(p.rank)) byRank.set(p.rank, []);
      byRank.get(p.rank).push(p);
    }
    return [...byRank.entries()].sort((a, b) => a[0] - b[0]);
  }, [committee]);

  const open = (position) => {
    setEditing(position || null);
    setForm(position ? { ...EMPTY, ...position, term_start: position.term_start || '', term_end: position.term_end || '' } : EMPTY);
    setShowForm(true);
  };

  const submit = async (e) => {
    e.preventDefault();
    if (!form.title.trim()) return;
    setSaving(true);
    const payload = {
      title: form.title.trim(),
      rank: Number(form.rank) || 10,
      responsibilities: form.responsibilities.trim(),
      authority: form.authority.trim(),
      holder_name: form.holder_name.trim(),
      holder_phone: form.holder_phone ? toDialable(form.holder_phone) : null,
      term_start: form.term_start || null,
      term_end: form.term_end || null,
      notify_on_emergency: Boolean(form.notify_on_emergency),
      is_active: true,
    };
    const ok = editing
      ? await editCommitteePosition(editing.id, payload)
      : await addCommitteePosition(payload);
    setSaving(false);
    if (ok) { setShowForm(false); setEditing(null); setForm(EMPTY); }
  };

  const field = (k, v) => setForm(f => ({ ...f, [k]: v }));
  const inputCls = 'w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500';

  return (
    <div className="space-y-5 animate-in fade-in duration-200">

      <div className="bg-gradient-to-r from-indigo-900 via-violet-900 to-slate-900 rounded-3xl p-5 text-white shadow-xl flex items-center justify-between gap-4">
        <div className="min-w-0">
          <span className="bg-indigo-500/30 text-indigo-200 border border-indigo-400/30 text-[10px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-md">
            {t('committee.badge')}
          </span>
          <h2 className="text-xl sm:text-2xl font-extrabold tracking-tight mt-1 flex items-center gap-2">
            <Landmark className="w-6 h-6 text-indigo-400 shrink-0" /> {t('committee.title')}
          </h2>
          <p className="text-xs sm:text-sm text-indigo-200 mt-1">{t('committee.subtitle')}</p>
        </div>
        {canManage && (
          <button
            onClick={() => open(null)}
            className="bg-indigo-600 hover:bg-indigo-700 text-white px-4 py-2.5 rounded-2xl shadow-lg font-bold text-xs flex items-center gap-2 shrink-0 transition"
          >
            <Plus className="w-4 h-4" />
            <span className="hidden sm:inline">{t('committee.add')}</span>
          </button>
        )}
      </div>

      {tiers.length === 0 ? (
        <div className="bg-white dark:bg-slate-800 rounded-3xl border border-slate-200 dark:border-slate-700 p-10 text-center">
          <Landmark className="w-10 h-10 mx-auto text-slate-400 mb-3" />
          <p className="text-sm text-slate-500">{t('committee.empty')}</p>
        </div>
      ) : (
        tiers.map(([rank, positions]) => (
          <div key={rank} className="space-y-3">
            <p className="text-[10px] font-extrabold uppercase tracking-wider text-slate-400 px-1">
              {t('committee.tier', { rank })}
            </p>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {positions.map(p => (
                <div key={p.id} className="bg-white dark:bg-slate-800 rounded-3xl border border-slate-200 dark:border-slate-700 p-5 shadow-sm">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <h3 className="font-extrabold text-slate-900 dark:text-white text-base">{p.title}</h3>
                      <p className="text-sm text-slate-600 dark:text-slate-300 flex items-center gap-1.5 mt-0.5">
                        <UserRound className="w-3.5 h-3.5 shrink-0 text-slate-400" />
                        {p.holder_name || t('committee.vacant')}
                      </p>
                    </div>
                    <div className="flex items-center gap-0.5 shrink-0">
                      {p.notify_on_emergency && (
                        <span title={t('committee.emergencyDuty')} className="p-1.5 text-rose-500">
                          <Siren className="w-4 h-4" />
                        </span>
                      )}
                      {canManage && (
                        <>
                          <button onClick={() => open(p)} aria-label={t('directory.edit')}
                            className="p-1.5 rounded-lg text-slate-400 hover:text-indigo-500 hover:bg-indigo-50 dark:hover:bg-indigo-950/30 transition">
                            <Pencil className="w-3.5 h-3.5" />
                          </button>
                          <button onClick={() => removeCommitteePosition(p.id)} aria-label={t('gallery.remove')}
                            className="p-1.5 rounded-lg text-slate-400 hover:text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/30 transition">
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </>
                      )}
                    </div>
                  </div>

                  {p.responsibilities && (
                    <div className="mt-3">
                      <p className="text-[10px] font-extrabold uppercase tracking-wider text-slate-400">{t('committee.responsibilities')}</p>
                      <p className="text-xs text-slate-600 dark:text-slate-300 mt-0.5 leading-relaxed whitespace-pre-line">{p.responsibilities}</p>
                    </div>
                  )}
                  {p.authority && (
                    <div className="mt-2.5">
                      <p className="text-[10px] font-extrabold uppercase tracking-wider text-slate-400 flex items-center gap-1">
                        <ShieldCheck className="w-3 h-3" /> {t('committee.authority')}
                      </p>
                      <p className="text-xs text-slate-600 dark:text-slate-300 mt-0.5 leading-relaxed whitespace-pre-line">{p.authority}</p>
                    </div>
                  )}

                  {p.holder_phone && (
                    <a href={`tel:${toDialable(p.holder_phone)}`}
                      className="mt-3 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 text-xs font-bold hover:bg-emerald-500/20 transition">
                      <Phone className="w-3.5 h-3.5" /> {formatPhone(p.holder_phone)}
                    </a>
                  )}
                </div>
              ))}
            </div>
          </div>
        ))
      )}

      <VolunteerPanel />
      <VolunteerDirectory />

      {showForm && (
        <div className="fixed inset-0 z-[75] bg-slate-950/60 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white dark:bg-slate-800 rounded-3xl shadow-2xl border border-slate-200 dark:border-slate-700 w-full max-w-lg my-auto">
            <div className="flex items-center justify-between p-5 border-b border-slate-100 dark:border-slate-700">
              <h4 className="font-extrabold text-slate-900 dark:text-white text-base flex items-center gap-2">
                <Landmark className="w-5 h-5 text-indigo-500" />
                {editing ? t('committee.editTitle') : t('committee.addTitle')}
              </h4>
              <button type="button" onClick={() => setShowForm(false)} className="text-slate-400 hover:text-slate-600 p-1.5 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-700">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={submit} className="p-5 space-y-4 max-h-[70vh] overflow-y-auto">
              <div className="grid grid-cols-3 gap-3">
                <div className="col-span-2">
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">{t('committee.positionTitle')} *</label>
                  <input type="text" value={form.title} onChange={e => field('title', e.target.value)}
                    placeholder={t('committee.positionPlaceholder')} className={inputCls} />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">{t('committee.rank')}</label>
                  <input type="number" min="1" max="99" value={form.rank} onChange={e => field('rank', e.target.value)} className={inputCls} />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">{t('committee.holder')}</label>
                  <input type="text" value={form.holder_name} onChange={e => field('holder_name', e.target.value)}
                    placeholder={t('committee.holderPlaceholder')} className={inputCls} />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">{t('emergency.phone')}</label>
                  <input type="tel" value={form.holder_phone} onChange={e => field('holder_phone', e.target.value)}
                    placeholder="+91 98200 12345" className={inputCls} />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">{t('committee.responsibilities')}</label>
                <textarea rows={3} value={form.responsibilities} onChange={e => field('responsibilities', e.target.value)}
                  placeholder={t('committee.responsibilitiesPlaceholder')} className={inputCls} />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">{t('committee.authority')}</label>
                <textarea rows={2} value={form.authority} onChange={e => field('authority', e.target.value)}
                  placeholder={t('committee.authorityPlaceholder')} className={inputCls} />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">{t('committee.termStart')}</label>
                  <input type="date" value={form.term_start} onChange={e => field('term_start', e.target.value)} className={inputCls} />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">{t('committee.termEnd')}</label>
                  <input type="date" value={form.term_end} onChange={e => field('term_end', e.target.value)} className={inputCls} />
                </div>
              </div>

              <label className="flex items-start gap-2.5 p-3 rounded-xl bg-rose-500/5 border border-rose-200 dark:border-rose-900/40 cursor-pointer">
                <input type="checkbox" checked={form.notify_on_emergency}
                  onChange={e => field('notify_on_emergency', e.target.checked)}
                  className="mt-0.5 w-4 h-4 accent-rose-600" />
                <span className="text-xs text-slate-700 dark:text-slate-200">
                  <span className="font-bold flex items-center gap-1"><Siren className="w-3.5 h-3.5 text-rose-500" /> {t('committee.emergencyDuty')}</span>
                  <span className="block text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">{t('committee.emergencyDutyHint')}</span>
                </span>
              </label>

              <div className="flex justify-end gap-2 pt-2 border-t border-slate-100 dark:border-slate-700">
                <button type="button" onClick={() => setShowForm(false)}
                  className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700">
                  {t('common.cancel')}
                </button>
                <button type="submit" disabled={saving}
                  className="px-5 py-2 rounded-xl text-xs font-bold bg-indigo-600 hover:bg-indigo-700 text-white shadow-md disabled:opacity-60 flex items-center gap-1.5">
                  {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : t('common.save')}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
