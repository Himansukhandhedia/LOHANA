import React from 'react';
import { useTranslation } from 'react-i18next';
import { Check } from 'lucide-react';

/**
 * One question, as a family sees it.
 *
 * Choices are large tap targets rather than a dropdown. Most of this samaj
 * replies on a phone, often an older relative's, and picking "Farali" from a
 * native select while holding a phone at arm's length is a different task from
 * tapping a row that says so.
 *
 * `single` and `multi` differ only in whether choosing clears the others, so
 * they share one set of rows — and both keep the shape their answer is stored
 * in: a string for one choice, an array for several.
 */
export const QuestionField = ({ question, value, onChange, compact = false }) => {
  const { t } = useTranslation();

  const label = (
    <span className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
      {question.label}
      {question.required && <span className="text-rose-500 ml-0.5">*</span>}
      {question.helpText && (
        <span className="block text-[11px] font-normal text-slate-400 mt-0.5">{question.helpText}</span>
      )}
    </span>
  );

  const inputClass =
    'w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500';

  if (question.type === 'text') {
    return (
      <label className="block">
        {label}
        <input
          type="text"
          value={value ?? ''}
          required={question.required}
          onChange={e => onChange(e.target.value)}
          className={inputClass}
        />
      </label>
    );
  }

  if (question.type === 'count') {
    return (
      <label className="block">
        {label}
        <input
          type="number"
          min="0"
          value={value ?? ''}
          required={question.required}
          onChange={e => onChange(e.target.value === '' ? '' : Number(e.target.value))}
          className={`${inputClass} font-bold text-center`}
        />
      </label>
    );
  }

  // yes/no is a two-choice single question; storing the literal 'yes' and 'no'
  // keeps the report's counting identical to every other choice question.
  const options = question.type === 'yesno'
    ? [{ value: 'yes', text: t('common.yes') }, { value: 'no', text: t('common.no') }]
    : (question.options || []).map(o => ({ value: o, text: o }));

  const isMulti = question.type === 'multi';
  const selected = isMulti ? (Array.isArray(value) ? value : []) : value;

  const toggle = (option) => {
    if (!isMulti) {
      onChange(selected === option ? '' : option);
      return;
    }
    onChange(selected.includes(option) ? selected.filter(v => v !== option) : [...selected, option]);
  };

  const isOn = (option) => (isMulti ? selected.includes(option) : selected === option);

  return (
    <div>
      {label}
      <div className={compact ? 'flex flex-wrap gap-1.5' : 'space-y-2'}>
        {options.map(opt => {
          const on = isOn(opt.value);

          if (compact) {
            return (
              <button
                key={opt.value}
                type="button"
                onClick={() => toggle(opt.value)}
                aria-pressed={on}
                className={`px-2.5 py-1.5 rounded-xl text-[11px] font-bold border transition ${
                  on
                    ? 'bg-indigo-600 text-white border-indigo-600'
                    : 'bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-600 hover:border-indigo-400'
                }`}
              >
                {opt.text}
              </button>
            );
          }

          return (
            <button
              key={opt.value}
              type="button"
              onClick={() => toggle(opt.value)}
              aria-pressed={on}
              className={`w-full p-3 rounded-2xl transition flex items-center justify-between gap-3 border text-left ${
                on
                  ? 'bg-indigo-50 dark:bg-indigo-950/40 border-indigo-500 text-indigo-950 dark:text-indigo-100 font-bold'
                  : 'bg-slate-50 dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
              }`}
            >
              <span className="text-xs">{opt.text}</span>
              <span className={`w-5 h-5 flex items-center justify-center border shrink-0 ${
                isMulti ? 'rounded-lg' : 'rounded-full'
              } ${on ? 'bg-indigo-600 border-indigo-600 text-white' : 'border-slate-300'}`}>
                {on && <Check className="w-3.5 h-3.5" strokeWidth={3} />}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
};
