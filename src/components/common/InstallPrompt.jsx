import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Smartphone, X, ChevronRight } from 'lucide-react';
import { isNativeApp, isInstalledPwa, isIos, isAndroid, installPageUrl } from '../../lib/appRelease';

const DISMISS_KEY = 'lohana_install_prompt_dismissed';

/**
 * Offers the app to a member reading the site in a phone browser.
 *
 * Shown to nobody who does not need it: not inside the installed app, not on
 * a phone that has already added it to the home screen, and not on a desktop,
 * where there is nothing to install.
 *
 * Dismissal is remembered. A member who has decided they are happy with the
 * website should not be asked again every time they open it — that is how a
 * useful offer turns into an advertisement people learn to close without
 * reading.
 */
export const InstallPrompt = () => {
  const { t } = useTranslation();
  const [hidden, setHidden] = useState(() => {
    try {
      return localStorage.getItem(DISMISS_KEY) === '1';
    } catch {
      // Private-mode Safari: show it this session rather than crash.
      return false;
    }
  });

  const onPhone = isIos() || isAndroid();
  if (hidden || isNativeApp() || isInstalledPwa() || !onPhone) return null;

  const dismiss = () => {
    setHidden(true);
    try {
      localStorage.setItem(DISMISS_KEY, '1');
    } catch { /* nothing to remember it with; it will ask again */ }
  };

  return (
    <section className="rounded-2xl border border-indigo-200 dark:border-indigo-800/60 bg-indigo-50/70 dark:bg-indigo-950/30 p-3 flex items-center gap-3">
      <span className="bg-indigo-600 text-white p-2 rounded-xl shrink-0">
        <Smartphone className="w-4 h-4" />
      </span>

      <a href={installPageUrl()} className="min-w-0 flex-1 group">
        <span className="block text-xs font-extrabold text-indigo-900 dark:text-indigo-100">
          {t('install.promptTitle')}
        </span>
        <span className="block text-[11px] text-indigo-700/80 dark:text-indigo-300/80">
          {isIos() ? t('install.promptIos') : t('install.promptAndroid')}
        </span>
      </a>

      <a
        href={installPageUrl()}
        className="shrink-0 text-[11px] font-extrabold text-indigo-600 dark:text-indigo-300 flex items-center gap-0.5 hover:gap-1.5 transition-all"
      >
        {t('install.promptCta')} <ChevronRight className="w-3.5 h-3.5" />
      </a>

      <button
        type="button"
        onClick={dismiss}
        aria-label={t('common.close')}
        className="shrink-0 p-1 rounded-lg text-indigo-400 hover:bg-indigo-500/10 transition"
      >
        <X className="w-3.5 h-3.5" />
      </button>
    </section>
  );
};
