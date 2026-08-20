import React from 'react';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../../context/AuthContext';
import { staleStudents, studentsNeedingStandard, academicYearOf } from '../../lib/study';
import { GraduationCap, ChevronRight } from 'lucide-react';

/**
 * Asks the head of the family to confirm their children's classes for the new
 * academic year.
 *
 * This is the price of holding the standard in the master rather than asking
 * for it at every event: somebody has to say when a child moves up. Without
 * this the app would quietly report last June's classes for years, and be
 * confidently wrong rather than obviously incomplete.
 *
 * Shown only to the head, only when something is actually out of date, and
 * only naming the children concerned — not as a general nag about the profile.
 */
export const StudyYearReminder = () => {
  const { t } = useTranslation();
  const { familyMembers, isHouseholdHead, setActiveTab } = useAuth();

  if (!isHouseholdHead) return null;

  // Two different asks, and the difference matters. A stale record means a
  // child has moved up and the app wants confirming; a missing one means the
  // samaj knows they are a student but has never been told which class.
  const stale = staleStudents(familyMembers);
  const missing = studentsNeedingStandard(familyMembers);
  const needed = stale.length > 0 ? stale : missing;
  if (needed.length === 0) return null;

  const askingToConfirm = stale.length > 0;
  const names = needed.map(m => m.full_name).join(', ');

  return (
    <button
      type="button"
      onClick={() => setActiveTab('profile')}
      className="w-full text-left rounded-2xl border border-emerald-300 dark:border-emerald-800/60 bg-emerald-50/80 dark:bg-emerald-950/30 p-3.5 flex items-center gap-3 hover:bg-emerald-100/70 dark:hover:bg-emerald-950/50 transition group"
    >
      <span className="bg-emerald-600 text-white p-2 rounded-xl shrink-0">
        <GraduationCap className="w-4 h-4" />
      </span>

      <span className="min-w-0 flex-1">
        <span className="block text-xs font-extrabold text-emerald-900 dark:text-emerald-100">
          {askingToConfirm
            ? t('study.reminderTitle', { year: academicYearOf() })
            : t('study.addTitle')}
        </span>
        <span className="block text-[11px] text-emerald-800/80 dark:text-emerald-200/70 truncate">
          {askingToConfirm
            ? t('study.reminderBody', { names })
            : t('study.addBody', { names })}
        </span>
      </span>

      <ChevronRight className="w-4 h-4 text-emerald-600 shrink-0 group-hover:translate-x-0.5 transition-transform" />
    </button>
  );
};
