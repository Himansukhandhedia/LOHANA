import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../../context/AuthContext';
import { listAwardSubmissions, signAwardDocument } from '../../lib/api';
import { exportToExcel } from '../../lib/exportToExcel';
import {
  Award, Download, FileText, X, Loader2, Trophy, ListFilter, AlertTriangle, Check,
} from 'lucide-react';

/**
 * The committee's view of one award.
 *
 * Ranked by the percentage the database derived, not by anything recomputed
 * here — the shortlist a committee argues over and the spreadsheet they take
 * into the meeting have to be the same numbers.
 *
 * Marksheets open through short-lived signed links. They are never public:
 * the document names a child, their school and their roll number.
 */

const STATUSES = ['all', 'submitted', 'shortlisted', 'awarded', 'declined'];

export const AwardReviewModal = ({ event, onClose }) => {
  const { t } = useTranslation();
  const { allFamilies, editAwardEntry, declareWinner, currentRole } = useAuth();

  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [filter, setFilter] = useState('all');
  const [opening, setOpening] = useState(null);

  const isAdmin = ['super_admin', 'admin', 'content_manager'].includes(currentRole);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      setRows(await listAwardSubmissions(event.id));
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [event.id]);

  useEffect(() => { load(); }, [load]);

  const familyName = useCallback(
    (id) => allFamilies?.find(f => f.id === id)?.family_name || '—',
    [allFamilies]
  );

  const visible = useMemo(
    () => (filter === 'all' ? rows : rows.filter(r => r.status === filter)),
    [rows, filter]
  );

  const openDocument = async (row) => {
    if (!row.document_path) return;
    setOpening(row.id);
    try {
      const url = await signAwardDocument(row.document_path);
      if (url) window.open(url, '_blank', 'noopener,noreferrer');
    } catch (err) {
      setError(err.message);
    } finally {
      setOpening(null);
    }
  };

  const setStatus = async (row, status) => {
    await editAwardEntry(row.id, { status });
    load();
  };

  const declare = async (row) => {
    await declareWinner(row.id, event.title, 'Academic', null, null);
    load();
  };

  const exportAll = () => {
    exportToExcel(
      rows.map(r => ({
        Award: event.title,
        Family: familyName(r.family_id),
        Standard: r.standard || '—',
        Board: r.board || '—',
        Examination: r.exam_name || '—',
        Year: r.exam_year ?? '—',
        Measurement: r.measurement,
        Marks_Obtained: r.marks_obtained ?? '—',
        Marks_Total: r.marks_total ?? '—',
        CGPA: r.cgpa ?? '—',
        CGPA_Scale: r.cgpa_scale ?? '—',
        Grade: r.grade || '—',
        Percentage: r.percentage ?? '—',
        Marksheet_Attached: r.document_path ? 'Yes' : 'No',
        Declaration_Accepted: r.declaration_accepted ? 'Yes' : 'No',
        Declared_By: r.declared_by_name || '—',
        Declared_On: r.declaration_accepted_at || '—',
        Status: r.status,
        Submitted_At: r.created_at,
      })),
      `Award_Entries_${event.title.replace(/\s+/g, '_')}`
    );
  };

  const badge = (status) => {
    const tones = {
      submitted: 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300',
      shortlisted: 'bg-indigo-100 dark:bg-indigo-950/50 text-indigo-700 dark:text-indigo-300',
      awarded: 'bg-emerald-100 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300',
      declined: 'bg-rose-100 dark:bg-rose-950/50 text-rose-700 dark:text-rose-300',
    };
    return (
      <span className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold ${tones[status] || tones.submitted}`}>
        {t(`awardEntry.status${status.charAt(0).toUpperCase()}${status.slice(1)}`)}
      </span>
    );
  };

  return (
    <div className="fixed inset-0 z-[85] bg-slate-950/75 backdrop-blur-sm flex items-center justify-center p-3 overflow-y-auto">
      <div className="w-full max-w-3xl my-auto rounded-3xl bg-white dark:bg-slate-900 shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
        <div className="flex items-center justify-between gap-3 px-5 py-3 border-b border-slate-200 dark:border-slate-800">
          <div className="min-w-0">
            <h3 className="text-sm font-extrabold text-slate-900 dark:text-white truncate flex items-center gap-1.5">
              <Trophy className="w-4 h-4 text-amber-500 shrink-0" /> {event.title}
            </h3>
            <p className="text-[11px] text-slate-500">
              {t('awardReview.count', { count: rows.length })}
            </p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button type="button" onClick={exportAll} disabled={!rows.length}
              className="px-3 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-40 text-white text-[11px] font-bold flex items-center gap-1.5 transition">
              <Download className="w-3.5 h-3.5" /> {t('awardReview.export')}
            </button>
            <button type="button" onClick={onClose} aria-label={t('common.close')}
              className="p-2 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-500 hover:text-slate-900 dark:hover:text-white transition">
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="flex items-center gap-1 px-4 py-2 border-b border-slate-100 dark:border-slate-800 overflow-x-auto">
          <ListFilter className="w-3.5 h-3.5 text-slate-400 shrink-0" />
          {STATUSES.map(s => (
            <button key={s} type="button" onClick={() => setFilter(s)}
              className={`px-2.5 py-1 rounded-lg text-[11px] font-bold whitespace-nowrap transition ${
                filter === s
                  ? 'bg-amber-500 text-white'
                  : 'text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
              }`}>
              {s === 'all' ? t('awardReview.all') : t(`awardEntry.status${s.charAt(0).toUpperCase()}${s.slice(1)}`)}
            </button>
          ))}
        </div>

        <div className="flex-1 overflow-y-auto p-4 space-y-2">
          {loading ? (
            <div className="py-12 text-center"><Loader2 className="w-6 h-6 mx-auto text-amber-500 animate-spin" /></div>
          ) : error ? (
            <p className="flex items-start gap-1.5 text-xs font-semibold text-rose-600 dark:text-rose-400 py-6 justify-center">
              <AlertTriangle className="w-4 h-4 shrink-0" /> {error}
            </p>
          ) : !visible.length ? (
            <p className="text-center text-xs text-slate-400 py-12">{t('awardReview.empty')}</p>
          ) : (
            visible.map((r, i) => (
              <div key={r.id}
                className="rounded-2xl border border-slate-200 dark:border-slate-700 p-3 space-y-2">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-xs font-extrabold text-slate-900 dark:text-white truncate">
                      <span className="text-slate-400 tabular-nums mr-1.5">#{i + 1}</span>
                      {familyName(r.family_id)}
                    </p>
                    <p className="text-[11px] text-slate-500 truncate">
                      {[r.standard, r.board, r.exam_name, r.exam_year].filter(Boolean).join(' · ') || '—'}
                    </p>
                  </div>
                  <div className="text-right shrink-0">
                    <p className="text-base font-extrabold text-amber-600 dark:text-amber-400 tabular-nums leading-none">
                      {r.percentage != null ? `${r.percentage}%` : (r.grade || '—')}
                    </p>
                    <div className="mt-1">{badge(r.status)}</div>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button type="button" onClick={() => openDocument(r)} disabled={!r.document_path || opening === r.id}
                    className="px-2.5 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 text-[11px] font-bold flex items-center gap-1 disabled:opacity-40 transition">
                    {opening === r.id ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <FileText className="w-3.5 h-3.5" />}
                    {r.document_path ? t('awardReview.viewMarksheet') : t('awardReview.noMarksheet')}
                  </button>

                  {isAdmin && r.status !== 'awarded' && (
                    <>
                      <button type="button" onClick={() => setStatus(r, 'shortlisted')}
                        className="px-2.5 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-[11px] font-bold transition">
                        {t('awardReview.shortlist')}
                      </button>
                      <button type="button" onClick={() => declare(r)}
                        className="px-2.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-bold flex items-center gap-1 transition">
                        <Award className="w-3.5 h-3.5" /> {t('awardReview.declare')}
                      </button>
                      <button type="button" onClick={() => setStatus(r, 'declined')}
                        className="px-2.5 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 text-rose-600 dark:text-rose-400 text-[11px] font-bold transition">
                        {t('awardReview.decline')}
                      </button>
                    </>
                  )}

                  {r.status === 'awarded' && (
                    <span className="px-2.5 py-1.5 rounded-lg bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 text-[11px] font-bold flex items-center gap-1">
                      <Check className="w-3.5 h-3.5" /> {t('awardReview.onProfile')}
                    </span>
                  )}
                </div>

                {r.declaration_accepted && r.declared_by_name && (
                  <p className="text-[10px] text-slate-400 border-t border-slate-100 dark:border-slate-800 pt-1.5">
                    {t('awardEntry.declaredBy')}: {r.declared_by_name}
                  </p>
                )}
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
};
