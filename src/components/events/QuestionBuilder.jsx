import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { suggestionsFor, blankQuestion, QUESTION_TYPES, masterFieldFor } from '../../lib/eventTemplates';
import {
  Plus, X, ChevronUp, ChevronDown, Trash2, User, Users, AlertTriangle, Asterisk, Info,
} from 'lucide-react';

/**
 * The organiser's control over what an event asks.
 *
 * Every question is theirs: the wording, the choices, whether an answer is
 * required, and whether it is asked once of the household or of each person
 * coming. Deleting a question is a first-class action — an organiser who
 * wants no choices at all should not have to work around a form that insists
 * on offering some.
 *
 * The per-person switch is the one that matters most. A meal preference asked
 * once per family is useless to a kitchen where one member is fasting and
 * another is diabetic; asked per person it is exactly the number they need.
 */

const TYPE_ICON = { single: '◉', multi: '☑', count: '#', yesno: '⊙', text: '✎' };

export const QuestionBuilder = ({ questions, onChange, lockedReason }) => {
  const { t } = useTranslation();
  const [openId, setOpenId] = useState(null);

  const update = (index, patch) => {
    const next = [...questions];
    next[index] = { ...next[index], ...patch };
    onChange(next);
  };

  const move = (index, delta) => {
    const target = index + delta;
    if (target < 0 || target >= questions.length) return;
    const next = [...questions];
    [next[index], next[target]] = [next[target], next[index]];
    onChange(next);
  };

  const remove = (index) => onChange(questions.filter((_, i) => i !== index));

  const add = () => {
    // Ids are what answers are filed under, so a new one must not collide
    // with a question that was deleted and re-added.
    const used = new Set(questions.map(q => q.id));
    let n = questions.length + 1;
    while (used.has(`q${n}`)) n += 1;
    const created = blankQuestion(`q${n}`);
    onChange([...questions, created]);
    setOpenId(created.id);
  };

  const setOption = (index, optIndex, value) => {
    const opts = [...(questions[index].options || [])];
    opts[optIndex] = value;
    update(index, { options: opts });
  };

  const addOption = (index, value = '') => {
    const opts = [...(questions[index].options || [])];
    if (value && opts.includes(value)) return;
    opts.push(value);
    update(index, { options: opts });
  };

  const removeOption = (index, optIndex) =>
    update(index, { options: (questions[index].options || []).filter((_, i) => i !== optIndex) });

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between gap-3">
        <h3 className="font-extrabold text-xs text-slate-700 dark:text-slate-300 uppercase tracking-wider">
          {t('eventKit.builderHeading')}
        </h3>
        <button
          type="button"
          onClick={add}
          className="px-3 py-1.5 rounded-xl text-[11px] font-bold bg-violet-600 hover:bg-violet-700 text-white flex items-center gap-1.5 transition"
        >
          <Plus className="w-3.5 h-3.5" /> {t('eventKit.addQuestion')}
        </button>
      </div>

      <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-relaxed">
        {t('eventKit.builderIntro')}
      </p>

      {lockedReason && (
        <div className="flex gap-2 p-3 rounded-2xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800/50">
          <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
          <p className="text-[11px] text-amber-800 dark:text-amber-200 leading-relaxed">{lockedReason}</p>
        </div>
      )}

      {questions.length === 0 && (
        <div className="text-center py-6 rounded-2xl border border-dashed border-slate-300 dark:border-slate-600">
          <p className="text-xs font-semibold text-slate-500">{t('eventKit.noQuestions')}</p>
          <p className="text-[11px] text-slate-400 mt-1">{t('eventKit.noQuestionsHint')}</p>
        </div>
      )}

      {questions.map((question, index) => {
        const isOpen = openId === question.id;
        const wantsOptions = question.type === 'single' || question.type === 'multi';
        return (
          <div
            key={question.id}
            className="rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 overflow-hidden"
          >
            <div className="flex items-center gap-2 p-3">
              <span className="w-6 h-6 rounded-lg bg-slate-100 dark:bg-slate-700 text-slate-500 text-xs font-bold flex items-center justify-center shrink-0">
                {TYPE_ICON[question.type] || '?'}
              </span>

              <button
                type="button"
                onClick={() => setOpenId(isOpen ? null : question.id)}
                className="min-w-0 flex-1 text-left"
              >
                <span className="block text-xs font-bold text-slate-900 dark:text-white truncate">
                  {question.label || t('eventKit.untitled')}
                </span>
                <span className="flex items-center gap-2 text-[10px] text-slate-400 mt-0.5">
                  <span className="flex items-center gap-1">
                    {question.perMember
                      ? <><User className="w-3 h-3" /> {t('eventKit.perPerson')}</>
                      : <><Users className="w-3 h-3" /> {t('eventKit.perFamily')}</>}
                  </span>
                  {question.required && (
                    <span className="flex items-center gap-0.5 text-rose-500 font-bold">
                      <Asterisk className="w-2.5 h-2.5" /> {t('eventKit.required')}
                    </span>
                  )}
                  {wantsOptions && <span>{t('eventKit.optionCount', { count: (question.options || []).length })}</span>}
                </span>
              </button>

              <div className="flex items-center gap-0.5 shrink-0">
                <button type="button" onClick={() => move(index, -1)} disabled={index === 0}
                  className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-700 disabled:opacity-30">
                  <ChevronUp className="w-3.5 h-3.5" />
                </button>
                <button type="button" onClick={() => move(index, 1)} disabled={index === questions.length - 1}
                  className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-700 disabled:opacity-30">
                  <ChevronDown className="w-3.5 h-3.5" />
                </button>
                <button type="button" onClick={() => remove(index)}
                  className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/30">
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            {isOpen && (
              <div className="px-3 pb-3 space-y-3 border-t border-slate-100 dark:border-slate-700 pt-3">
                <div>
                  <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-300 mb-1">
                    {t('eventKit.questionLabel')}
                  </label>
                  <input
                    type="text"
                    value={question.label}
                    onChange={e => update(index, { label: e.target.value })}
                    placeholder={t('eventKit.questionPlaceholder')}
                    className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm focus:outline-none focus:ring-2 focus:ring-violet-500"
                  />

                  {/* Warned, not blocked. Asking again is usually a mistake,
                      but an organiser with a real reason knows better than a
                      keyword list does. */}
                  {masterFieldFor(question.label) && (
                    <div className="mt-2 flex gap-2 p-2.5 rounded-xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800/50">
                      <Info className="w-3.5 h-3.5 text-amber-600 shrink-0 mt-0.5" />
                      <div className="min-w-0">
                        <p className="text-[11px] text-amber-800 dark:text-amber-200 leading-relaxed">
                          {t('eventKit.alreadyKnown', {
                            field: t(`report.dimensions.${masterFieldFor(question.label)}`, {
                              defaultValue: masterFieldFor(question.label),
                            }),
                          })}
                        </p>
                        <button
                          type="button"
                          onClick={() => remove(index)}
                          className="mt-1.5 text-[11px] font-bold text-amber-700 dark:text-amber-300 hover:underline"
                        >
                          {t('eventKit.removeQuestion')}
                        </button>
                      </div>
                    </div>
                  )}
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-300 mb-1">
                      {t('eventKit.answerType')}
                    </label>
                    <select
                      value={question.type}
                      onChange={e => update(index, { type: e.target.value })}
                      className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm focus:outline-none focus:ring-2 focus:ring-violet-500"
                    >
                      {QUESTION_TYPES.map(ty => (
                        <option key={ty} value={ty}>{t(`eventKit.types.${ty}`)}</option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-300 mb-1">
                      {t('eventKit.askedOf')}
                    </label>
                    <select
                      value={question.perMember ? 'member' : 'family'}
                      onChange={e => update(index, { perMember: e.target.value === 'member' })}
                      className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm focus:outline-none focus:ring-2 focus:ring-violet-500"
                    >
                      <option value="family">{t('eventKit.perFamily')}</option>
                      <option value="member">{t('eventKit.perPerson')}</option>
                    </select>
                  </div>
                </div>

                <label className="flex items-center gap-2 text-[11px] font-semibold text-slate-700 dark:text-slate-300 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={Boolean(question.required)}
                    onChange={e => update(index, { required: e.target.checked })}
                    className="rounded text-violet-600 focus:ring-violet-500"
                  />
                  {t('eventKit.mustAnswer')}
                </label>

                <div>
                  <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-300 mb-1">
                    {t('eventKit.helpText')}
                  </label>
                  <input
                    type="text"
                    value={question.helpText || ''}
                    onChange={e => update(index, { helpText: e.target.value })}
                    placeholder={t('eventKit.helpPlaceholder')}
                    className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm focus:outline-none focus:ring-2 focus:ring-violet-500"
                  />
                </div>

                {wantsOptions && (
                  <div className="p-3 rounded-2xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-700 space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-[11px] font-extrabold uppercase tracking-wider text-slate-500">
                        {t('eventKit.choices')}
                      </span>
                      <button
                        type="button"
                        onClick={() => addOption(index)}
                        className="text-[11px] font-bold text-violet-600 hover:underline flex items-center gap-1"
                      >
                        <Plus className="w-3 h-3" /> {t('eventKit.addChoice')}
                      </button>
                    </div>

                    {(question.options || []).map((opt, optIndex) => (
                      <div key={optIndex} className="flex items-center gap-2">
                        <input
                          type="text"
                          value={opt}
                          onChange={e => setOption(index, optIndex, e.target.value)}
                          placeholder={t('eventKit.choicePlaceholder')}
                          className="flex-1 px-3 py-1.5 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs focus:outline-none focus:ring-2 focus:ring-violet-500"
                        />
                        <button
                          type="button"
                          onClick={() => removeOption(index, optIndex)}
                          className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/30"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ))}

                    <div>
                      <p className="text-[10px] text-slate-400 mb-1.5">{t('eventKit.suggestions')}</p>
                      <div className="flex flex-wrap gap-1.5">
                        {suggestionsFor(question.id, t)
                          .filter(s => !(question.options || []).includes(s))
                          .map(s => (
                            <button
                              key={s}
                              type="button"
                              onClick={() => addOption(index, s)}
                              className="px-2 py-1 rounded-lg text-[10px] font-semibold bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-600 text-slate-600 dark:text-slate-300 hover:border-violet-400 hover:text-violet-600 transition"
                            >
                              + {s}
                            </button>
                          ))}
                      </div>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
};
