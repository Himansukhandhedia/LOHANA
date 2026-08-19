import React, { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../context/AuthContext';
import { AwardReviewModal } from '../components/events/AwardReviewModal';
import {
  Trophy, Plus, X, Calendar, Clock, Users, ShieldCheck, Trash2, ListChecks,
} from 'lucide-react';

/**
 * Award programmes, run by the committee.
 *
 * Awards were previously created through the events form, which was wrong in
 * two ways: announcing a prize is not organising a gathering, and it put a
 * committee decision behind a screen every member can open. They live here,
 * in the administration section, and members meet them on the Awards screen.
 *
 * They are still stored as events with form_type 'student_awards' — the entry
 * form, the criteria and the review already key on that, and inventing a
 * second table would buy nothing.
 */

const AWARD_FORM_TYPE = 'student_awards';

export const AwardsAdminView = () => {
  const { t } = useTranslation();
  const { events, currentRole, createEvent, deleteEvent } = useAuth();

  const [showCreate, setShowCreate] = useState(false);
  const [reviewing, setReviewing] = useState(null);

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [ceremonyAt, setCeremonyAt] = useState('');
  const [closesAt, setClosesAt] = useState('');
  const [minPercentage, setMinPercentage] = useState('');
  const [standards, setStandards] = useState('');
  const [boards, setBoards] = useState('');
  const [examYear, setExamYear] = useState('');
  const [maxPerFamily, setMaxPerFamily] = useState('');
  const [awardsCount, setAwardsCount] = useState('');
  const [extraRules, setExtraRules] = useState('');

  const canManage = ['super_admin', 'admin'].includes(currentRole);

  const programmes = useMemo(
    () => events.filter(e => e.form_type === AWARD_FORM_TYPE),
    [events]
  );

  if (!canManage) {
    return (
      <div className="text-center py-16">
        <ShieldCheck className="w-12 h-12 mx-auto text-slate-400 mb-3" />
        <h3 className="font-bold text-slate-600 dark:text-slate-300">{t('approvals.denied')}</h3>
        <p className="text-sm text-slate-500 mt-1">{t('awardAdmin.deniedBody')}</p>
      </div>
    );
  }

  const reset = () => {
    setTitle(''); setDescription(''); setCeremonyAt(''); setClosesAt('');
    setMinPercentage(''); setStandards(''); setBoards(''); setExamYear('');
    setMaxPerFamily(''); setAwardsCount(''); setExtraRules('');
  };

  const submit = async (e) => {
    e.preventDefault();
    if (!title || !description || !ceremonyAt) return;

    const listOf = (text) => text.split(',').map(v => v.trim()).filter(Boolean);
    const numberOr = (text) => (text.trim() === '' ? null : Number(text));

    const saved = await createEvent({
      title,
      description,
      event_date: new Date(ceremonyAt).toISOString(),
      location: t('awardAdmin.locationPlaceholder'),
      form_type: AWARD_FORM_TYPE,
      // Only named when set: on a database without migration 013 the column
      // does not exist, and naming it fails the whole insert.
      ...(closesAt ? { submission_closes_at: new Date(closesAt).toISOString() } : {}),
      form_config: {
        criteria: {
          min_percentage: numberOr(minPercentage),
          standards: listOf(standards),
          boards: listOf(boards),
          exam_year: numberOr(examYear),
          max_per_family: numberOr(maxPerFamily),
          awards_count: numberOr(awardsCount),
          extra_rules: extraRules.trim() || null,
        },
      },
    });

    // createEvent reports failures with a toast and returns false; closing
    // regardless would hide the reason along with the form.
    if (saved) { reset(); setShowCreate(false); }
  };

  const field = 'w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm focus:outline-none focus:ring-2 focus:ring-amber-500';
  const label = 'block text-[11px] font-bold text-slate-700 dark:text-slate-300 mb-1';

  const when = (value) =>
    value
      ? new Date(value).toLocaleDateString(undefined, {
          month: 'short', day: 'numeric', year: 'numeric', hour: '2-digit', minute: '2-digit',
        })
      : null;

  return (
    <div className="space-y-5 animate-in fade-in duration-200">
      <div className="bg-gradient-to-r from-amber-700 via-amber-800 to-slate-900 rounded-3xl p-5 text-white shadow-xl flex items-center justify-between gap-4">
        <div className="min-w-0">
          <span className="bg-amber-500/30 text-amber-100 border border-amber-400/30 text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-md">
            {t('sidebar.administration')}
          </span>
          <h2 className="text-lg sm:text-xl font-extrabold mt-1.5">{t('awardAdmin.title')}</h2>
          <p className="text-xs sm:text-sm text-amber-100/80 mt-1">{t('awardAdmin.subtitle')}</p>
        </div>
        <button
          onClick={() => setShowCreate(true)}
          className="bg-amber-500 hover:bg-amber-400 text-slate-900 p-3 rounded-2xl shadow-lg font-bold text-xs flex items-center gap-1.5 shrink-0 transition hover:scale-105 active:scale-95"
        >
          <Plus className="w-4 h-4" />
          <span className="hidden sm:inline">{t('awardAdmin.create')}</span>
        </button>
      </div>

      {!programmes.length ? (
        <div className="text-center py-16">
          <Trophy className="w-12 h-12 mx-auto text-slate-300 dark:text-slate-600 mb-3" />
          <p className="text-sm font-bold text-slate-500 dark:text-slate-400">{t('awardAdmin.empty')}</p>
          <p className="text-xs text-slate-400 mt-1">{t('awardAdmin.emptyHint')}</p>
        </div>
      ) : (
        <div className="space-y-3">
          {programmes.map(p => {
            const criteria = p.form_config?.criteria || {};
            const closed = p.submission_closes_at && new Date(p.submission_closes_at) < new Date();
            return (
              <div key={p.id}
                className="bg-white dark:bg-slate-800 rounded-3xl p-4 border border-slate-200 dark:border-slate-700/80 shadow-sm space-y-3">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <h3 className="font-extrabold text-slate-900 dark:text-white text-base truncate">{p.title}</h3>
                    <p className="text-xs text-slate-600 dark:text-slate-300 line-clamp-2">{p.description}</p>
                  </div>
                  <button
                    onClick={() => deleteEvent(p.id)}
                    aria-label={t('common.close')}
                    className="p-2 rounded-xl bg-rose-500/10 text-rose-600 hover:bg-rose-500/20 transition shrink-0"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>

                <div className="flex flex-wrap items-center gap-3 text-[11px] text-slate-500 dark:text-slate-400">
                  <span className="flex items-center gap-1">
                    <Calendar className="w-3.5 h-3.5 text-amber-500" /> {when(p.event_date)}
                  </span>
                  {p.submission_closes_at && (
                    <span className={`flex items-center gap-1 font-semibold ${closed ? 'text-rose-600' : 'text-amber-600'}`}>
                      <Clock className="w-3.5 h-3.5" />
                      {closed ? t('events.closed') : t('events.closesOn', { date: when(p.submission_closes_at) })}
                    </span>
                  )}
                  {criteria.min_percentage != null && (
                    <span className="flex items-center gap-1">
                      <Users className="w-3.5 h-3.5" /> {t('events.criteriaMin', { value: criteria.min_percentage })}
                    </span>
                  )}
                </div>

                <button
                  onClick={() => setReviewing(p)}
                  className="w-full sm:w-auto px-4 py-2 rounded-2xl font-bold text-xs bg-amber-500/10 hover:bg-amber-500/20 text-amber-700 dark:text-amber-400 border border-amber-500/20 flex items-center justify-center gap-1.5 transition"
                >
                  <ListChecks className="w-3.5 h-3.5" /> {t('awardReview.open')}
                </button>
              </div>
            );
          })}
        </div>
      )}

      {showCreate && (
        <div className="fixed inset-0 z-[80] bg-slate-950/75 backdrop-blur-sm flex items-center justify-center p-3 overflow-y-auto">
          <div className="w-full max-w-lg my-auto rounded-3xl bg-white dark:bg-slate-900 shadow-2xl overflow-hidden">
            <div className="flex items-center justify-between px-5 py-3 border-b border-slate-200 dark:border-slate-800">
              <h3 className="text-sm font-extrabold text-slate-900 dark:text-white flex items-center gap-1.5">
                <Trophy className="w-4 h-4 text-amber-500" /> {t('awardAdmin.create')}
              </h3>
              <button type="button" onClick={() => setShowCreate(false)} aria-label={t('common.close')}
                className="p-2 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-500 hover:text-slate-900 dark:hover:text-white transition">
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={submit} className="p-5 space-y-3 max-h-[76vh] overflow-y-auto">
              <div>
                <label className={label}>{t('events.titleLabel')} *</label>
                <input type="text" required value={title} onChange={e => setTitle(e.target.value)}
                  placeholder={t('awardAdmin.titlePlaceholder')} className={field} />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className={label}>{t('awardAdmin.ceremonyAt')} *</label>
                  <input type="datetime-local" required value={ceremonyAt}
                    onChange={e => setCeremonyAt(e.target.value)} className={field} />
                </div>
                <div>
                  <label className={label}>{t('events.closesAward')}</label>
                  <input type="datetime-local" value={closesAt}
                    onChange={e => setClosesAt(e.target.value)} className={field} />
                  <p className="text-[10px] text-slate-400 mt-1">{t('awardAdmin.closesHint')}</p>
                </div>
              </div>

              <div className="space-y-3 p-4 bg-amber-50/60 dark:bg-amber-950/25 rounded-2xl border border-amber-200 dark:border-amber-800/50">
                <h4 className="font-extrabold text-xs text-amber-700 dark:text-amber-300 uppercase tracking-wider flex items-center gap-1.5">
                  <Trophy className="w-4 h-4" /> {t('events.criteriaHeading')}
                </h4>
                <p className="text-[11px] text-amber-700/80 dark:text-amber-300/70 leading-relaxed">
                  {t('events.criteriaIntro')}
                </p>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className={label}>{t('events.minPercentage')}</label>
                    <input type="number" min="0" max="100" step="0.01" placeholder="75"
                      value={minPercentage} onChange={e => setMinPercentage(e.target.value)} className={field} />
                  </div>
                  <div>
                    <label className={label}>{t('events.examYearLabel')}</label>
                    <input type="number" min="1950" max="2200" placeholder="2026"
                      value={examYear} onChange={e => setExamYear(e.target.value)} className={field} />
                  </div>
                </div>

                <div>
                  <label className={label}>{t('events.eligibleStandards')}</label>
                  <input type="text" placeholder={t('events.standardsPlaceholder')}
                    value={standards} onChange={e => setStandards(e.target.value)} className={field} />
                </div>

                <div>
                  <label className={label}>{t('events.eligibleBoards')}</label>
                  <input type="text" placeholder={t('events.boardsPlaceholder')}
                    value={boards} onChange={e => setBoards(e.target.value)} className={field} />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className={label}>{t('events.maxPerFamily')}</label>
                    <input type="number" min="1" placeholder="2"
                      value={maxPerFamily} onChange={e => setMaxPerFamily(e.target.value)} className={field} />
                  </div>
                  <div>
                    <label className={label}>{t('events.awardsCount')}</label>
                    <input type="number" min="1" placeholder="5"
                      value={awardsCount} onChange={e => setAwardsCount(e.target.value)} className={field} />
                  </div>
                </div>

                <div>
                  <label className={label}>{t('events.extraRules')}</label>
                  <textarea rows={2} placeholder={t('events.extraRulesPlaceholder')}
                    value={extraRules} onChange={e => setExtraRules(e.target.value)} className={field} />
                </div>
              </div>

              <div>
                <label className={label}>{t('events.descriptionLabel')} *</label>
                <textarea required rows={3} value={description}
                  onChange={e => setDescription(e.target.value)}
                  placeholder={t('awardAdmin.descriptionPlaceholder')} className={field} />
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
                <button type="button" onClick={() => setShowCreate(false)}
                  className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition">
                  {t('common.cancel')}
                </button>
                <button type="submit"
                  className="px-5 py-2.5 rounded-xl text-xs font-bold bg-amber-600 hover:bg-amber-700 text-white shadow-md transition">
                  {t('awardAdmin.publish')}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {reviewing && (
        <AwardReviewModal event={reviewing} onClose={() => setReviewing(null)} />
      )}
    </div>
  );
};
