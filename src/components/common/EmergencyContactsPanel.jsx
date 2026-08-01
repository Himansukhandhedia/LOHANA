import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { PhoneCall, Plus, Trash2, Pencil, X, ShieldAlert, Loader2 } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { toDialable, formatPhone } from '../../lib/phone';
import { validatePhone, validateRequired, fieldLabel } from '../../lib/validators';

const EMPTY = { full_name: '', relation: '', phone: '', priority: 1 };

/**
 * The household's emergency numbers — what a QR scan surfaces to a stranger.
 *
 * Only the head edits, matching the roster. Everyone else in the household
 * can see them, because knowing who to ring is the point.
 */
export const EmergencyContactsPanel = () => {
  const { t } = useTranslation();
  const {
    emergencyContacts, isHouseholdHead,
    addEmergencyContact, editEmergencyContact, removeEmergencyContact,
  } = useAuth();

  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(EMPTY);
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);

  const contacts = emergencyContacts || [];

  const open = (contact) => {
    setEditing(contact || null);
    setForm(contact
      ? { full_name: contact.full_name, relation: contact.relation || '', phone: contact.phone, priority: contact.priority }
      : { ...EMPTY, priority: contacts.length + 1 });
    setErrors({});
    setShowForm(true);
  };

  const submit = async (e) => {
    e.preventDefault();
    const next = {};
    const nameErr = validateRequired(form.full_name, fieldLabel('Full name'));
    if (nameErr) next.full_name = nameErr;
    const phoneErr = validatePhone(form.phone);
    if (phoneErr) next.phone = phoneErr;
    if (Object.keys(next).length) { setErrors(next); return; }

    setSaving(true);
    const payload = {
      full_name: form.full_name.trim(),
      relation: form.relation.trim(),
      phone: toDialable(form.phone),
      priority: Number(form.priority) || 1,
    };
    const ok = editing
      ? await editEmergencyContact(editing.id, payload)
      : await addEmergencyContact(payload);
    setSaving(false);
    if (ok) { setShowForm(false); setEditing(null); setForm(EMPTY); }
  };

  return (
    <section className="bg-white dark:bg-slate-800 rounded-3xl border border-rose-200 dark:border-rose-900/40 p-5">
      <div className="flex items-start justify-between gap-3 mb-1">
        <h3 className="font-extrabold text-slate-900 dark:text-white text-sm flex items-center gap-2">
          <ShieldAlert className="w-4 h-4 text-rose-500" /> {t('emergency.heading')}
        </h3>
        {isHouseholdHead && (
          <button
            type="button"
            onClick={() => open(null)}
            className="shrink-0 px-2.5 py-1.5 rounded-xl bg-rose-500/10 text-rose-600 dark:text-rose-400 border border-rose-500/20 text-xs font-bold hover:bg-rose-500/20 transition flex items-center gap-1"
          >
            <Plus className="w-3.5 h-3.5" /> {t('emergency.add')}
          </button>
        )}
      </div>
      <p className="text-[11px] text-slate-500 dark:text-slate-400 mb-4 leading-relaxed">
        {t('emergency.hint')}
      </p>

      {contacts.length === 0 ? (
        <p className="text-xs text-slate-400 py-4 text-center">
          {isHouseholdHead ? t('emergency.emptyHead') : t('emergency.empty')}
        </p>
      ) : (
        <div className="space-y-2">
          {contacts.map((c, i) => (
            <div
              key={c.id}
              className="flex items-center gap-3 p-3 rounded-2xl bg-slate-50 dark:bg-slate-900/50 border border-slate-200 dark:border-slate-700"
            >
              <span className="w-6 h-6 rounded-full bg-rose-500/15 text-rose-600 dark:text-rose-400 text-[11px] font-black flex items-center justify-center shrink-0">
                {i + 1}
              </span>
              <div className="min-w-0 flex-1">
                <p className="font-bold text-sm text-slate-900 dark:text-white truncate">{c.full_name}</p>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                  {c.relation ? `${c.relation} · ` : ''}{formatPhone(c.phone)}
                </p>
              </div>
              <a
                href={`tel:${toDialable(c.phone)}`}
                aria-label={t('directory.call')}
                className="shrink-0 p-2 rounded-xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 hover:bg-emerald-500/20 transition"
              >
                <PhoneCall className="w-4 h-4" />
              </a>
              {isHouseholdHead && (
                <div className="flex items-center gap-0.5 shrink-0">
                  <button type="button" onClick={() => open(c)} aria-label={t('directory.edit')}
                    className="p-1.5 rounded-lg text-slate-400 hover:text-indigo-500 hover:bg-indigo-50 dark:hover:bg-indigo-950/30 transition">
                    <Pencil className="w-3.5 h-3.5" />
                  </button>
                  <button type="button" onClick={() => removeEmergencyContact(c.id)} aria-label={t('gallery.remove')}
                    className="p-1.5 rounded-lg text-slate-400 hover:text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/30 transition">
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {showForm && (
        <div className="fixed inset-0 z-[75] bg-slate-950/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-800 rounded-3xl shadow-2xl border border-slate-200 dark:border-slate-700 w-full max-w-md">
            <div className="flex items-center justify-between p-5 border-b border-slate-100 dark:border-slate-700">
              <h4 className="font-extrabold text-slate-900 dark:text-white text-base flex items-center gap-2">
                <ShieldAlert className="w-5 h-5 text-rose-500" />
                {editing ? t('emergency.editTitle') : t('emergency.addTitle')}
              </h4>
              <button type="button" onClick={() => setShowForm(false)}
                className="text-slate-400 hover:text-slate-600 p-1.5 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-700">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={submit} className="p-5 space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                  {t('emergency.name')} *
                </label>
                <input
                  type="text"
                  value={form.full_name}
                  onChange={e => { setForm(f => ({ ...f, full_name: e.target.value })); setErrors(p => ({ ...p, full_name: null })); }}
                  placeholder={t('emergency.namePlaceholder')}
                  className={`w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-900 border text-sm focus:outline-none focus:ring-2 focus:ring-rose-500 ${errors.full_name ? 'border-rose-500' : 'border-slate-200 dark:border-slate-700'}`}
                />
                {errors.full_name && <p className="text-xs text-rose-500 mt-1">{errors.full_name}</p>}
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                    {t('emergency.relation')}
                  </label>
                  <input
                    type="text"
                    value={form.relation}
                    onChange={e => setForm(f => ({ ...f, relation: e.target.value }))}
                    placeholder={t('emergency.relationPlaceholder')}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm focus:outline-none focus:ring-2 focus:ring-rose-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                    {t('emergency.priority')}
                  </label>
                  <input
                    type="number" min="1" max="99"
                    value={form.priority}
                    onChange={e => setForm(f => ({ ...f, priority: e.target.value }))}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm focus:outline-none focus:ring-2 focus:ring-rose-500"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                  {t('emergency.phone')} *
                </label>
                <input
                  type="tel"
                  value={form.phone}
                  onChange={e => { setForm(f => ({ ...f, phone: e.target.value })); setErrors(p => ({ ...p, phone: null })); }}
                  placeholder="+91 98200 12345"
                  className={`w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-900 border text-sm focus:outline-none focus:ring-2 focus:ring-rose-500 ${errors.phone ? 'border-rose-500' : 'border-slate-200 dark:border-slate-700'}`}
                />
                {errors.phone && <p className="text-xs text-rose-500 mt-1">{errors.phone}</p>}
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t border-slate-100 dark:border-slate-700">
                <button type="button" onClick={() => setShowForm(false)}
                  className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700">
                  {t('common.cancel')}
                </button>
                <button type="submit" disabled={saving}
                  className="px-5 py-2 rounded-xl text-xs font-bold bg-rose-600 hover:bg-rose-700 text-white shadow-md disabled:opacity-60 flex items-center gap-1.5">
                  {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : t('common.save')}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </section>
  );
};
