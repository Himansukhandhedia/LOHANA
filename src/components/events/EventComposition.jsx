import React, { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { EventMatrix } from './EventMatrix';
import {
  crossTab, availableDimensions, adultsAndChildren, ageHistogram,
  householdSizes, responseTimeline, planningNumbers,
} from '../../lib/eventStats';
import { Users, Grid3x3, LineChart, Utensils, Percent, Hash } from 'lucide-react';

/**
 * The analytical half of an event report.
 *
 * Split from `EventReport` because it is a different kind of reading: the
 * report above it says what was collected, this asks questions of it. An
 * organiser planning a kitchen lives in here.
 */

const Panel = ({ icon: Icon, tone, title, subtitle, action, children }) => (
  <section className="print-card bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-2xl p-4">
    <div className="flex items-start justify-between gap-3 border-b border-slate-100 dark:border-slate-700 pb-2.5 mb-3.5">
      <div className="min-w-0">
        <h3 className="font-extrabold text-slate-900 dark:text-white text-xs uppercase tracking-wider flex items-center gap-1.5">
          <Icon className={`w-3.5 h-3.5 ${tone}`} /> {title}
        </h3>
        {subtitle && <p className="text-[11px] text-slate-400 mt-0.5">{subtitle}</p>}
      </div>
      {action}
    </div>
    {children}
  </section>
);

/** Horizontal bar used wherever a single distribution is shown. */
const Bar = ({ label, count, max, tone = 'bg-indigo-500', suffix }) => (
  <div>
    <div className="flex items-center justify-between text-[11px] mb-1 gap-2">
      <span className="font-semibold text-slate-700 dark:text-slate-200 truncate">{label}</span>
      <span className="text-slate-500 dark:text-slate-400 shrink-0 tabular-nums">{count}{suffix}</span>
    </div>
    <div className="h-2 rounded-full bg-slate-100 dark:bg-slate-700 overflow-hidden">
      <div
        className={`print-bar h-full rounded-full ${tone} transition-all duration-500`}
        style={{ width: `${max ? Math.max((count / max) * 100, count > 0 ? 3 : 0) : 0}%` }}
      />
    </div>
  </div>
);

export const EventComposition = ({ event, rsvps, records }) => {
  const { t, i18n } = useTranslation();

  const dimensions = useMemo(() => availableDimensions(event), [event]);
  const [rowDim, setRowDim] = useState(() => dimensions.find(d => d.kind === 'question')?.id || 'ageBand');
  const [colDim, setColDim] = useState('gender');
  const [showShare, setShowShare] = useState(false);
  const [perTable, setPerTable] = useState(8);

  const split = useMemo(() => adultsAndChildren(records), [records]);
  const table = useMemo(() => crossTab({ records, rowDim, colDim }), [records, rowDim, colDim]);
  const histogram = useMemo(() => ageHistogram(records, 5), [records]);
  const sizes = useMemo(() => householdSizes(rsvps), [rsvps]);
  const timeline = useMemo(() => responseTimeline({ event, rsvps }), [event, rsvps]);

  const headcount = rsvps.reduce((a, r) => a + (r.attending_count ?? 0), 0);
  const plan = planningNumbers({ headcount, perTable, childrenCount: split.children });

  /** Dimension values are raw keys; only some of them have a translation. */
  const labelFor = (key) => {
    if (key === 'all') return t('report.everyone');
    if (key === 'unknown') return t('report.unknown');
    return t(`report.gender.${key}`, {
      defaultValue: t(`report.ageBands.${key}`, { defaultValue: key }),
    });
  };

  const dimensionLabel = (id) => {
    const found = dimensions.find(d => d.id === id);
    if (found?.kind === 'question') return found.label;
    return t(`report.dimensions.${id}`, { defaultValue: id });
  };

  const DimensionPicker = ({ value, onChange, exclude, allowNone }) => (
    <select
      value={value}
      onChange={e => onChange(e.target.value)}
      className="px-2.5 py-1.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-[11px] font-bold focus:outline-none focus:ring-2 focus:ring-indigo-500"
    >
      {allowNone && <option value="">{t('report.dimensions.none')}</option>}
      {dimensions.filter(d => d.id !== exclude).map(d => (
        <option key={d.id} value={d.id}>{dimensionLabel(d.id)}</option>
      ))}
    </select>
  );

  const maxDay = Math.max(1, ...timeline.days.map(d => d.replies));

  return (
    <div className="space-y-4">

      {/* ------------------------------------------- who is coming ---- */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <Panel icon={Users} tone="text-indigo-500" title={t('report.composition')} subtitle={t('report.namedOnly')}>
          <div className="grid grid-cols-3 gap-2 mb-4">
            {[
              { label: t('report.adults'), value: split.adults, tone: 'bg-indigo-50 dark:bg-indigo-950/40 text-indigo-900 dark:text-indigo-200 border-indigo-100 dark:border-indigo-800/40' },
              { label: t('report.children'), value: split.children, tone: 'bg-amber-50 dark:bg-amber-950/40 text-amber-900 dark:text-amber-200 border-amber-100 dark:border-amber-800/40' },
              { label: t('report.ageUnknown'), value: split.unknownAge, tone: 'bg-slate-50 dark:bg-slate-900 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700' },
            ].map(box => (
              <div key={box.label} className={`print-card rounded-xl border p-2.5 text-center ${box.tone}`}>
                <span className="block text-xl font-black leading-none">{box.value}</span>
                <span className="block text-[10px] font-bold opacity-80 mt-1">{box.label}</span>
              </div>
            ))}
          </div>

          <div className="space-y-2.5">
            {histogram.map(bucket => (
              <Bar
                key={bucket.from}
                label={t('report.ageRange', { from: bucket.from, to: bucket.to })}
                count={bucket.count}
                max={Math.max(...histogram.map(b => b.count), 1)}
                tone="bg-indigo-500"
              />
            ))}
            {histogram.length === 0 && <p className="text-[11px] text-slate-400">{t('report.noAges')}</p>}
          </div>
        </Panel>

        <Panel icon={Utensils} tone="text-emerald-500" title={t('report.planning')} subtitle={t('report.planningHint')}>
          <div className="space-y-3">
            <div className="flex items-center gap-2">
              <span className="text-[11px] font-semibold text-slate-600 dark:text-slate-300">{t('report.perTable')}</span>
              <input
                type="number" min="1" value={perTable}
                onChange={e => setPerTable(Math.max(1, Number(e.target.value) || 1))}
                className="no-print w-16 px-2 py-1 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs font-bold text-center focus:outline-none focus:ring-2 focus:ring-emerald-500"
              />
            </div>

            <div className="grid grid-cols-2 gap-2">
              {[
                { label: t('report.tablesNeeded'), value: plan.tables },
                { label: t('report.totalSeats'), value: plan.headcount },
                { label: t('report.adultPlates'), value: plan.adultPlates },
                { label: t('report.childPlates'), value: plan.childPlates },
              ].map(box => (
                <div key={box.label} className="print-card rounded-xl border border-emerald-100 dark:border-emerald-800/40 bg-emerald-50 dark:bg-emerald-950/30 p-2.5">
                  <span className="block text-xl font-black text-emerald-900 dark:text-emerald-200 leading-none">{box.value}</span>
                  <span className="block text-[10px] font-bold text-emerald-700 dark:text-emerald-300 mt-1">{box.label}</span>
                </div>
              ))}
            </div>

            <div className="pt-3 border-t border-slate-100 dark:border-slate-700 space-y-2.5">
              <p className="text-[10px] font-extrabold uppercase tracking-wider text-slate-500">
                {t('report.householdSizes')}
              </p>
              {sizes.map(row => (
                <Bar
                  key={row.size}
                  label={t('report.bringing', { count: row.size })}
                  count={row.families}
                  max={Math.max(...sizes.map(s => s.families), 1)}
                  tone="bg-emerald-500"
                  suffix={` ${t('report.familiesShort')}`}
                />
              ))}
              {sizes.length === 0 && <p className="text-[11px] text-slate-400">{t('report.nothingYet')}</p>}
            </div>
          </div>
        </Panel>
      </div>

      {/* --------------------------------------------- cross-tab ---- */}
      <Panel
        icon={Grid3x3}
        tone="text-violet-500"
        title={t('report.explore')}
        subtitle={t('report.exploreHint')}
        action={
          <button
            type="button"
            onClick={() => setShowShare(v => !v)}
            className="no-print shrink-0 px-2.5 py-1.5 rounded-xl text-[11px] font-bold bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-600 flex items-center gap-1.5 transition"
          >
            {showShare ? <><Hash className="w-3.5 h-3.5" /> {t('report.showCounts')}</> : <><Percent className="w-3.5 h-3.5" /> {t('report.showShare')}</>}
          </button>
        }
      >
        <div className="no-print flex flex-wrap items-center gap-2 mb-4">
          <span className="text-[11px] font-semibold text-slate-500">{t('report.rows')}</span>
          <DimensionPicker value={rowDim} onChange={setRowDim} exclude={colDim} />
          <span className="text-[11px] font-semibold text-slate-500">{t('report.columns')}</span>
          <DimensionPicker value={colDim} onChange={setColDim} exclude={rowDim} allowNone />
        </div>

        <EventMatrix
          table={table}
          labelFor={labelFor}
          rowHeading={dimensionLabel(rowDim)}
          colHeading={colDim ? dimensionLabel(colDim) : null}
          showShare={showShare}
        />
      </Panel>

      {/* --------------------------------------------- timeline ---- */}
      {timeline.days.length > 0 && (
        <Panel
          icon={LineChart}
          tone="text-sky-500"
          title={t('report.timeline')}
          subtitle={t('report.timelineHint')}
        >
          <div className="flex items-end gap-1 h-24 mb-2">
            {timeline.days.map(day => (
              <div key={day.date} className="flex-1 min-w-[6px] flex flex-col justify-end group relative">
                <div
                  className="print-bar bg-sky-500 rounded-t transition-all duration-500"
                  style={{ height: `${(day.replies / maxDay) * 100}%` }}
                  title={`${day.date}: ${day.replies}`}
                />
              </div>
            ))}
          </div>

          <div className="flex justify-between text-[10px] text-slate-400">
            <span>{new Date(`${timeline.days[0].date}T00:00:00`).toLocaleDateString(i18n.language, { day: 'numeric', month: 'short' })}</span>
            <span>{new Date(`${timeline.lastReplyOn}T00:00:00`).toLocaleDateString(i18n.language, { day: 'numeric', month: 'short' })}</span>
          </div>

          {/* The gap between the last reply and the closing date is the thing
              worth knowing: it separates "nobody else was coming" from "we
              closed while replies were still arriving". */}
          {timeline.quietDaysBeforeClose !== null && (
            <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-3 leading-relaxed">
              {timeline.quietDaysBeforeClose === 0
                ? t('report.repliesUntilClose')
                : t('report.quietDays', { count: timeline.quietDaysBeforeClose })}
            </p>
          )}
        </Panel>
      )}
    </div>
  );
};
