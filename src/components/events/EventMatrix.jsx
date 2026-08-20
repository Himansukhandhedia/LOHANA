import React from 'react';
import { useTranslation } from 'react-i18next';

/**
 * A contingency table with margins, shaded by weight.
 *
 * The shading is the point of drawing this as a table rather than printing
 * numbers: an organiser scanning "meal × age band" should see the dense cell
 * before they read any of it. Colour is never the only carrier — every cell
 * shows its number too, so the table survives being printed in black and
 * white, which is how the kitchen will actually receive it.
 */
export const EventMatrix = ({
  table,
  labelFor,
  rowHeading,
  colHeading,
  showShare = false,
}) => {
  const { t } = useTranslation();

  // The largest single cell sets the shading scale. Using the grand total
  // instead would leave every cell nearly white on a wide table.
  const peak = Math.max(
    1,
    ...table.rows.flatMap(r => table.cols.map(c => table.get(r, c)))
  );

  // Written out in full because Tailwind reads class names from the source as
  // plain text. A template literal like `bg-indigo-${step}` compiles to nothing
  // at all — the shading would simply never appear, and only on a real build.
  const SHADES = [
    'bg-indigo-500/25 dark:bg-indigo-400/25',
    'bg-indigo-500/20 dark:bg-indigo-400/20',
    'bg-indigo-500/15 dark:bg-indigo-400/15',
    'bg-indigo-500/10 dark:bg-indigo-400/10',
    'bg-indigo-500/5 dark:bg-indigo-400/5',
  ];

  const cellTone = (value) => {
    if (value === 0) return '';
    // Five steps rather than a continuous ramp: enough to read a shape from,
    // few enough that two similar cells look meaningfully different.
    const intensity = value / peak;
    const index = intensity > 0.8 ? 0 : intensity > 0.6 ? 1 : intensity > 0.4 ? 2 : intensity > 0.2 ? 3 : 4;
    return SHADES[index];
  };

  return (
    <div className="overflow-x-auto">
      <table className="w-full text-[11px] border-collapse">
        <thead>
          <tr>
            <th className="text-left font-extrabold text-slate-400 uppercase tracking-wider text-[10px] py-2 pr-3 align-bottom">
              {rowHeading}
              {colHeading && <span className="block font-semibold normal-case text-slate-400">↓ / {colHeading} →</span>}
            </th>
            {table.cols.map(col => (
              <th key={col} className="px-2 py-2 text-center font-bold text-slate-600 dark:text-slate-300 whitespace-nowrap">
                {labelFor(col)}
              </th>
            ))}
            <th className="px-2 py-2 text-center font-extrabold text-slate-500 border-l border-slate-200 dark:border-slate-600">
              {t('report.total')}
            </th>
          </tr>
        </thead>

        <tbody>
          {table.rows.map(row => (
            <tr key={row} className="border-t border-slate-100 dark:border-slate-700/60">
              <th className="text-left font-bold text-slate-700 dark:text-slate-200 py-2 pr-3 whitespace-nowrap">
                {labelFor(row)}
              </th>

              {table.cols.map(col => {
                const value = table.get(row, col);
                const share = table.rowTotal(row) ? Math.round((value / table.rowTotal(row)) * 100) : 0;
                return (
                  <td key={col} className={`px-2 py-2 text-center tabular-nums ${cellTone(value)}`}>
                    <span className={value === 0 ? 'text-slate-300 dark:text-slate-600' : 'font-bold text-slate-900 dark:text-white'}>
                      {value}
                    </span>
                    {showShare && value > 0 && (
                      <span className="block text-[9px] text-slate-500 dark:text-slate-400">{share}%</span>
                    )}
                  </td>
                );
              })}

              <td className="px-2 py-2 text-center font-extrabold text-slate-700 dark:text-slate-200 tabular-nums border-l border-slate-200 dark:border-slate-600">
                {table.rowTotal(row)}
              </td>
            </tr>
          ))}
        </tbody>

        <tfoot>
          <tr className="border-t-2 border-slate-200 dark:border-slate-600">
            <th className="text-left font-extrabold text-slate-500 py-2 pr-3">{t('report.total')}</th>
            {table.cols.map(col => (
              <td key={col} className="px-2 py-2 text-center font-extrabold text-slate-700 dark:text-slate-200 tabular-nums">
                {table.colTotal(col)}
              </td>
            ))}
            <td className="px-2 py-2 text-center font-black text-indigo-600 dark:text-indigo-400 tabular-nums border-l border-slate-200 dark:border-slate-600">
              {table.total}
            </td>
          </tr>
        </tfoot>
      </table>

      {/* A total larger than the headcount is correct when a multi-choice
          question puts one person under two answers — but it looks like an
          error unless it is named. */}
      {table.countsExceedPeople && (
        <p className="text-[10px] text-amber-600 dark:text-amber-400 mt-2">
          {t('report.doubleCounted', { total: table.total, people: table.people })}
        </p>
      )}
    </div>
  );
};
