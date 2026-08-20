// ============================================================
// Which build am I, and is there a newer one?
// ============================================================
// The apps are handed to members directly rather than through a store, so
// nothing updates them automatically. Without a check of its own, a phone
// installed once in August would still be running that build a year later,
// and nobody — member or committee — would know.
//
// The site publishes `/app/version.json` beside the APK. A running app
// compares itself against it and says so when it has fallen behind. That is
// the whole mechanism: no background service, no store, one small file.

import { Capacitor } from '@capacitor/core';
import { publicAppUrl } from './publicUrl';

/** Injected at build time from `package.json` — see vite.config.js. */
export const APP_VERSION = __APP_VERSION__;
export const APP_BUILD = Number(__APP_BUILD__) || 0;

export const isNativeApp = () => Capacitor.isNativePlatform();
export const nativePlatform = () => Capacitor.getPlatform();   // 'android' | 'ios' | 'web'

/**
 * True when the page is running from a home-screen install rather than a
 * browser tab. iOS reports it only through the non-standard `standalone`
 * flag, which is why both are checked.
 */
export const isInstalledPwa = () =>
  typeof window !== 'undefined' && (
    window.matchMedia?.('(display-mode: standalone)')?.matches
    || window.navigator?.standalone === true
  );

export const isIos = () =>
  typeof navigator !== 'undefined'
  && (/iPad|iPhone|iPod/.test(navigator.userAgent)
    // iPadOS 13+ reports itself as a Mac; the touch points give it away.
    || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1));

export const isAndroid = () =>
  typeof navigator !== 'undefined' && /Android/.test(navigator.userAgent);

/**
 * Fetches the published release, or null.
 *
 * Never throws and never blocks anything: a member on a train with no signal
 * should see the app, not an error about a version file. `cache: 'no-store'`
 * matters — the whole point is to notice a file that has just changed, and a
 * cached copy would report the version the phone already has.
 */
export const fetchPublishedRelease = async () => {
  const base = publicAppUrl();
  const url = base ? `${base}/app/version.json` : '/app/version.json';
  try {
    const response = await fetch(url, { cache: 'no-store' });
    if (!response.ok) return null;
    const release = await response.json();
    return release && release.versionName ? release : null;
  } catch {
    return null;
  }
};

/**
 * Whether the running build is behind what the site publishes.
 *
 * Compared on `versionCode`, the integer Android already requires to increase
 * with every build. Comparing version *names* would mean parsing "1.10" as
 * greater than "1.9", which string comparison gets backwards.
 */
export const isOutdated = (release, build = APP_BUILD) =>
  Boolean(release && Number(release.versionCode) > Number(build));

/** Absolute address of the APK, for a download link or a QR code. */
export const apkUrl = (release) => {
  if (!release?.apk) return '';
  if (/^https?:\/\//i.test(release.apk)) return release.apk;
  const base = publicAppUrl();
  return base ? `${base}${release.apk}` : release.apk;
};

/** The shareable install page, which is what goes into a WhatsApp message. */
export const installPageUrl = () => {
  const base = publicAppUrl();
  return base ? `${base}/install.html` : '/install.html';
};
