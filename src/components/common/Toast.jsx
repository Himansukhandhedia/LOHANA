import React from 'react';
import { useTranslation } from 'react-i18next';
import { AlertCircle, CheckCircle2, X } from 'lucide-react';

/**
 * Single global toast. Writes that fail against the backend report here, so
 * views can fire-and-forget a mutation and the user still learns it failed.
 */
export const Toast = ({ toast, onDismiss }) => {
  const { t } = useTranslation();
  if (!toast) return null;

  const isError = toast.type === 'error';
  const Icon = isError ? AlertCircle : CheckCircle2;

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed bottom-28 left-1/2 -translate-x-1/2 z-[60] w-[calc(100%-2rem)] max-w-md px-1"
    >
      <div
        className={`flex items-start gap-3 rounded-2xl px-4 py-3 shadow-2xl backdrop-blur border ${
          isError
            ? 'bg-rose-600/95 border-rose-400/40 text-white'
            : 'bg-emerald-600/95 border-emerald-400/40 text-white'
        }`}
      >
        <Icon className="w-5 h-5 shrink-0 mt-0.5" />
        <p className="text-sm font-medium flex-1 leading-snug">{toast.message}</p>
        <button
          onClick={onDismiss}
          aria-label={t('toast.dismiss')}
          className="shrink-0 opacity-70 hover:opacity-100 transition"
        >
          <X className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
};
