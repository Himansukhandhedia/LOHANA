import React, { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Download, X, ArrowUpCircle } from 'lucide-react';
import {
  APP_VERSION, isNativeApp, fetchPublishedRelease, isOutdated, apkUrl,
} from '../../lib/appRelease';

/**
 * Tells a member their installed app has fallen behind.
 *
 * The app is handed out directly rather than through a store, so nothing
 * updates it on its own. Without this a phone would sit on the build it was
 * given and quietly miss every fix — and the committee would have no way to
 * tell who was running what.
 *
 * Only ever shown inside the installed app: on the website there is nothing
 * to update, the page already *is* the latest version.
 */
export const UpdateBanner = () => {
  const { t } = useTranslation();
  const [release, setRelease] = useState(null);
  const [dismissed, setDismissed] = useState(false);

  useEffect(() => {
    if (!isNativeApp()) return;
    let cancelled = false;
    fetchPublishedRelease().then(found => {
      if (!cancelled && isOutdated(found)) setRelease(found);
    });
    return () => { cancelled = true; };
  }, []);

  if (!release || dismissed) return null;

  return (
    <div className="bg-gradient-to-r from-amber-500 to-orange-600 text-white px-4 py-2.5">
      <div className="max-w-6xl mx-auto flex items-center gap-3">
        <ArrowUpCircle className="w-5 h-5 shrink-0" />

        <div className="min-w-0 flex-1">
          <p className="text-xs font-extrabold leading-tight">
            {t('update.available', { version: release.versionName })}
          </p>
          <p className="text-[11px] opacity-90 truncate">
            {release.notes || t('update.youHave', { version: APP_VERSION })}
          </p>
        </div>

        <a
          href={apkUrl(release)}
          target="_blank"
          rel="noopener noreferrer"
          className="shrink-0 bg-white/20 hover:bg-white/30 border border-white/30 rounded-xl px-3 py-1.5 text-[11px] font-extrabold flex items-center gap-1.5 transition"
        >
          <Download className="w-3.5 h-3.5" /> {t('update.download')}
        </a>

        {/* Dismissible for this session only — deliberately not remembered.
            An update worth announcing is worth announcing again tomorrow. */}
        <button
          type="button"
          onClick={() => setDismissed(true)}
          aria-label={t('common.close')}
          className="shrink-0 p-1 rounded-lg hover:bg-white/20 transition"
        >
          <X className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
};
