import React, { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../context/AuthContext';
import { exportToExcel } from '../lib/exportToExcel';
import {
  engagementByEvent, engagementByFamily, recurringQuestions, questionTrend,
  forecastFromMix, pollInsight, awardInsight, countableEvents,
  PERCENT_BANDS, POLL_QUORUM_PCT,
} from '../lib/analytics';
import {
  TrendingUp, Users, Utensils, Vote, Trophy, Download, Printer, ShieldAlert,
  ChevronDown, PhoneCall, AlertTriangle, CheckCircle2, HelpCircle, Scale,
} from 'lucide-react';

/**
 * Administration → Insights.
 *
 * The event report answers "what did this event collect?". This answers the
 * questions a committee argues about between events, which no single event can:
 *
 *   Which families never reply, and how many are we losing?
 *   How much farali should we cook before a single reply has come in?
 *   Did that poll settle anything, or was the turnout too thin to act on?
 *   Are the same households winning the prize every year?
 *
 * Everything shown is derived in `src/lib/analytics.js`, which is pure and
 * tested — these are numbers people spend money on.
 */

const PERIODS = ['all', 'year', 'twelve'];

const TONE = [
  'bg-indigo-500', 'bg-emerald-500', 'bg-amber-500', 'bg-rose-500',
  'bg-violet-500', 'bg-teal-500', 'bg-orange-500', 'bg-sky-500',
];

const VERDICT_TONE = {
  clear: 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/30',
  narrow: 'bg-amber-500/15 text-amber-700 dark:text-amber-300 border-amber-500/30',
  lowTurnout: 'bg-rose-500/15 text-rose-700 dark:text-rose-300 border-rose-500/30',
  tied: 'bg-rose-500/15 text-rose-700 dark:text-rose-300 border-rose-500/30',
  noVotes: 'bg-slate-500/15 text-slate-600 dark:text-slate-300 border-slate-500/30',
};

const VERDICT_ICON = {
  clear: CheckCircle2, narrow: Scale, lowTurnout: AlertTriangle,
  tied: Scale, noVotes: HelpCircle,
};

export const AdminInsightsView = () => {
  const { t, i18n } = useTranslation();
  const {
    events, rsvps, allFamilies, awardSubmissions, currentRole,
  } = useAuth();

  const [period, setPeriod] = useState('all');
  const [questionId, setQuestionId] = useState('');
  const [expected, setExpected] = useState(150);
  const [showNever, setShowNever] = useState(false);

  const isAdmin = ['super_admin', 'admin'].includes(currentRole);

  const since = useMemo(() => {
    const now = new Date();
    if (period === 'year') return new Date(now.getFullYear(), 0, 1);
    if (period === 'twelve') return new Date(now.getFullYear() - 1, now.getMonth(), now.getDate());
    return null;
  }, [period]);

  const familyById = useMemo(
    () => new Map((allFamilies || []).map(f => [f.id, f])),
    [allFamilies]
  );

  const byEvent = useMemo(
    () => engagementByEvent({ events, rsvps, familyCount: (allFamilies || []).length, since }),
    [events, rsvps, allFamilies, since]
  );

  const byFamily = useMemo(
    () => engagementByFamily({ events, rsvps, families: allFamilies, since }),
    [events, rsvps, allFamilies, since]
  );

  const questions = useMemo(() => recurringQuestions(events, since), [events, since]);

  const activeQuestionId = questionId || questions[0]?.id || '';

  const trend = useMemo(
    () => (activeQuestionId
      ? questionTrend({ events, rsvps, questionId: activeQuestionId, since })
      : null),
    [events, rsvps, activeQuestionId, since]
  );

  const polls = useMemo(
    () => countableEvents(events, since)
      .filter(e => e.form_type === 'opinion_poll_feedback')
      .map(e => pollInsight({ event: e, rsvps, familyCount: (allFamilies || []).length }))
      .reverse(),
    [events, rsvps, allFamilies, since]
  );

  const awards = useMemo(
    () => awardInsight({ submissions: awardSubmissions, familyById }),
    [awardSubmissions, familyById]
  );

  if (!isAdmin) {
    return (
      <div className="bg-white dark:bg-slate-800 rounded-3xl border border-slate-200 dark:border-slate-700 p-8 text-center">
        <ShieldAlert className="w-10 h-10 mx-auto text-rose-500 mb-3" />
        <h2 className="font-extrabold text-slate-900 dark:text-white">{t('common.accessDenied')}</h2>
        <p className="text-sm text-slate-500 mt-1">{t('adminDash.restrictedBody')}</p>
      </div>
    );
  }

  const avgRate = byEvent.length
    ? Math.round(byEvent.reduce((a, e) => a + e.rate, 0) / byEvent.length)
    : 0;

  const dateLabel = (iso) => new Date(iso).toLocaleDateString(i18n.language, {
    day: 'numeric', month: 'short', year: 'numeric',
  });

  const exportNever = () => exportToExcel(
    byFamily.never.map(f => ({
      Family_Name: f.name, Village: f.village, Phone: f.phone,
      Events_Missed: f.eligible,
    })),
    'Families_Never_Replied'
  );

  const exportEngagement = () => exportToExcel(
    byFamily.rows.map(f => ({
      Family_Name: f.name, Village: f.village, Phone: f.phone,
      Replied: f.replied, Of_Events: f.eligible, Rate_Percent: f.rate,
    })),
    'Family_Engagement'
  );

  // ---------------------------------------------------------- pieces

  const Panel = ({ icon: Icon, tone, title, subtitle, action, children }) => (
    <section className="print-card bg-white dark:bg-slate-800 rounded-3xl p-5 border border-slate-200 dark:border-slate-700 shadow-sm">
      <div className="border-b border-slate-100 dark:border-slate-700 pb-3 mb-4 flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h2 className="font-extrabold text-slate-900 dark:text-white text-sm flex items-center gap-2">
            <Icon className={`w-4 h-4 ${tone}`} /> {title}
          </h2>
          {subtitle && <p className="text-[11px] text-slate-400 mt-0.5">{subtitle}</p>}
        </div>
        {action}
      </div>
      {children}
    </section>
  );

  const Bar = ({ label, count, total, suffix, tone = 'bg-indigo-500' }) => {
    const share = total ? Math.round((count / total) * 100) : 0;
    return (
      <div>
        <div className="flex items-center justify-between text-xs mb-1 gap-2">
          <span className="font-semibold text-slate-700 dark:text-slate-200 truncate">{label}</span>
          <span className="text-slate-500 dark:text-slate-400 shrink-0 tabular-nums">
            {count}{suffix} <span className="text-slate-400">· {share}%</span>
          </span>
        </div>
        <div className="h-2 rounded-full bg-slate-100 dark:bg-slate-700 overflow-hidden">
          <div className={`print-bar h-full rounded-full ${tone} transition-all duration-500`}
            style={{ width: `${count > 0 ? Math.max(share, 2) : 0}%` }} />
        </div>
      </div>
    );
  };

  const Stat = ({ label, value, hint, tone }) => (
    <div className={`print-card p-3.5 rounded-2xl border ${tone}`}>
      <span className="text-[11px] font-bold opacity-80 block truncate">{label}</span>
      <span className="text-2xl font-black block leading-tight mt-0.5">{value}</span>
      {hint && <span className="text-[10px] opacity-70 block">{hint}</span>}
    </div>
  );

  return (
    <div className="print-sheet space-y-5 animate-in fade-in duration-200">

      <header className="print-card bg-gradient-to-r from-indigo-900 via-violet-900 to-slate-950 rounded-3xl p-5 text-white shadow-xl flex items-start justify-between gap-4">
        <div className="min-w-0">
          <span className="bg-indigo-500/30 text-indigo-200 border border-indigo-400/30 text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-md">
            {t('sidebar.administration')}
          </span>
          <h1 className="text-xl sm:text-2xl font-extrabold tracking-tight mt-1">{t('insights.title')}</h1>
          <p className="text-xs sm:text-sm text-indigo-200 mt-1">{t('insights.subtitle')}</p>
        </div>
        <button
          onClick={() => window.print()}
          className="no-print bg-white/10 hover:bg-white/20 border border-white/25 px-3 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 shrink-0 transition"
        >
          <Printer className="w-4 h-4" /> {t('report.print')}
        </button>
      </header>

      {/* ------------------------------------------------ period ---- */}
      <div className="no-print flex flex-wrap items-center gap-2 bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 p-3">
        <span className="text-[11px] font-extrabold uppercase tracking-wider text-slate-500">
          {t('insights.period')}
        </span>
        {PERIODS.map(p => (
          <button
            key={p}
            onClick={() => setPeriod(p)}
            className={`px-3 py-1.5 rounded-xl text-[11px] font-bold border transition ${
              period === p
                ? 'bg-indigo-600 text-white border-indigo-600'
                : 'bg-slate-50 dark:bg-slate-900 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-700'
            }`}
          >
            {t(`insights.periods.${p}`)}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <Stat
          label={t('insights.eventsHeld')} value={byEvent.length}
          hint={t('insights.inPeriod')}
          tone="bg-indigo-50 dark:bg-indigo-950/40 border-indigo-100 dark:border-indigo-800/40 text-indigo-900 dark:text-indigo-200"
        />
        <Stat
          label={t('insights.avgReplyRate')} value={`${avgRate}%`}
          hint={t('insights.ofAllFamilies')}
          tone="bg-emerald-50 dark:bg-emerald-950/40 border-emerald-100 dark:border-emerald-800/40 text-emerald-900 dark:text-emerald-200"
        />
        <Stat
          label={t('insights.alwaysReply')} value={byFamily.always.length}
          hint={t('insights.everyTime')}
          tone="bg-violet-50 dark:bg-violet-950/40 border-violet-100 dark:border-violet-800/40 text-violet-900 dark:text-violet-200"
        />
        <Stat
          label={t('insights.neverReply')} value={byFamily.never.length}
          hint={t('insights.notReached')}
          tone="bg-amber-50 dark:bg-amber-950/40 border-amber-100 dark:border-amber-800/40 text-amber-900 dark:text-amber-200"
        />
      </div>

      {/* --------------------------------------------- engagement ---- */}
      <Panel
        icon={TrendingUp} tone="text-emerald-500"
        title={t('insights.replyRateHeading')}
        subtitle={t('insights.replyRateHint', { count: (allFamilies || []).length })}
      >
        <div className="space-y-3">
          {byEvent.slice().reverse().slice(0, 12).map((e, i) => (
            <Bar
              key={e.id}
              label={`${e.title} · ${dateLabel(e.date)}`}
              count={e.replied}
              total={(allFamilies || []).length}
              tone={TONE[i % TONE.length]}
            />
          ))}
          {byEvent.length === 0 && (
            <p className="text-[11px] text-slate-400">{t('insights.noEvents')}</p>
          )}
        </div>
      </Panel>

      {/* ------------------------------------------ who is missing ---- */}
      <Panel
        icon={Users} tone="text-amber-500"
        title={t('insights.familyEngagement')}
        subtitle={t('insights.familyEngagementHint')}
        action={
          <button onClick={exportEngagement} className="no-print px-3 py-1.5 rounded-xl text-[11px] font-bold bg-slate-100 dark:bg-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-slate-600 flex items-center gap-1.5 shrink-0 transition">
            <Download className="w-3.5 h-3.5" /> {t('insights.exportAll')}
          </button>
        }
      >
        <div className="space-y-3">
          <Bar label={t('insights.bandAlways')} count={byFamily.always.length} total={byFamily.reachable} tone="bg-emerald-500" />
          <Bar label={t('insights.bandSometimes')} count={byFamily.sometimes.length} total={byFamily.reachable} tone="bg-amber-500" />
          <Bar label={t('insights.bandNever')} count={byFamily.never.length} total={byFamily.reachable} tone="bg-rose-500" />
          {byFamily.new.length > 0 && (
            <p className="text-[11px] text-slate-400 pt-1">
              {t('insights.newFamilies', { count: byFamily.new.length })}
            </p>
          )}
        </div>

        {byFamily.never.length > 0 && (
          <div className="mt-4 pt-3 border-t border-slate-100 dark:border-slate-700">
            <button
              type="button"
              onClick={() => setShowNever(v => !v)}
              className="w-full flex items-center justify-between gap-2 text-xs font-extrabold text-slate-600 dark:text-slate-300"
            >
              <span className="flex items-center gap-1.5">
                <PhoneCall className="w-3.5 h-3.5 text-rose-500" />
                {t('insights.neverList', { count: byFamily.never.length })}
              </span>
              <ChevronDown className={`w-4 h-4 text-slate-400 transition ${showNever ? 'rotate-180' : ''}`} />
            </button>

            {showNever && (
              <div className="mt-3">
                <button onClick={exportNever} className="no-print mb-3 px-3 py-1.5 rounded-xl text-[11px] font-bold bg-rose-500/10 text-rose-600 hover:bg-rose-500/20 flex items-center gap-1.5 transition">
                  <Download className="w-3.5 h-3.5" /> {t('report.exportChase')}
                </button>
                <div className="overflow-x-auto">
                  <table className="w-full text-[11px]">
                    <thead>
                      <tr className="text-left text-slate-400 border-b border-slate-100 dark:border-slate-700">
                        <th className="py-1.5 pr-3 font-bold">{t('report.familyName')}</th>
                        <th className="py-1.5 pr-3 font-bold">{t('report.village')}</th>
                        <th className="py-1.5 pr-3 font-bold">{t('report.phone')}</th>
                        <th className="py-1.5 font-bold">{t('insights.missed')}</th>
                      </tr>
                    </thead>
                    <tbody>
                      {byFamily.never.map(f => (
                        <tr key={f.id} className="border-b border-slate-50 dark:border-slate-700/50">
                          <td className="py-1.5 pr-3 font-semibold text-slate-800 dark:text-slate-100">{f.name}</td>
                          <td className="py-1.5 pr-3 text-slate-500">{f.village || '—'}</td>
                          <td className="py-1.5 pr-3 text-slate-500">{f.phone || '—'}</td>
                          <td className="py-1.5 text-slate-500 tabular-nums">{f.eligible}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </div>
        )}
      </Panel>

      {/* --------------------------------------------- catering ---- */}
      {questions.length > 0 && trend && (
        <Panel
          icon={Utensils} tone="text-orange-500"
          title={t('insights.answerMix')}
          subtitle={t('insights.answerMixHint')}
        >
          <div className="no-print flex flex-wrap gap-1.5 mb-4">
            {questions.map(q => (
              <button
                key={q.id}
                onClick={() => setQuestionId(q.id)}
                className={`px-2.5 py-1.5 rounded-xl text-[11px] font-bold border transition ${
                  activeQuestionId === q.id
                    ? 'bg-orange-600 text-white border-orange-600'
                    : 'bg-slate-50 dark:bg-slate-900 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:bg-slate-100'
                }`}
              >
                {q.label} <span className="opacity-60">· {q.eventCount}</span>
              </button>
            ))}
          </div>

          <div className="space-y-3">
            {trend.overall.map((row, i) => (
              <Bar key={row.label} label={row.label} count={row.count} total={trend.total} tone={TONE[i % TONE.length]} />
            ))}
            {trend.total === 0 && <p className="text-[11px] text-slate-400">{t('report.nothingYet')}</p>}
          </div>

          {trend.total > 0 && (
            <div className="mt-4 pt-4 border-t border-slate-100 dark:border-slate-700">
              <div className="flex flex-wrap items-center gap-2 mb-3">
                <span className="text-[11px] font-extrabold uppercase tracking-wider text-slate-500">
                  {t('insights.forecast')}
                </span>
                <input
                  type="number" min="0" value={expected}
                  onChange={e => setExpected(Math.max(0, Number(e.target.value) || 0))}
                  className="no-print w-20 px-2 py-1 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs font-bold text-center focus:outline-none focus:ring-2 focus:ring-orange-500"
                />
                <span className="text-[11px] text-slate-500">{t('insights.expectedPeople')}</span>
              </div>

              <p className="text-[11px] text-slate-500 dark:text-slate-400 mb-3 leading-relaxed">
                {t('insights.forecastHint', { events: trend.byEvent.length })}
              </p>

              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                {forecastFromMix(trend.overall, expected).filter(r => r.expected > 0).map(row => (
                  <div key={row.label} className="print-card p-2.5 rounded-xl bg-orange-50 dark:bg-orange-950/25 border border-orange-100 dark:border-orange-900/40">
                    <span className="block text-[10px] font-semibold text-orange-700 dark:text-orange-300 truncate">{row.label}</span>
                    <span className="block text-lg font-black text-orange-900 dark:text-orange-200 leading-tight">{row.expected}</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </Panel>
      )}

      {/* ------------------------------------------------ polls ---- */}
      {polls.length > 0 && (
        <Panel
          icon={Vote} tone="text-indigo-500"
          title={t('insights.pollHeading')}
          subtitle={t('insights.pollHint', { quorum: POLL_QUORUM_PCT })}
        >
          <div className="space-y-5">
            {polls.map(poll => {
              const VerdictIcon = VERDICT_ICON[poll.verdict];
              return (
                <div key={poll.id} className="pb-4 border-b border-slate-100 dark:border-slate-700 last:border-0 last:pb-0">
                  <div className="flex items-start justify-between gap-3 mb-2">
                    <div className="min-w-0">
                      <p className="text-xs font-extrabold text-slate-900 dark:text-white">{poll.question}</p>
                      <p className="text-[11px] text-slate-400">
                        {dateLabel(poll.date)} · {t('insights.turnout', { votes: poll.votes, pct: poll.turnout })}
                      </p>
                    </div>
                    <span className={`shrink-0 px-2 py-0.5 rounded-full text-[10px] font-extrabold border flex items-center gap-1 ${VERDICT_TONE[poll.verdict]}`}>
                      <VerdictIcon className="w-3 h-3" /> {t(`insights.verdicts.${poll.verdict}`)}
                    </span>
                  </div>

                  {/* The sentence is the interpretation. A committee reading
                      "41%" cannot tell a mandate from a coin toss. */}
                  <p className="text-[11px] text-slate-600 dark:text-slate-300 mb-3 leading-relaxed">
                    {t(`insights.verdictSays.${poll.verdict}`, {
                      winner: poll.winner?.label || '—',
                      share: poll.winner?.share || 0,
                      margin: poll.margin,
                      turnout: poll.turnout,
                      quorum: POLL_QUORUM_PCT,
                    })}
                  </p>

                  <div className="space-y-2">
                    {poll.rows.map((row, i) => (
                      <Bar key={row.label} label={row.label} count={row.count} total={poll.votes} tone={TONE[i % TONE.length]} />
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        </Panel>
      )}

      {/* ----------------------------------------------- awards ---- */}
      {awards.total > 0 && (
        <Panel
          icon={Trophy} tone="text-amber-500"
          title={t('insights.awardHeading')}
          subtitle={t('insights.awardHint', { families: awards.familiesEntered })}
        >
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 mb-5">
            <Stat label={t('insights.entries')} value={awards.total}
              tone="bg-slate-50 dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white" />
            <Stat label={t('insights.median')} value={awards.median != null ? `${awards.median}%` : '—'}
              hint={t('insights.ofScored', { count: awards.scored })}
              tone="bg-indigo-50 dark:bg-indigo-950/40 border-indigo-100 dark:border-indigo-800/40 text-indigo-900 dark:text-indigo-200" />
            <Stat label={t('insights.best')} value={awards.best != null ? `${awards.best}%` : '—'}
              tone="bg-emerald-50 dark:bg-emerald-950/40 border-emerald-100 dark:border-emerald-800/40 text-emerald-900 dark:text-emerald-200" />
            <Stat label={t('insights.winners')} value={awards.winners}
              tone="bg-amber-50 dark:bg-amber-950/40 border-amber-100 dark:border-amber-800/40 text-amber-900 dark:text-amber-200" />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
            <div className="space-y-3">
              <h3 className="text-[11px] font-extrabold uppercase tracking-wider text-slate-500">{t('insights.byBand')}</h3>
              {awards.bands.map((band, i) => (
                <Bar key={band.id} label={t(`insights.bands.${band.id}`)} count={band.count} total={awards.scored} tone={TONE[i % TONE.length]} />
              ))}
              {awards.unscored > 0 && (
                <p className="text-[11px] text-slate-400">{t('insights.unscored', { count: awards.unscored })}</p>
              )}
            </div>

            <div className="space-y-3">
              <h3 className="text-[11px] font-extrabold uppercase tracking-wider text-slate-500">{t('insights.byStandard')}</h3>
              {awards.byStandard.slice(0, 6).map((row, i) => (
                <Bar key={row.label} label={row.label} count={row.count} total={awards.total} tone={TONE[i % TONE.length]} />
              ))}
              {awards.byStandard.length === 0 && (
                <p className="text-[11px] text-slate-400">{t('report.nothingYet')}</p>
              )}
            </div>

            {awards.byBoard.length > 0 && (
              <div className="space-y-3">
                <h3 className="text-[11px] font-extrabold uppercase tracking-wider text-slate-500">{t('insights.byBoard')}</h3>
                {awards.byBoard.slice(0, 6).map((row, i) => (
                  <Bar key={row.label} label={row.label} count={row.count} total={awards.total} tone={TONE[i % TONE.length]} />
                ))}
              </div>
            )}

            {awards.byYear.length > 0 && (
              <div className="space-y-3">
                <h3 className="text-[11px] font-extrabold uppercase tracking-wider text-slate-500">{t('insights.byYear')}</h3>
                {awards.byYear.slice(0, 6).map((row, i) => (
                  <Bar key={row.label} label={row.label} count={row.count} total={awards.total} tone={TONE[i % TONE.length]} />
                ))}
              </div>
            )}
          </div>

          {awards.repeatWinners.length > 0 && (
            <div className="mt-5 pt-4 border-t border-slate-100 dark:border-slate-700">
              <h3 className="text-[11px] font-extrabold uppercase tracking-wider text-slate-500 mb-1">
                {t('insights.repeatWinners')}
              </h3>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 mb-3 leading-relaxed">
                {t('insights.repeatWinnersHint')}
              </p>
              <div className="flex flex-wrap gap-2">
                {awards.repeatWinners.map(f => (
                  <span key={f.familyId} className="px-2.5 py-1 rounded-xl text-[11px] font-bold bg-amber-500/10 text-amber-700 dark:text-amber-300 border border-amber-500/25">
                    {f.name} · {t('insights.wins', { count: f.wins })}
                  </span>
                ))}
              </div>
            </div>
          )}
        </Panel>
      )}

      {awards.total === 0 && polls.length === 0 && byEvent.length === 0 && (
        <div className="text-center py-12 bg-white dark:bg-slate-800 rounded-3xl border border-slate-200 dark:border-slate-700 p-6">
          <TrendingUp className="w-10 h-10 mx-auto text-slate-400 mb-2" />
          <p className="text-sm font-semibold text-slate-600 dark:text-slate-300">{t('insights.empty')}</p>
          <p className="text-xs text-slate-400 mt-1">{t('insights.emptyHint')}</p>
        </div>
      )}
    </div>
  );
};

export { PERCENT_BANDS };
