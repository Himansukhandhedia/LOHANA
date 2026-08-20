import React from 'react';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../../context/AuthContext';
import { educationReview, academicYearOf } from '../../lib/study';
import { GraduationCap, ChevronRight } from 'lucide-react';

/**
 * Asks the head of the family to bring their members' education details up to
 * date — and says which of three things it is actually asking for.
 *
 * The wording matters more than it looks. An earlier version presumed that a
 * low education level meant somebody was studying now, and greeted families
 * with "the samaj knows Chandulal is studying, but not in which class" about
 * an eighty-year-old whose schooling ended at Standard 4. A qualification
 * attained decades ago is not a current class, and asking implied the samaj
 * thought otherwise.
 *
 * So nothing here is inferred. Either a family said somebody is studying, or
 * the record is blank and the ask is the general one: update this where it
 * applies to you.
 */
export const StudyYearReminder = () => {
  const { t } = useTranslation();
  const { familyMembers, isHouseholdHead, setActiveTab } = useAuth();

  if (!isHouseholdHead) return null;

  const review = educationReview(familyMembers);
  if (!review) return null;

  const names = review.members.map(m => m.full_name).join(', ');

  const TITLE = {
    confirmClass: t('study.confirmTitle', { year: academicYearOf() }),
    addClass: t('study.addTitle'),
    addEducation: t('study.reviewTitle'),
  };

  const BODY = {
    confirmClass: t('study.confirmBody', { names }),
    addClass: t('study.addBody', { names }),
    addEducation: t('study.reviewBody', { names }),
  };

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
          {TITLE[review.reason]}
        </span>
        <span className="block text-[11px] text-emerald-800/80 dark:text-emerald-200/70 truncate">
          {BODY[review.reason]}
        </span>
      </span>

      <ChevronRight className="w-4 h-4 text-emerald-600 shrink-0 group-hover:translate-x-0.5 transition-transform" />
    </button>
  );
};
