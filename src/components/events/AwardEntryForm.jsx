import React, { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../../context/AuthContext';
import { activeMembers } from '../../lib/memberStatus';
import { uploadAwardDocument } from '../../lib/api';
import { Award, Upload, FileCheck, AlertTriangle, Loader2, X, Lock, GraduationCap } from 'lucide-react';

/**
 * A family's entry for a community award.
 *
 * Replaces the old free-text "Exam Result / %" box. The marks are captured as
 * numbers because a committee ranking a hundred children cannot sort sentences,
 * and the percentage is computed by the database rather than here so the
 * shortlist, the export and this screen can never disagree.
 *
 * The declaration is the part that carries weight: the family is accepting
 * responsibility for the document they attach. The exact wording they agree to
 * is stored with the entry, because the text may be revised later and what
 * matters in a dispute is what they actually saw.
 */

const MEASUREMENTS = ['percentage', 'cgpa', 'grade'];

export const AwardEntryForm = ({ event, existing, onClose }) => {
  const { t } = useTranslation();
  const { family, familyMembers, currentUser, submitAwardEntry, editAwardEntry, setActiveTab } = useAuth();

  const [memberId, setMemberId] = useState(existing?.family_member_id || '');

  /**
   * Choosing a child fills in what the samaj already knows about them.
   *
   * Their standard, board and school are in the member master; asking for them
   * again is asking a parent to keep the same fact correct in two places. They
   * stay editable — a result is often entered after the child has moved up, and
   * the entry should record the year they actually sat the exam.
   */
  const applyMasterDetails = (id) => {
    setMemberId(id);
    if (existing) return;   // never overwrite an entry being corrected
    const child = eligible.find(m => m.id === id);
    if (!child) return;
    if (child.current_standard) setStandard(child.current_standard);
    if (child.study_board) setBoard(child.study_board);
  };
  const [standard, setStandard] = useState(existing?.standard || '');
  const [board, setBoard] = useState(existing?.board || '');
  const [examName, setExamName] = useState(existing?.exam_name || '');
  const [examYear, setExamYear] = useState(existing?.exam_year || '');
  const [measurement, setMeasurement] = useState(existing?.measurement || 'percentage');
  const [marksObtained, setMarksObtained] = useState(existing?.marks_obtained ?? '');
  const [marksTotal, setMarksTotal] = useState(existing?.marks_total ?? '');
  const [cgpa, setCgpa] = useState(existing?.cgpa ?? '');
  const [cgpaScale, setCgpaScale] = useState(existing?.cgpa_scale ?? '');
  const [grade, setGrade] = useState(existing?.grade || '');
  const [file, setFile] = useState(null);
  const [accepted, setAccepted] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);

  const criteria = event.form_config?.criteria || null;
  // Only members still in the household may be entered for a prize.
  const eligible = activeMembers(familyMembers);
  const student = eligible.find(m => m.id === memberId);
  const studentName = student?.full_name || t('awardEntry.student');

  // Mirrors the generated column in the database, so what the family is shown
  // before they submit is what the committee will rank them on.
  const computed = useMemo(() => {
    const num = (v) => (v === '' || v === null ? null : Number(v));
    if (measurement === 'percentage') {
      const a = num(marksObtained), b = num(marksTotal);
      return a != null && b ? Math.round((a / b) * 10000) / 100 : null;
    }
    if (measurement === 'cgpa') {
      const a = num(cgpa), b = num(cgpaScale);
      return a != null && b ? Math.round((a / b) * 10000) / 100 : null;
    }
    return null;
  }, [measurement, marksObtained, marksTotal, cgpa, cgpaScale]);

  const belowMinimum =
    criteria?.min_percentage != null && computed != null && computed < criteria.min_percentage;

  const declarationText = t('awardEntry.declarationBody', { student: studentName });

  const submit = async (e) => {
    e.preventDefault();
    if (!memberId || !accepted || busy) return;

    setBusy(true);
    setError(null);
    try {
      let documentPath = existing?.document_path ?? null;
      if (file) documentPath = await uploadAwardDocument(file, family?.id);

      const numberOr = (v) => (v === '' || v === null ? null : Number(v));
      const entry = {
        event_id: event.id,
        family_id: family?.id,
        family_member_id: memberId,
        standard: standard.trim() || null,
        board: board.trim() || null,
        exam_name: examName.trim() || null,
        exam_year: numberOr(examYear),
        measurement,
        marks_obtained: measurement === 'percentage' ? numberOr(marksObtained) : null,
        marks_total: measurement === 'percentage' ? numberOr(marksTotal) : null,
        cgpa: measurement === 'cgpa' ? numberOr(cgpa) : null,
        cgpa_scale: measurement === 'cgpa' ? numberOr(cgpaScale) : null,
        grade: measurement === 'grade' ? grade.trim() || null : null,
        document_path: documentPath,
        declaration_accepted: true,
        // Frozen as agreed, not as a reference to whatever the text says today.
        declaration_text: declarationText,
        declaration_accepted_at: new Date().toISOString(),
        declared_by_name: currentUser?.full_name || null,
      };

      // mutate() reports failures through a toast and returns false rather than
      // throwing. Closing regardless would dismiss that toast along with the
      // form, and the family would believe an entry had been saved that never
      // reached the database.
      const saved = existing
        ? await editAwardEntry(existing.id, entry)
        : await submitAwardEntry(entry);

      if (saved) onClose();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  const field = 'w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm focus:outline-none focus:ring-2 focus:ring-amber-500';
  const label = 'block text-[11px] font-bold text-slate-700 dark:text-slate-300 mb-1';

  return (
    <div className="fixed inset-0 z-[85] bg-slate-950/75 backdrop-blur-sm flex items-center justify-center p-3 overflow-y-auto">
      <div className="w-full max-w-lg my-auto rounded-3xl bg-white dark:bg-slate-900 shadow-2xl overflow-hidden">
        <div className="flex items-center justify-between px-5 py-3 border-b border-slate-200 dark:border-slate-800">
          <div className="min-w-0">
            <h3 className="text-sm font-extrabold text-slate-900 dark:text-white truncate flex items-center gap-1.5">
              <Award className="w-4 h-4 text-amber-500 shrink-0" /> {event.title}
            </h3>
            <p className="text-[11px] text-slate-500 truncate">{t('awardEntry.submit')}</p>
          </div>
          <button type="button" onClick={onClose} aria-label={t('common.close')}
            className="p-2 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-500 hover:text-slate-900 dark:hover:text-white transition shrink-0">
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={submit} className="p-5 space-y-3 max-h-[76vh] overflow-y-auto">
          {/* The child's own record is the right place for their class and
              board — entered once, it fills in every future award and every
              report. Said here, where a parent is about to type it for the
              second time, rather than left for them to discover. */}
          {student && !student.current_standard && (
            <div className="flex items-start gap-2 rounded-xl border border-amber-200 dark:border-amber-800/50 bg-amber-50 dark:bg-amber-950/30 px-3 py-2.5">
              <GraduationCap className="w-4 h-4 shrink-0 mt-0.5 text-amber-600" />
              <div className="min-w-0">
                <p className="text-[11px] text-amber-800 dark:text-amber-200 leading-relaxed">
                  {t('awardEntry.updateProfileFirst', { name: student.full_name })}
                </p>
                <button
                  type="button"
                  onClick={() => { onClose(); setActiveTab('profile'); }}
                  className="mt-1 text-[11px] font-bold text-amber-700 dark:text-amber-300 hover:underline"
                >
                  {t('awardEntry.openProfile')}
                </button>
              </div>
            </div>
          )}

          {/* Said at the point the marks are typed in, not buried in a policy.
              A parent handing over their child's result is entitled to know
              who reads it. */}
          <p className="flex items-start gap-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900/60 px-3 py-2 text-[11px] text-slate-600 dark:text-slate-300">
            <Lock className="w-3.5 h-3.5 shrink-0 mt-0.5 text-slate-400" />
            {t('awards.privateNote')}
          </p>

          {!familyMembers.length && (
            <p className="flex items-start gap-1.5 rounded-xl border border-amber-300 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/30 px-3 py-2 text-[11px] font-semibold text-amber-800 dark:text-amber-200">
              <AlertTriangle className="w-3.5 h-3.5 shrink-0 mt-px" /> {t('awardEntry.noMembers')}
            </p>
          )}

          <div>
            <label className={label}>{t('awardEntry.student')} *</label>
            <select required value={memberId} onChange={e => applyMasterDetails(e.target.value)} className={field}>
              <option value="">{t('profile.select')}</option>
              {eligible.map(m => (
                <option key={m.id} value={m.id}>{m.full_name} ({m.relation})</option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className={label}>{t('awardEntry.standard')}</label>
              <input type="text" value={standard} onChange={e => setStandard(e.target.value)} className={field} />
            </div>
            <div>
              <label className={label}>{t('awardEntry.board')}</label>
              <input type="text" value={board} onChange={e => setBoard(e.target.value)} className={field} />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className={label}>{t('awardEntry.examName')}</label>
              <input type="text" value={examName} onChange={e => setExamName(e.target.value)} className={field} />
            </div>
            <div>
              <label className={label}>{t('awardEntry.examYear')}</label>
              <input type="number" min="1950" max="2200" value={examYear}
                onChange={e => setExamYear(e.target.value)} className={field} />
            </div>
          </div>

          <div>
            <label className={label}>{t('awardEntry.measurement')}</label>
            <div className="flex gap-2">
              {MEASUREMENTS.map(m => (
                <button key={m} type="button" onClick={() => setMeasurement(m)}
                  className={`flex-1 px-2 py-2 rounded-xl text-[11px] font-bold border transition ${
                    measurement === m
                      ? 'bg-amber-500 border-amber-500 text-white'
                      : 'bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
                  }`}>
                  {t(`awardEntry.${m}`)}
                </button>
              ))}
            </div>
          </div>

          {measurement === 'percentage' && (
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className={label}>{t('awardEntry.marksObtained')} *</label>
                <input type="number" required min="0" step="0.01" value={marksObtained}
                  onChange={e => setMarksObtained(e.target.value)} className={field} />
              </div>
              <div>
                <label className={label}>{t('awardEntry.marksTotal')} *</label>
                <input type="number" required min="1" step="0.01" value={marksTotal}
                  onChange={e => setMarksTotal(e.target.value)} className={field} />
              </div>
            </div>
          )}

          {measurement === 'cgpa' && (
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className={label}>{t('awardEntry.cgpaValue')} *</label>
                <input type="number" required min="0" step="0.01" value={cgpa}
                  onChange={e => setCgpa(e.target.value)} className={field} />
              </div>
              <div>
                <label className={label}>{t('awardEntry.cgpaScale')} *</label>
                <input type="number" required min="1" step="0.01" placeholder="10" value={cgpaScale}
                  onChange={e => setCgpaScale(e.target.value)} className={field} />
              </div>
            </div>
          )}

          {measurement === 'grade' && (
            <div>
              <label className={label}>{t('awardEntry.gradeValue')} *</label>
              <input type="text" required value={grade} onChange={e => setGrade(e.target.value)} className={field} />
            </div>
          )}

          {computed != null && (
            <div className={`rounded-xl px-3 py-2 border text-xs font-bold flex items-center justify-between ${
              belowMinimum
                ? 'bg-rose-50 dark:bg-rose-950/30 border-rose-300 dark:border-rose-800 text-rose-700 dark:text-rose-300'
                : 'bg-emerald-50 dark:bg-emerald-950/30 border-emerald-300 dark:border-emerald-800 text-emerald-700 dark:text-emerald-300'
            }`}>
              <span>{t('awardEntry.computed')}</span>
              <span className="tabular-nums">{computed}%</span>
            </div>
          )}

          {belowMinimum && (
            <p className="flex items-start gap-1.5 text-[11px] font-semibold text-rose-600 dark:text-rose-400">
              <AlertTriangle className="w-3.5 h-3.5 shrink-0 mt-px" />
              {t('awardEntry.belowMinimum', { value: criteria.min_percentage })}
            </p>
          )}

          <div>
            <label className={label}>{t('awardEntry.marksheet')}</label>
            <label className="flex items-center gap-2 px-3 py-2.5 rounded-xl border border-dashed border-slate-300 dark:border-slate-600 cursor-pointer hover:border-amber-500 transition">
              {file ? <FileCheck className="w-4 h-4 text-emerald-600 shrink-0" /> : <Upload className="w-4 h-4 text-slate-400 shrink-0" />}
              <span className="text-xs text-slate-600 dark:text-slate-300 truncate">
                {file ? file.name : existing?.document_path ? t('awardEntry.marksheet') : t('awardEntry.marksheetHint')}
              </span>
              <input type="file" accept="image/*,application/pdf" className="hidden"
                onChange={e => setFile(e.target.files?.[0] || null)} />
            </label>
          </div>

          {/* The declaration. Shown in full — a family cannot accept
              responsibility for wording they were not given. */}
          <div className="rounded-2xl border border-amber-300 dark:border-amber-800/60 bg-amber-50/70 dark:bg-amber-950/25 p-3 space-y-2">
            <p className="text-[11px] font-extrabold uppercase tracking-wider text-amber-700 dark:text-amber-300">
              {t('awardEntry.declarationTitle')}
            </p>
            <p className="text-[11px] text-amber-900 dark:text-amber-100/90 leading-relaxed whitespace-pre-line">
              {declarationText}
            </p>
            <label className="flex items-start gap-2 cursor-pointer pt-1">
              <input type="checkbox" checked={accepted} onChange={e => setAccepted(e.target.checked)}
                className="mt-0.5 rounded text-amber-600 focus:ring-amber-500" />
              <span className="text-[11px] font-bold text-amber-800 dark:text-amber-200">
                {t('awardEntry.declarationAgree')}
              </span>
            </label>
            {currentUser?.full_name && (
              <p className="text-[10px] text-amber-700/80 dark:text-amber-300/70">
                {t('awardEntry.declaredBy')}: <strong>{currentUser.full_name}</strong>
              </p>
            )}
          </div>

          {error && (
            <p className="flex items-start gap-1.5 text-[11px] font-semibold text-rose-600 dark:text-rose-400">
              <AlertTriangle className="w-3.5 h-3.5 shrink-0 mt-px" /> {error}
            </p>
          )}

          <div className="flex justify-end gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
            <button type="button" onClick={onClose}
              className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition">
              {t('common.cancel')}
            </button>
            <button type="submit" disabled={!memberId || !accepted || busy}
              className="px-5 py-2.5 rounded-xl text-xs font-bold bg-amber-600 hover:bg-amber-700 disabled:opacity-50 text-white shadow-md flex items-center gap-2 transition">
              {busy ? <Loader2 className="w-4 h-4 animate-spin" /> : <Award className="w-4 h-4" />}
              {t('awardEntry.submit')}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
