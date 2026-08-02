import React, { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Users, Phone, Siren, Search } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { VOLUNTEER_SKILL_GROUPS, EMERGENCY_SKILLS } from '../../lib/volunteerSkills';
import { toDialable, formatPhone } from '../../lib/phone';
import { matchesAny } from '../../lib/textSearch';

/**
 * Who in the samaj can help, and with what.
 *
 * The filter defaults to emergency-capable skills, because the question this
 * screen usually answers in a hurry is "who is a doctor" or "who has an
 * ambulance" — not "who can take photographs".
 */
export const VolunteerDirectory = () => {
  const { t } = useTranslation();
  const { volunteers, registeredUsers } = useAuth();
  const [filter, setFilter] = useState('emergency');
  const [query, setQuery] = useState('');

  const nameById = useMemo(
    () => new Map((registeredUsers || []).map(u => [u.id, u.full_name])),
    [registeredUsers]
  );

  const rows = useMemo(() => {
    let list = (volunteers || []).filter(v => v.is_active);

    if (filter === 'emergency') {
      list = list.filter(v => v.emergency_responder || (v.skills || []).some(s => EMERGENCY_SKILLS.has(s)));
    } else if (filter !== 'all') {
      const group = VOLUNTEER_SKILL_GROUPS.find(g => g.key === filter);
      const keys = new Set((group?.skills || []).map(s => s.key));
      list = list.filter(v => (v.skills || []).some(s => keys.has(s)));
    }

    if (query.trim()) {
      list = list.filter(v =>
        matchesAny(
          [
            nameById.get(v.profile_id),
            v.other_skill,
            ...(v.skills || []).map(s => t(`volunteerSkills.${s}`, { defaultValue: s })),
            ...(v.skills || []),
          ],
          query
        )
      );
    }

    // On-call responders first — they are the ones worth ringing.
    return list.sort((a, b) => Number(b.emergency_responder) - Number(a.emergency_responder));
  }, [volunteers, filter, query, nameById, t]);

  if ((volunteers || []).length === 0) return null;

  const chips = [
    { key: 'emergency', label: t('volunteer.filterEmergency') },
    ...VOLUNTEER_SKILL_GROUPS.map(g => ({ key: g.key, label: t(`volunteerGroups.${g.key}`) })),
    { key: 'all', label: t('volunteer.filterAll') },
  ];

  return (
    <section className="bg-white dark:bg-slate-800 rounded-3xl border border-slate-200 dark:border-slate-700 p-5">
      <h3 className="font-extrabold text-slate-900 dark:text-white text-sm flex items-center gap-2 mb-3">
        <Users className="w-4 h-4 text-indigo-500" /> {t('volunteer.directoryHeading')}
      </h3>

      <div className="relative mb-3">
        <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
        <input
          type="text"
          value={query}
          onChange={e => setQuery(e.target.value)}
          placeholder={t('volunteer.searchPlaceholder')}
          className="w-full pl-9 pr-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
        />
      </div>

      <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-2">
        {chips.map(c => (
          <button
            key={c.key}
            type="button"
            onClick={() => setFilter(c.key)}
            className={`px-3 py-1.5 rounded-xl text-[11px] font-bold whitespace-nowrap border transition ${
              filter === c.key
                ? 'bg-indigo-600 text-white border-indigo-600'
                : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:bg-slate-50'
            }`}
          >
            {c.label}
          </button>
        ))}
      </div>

      {rows.length === 0 ? (
        <p className="text-xs text-slate-400 py-6 text-center">{t('volunteer.noneMatch')}</p>
      ) : (
        <div className="space-y-2 mt-2">
          {rows.map(v => (
            <div key={v.id} className="flex items-start gap-3 p-3 rounded-2xl bg-slate-50 dark:bg-slate-900/50 border border-slate-200 dark:border-slate-700">
              <div className="min-w-0 flex-1">
                <p className="font-bold text-sm text-slate-900 dark:text-white truncate flex items-center gap-1.5">
                  {nameById.get(v.profile_id) || t('panic.aMember')}
                  {v.emergency_responder && <Siren className="w-3.5 h-3.5 text-rose-500 shrink-0" />}
                </p>
                <div className="flex flex-wrap gap-1 mt-1">
                  {(v.skills || []).map(s => (
                    <span key={s} className={`px-2 py-0.5 rounded-full text-[10px] font-semibold ${
                      EMERGENCY_SKILLS.has(s)
                        ? 'bg-rose-500/10 text-rose-600 dark:text-rose-400'
                        : 'bg-slate-200 dark:bg-slate-700 text-slate-600 dark:text-slate-300'
                    }`}>
                      {t(`volunteerSkills.${s}`, { defaultValue: s })}
                    </span>
                  ))}
                  {v.other_skill && (
                    <span className="px-2 py-0.5 rounded-full bg-slate-200 dark:bg-slate-700 text-slate-600 dark:text-slate-300 text-[10px] font-semibold">
                      {v.other_skill}
                    </span>
                  )}
                </div>
                {v.availability && (
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1">{v.availability}</p>
                )}
              </div>

              {v.contact_phone && (
                <a href={`tel:${toDialable(v.contact_phone)}`}
                  className="shrink-0 px-2.5 py-2 rounded-xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 hover:bg-emerald-500/20 transition flex items-center gap-1.5 text-[11px] font-bold">
                  <Phone className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">{formatPhone(v.contact_phone)}</span>
                </a>
              )}
            </div>
          ))}
        </div>
      )}
    </section>
  );
};
