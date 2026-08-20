import React, { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../../context/AuthContext';
import { exportToExcel } from '../../lib/exportToExcel';
import {
  questionsOf, summarise, tallyQuestion, sumCounts, attendeeRows,
  AGE_BANDS, DIMENSIONS,
} from '../../lib/eventForm';
import { attendeeRecords, comparedToUsual } from '../../lib/eventStats';
import { EventComposition } from './EventComposition';
import {
  ArrowLeft, Download, Printer, Users, UserCheck, Utensils, PieChart,
  PhoneCall, ChevronDown, Table2, AlertCircle, Layers, TrendingUp, TrendingDown, Minus,
} from 'lucide-react';

/**
 * Everything the committee needs to decide something.
 *
 * The old analytics modal answered three fixed questions and could not answer
 * a fourth, because the form could only ask three. Now that an organiser
 * writes their own questions, the report reads whatever was asked and counts
 * it — including questions asked of each person rather than each household.
 *
 * Three things it is careful about:
 *
 *   - It never invents a number. A household that gave a headcount without
 *     naming anybody is counted in the total and reported as unnamed, not
 *     spread across the age bands to make the chart look complete.
 *   - It says what each number counts. "48" means plates when the question was
 *     asked per person and families when it was asked per household, and the
 *     two must never be read for each other.
 *   - It shows the zeroes. "Farali: 0" is a real catering answer; a missing
 *     row reads as a question nobody asked.
 */

const TONE = [
  'bg-indigo-500', 'bg-emerald-500', 'bg-amber-500', 'bg-rose-500',
  'bg-violet-500', 'bg-teal-500', 'bg-orange-500', 'bg-sky-500',
];

export const EventReport = ({ event, onBack }) => {
  const { t, i18n } = useTranslation();
  const { rsvps, events, allFamilies, allFamilyMembers, familyMembers, family } = useAuth();

  const [dimension, setDimension] = useState('none');
  const [showSheet, setShowSheet] = useState(false);
  const [showPending, setShowPending] = useState(false);

  const memberById = useMemo(
    () => new Map((allFamilyMembers?.length ? allFamilyMembers : familyMembers || []).map(m => [m.id, m])),
    [allFamilyMembers, familyMembers]
  );

  const families = useMemo(
    () => (allFamilies?.length ? allFamilies : family ? [family] : []),
    [allFamilies, family]
  );
  const familyById = useMemo(() => new Map(families.map(f => [f.id, f])), [families]);

  const eventRsvps = useMemo(
    () => (rsvps || []).filter(r => r.event_id === event?.id),
    [rsvps, event?.id]
  );

  const summary = useMemo(
    () => summarise({ rsvps: eventRsvps, memberById, totalFamilies: families.length }),
    [eventRsvps, memberById, families.length]
  );

  const questions = useMemo(() => {
    const list = [...questionsOf(event)];
    // A poll's options are a question in everything but name, and the report
    // should not have a separate code path that can rot on its own.
    if (event?.form_type === 'opinion_poll_feedback') {
      list.unshift({
        id: 'selected_poll_option',
        label: event.form_config?.poll_question || event.title,
        type: 'single',
        options: event.form_config?.poll_options || [],
        perMember: false,
      });
    }
    return list;
  }, [event]);

  const pending = useMemo(() => {
    const answered = new Set(eventRsvps.map(r => r.family_id));
    return families.filter(f => !answered.has(f.id));
  }, [families, eventRsvps]);

  const sheet = useMemo(
    () => attendeeRows({ event, rsvps: eventRsvps, memberById, familyById }),
    [event, eventRsvps, memberById, familyById]
  );

  // One row per named attendee, with every attribute resolved. Everything in
  // the analysis below is counted from these, so a person is counted the same
  // way whichever question is being asked of them.
  const records = useMemo(
    () => attendeeRecords({ event, rsvps: eventRsvps, memberById, familyById }),
    [event, eventRsvps, memberById, familyById]
  );

  // A reply rate means nothing alone. Against the organiser's own record for
  // the same kind of event, it means the announcement worked — or did not.
  const comparison = useMemo(
    () => comparedToUsual({ event, events, rsvps, familyCount: families.length }),
    [event, events, rsvps, families.length]
  );

  if (!event) return null;

  // ---------------------------------------------------------- labels

  const dimensionLabel = (key) => {
    if (key === 'unknown') return t('report.unknown');
    if (dimension === 'gender') return t(`report.gender.${key}`, { defaultValue: key });
    if (dimension === 'ageBand') return t(`report.ageBands.${key}`, { defaultValue: key });
    return key;
  };

  const answerLabel = (label) =>
    label === 'yes' ? t('common.yes') : label === 'no' ? t('common.no') : label;

  const when = new Date(event.event_date).toLocaleDateString(i18n.language, {
    weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit',
  });

  // ---------------------------------------------------------- exports

  const safeName = String(event.title).replace(/\s+/g, '_').slice(0, 40);

  const exportSheet = () => exportToExcel(sheet, `Attendee_Sheet_${safeName}`);

  const exportSummary = () => {
    const rows = [];
    rows.push({ Section: 'Response', Item: 'Families replied', Count: summary.responded });
    rows.push({ Section: 'Response', Item: 'Families yet to reply', Count: summary.pending });
    rows.push({ Section: 'Response', Item: 'Total attending', Count: summary.headcount });
    rows.push({ Section: 'Response', Item: 'Attending but not named', Count: summary.unnamedCount });

    Object.entries(summary.byGender).forEach(([k, v]) => {
      if (v) rows.push({ Section: 'Gender', Item: t(`report.gender.${k}`, { defaultValue: k }), Count: v });
    });
    Object.entries(summary.byBand).forEach(([k, v]) => {
      if (v) rows.push({ Section: 'Age group', Item: t(`report.ageBands.${k}`, { defaultValue: k }), Count: v });
    });

    for (const question of questions) {
      if (question.type === 'count' || question.type === 'text') continue;
      const tally = tallyQuestion({ question, rsvps: eventRsvps, memberById, familyById, dimension: 'none' });
      for (const row of tally.rows) {
        rows.push({
          Section: question.label,
          Item: answerLabel(row.label),
          Count: tally.perMember ? row.people : row.families,
          Counts: tally.perMember ? 'people' : 'families',
          People_Covered: tally.perMember ? row.people : row.people,
        });
      }
    }

    exportToExcel(rows, `Summary_${safeName}`);
  };

  const exportPending = () =>
    exportToExcel(
      pending.map(f => ({
        Family_Name: f.family_name,
        Village: f.village || f.city || '',
        Phone: f.contact_phone || '',
        House_No: f.house_no || '',
      })),
      `Yet_To_Reply_${safeName}`
    );

  // ---------------------------------------------------------- pieces

  const Stat = ({ icon: Icon, label, value, sub, tone }) => (
    <div className={`print-card p-3.5 rounded-2xl border ${tone}`}>
      <span className="text-[11px] font-bold flex items-center gap-1.5 opacity-80">
        <Icon className="w-3.5 h-3.5" /> {label}
      </span>
      <span className="text-2xl font-black block mt-0.5 leading-tight">{value}</span>
      {sub && <span className="text-[10px] opacity-70 block">{sub}</span>}
    </div>
  );

  const Bar = ({ value, total, tone = 'bg-indigo-500' }) => {
    const pct = total ? Math.round((value / total) * 100) : 0;
    return (
      <div className="h-2.5 w-full rounded-full bg-slate-100 dark:bg-slate-700 overflow-hidden">
        <div
          className={`print-bar h-full rounded-full transition-all duration-500 ${tone}`}
          style={{ width: `${value > 0 ? Math.max(pct, 3) : 0}%` }}
        />
      </div>
    );
  };

  const BreakdownCard = ({ icon: Icon, title, entries, total, tone }) => (
    <section className="print-card bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-2xl p-4">
      <h3 className="font-extrabold text-slate-900 dark:text-white text-xs uppercase tracking-wider flex items-center gap-1.5 border-b border-slate-100 dark:border-slate-700 pb-2 mb-3">
        <Icon className={`w-3.5 h-3.5 ${tone}`} /> {title}
      </h3>
      <div className="space-y-2.5">
        {entries.map(([key, value], i) => (
          <div key={key}>
            <div className="flex justify-between text-[11px] font-semibold text-slate-600 dark:text-slate-300 mb-1">
              <span>{key}</span>
              <span className="font-extrabold text-slate-900 dark:text-white">
                {value}
                {total > 0 && <span className="font-normal text-slate-400"> · {Math.round((value / total) * 100)}%</span>}
              </span>
            </div>
            <Bar value={value} total={total} tone={TONE[i % TONE.length]} />
          </div>
        ))}
        {entries.length === 0 && <p className="text-[11px] text-slate-400">{t('report.nothingYet')}</p>}
      </div>
    </section>
  );

  const QuestionCard = ({ question }) => {
    if (question.type === 'text') {
      const answers = eventRsvps
        .map(r => ({
          family: familyById.get(r.family_id)?.family_name,
          value: r.response_data?.answers?.[question.id],
        }))
        .filter(a => a.value);
      return (
        <section className="print-card bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-2xl p-4">
          <h3 className="font-extrabold text-slate-900 dark:text-white text-xs uppercase tracking-wider border-b border-slate-100 dark:border-slate-700 pb-2 mb-3">
            {question.label}
          </h3>
          {answers.length === 0 ? (
            <p className="text-[11px] text-slate-400">{t('report.nothingYet')}</p>
          ) : (
            <ul className="space-y-1.5 max-h-56 overflow-y-auto">
              {answers.map((a, i) => (
                <li key={i} className="text-[11px] text-slate-600 dark:text-slate-300">
                  <strong className="text-slate-900 dark:text-white">{a.family}:</strong> {String(a.value)}
                </li>
              ))}
            </ul>
          )}
        </section>
      );
    }

    if (question.type === 'count') {
      const { total, answered } = sumCounts({ question, rsvps: eventRsvps });
      return (
        <section className="print-card bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-2xl p-4">
          <h3 className="font-extrabold text-slate-900 dark:text-white text-xs uppercase tracking-wider border-b border-slate-100 dark:border-slate-700 pb-2 mb-3">
            {question.label}
          </h3>
          <p className="text-3xl font-black text-indigo-600 dark:text-indigo-400">{total}</p>
          <p className="text-[11px] text-slate-400 mt-0.5">{t('report.fromFamilies', { count: answered })}</p>
        </section>
      );
    }

    const tally = tallyQuestion({ question, rsvps: eventRsvps, memberById, familyById, dimension });
    const primaryOf = (row) => (tally.perMember ? row.people : row.families);
    const max = Math.max(1, ...tally.rows.map(primaryOf));
    const splitting = dimension !== 'none' && tally.dimensionKeys.length > 0;

    return (
      <section className="print-card bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-2xl p-4">
        <div className="flex items-start justify-between gap-3 border-b border-slate-100 dark:border-slate-700 pb-2 mb-3">
          <h3 className="font-extrabold text-slate-900 dark:text-white text-xs uppercase tracking-wider">
            {question.label}
          </h3>
          {/* Says what the number is, every time. A committee reading "48" has
              to know whether that is plates or households. */}
          <span className="text-[10px] font-bold px-2 py-0.5 rounded-full border shrink-0 bg-slate-100 dark:bg-slate-700 border-slate-200 dark:border-slate-600 text-slate-500 dark:text-slate-300">
            {tally.perMember ? t('report.countsPeople') : t('report.countsFamilies')}
          </span>
        </div>

        <div className="space-y-3">
          {tally.rows.map((row, i) => (
            <div key={row.label}>
              <div className="flex justify-between text-[11px] font-semibold text-slate-600 dark:text-slate-300 mb-1 gap-2">
                <span className="min-w-0 truncate">{answerLabel(row.label)}</span>
                <span className="font-extrabold text-slate-900 dark:text-white shrink-0">
                  {primaryOf(row)}
                  {!tally.perMember && row.people > 0 && (
                    <span className="font-normal text-slate-400"> · {t('report.coveringPeople', { count: row.people })}</span>
                  )}
                </span>
              </div>
              <Bar value={primaryOf(row)} total={max} tone={TONE[i % TONE.length]} />

              {splitting && (
                <div className="flex flex-wrap gap-1.5 mt-1.5">
                  {tally.dimensionKeys.map(key => (
                    <span key={key} className="text-[10px] px-1.5 py-0.5 rounded-md bg-slate-100 dark:bg-slate-700 text-slate-500 dark:text-slate-300">
                      {dimensionLabel(key)} <strong className="text-slate-800 dark:text-white">{row.split[key] || 0}</strong>
                    </span>
                  ))}
                </div>
              )}
            </div>
          ))}

          {tally.rows.length === 0 && <p className="text-[11px] text-slate-400">{t('report.nothingYet')}</p>}

          {tally.unanswered > 0 && (
            <p className="text-[10px] text-amber-600 dark:text-amber-400 font-semibold flex items-center gap-1 pt-1">
              <AlertCircle className="w-3 h-3" /> {t('report.notAnswered', { count: tally.unanswered })}
            </p>
          )}
        </div>
      </section>
    );
  };

  const genderEntries = Object.entries(summary.byGender)
    .filter(([, v]) => v > 0)
    .map(([k, v]) => [t(`report.gender.${k}`, { defaultValue: k }), v]);

  const bandEntries = [...AGE_BANDS.map(b => b.id), 'unknown']
    .map(id => [t(`report.ageBands.${id}`), summary.byBand[id] || 0])
    .filter(([, v]) => v > 0);

  return (
    <div className="print-sheet space-y-5 animate-in fade-in duration-200">

      {/* ------------------------------------------------ toolbar ---- */}
      <div className="no-print flex flex-wrap items-center justify-between gap-3">
        <button
          onClick={onBack}
          className="px-3 py-2 rounded-xl text-xs font-bold bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700 flex items-center gap-1.5 transition"
        >
          <ArrowLeft className="w-4 h-4" /> {t('report.back')}
        </button>

        <div className="flex flex-wrap gap-2">
          <button onClick={() => window.print()} className="px-3 py-2 rounded-xl text-xs font-bold bg-slate-100 dark:bg-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-slate-600 flex items-center gap-1.5 transition">
            <Printer className="w-4 h-4" /> {t('report.print')}
          </button>
          <button onClick={exportSummary} className="px-3 py-2 rounded-xl text-xs font-bold bg-indigo-600 hover:bg-indigo-700 text-white flex items-center gap-1.5 transition">
            <Download className="w-4 h-4" /> {t('report.exportSummary')}
          </button>
          <button onClick={exportSheet} className="px-3 py-2 rounded-xl text-xs font-bold bg-emerald-600 hover:bg-emerald-700 text-white flex items-center gap-1.5 transition">
            <Download className="w-4 h-4" /> {t('report.exportSheet')}
          </button>
        </div>
      </div>

      {/* ------------------------------------------------- heading ---- */}
      <header className="print-card bg-gradient-to-r from-indigo-900 via-violet-900 to-slate-950 rounded-3xl p-5 text-white shadow-xl">
        <span className="bg-indigo-500/30 text-indigo-200 border border-indigo-400/30 text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-md">
          {t('report.badge')}
        </span>
        <h1 className="text-xl sm:text-2xl font-extrabold tracking-tight mt-1">{event.title}</h1>
        <p className="text-xs text-indigo-200 mt-1">{when} · {event.location}</p>
      </header>

      {/* ------------------------------------------------ headline ---- */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <Stat
          icon={UserCheck} label={t('report.replied')} value={summary.responded}
          sub={t('report.ofFamilies', { total: summary.totalFamilies, pct: summary.responseRate })}
          tone="bg-emerald-50 dark:bg-emerald-950/40 border-emerald-100 dark:border-emerald-800/40 text-emerald-900 dark:text-emerald-200"
        />
        <Stat
          icon={PhoneCall} label={t('report.yetToReply')} value={summary.pending}
          sub={t('report.chaseThem')}
          tone="bg-amber-50 dark:bg-amber-950/40 border-amber-100 dark:border-amber-800/40 text-amber-900 dark:text-amber-200"
        />
        <Stat
          icon={Utensils} label={t('report.attending')} value={summary.headcount}
          sub={summary.unnamedCount > 0 ? t('report.unnamed', { count: summary.unnamedCount }) : t('report.allNamed')}
          tone="bg-indigo-50 dark:bg-indigo-950/40 border-indigo-100 dark:border-indigo-800/40 text-indigo-900 dark:text-indigo-200"
        />
        <Stat
          icon={Users} label={t('report.namedPeople')} value={summary.namedCount}
          sub={t('report.namedHint')}
          tone="bg-violet-50 dark:bg-violet-950/40 border-violet-100 dark:border-violet-800/40 text-violet-900 dark:text-violet-200"
        />
      </div>

      {/* How this event did against the same kind of event before it. */}
      {comparison && (
        <div className={`print-card rounded-2xl border px-4 py-3 flex items-center gap-3 ${
          comparison.differencePoints > 2
            ? 'bg-emerald-50 dark:bg-emerald-950/30 border-emerald-200 dark:border-emerald-800/50'
            : comparison.differencePoints < -2
              ? 'bg-amber-50 dark:bg-amber-950/30 border-amber-200 dark:border-amber-800/50'
              : 'bg-slate-50 dark:bg-slate-900 border-slate-200 dark:border-slate-700'
        }`}>
          {comparison.differencePoints > 2
            ? <TrendingUp className="w-5 h-5 shrink-0 text-emerald-600 dark:text-emerald-400" />
            : comparison.differencePoints < -2
              ? <TrendingDown className="w-5 h-5 shrink-0 text-amber-600 dark:text-amber-400" />
              : <Minus className="w-5 h-5 shrink-0 text-slate-500" />}
          <p className="text-[11px] text-slate-700 dark:text-slate-200 leading-relaxed">
            {t(
              comparison.differencePoints > 2
                ? 'report.aboveUsual'
                : comparison.differencePoints < -2
                  ? 'report.belowUsual'
                  : 'report.aboutUsual',
              {
                rate: comparison.thisRate,
                average: comparison.averageRate,
                points: Math.abs(comparison.differencePoints),
                count: comparison.comparedWith,
              }
            )}
          </p>
        </div>
      )}

      {/* --------------------------------------------- dimension ---- */}
      <div className="no-print flex flex-wrap items-center gap-2 bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 p-3">
        <span className="text-[11px] font-extrabold uppercase tracking-wider text-slate-500 flex items-center gap-1.5">
          <Layers className="w-3.5 h-3.5 text-indigo-500" /> {t('report.splitBy')}
        </span>
        {DIMENSIONS.map(d => (
          <button
            key={d}
            onClick={() => setDimension(d)}
            className={`px-3 py-1.5 rounded-xl text-[11px] font-bold border transition ${
              dimension === d
                ? 'bg-indigo-600 text-white border-indigo-600'
                : 'bg-slate-50 dark:bg-slate-900 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-700'
            }`}
          >
            {t(`report.dimensions.${d}`)}
          </button>
        ))}
      </div>

      {/* ------------------------------------------ demographics ---- */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <BreakdownCard icon={PieChart} title={t('report.byGender')} entries={genderEntries} total={summary.namedCount} tone="text-violet-500" />
        <BreakdownCard icon={Users} title={t('report.byAge')} entries={bandEntries} total={summary.namedCount} tone="text-indigo-500" />
      </div>

      {/* The analysis proper: composition, the cross-tab explorer, when
          replies arrived, and the numbers an organiser orders against. */}
      {records.length > 0 && (
        <EventComposition event={event} rsvps={eventRsvps} records={records} />
      )}

      {summary.unnamedCount > 0 && (
        <p className="no-print text-[11px] text-amber-700 dark:text-amber-400 flex items-start gap-1.5 px-1">
          <AlertCircle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
          {t('report.unnamedNote', { count: summary.unnamedCount })}
        </p>
      )}

      {/* --------------------------------------------- questions ---- */}
      {questions.length > 0 && (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {questions.map(question => <QuestionCard key={question.id} question={question} />)}
        </div>
      )}

      {/* ------------------------------------------ chase list ---- */}
      {pending.length > 0 && (
        <section className="print-card bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-2xl overflow-hidden">
          <button
            type="button"
            onClick={() => setShowPending(v => !v)}
            className="w-full flex items-center justify-between gap-2 p-4 text-left"
          >
            <span className="font-extrabold text-slate-900 dark:text-white text-xs uppercase tracking-wider flex items-center gap-1.5">
              <PhoneCall className="w-3.5 h-3.5 text-amber-500" /> {t('report.chaseList', { count: pending.length })}
            </span>
            <ChevronDown className={`w-4 h-4 text-slate-400 transition ${showPending ? 'rotate-180' : ''}`} />
          </button>

          {showPending && (
            <div className="px-4 pb-4">
              <button onClick={exportPending} className="no-print mb-3 px-3 py-1.5 rounded-xl text-[11px] font-bold bg-amber-500/10 text-amber-600 hover:bg-amber-500/20 flex items-center gap-1.5 transition">
                <Download className="w-3.5 h-3.5" /> {t('report.exportChase')}
              </button>
              <div className="overflow-x-auto">
                <table className="w-full text-[11px]">
                  <thead>
                    <tr className="text-left text-slate-400 border-b border-slate-100 dark:border-slate-700">
                      <th className="py-1.5 pr-3 font-bold">{t('report.familyName')}</th>
                      <th className="py-1.5 pr-3 font-bold">{t('report.village')}</th>
                      <th className="py-1.5 font-bold">{t('report.phone')}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {pending.map(f => (
                      <tr key={f.id} className="border-b border-slate-50 dark:border-slate-700/50">
                        <td className="py-1.5 pr-3 font-semibold text-slate-800 dark:text-slate-100">{f.family_name}</td>
                        <td className="py-1.5 pr-3 text-slate-500">{f.village || f.city || '—'}</td>
                        <td className="py-1.5 text-slate-500">{f.contact_phone || '—'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </section>
      )}

      {/* ------------------------------------------ attendee sheet ---- */}
      {sheet.length > 0 && (
        <section className="print-card bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-2xl overflow-hidden">
          <button
            type="button"
            onClick={() => setShowSheet(v => !v)}
            className="w-full flex items-center justify-between gap-2 p-4 text-left"
          >
            <span className="font-extrabold text-slate-900 dark:text-white text-xs uppercase tracking-wider flex items-center gap-1.5">
              <Table2 className="w-3.5 h-3.5 text-emerald-500" /> {t('report.attendeeSheet', { count: sheet.length })}
            </span>
            <ChevronDown className={`w-4 h-4 text-slate-400 transition ${showSheet ? 'rotate-180' : ''}`} />
          </button>

          {showSheet && (
            <div className="px-4 pb-4 overflow-x-auto">
              <table className="w-full text-[11px] whitespace-nowrap">
                <thead>
                  <tr className="text-left text-slate-400 border-b border-slate-100 dark:border-slate-700">
                    {Object.keys(sheet[0]).map(h => (
                      <th key={h} className="py-1.5 pr-3 font-bold capitalize">
                        {h.replace(/([A-Z])/g, ' $1')}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {sheet.map((row, i) => (
                    <tr key={i} className="border-b border-slate-50 dark:border-slate-700/50">
                      {Object.keys(sheet[0]).map(h => (
                        <td key={h} className="py-1.5 pr-3 text-slate-600 dark:text-slate-300">{row[h] || '—'}</td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      )}
    </div>
  );
};
