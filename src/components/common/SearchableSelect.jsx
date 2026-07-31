import React, { useState, useRef, useEffect, useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { Search, ChevronDown, Check, X } from 'lucide-react';
import { matchRank, fold } from '../../lib/textSearch';

/**
 * Combobox: type to filter a long list, or enter a value that is not on it.
 *
 * Built for the village field, where the list runs to hundreds of names and a
 * plain <select> is unusable on a phone. `allowCustom` keeps the field open
 * for a village the list has not caught up with yet, so an incomplete list
 * never blocks a registration.
 *
 * `variant="dark"` matches the registration screen's indigo gradient.
 */
export const SearchableSelect = ({
  label,
  value,
  onChange,
  options,
  placeholder,
  error,
  required = true,
  disabled = false,
  allowCustom = true,
  variant = 'dark',
}) => {
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [highlight, setHighlight] = useState(0);
  const boxRef = useRef(null);
  const inputRef = useRef(null);

  const isDark = variant === 'dark';

  const filtered = useMemo(() => {
    const q = query.trim();
    if (!q) return options;
    // Spelling-insensitive, so "Ankleshwar" finds the census "Anklesvar".
    // Names starting with the query rank above names merely containing it.
    const starts = [], contains = [];
    for (const o of options) {
      const rank = matchRank(o, q);
      if (rank === 0) starts.push(o);
      else if (rank === 1) contains.push(o);
    }
    return [...starts, ...contains];
  }, [options, query]);

  const trimmed = query.trim();
  // Only offer "use what I typed" when it is not just a respelling of an
  // option already on the list — otherwise the same village gets stored
  // under two spellings and the directory splits in half.
  const canAddCustom =
    allowCustom && trimmed.length > 0 &&
    !options.some(o => fold(o) === fold(trimmed));

  useEffect(() => { setHighlight(0); }, [query]);

  useEffect(() => {
    if (!open) return;
    const onDown = (e) => {
      if (boxRef.current && !boxRef.current.contains(e.target)) setOpen(false);
    };
    document.addEventListener('mousedown', onDown);
    return () => document.removeEventListener('mousedown', onDown);
  }, [open]);

  useEffect(() => {
    if (open) inputRef.current?.focus();
  }, [open]);

  const commit = (v) => {
    onChange(v);
    setQuery('');
    setOpen(false);
  };

  const rows = canAddCustom ? [...filtered, trimmed] : filtered;

  const onKeyDown = (e) => {
    if (e.key === 'ArrowDown') { e.preventDefault(); setHighlight(h => Math.min(h + 1, rows.length - 1)); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); setHighlight(h => Math.max(h - 1, 0)); }
    else if (e.key === 'Enter') { e.preventDefault(); if (rows[highlight]) commit(rows[highlight]); }
    else if (e.key === 'Escape') { setOpen(false); }
  };

  const triggerBorder = error
    ? 'border-rose-500'
    : isDark ? 'border-white/10' : 'border-slate-200 dark:border-slate-700';

  return (
    <div ref={boxRef} className="relative">
      <label className={`block text-xs font-bold mb-1.5 ${isDark ? 'text-slate-300' : 'text-slate-700 dark:text-slate-300'}`}>
        {label} {required && <span className="text-rose-400">*</span>}
      </label>

      <button
        type="button"
        disabled={disabled}
        onClick={() => setOpen(o => !o)}
        aria-haspopup="listbox"
        aria-expanded={open}
        className={`w-full px-4 py-3 rounded-xl border text-sm text-left flex items-center justify-between gap-2 transition disabled:opacity-50 disabled:cursor-not-allowed ${triggerBorder} ${
          isDark ? 'bg-white/5 text-white' : 'bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-white'
        }`}
      >
        <span className={value ? '' : isDark ? 'text-slate-500' : 'text-slate-400'}>
          {value || placeholder}
        </span>
        <ChevronDown className={`w-4 h-4 shrink-0 transition ${open ? 'rotate-180' : ''}`} />
      </button>

      {open && (
        <div className="absolute z-50 mt-2 w-full rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 shadow-2xl overflow-hidden">
          <div className="relative border-b border-slate-100 dark:border-slate-700">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
            <input
              ref={inputRef}
              type="text"
              value={query}
              onChange={e => setQuery(e.target.value)}
              onKeyDown={onKeyDown}
              placeholder={t('geo.searchVillage')}
              className="w-full pl-9 pr-8 py-2.5 bg-transparent text-sm text-slate-900 dark:text-white focus:outline-none"
            />
            {query && (
              <button type="button" onClick={() => setQuery('')} className="absolute right-2 top-2.5 text-slate-400 hover:text-slate-600 p-0.5">
                <X className="w-4 h-4" />
              </button>
            )}
          </div>

          <div role="listbox" className="max-h-60 overflow-y-auto p-1.5">
            {rows.length === 0 && (
              <p className="px-3 py-4 text-xs text-slate-400 text-center">{t('geo.noMatch')}</p>
            )}

            {rows.map((opt, i) => {
              const isCustom = canAddCustom && i === rows.length - 1;
              const selected = opt === value;
              return (
                <button
                  key={`${opt}-${i}`}
                  type="button"
                  role="option"
                  aria-selected={selected}
                  onMouseEnter={() => setHighlight(i)}
                  onClick={() => commit(opt)}
                  className={`w-full text-left px-3 py-2 rounded-xl text-sm flex items-center justify-between gap-2 transition ${
                    i === highlight
                      ? 'bg-indigo-500/10 text-indigo-600 dark:text-indigo-300'
                      : 'text-slate-700 dark:text-slate-200'
                  }`}
                >
                  <span className={isCustom ? 'italic' : ''}>
                    {isCustom ? t('geo.useTyped', { name: opt }) : opt}
                  </span>
                  {selected && <Check className="w-4 h-4 shrink-0" />}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {error && <p className="text-xs text-rose-400 mt-1">{error}</p>}
    </div>
  );
};
