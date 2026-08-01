import React, { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../context/AuthContext';
import { optionLabel } from '../lib/validators';
import { buildCelebrations } from '../lib/celebrations';
import {
  Home, Users, Calendar, ShieldAlert, BarChart3, FileSpreadsheet,
  Droplets, Briefcase, GraduationCap, MapPin, Heart, Cake, UserCheck, Sparkles,
} from 'lucide-react';

/** Tally rows into [key, count] pairs, skipping blanks, largest first. */
const tally = (rows, pick) => {
  const counts = new Map();
  for (const row of rows) {
    const key = pick(row);
    if (!key) continue;
    counts.set(key, (counts.get(key) || 0) + 1);
  }
  return [...counts.entries()].sort((a, b) => b[1] - a[1]);
};

/** Horizontal bar — the shared vocabulary for every breakdown below. */
const Bar = ({ label, count, total, tone = 'bg-indigo-500' }) => {
  const pct = total ? Math.round((count / total) * 100) : 0;
  return (
    <div>
      <div className="flex items-center justify-between text-xs mb-1">
        <span className="font-semibold text-slate-700 dark:text-slate-200 truncate pr-2">{label}</span>
        <span className="text-slate-500 dark:text-slate-400 shrink-0 tabular-nums">
          {count} <span className="text-slate-400">· {pct}%</span>
        </span>
      </div>
      <div className="h-2 rounded-full bg-slate-100 dark:bg-slate-700 overflow-hidden">
        <div className={`h-full rounded-full ${tone} transition-all duration-500`} style={{ width: `${pct}%` }} />
      </div>
    </div>
  );
};

const Panel = ({ icon: Icon, iconTone, title, subtitle, children }) => (
  <div className="bg-white dark:bg-slate-800 rounded-3xl p-5 border border-slate-200 dark:border-slate-700 shadow-sm">
    <div className="border-b border-slate-100 dark:border-slate-700 pb-3 mb-4">
      <h3 className="font-extrabold text-slate-900 dark:text-white text-sm flex items-center gap-2">
        <Icon className={`w-4 h-4 ${iconTone}`} /> {title}
      </h3>
      {subtitle && <p className="text-[11px] text-slate-400 mt-0.5">{subtitle}</p>}
    </div>
    <div className="space-y-3">{children}</div>
  </div>
);

const Stat = ({ icon: Icon, iconTone, label, value, hint, valueTone }) => (
  <div className="p-4 bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-sm">
    <div className="flex items-center justify-between text-slate-400 mb-1">
      <span className="text-xs font-semibold truncate pr-1">{label}</span>
      <Icon className={`w-4 h-4 shrink-0 ${iconTone}`} />
    </div>
    <div className={`text-2xl font-black ${valueTone || 'text-slate-900 dark:text-white'}`}>{value}</div>
    {hint && <span className="text-[11px] text-slate-500 dark:text-slate-400 font-medium">{hint}</span>}
  </div>
);

export const AdminDashboardView = () => {
  const { t } = useTranslation();
  const {
    allFamilyMembers, allFamilies, events, registrationRequests,
    celebrationDates, wishes, currentRole, setActiveTab,
  } = useAuth();

  const isAdmin = ['super_admin', 'admin'].includes(currentRole);

  const s = useMemo(() => {
    const members = allFamilyMembers || [];
    const families = allFamilies || [];
    const total = members.length;

    const withAge = members.filter(m => Number.isFinite(m.age) && m.age > 0);
    const avgAge = withAge.length
      ? Math.round(withAge.reduce((a, m) => a + m.age, 0) / withAge.length)
      : 0;

    return {
      total,
      families: families.length,
      avgHousehold: families.length ? (total / families.length).toFixed(1) : '0',
      avgAge,
      pending: (registrationRequests || []).filter(r => r.status === 'pending').length,
      headcount: (events || []).reduce((a, e) => a + (e.total_headcount || 0), 0),
      wishesSent: (wishes || []).length,
      // How much of the roster has claimed a login — whether the platform is
      // actually reaching households, rather than just holding their data.
      withLogin: members.filter(m => m.user_id).length,
      celebrations: buildCelebrations(celebrationDates || [], new Date(), 30).length,

      age: [
        { label: t('adminDash.ageChildren'), n: members.filter(m => m.age > 0 && m.age <= 12).length, tone: 'bg-sky-500' },
        { label: t('adminDash.ageYouth'), n: members.filter(m => m.age >= 13 && m.age <= 25).length, tone: 'bg-emerald-500' },
        { label: t('adminDash.ageAdults'), n: members.filter(m => m.age >= 26 && m.age <= 50).length, tone: 'bg-indigo-500' },
        { label: t('adminDash.ageSeniors'), n: members.filter(m => m.age >= 51).length, tone: 'bg-amber-500' },
      ],
      gender: [
        { label: t('adminDash.male'), n: members.filter(m => m.gender === 'Male').length, tone: 'bg-blue-500' },
        { label: t('adminDash.female'), n: members.filter(m => m.gender === 'Female').length, tone: 'bg-rose-500' },
        { label: t('profile.other'), n: members.filter(m => m.gender === 'Other').length, tone: 'bg-slate-400' },
      ],
      marital: [
        { label: t('profile.single'), n: members.filter(m => m.marital_status === 'single').length },
        { label: t('profile.married'), n: members.filter(m => m.marital_status === 'married').length },
        { label: t('profile.divorced'), n: members.filter(m => m.marital_status === 'divorced').length },
        { label: t('profile.widowed'), n: members.filter(m => m.marital_status === 'widowed').length },
      ],
      // Real figures from the village/taluka captured at registration. What
      // stood here before was a hardcoded list of zones that no longer exist.
      taluka: tally(families, f => f.taluka).slice(0, 8),
      village: tally(families, f => f.village).slice(0, 8),
      blood: tally(members, m => m.blood_group),
      occupation: tally(members, m => m.occupation_category).slice(0, 8),
      education: tally(members, m => m.education_level).slice(0, 6),
    };
  }, [allFamilyMembers, allFamilies, events, registrationRequests, celebrationDates, wishes, t]);

  if (!isAdmin) {
    return (
      <div className="text-center py-16">
        <ShieldAlert className="w-12 h-12 mx-auto text-slate-400 mb-3" />
        <h3 className="font-bold text-slate-600 dark:text-slate-300">{t('adminDash.restricted')}</h3>
        <p className="text-sm text-slate-500 mt-1">{t('adminDash.restrictedBody')}</p>
      </div>
    );
  }

  return (
    <div className="space-y-6 animate-in fade-in duration-200">

      {/* Top Banner */}
      <div className="bg-gradient-to-r from-indigo-900 via-violet-900 to-slate-900 rounded-3xl p-5 text-white shadow-xl flex items-center justify-between gap-4">
        <div className="min-w-0">
          <span className="bg-indigo-500/30 text-indigo-200 border border-indigo-400/30 text-[10px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-md">
            {t('adminDash.badge')}
          </span>
          <h2 className="text-xl sm:text-2xl font-extrabold tracking-tight mt-1 flex items-center gap-2">
            <BarChart3 className="w-6 h-6 text-indigo-400 shrink-0" /> {t('adminDash.title')}
          </h2>
          <p className="text-xs sm:text-sm text-indigo-200 mt-1">{t('adminDash.subtitle')}</p>
        </div>
        <button
          onClick={() => setActiveTab('admin-reports')}
          className="bg-indigo-600 hover:bg-indigo-700 text-white px-4 py-2.5 rounded-2xl shadow-lg font-bold text-xs flex items-center gap-2 shrink-0 transition hover:scale-105 active:scale-95 border border-indigo-400/30"
        >
          <FileSpreadsheet className="w-4 h-4" />
          <span className="hidden sm:inline">{t('adminDash.reportsExport')}</span>
        </button>
      </div>

      {/* Headline numbers */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <Stat icon={Home} iconTone="text-indigo-500" label={t('adminDash.totalHouseholds')} value={s.families} hint={t('adminDash.registeredFamilies')} />
        <Stat icon={Users} iconTone="text-violet-500" label={t('adminDash.totalPopulation')} value={s.total} hint={t('adminDash.avgHousehold', { size: s.avgHousehold })} />
        <Stat icon={Cake} iconTone="text-amber-500" label={t('adminDash.celebrations30')} value={s.celebrations} hint={t('adminDash.next30Days')} />
        <Stat
          icon={ShieldAlert}
          iconTone="text-amber-500"
          label={t('adminDash.pendingApproval')}
          value={s.pending}
          hint={t('adminDash.registrationQueue')}
          valueTone={s.pending > 0 ? 'text-amber-600 dark:text-amber-400' : undefined}
        />
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <Stat
          icon={UserCheck}
          iconTone="text-emerald-500"
          label={t('adminDash.digitalAdoption')}
          value={`${s.total ? Math.round((s.withLogin / s.total) * 100) : 0}%`}
          hint={t('adminDash.membersWithLogin', { count: s.withLogin })}
        />
        <Stat icon={Calendar} iconTone="text-emerald-500" label={t('adminDash.confirmedRsvps')} value={s.headcount} hint={t('adminDash.eventAttendees')} />
        <Stat icon={Sparkles} iconTone="text-rose-500" label={t('adminDash.wishesSent')} value={s.wishesSent} hint={t('adminDash.thisYear')} />
        <Stat icon={Users} iconTone="text-sky-500" label={t('adminDash.averageAge')} value={s.avgAge || '—'} hint={t('adminDash.years')} />
      </div>

      {/* Blood group registry gets its own full-width panel: in an emergency
          this is the single most useful thing the directory holds. */}
      {s.blood.length > 0 && (
        <div className="bg-gradient-to-r from-rose-500/5 to-transparent rounded-3xl p-5 border border-rose-200 dark:border-rose-900/40">
          <h3 className="font-extrabold text-slate-900 dark:text-white text-sm flex items-center gap-2 mb-1">
            <Droplets className="w-4 h-4 text-rose-500" /> {t('adminDash.bloodRegistry')}
          </h3>
          <p className="text-[11px] text-slate-500 dark:text-slate-400 mb-4">{t('adminDash.bloodRegistryHint')}</p>
          <div className="grid grid-cols-4 sm:grid-cols-8 gap-2">
            {s.blood.map(([group, count]) => (
              <div key={group} className="text-center p-2.5 rounded-2xl bg-white dark:bg-slate-800 border border-rose-200/60 dark:border-rose-900/40">
                <div className="text-base font-black text-rose-600 dark:text-rose-400">{group}</div>
                <div className="text-lg font-extrabold text-slate-900 dark:text-white tabular-nums">{count}</div>
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">

        <Panel icon={Users} iconTone="text-indigo-500" title={t('adminDash.ageDistribution')}>
          {s.age.map(a => <Bar key={a.label} label={a.label} count={a.n} total={s.total} tone={a.tone} />)}
        </Panel>

        <Panel icon={Users} iconTone="text-blue-500" title={t('adminDash.genderSplit')}>
          {s.gender.filter(g => g.n > 0).map(g => <Bar key={g.label} label={g.label} count={g.n} total={s.total} tone={g.tone} />)}
        </Panel>

        <Panel icon={MapPin} iconTone="text-emerald-500" title={t('adminDash.byTaluka')} subtitle={t('adminDash.householdsCounted')}>
          {s.taluka.length === 0
            ? <p className="text-xs text-slate-400 py-4 text-center">{t('adminDash.noData')}</p>
            : s.taluka.map(([name, n]) => <Bar key={name} label={name} count={n} total={s.families} tone="bg-emerald-500" />)}
        </Panel>

        <Panel icon={MapPin} iconTone="text-teal-500" title={t('adminDash.byVillage')} subtitle={t('adminDash.householdsCounted')}>
          {s.village.length === 0
            ? <p className="text-xs text-slate-400 py-4 text-center">{t('adminDash.noData')}</p>
            : s.village.map(([name, n]) => <Bar key={name} label={name} count={n} total={s.families} tone="bg-teal-500" />)}
        </Panel>

        <Panel icon={Briefcase} iconTone="text-violet-500" title={t('adminDash.occupationMix')}>
          {s.occupation.length === 0
            ? <p className="text-xs text-slate-400 py-4 text-center">{t('adminDash.noData')}</p>
            : s.occupation.map(([name, n]) => (
                <Bar key={name} label={optionLabel('occupation', name)} count={n} total={s.total} tone="bg-violet-500" />
              ))}
        </Panel>

        <Panel icon={GraduationCap} iconTone="text-blue-500" title={t('adminDash.educationLevels')}>
          {s.education.length === 0
            ? <p className="text-xs text-slate-400 py-4 text-center">{t('adminDash.noData')}</p>
            : s.education.map(([name, n]) => (
                <Bar key={name} label={optionLabel('educationLevel', name)} count={n} total={s.total} tone="bg-blue-500" />
              ))}
        </Panel>

        <Panel icon={Heart} iconTone="text-rose-500" title={t('adminDash.maritalStatus')}>
          {s.marital.filter(m => m.n > 0).map(m => <Bar key={m.label} label={m.label} count={m.n} total={s.total} tone="bg-rose-400" />)}
        </Panel>

        <Panel icon={Home} iconTone="text-amber-500" title={t('adminDash.householdRoster')}>
          <Bar label={t('adminDash.membersWithLoginShort')} count={s.withLogin} total={s.total} tone="bg-emerald-500" />
          <Bar label={t('adminDash.rosterOnly')} count={s.total - s.withLogin} total={s.total} tone="bg-slate-400" />
        </Panel>

      </div>
    </div>
  );
};
