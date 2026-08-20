import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { INACTIVE_REASONS, retirePatch } from '../../lib/memberStatus';
import { UserMinus, X, Home, Heart, Flower2, CircleDashed } from 'lucide-react';

/**
 * Asks why a member is leaving the household before retiring them.
 *
 * The reason is not paperwork. It decides what the app stops doing: a member
 * who has moved away should no longer appear in a headcount, and a member who
 * has died must never again be sent a birthday wish. Recording only "inactive"
 * would leave the app unable to tell those apart.
 *
 * Nothing is deleted. Their awards, the events they attended and their place
 * in the household's history all stay exactly as they are.
 */

const REASON_ICON = {
  moved: Home,
  married: Heart,
  deceased: Flower2,
  other: CircleDashed,
};

export const MemberStatusModal = ({ member, onConfirm, onClose }) => {
  const { t } = useTranslation();
  const [reason, setReason] = useState('moved');
  const [note, setNote] = useState('');
  const [saving, setSaving] = useState(false);

  if (!member) return null;

  const submit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      // `mutate` reports failures through a toast and returns false. Closing
      // regardless would dismiss the toast along with the form.
      const saved = await onConfirm(retirePatch(reason, note));
      if (saved) onClose();
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-white dark:bg-slate-800 rounded-3xl shadow-2xl border border-slate-200 dark:border-slate-700 w-full max-w-md overflow-hidden animate-in fade-in zoom-in-95 duration-200">
        <div className="flex items-center justify-between p-5 border-b border-slate-100 dark:border-slate-700">
          <h2 className="font-extrabold text-slate-900 dark:text-white text-lg flex items-center gap-2">
            <UserMinus className="w-5 h-5 text-amber-500" />
            {t('memberStatus.title', { name: member.full_name })}
          </h2>
          <button onClick={onClose} className="text-slate-400 hover:text-slate-600 p-1.5 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-700">
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={submit} className="p-5 space-y-4">
          <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-relaxed">
            {t('memberStatus.intro')}
          </p>

          <div className="space-y-2">
            {INACTIVE_REASONS.map(id => {
              const Icon = REASON_ICON[id];
              const on = reason === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => setReason(id)}
                  aria-pressed={on}
                  className={`w-full p-3 rounded-2xl transition flex items-center gap-3 border text-left ${
                    on
                      ? 'bg-amber-50 dark:bg-amber-950/30 border-amber-400 text-amber-900 dark:text-amber-100'
                      : 'bg-slate-50 dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
                  }`}
                >
                  <Icon className={`w-4 h-4 shrink-0 ${on ? 'text-amber-600' : 'text-slate-400'}`} />
                  <span className="min-w-0">
                    <span className="block text-xs font-bold">{t(`memberStatus.reasons.${id}`)}</span>
                    <span className="block text-[11px] opacity-70">{t(`memberStatus.reasonHint.${id}`)}</span>
                  </span>
                </button>
              );
            })}
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
              {t('memberStatus.note')}
            </label>
            <input
              type="text"
              value={note}
              onChange={e => setNote(e.target.value)}
              placeholder={t('memberStatus.notePlaceholder')}
              className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm focus:outline-none focus:ring-2 focus:ring-amber-500"
            />
          </div>

          <div className="flex justify-end gap-2 pt-2 border-t border-slate-100 dark:border-slate-700">
            <button type="button" onClick={onClose} className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700">
              {t('common.cancel')}
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-5 py-2 rounded-xl text-xs font-bold bg-amber-600 hover:bg-amber-700 disabled:opacity-60 text-white shadow-md"
            >
              {t('memberStatus.confirm')}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
