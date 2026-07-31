import { useTranslation } from 'react-i18next';
import React, { useState, useRef, useEffect } from 'react';
import { DECLARATION_TEXT } from '../../lib/supabase';
import { Shield, ScrollText, CheckCircle, X } from 'lucide-react';

export const DeclarationModal = ({ isOpen, onClose, onAccept, readOnly = false }) => {
  const { t, i18n } = useTranslation();
  const [hasScrolledToBottom, setHasScrolledToBottom] = useState(false);
  const [isChecked, setIsChecked] = useState(false);
  const scrollRef = useRef(null);

  useEffect(() => {
    if (isOpen) {
      setHasScrolledToBottom(false);
      setIsChecked(false);
    }
  }, [isOpen]);

  const handleScroll = () => {
    const el = scrollRef.current;
    if (!el) return;
    const atBottom = el.scrollTop + el.clientHeight >= el.scrollHeight - 30;
    if (atBottom) setHasScrolledToBottom(true);
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[60] bg-slate-950/70 backdrop-blur-md flex items-center justify-center p-4">
      <div className="bg-white dark:bg-slate-800 rounded-3xl shadow-2xl border border-slate-200 dark:border-slate-700 w-full max-w-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-200 flex flex-col max-h-[90vh]">
        
        {/* Header */}
        <div className="p-5 border-b border-slate-100 dark:border-slate-700 bg-gradient-to-r from-indigo-50 via-white to-violet-50 dark:from-indigo-950/30 dark:via-slate-800 dark:to-violet-950/30">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="p-2.5 rounded-2xl bg-gradient-to-br from-indigo-600 to-violet-600 text-white shadow-lg shadow-indigo-500/20">
                <Shield className="w-5 h-5" />
              </div>
              <div>
                <h3 className="font-extrabold text-slate-900 dark:text-white text-lg">
                  {t('declaration.title')}
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 font-medium">
                  {t('declaration.subtitle')}
                </p>
              </div>
            </div>
            <button
              onClick={onClose}
              className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 p-2 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-700 transition"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Scrollable Legal Text */}
        <div
          ref={scrollRef}
          onScroll={handleScroll}
          className="flex-1 overflow-y-auto p-6 text-sm text-slate-700 dark:text-slate-300 leading-relaxed font-[system-ui]"
        >
          <div className="flex items-center gap-2 mb-4 px-3 py-2 bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800/40 rounded-xl text-xs text-amber-700 dark:text-amber-400 font-semibold">
            <ScrollText className="w-4 h-4 shrink-0" />
            {readOnly
              ? t('declaration.acceptedNote')
              : t('declaration.scrollNote')}
          </div>

          {i18n.language !== 'en' && (
            <p className="mb-3 text-[11px] text-slate-500 dark:text-slate-400 italic">
              {t('declaration.authoritative')}
            </p>
          )}

          <div className="whitespace-pre-line text-[13px] leading-6 space-y-1">
            {DECLARATION_TEXT.split('\n').map((line, i) => {
              if (line.match(/^\d+\./)) {
                return (
                  <p key={i} className="font-bold text-slate-900 dark:text-white mt-4 mb-1 text-sm">
                    {line}
                  </p>
                );
              }
              if (line.startsWith('CONFIDENTIALITY')) {
                return (
                  <h4 key={i} className="font-extrabold text-indigo-700 dark:text-indigo-400 text-base mb-3 tracking-tight">
                    {line}
                  </h4>
                );
              }
              if (line.match(/^\([a-z]\)/)) {
                return (
                  <p key={i} className="pl-6 text-slate-600 dark:text-slate-300">
                    {line}
                  </p>
                );
              }
              return <p key={i}>{line}</p>;
            })}
          </div>
        </div>

        {/* Footer with checkbox and accept */}
        {!readOnly && (
          <div className="p-5 border-t border-slate-100 dark:border-slate-700 bg-slate-50 dark:bg-slate-900/50 space-y-3">
            <label
              className={`flex items-start gap-3 p-3 rounded-2xl border transition cursor-pointer ${
                hasScrolledToBottom
                  ? 'bg-white dark:bg-slate-800 border-indigo-200 dark:border-indigo-800 hover:border-indigo-400'
                  : 'bg-slate-100 dark:bg-slate-900 border-slate-200 dark:border-slate-700 opacity-60 cursor-not-allowed'
              }`}
            >
              <input
                type="checkbox"
                checked={isChecked}
                disabled={!hasScrolledToBottom}
                onChange={e => setIsChecked(e.target.checked)}
                className="mt-0.5 w-5 h-5 rounded-md border-slate-300 text-indigo-600 focus:ring-indigo-500 accent-indigo-600"
              />
              <span className="text-xs text-slate-700 dark:text-slate-300 font-medium leading-relaxed">
                {t('declaration.consent')}
              </span>
            </label>

            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2.5 rounded-xl text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700 transition"
              >
                {t('common.cancel')}
              </button>
              <button
                type="button"
                disabled={!isChecked}
                onClick={() => {
                  if (isChecked) onAccept();
                }}
                className={`px-6 py-2.5 rounded-xl text-xs font-bold flex items-center gap-1.5 transition shadow-md ${
                  isChecked
                    ? 'bg-gradient-to-r from-indigo-600 to-violet-600 hover:from-indigo-700 hover:to-violet-700 text-white shadow-indigo-500/20'
                    : 'bg-slate-200 dark:bg-slate-700 text-slate-400 dark:text-slate-500 cursor-not-allowed shadow-none'
                }`}
              >
                <CheckCircle className="w-4 h-4" />
                {t('declaration.accept')}
              </button>
            </div>
          </div>
        )}

        {readOnly && (
          <div className="p-4 border-t border-slate-100 dark:border-slate-700 flex justify-end">
            <button
              onClick={onClose}
              className="px-5 py-2 rounded-xl text-xs font-bold bg-indigo-600 text-white hover:bg-indigo-700 transition"
            >
              {t('common.close')}
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
