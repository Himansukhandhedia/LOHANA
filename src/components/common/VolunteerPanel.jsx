import React, { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { HandHeart, Siren, Loader2, Check, X } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { VOLUNTEER_SKILL_GROUPS, hasEmergencySkill } from '../../lib/volunteerSkills';
import { toDialable } from '../../lib/phone';

/**
 * A member's own offer of help.
 *
 * Skills are what makes this useful — "I can help" tells the samaj nothing,
 * "I have an ambulance" or "I am an advocate" tells them exactly who to ring.
 */
export const VolunteerPanel = () => {
  const { t } = useTranslation();
  const { myVolunteer, saveVolunteer, withdrawVolunteer, currentUser } = useAuth();

  const [open, setOpen] = useState(false);
  const [skills, setSkills] = useState([]);
  const [otherSkill, setOtherSkill] = useState('');
  const [availability, setAvailability] = useState('');
  const [phone, setPhone] = useState('');
  const [responder, setResponder] = useState(false);
  const [saving, setSaving] = useState(false);

  // Reload the form whenever the stored registration changes.
  useEffect(() => {
    setSkills(myVolunteer?.skills || []);
    setOtherSkill(myVolunteer?.other_skill || '');
    setAvailability(myVolunteer?.availability || '');
    setPhone(myVolunteer?.contact_phone || currentUser?.phone || '');
    setResponder(Boolean(myVolunteer?.emergency_responder));
  }, [myVolunteer, currentUser?.phone]);

  const toggle = (key) =>
    setSkills(prev => (prev.includes(key) ? prev.filter(s => s !== key) : [...prev, key]));

  const submit = async (e) => {
    e.preventDefault();
    setSaving(true);
    const ok = await saveVolunteer({
      skills,
      other_skill: otherSkill.trim(),
      availability: availability.trim(),
      contact_phone: phone ? toDialable(phone) : null,
      emergency_responder: responder,
      is_active: true,
    });
    setSaving(false);
    if (ok) setOpen(false);
  };

  const registered = Boolean(myVolunteer);

  return (
    <section className="bg-white dark:bg-slate-800 rounded-3xl border border-emerald-200 dark:border-emerald-900/40 p-5">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h3 className="font-extrabold text-slate-900 dark:text-white text-sm flex items-center gap-2">
            <HandHeart className="w-4 h-4 text-emerald-500" /> {t('volunteer.heading')}
          </h3>
          <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 leading-relaxed">
            {t('volunteer.hint')}
          </p>
        </div>
        <button
          type="button"
          onClick={() => setOpen(v => !v)}
          className="shrink-0 px-3 py-1.5 rounded-xl bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border border-emerald-500/20 text-xs font-bold hover:bg-emerald-500/20 transition"
        >
          {registered ? t('volunteer.edit') : t('volunteer.register')}
        </button>
      </div>

      {registered && !open && (
        <div className="mt-4 flex flex-wrap gap-1.5">
          {(myVolunteer.skills || []).map(s => (
            <span key={s} className="px-2.5 py-1 rounded-full bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 text-[11px] font-semibold">
              {t(`volunteerSkills.${s}`, { defaultValue: s })}
            </span>
          ))}
          {myVolunteer.other_skill && (
            <span className="px-2.5 py-1 rounded-full bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-300 text-[11px] font-semibold">
              {myVolunteer.other_skill}
            </span>
          )}
          {myVolunteer.emergency_responder && (
            <span className="px-2.5 py-1 rounded-full bg-rose-500/10 text-rose-600 dark:text-rose-400 text-[11px] font-bold flex items-center gap-1">
              <Siren className="w-3 h-3" /> {t('volunteer.onCall')}
            </span>
          )}
        </div>
      )}

      {open && (
        <form onSubmit={submit} className="mt-4 space-y-4">
          {VOLUNTEER_SKILL_GROUPS.map(group => (
            <div key={group.key}>
              <p className="text-[10px] font-extrabold uppercase tracking-wider text-slate-400 mb-2">
                {t(`volunteerGroups.${group.key}`)}
              </p>
              <div className="flex flex-wrap gap-1.5">
                {group.skills.map(skill => {
                  const on = skills.includes(skill.key);
                  return (
                    <button
                      key={skill.key}
                      type="button"
                      onClick={() => toggle(skill.key)}
                      className={`px-3 py-1.5 rounded-full text-[11px] font-semibold border transition flex items-center gap-1 ${
                        on
                          ? 'bg-emerald-600 text-white border-emerald-600'
                          : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:border-emerald-400'
                      }`}
                    >
                      {on && <Check className="w-3 h-3" />}
                      {t(`volunteerSkills.${skill.key}`)}
                      {skill.emergency && <Siren className={`w-2.5 h-2.5 ${on ? 'text-white/80' : 'text-rose-400'}`} />}
                    </button>
                  );
                })}
              </div>
            </div>
          ))}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <input
              type="text" value={otherSkill} onChange={e => setOtherSkill(e.target.value)}
              placeholder={t('volunteer.otherPlaceholder')}
              className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
            />
            <input
              type="tel" value={phone} onChange={e => setPhone(e.target.value)}
              placeholder={t('volunteer.phonePlaceholder')}
              className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
            />
          </div>

          <input
            type="text" value={availability} onChange={e => setAvailability(e.target.value)}
            placeholder={t('volunteer.availabilityPlaceholder')}
            className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
          />

          <label className={`flex items-start gap-2.5 p-3 rounded-xl border cursor-pointer transition ${
            responder ? 'bg-rose-500/10 border-rose-300 dark:border-rose-800' : 'bg-slate-50 dark:bg-slate-900 border-slate-200 dark:border-slate-700'
          }`}>
            <input type="checkbox" checked={responder} onChange={e => setResponder(e.target.checked)} className="mt-0.5 w-4 h-4 accent-rose-600" />
            <span className="text-xs text-slate-700 dark:text-slate-200">
              <span className="font-bold flex items-center gap-1"><Siren className="w-3.5 h-3.5 text-rose-500" /> {t('volunteer.onCallLabel')}</span>
              <span className="block text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">{t('volunteer.onCallHint')}</span>
            </span>
          </label>

          {responder && !hasEmergencySkill(skills) && (
            <p className="text-[11px] text-amber-600 dark:text-amber-400">{t('volunteer.noEmergencySkill')}</p>
          )}

          <div className="flex justify-between gap-2 pt-2 border-t border-slate-100 dark:border-slate-700">
            {registered ? (
              <button type="button" onClick={() => { withdrawVolunteer(); setOpen(false); }}
                className="px-3 py-2 rounded-xl text-xs font-semibold text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/30 flex items-center gap-1.5">
                <X className="w-3.5 h-3.5" /> {t('volunteer.withdraw')}
              </button>
            ) : <span />}
            <div className="flex gap-2">
              <button type="button" onClick={() => setOpen(false)}
                className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700">
                {t('common.cancel')}
              </button>
              <button type="submit" disabled={saving}
                className="px-5 py-2 rounded-xl text-xs font-bold bg-emerald-600 hover:bg-emerald-700 text-white shadow-md disabled:opacity-60 flex items-center gap-1.5">
                {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : t('common.save')}
              </button>
            </div>
          </div>
        </form>
      )}
    </section>
  );
};
