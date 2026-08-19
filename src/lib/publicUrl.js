// ============================================================
// Public web address
// ============================================================
// One place decides what URL the community is reachable at from outside.
//
// This exists because of the ID card QR. `window.location.origin` is right in
// a browser but wrong inside the Capacitor apps, where Android reports
// `https://localhost`. A card printed from the phone app would carry a QR
// resolving to nothing — printed onto a physical card that cannot be recalled
// once it is in someone's wallet.
//
// Set VITE_PUBLIC_APP_URL at build time to the address members actually visit.

const configured = (import.meta.env?.VITE_PUBLIC_APP_URL || '').trim().replace(/\/+$/, '');

// The dev server, the Android WebView, and the iOS WebView all look like this.
const LOOPBACK = /^https?:\/\/(localhost|127\.0\.0\.1|10\.0\.2\.2|\[::1\])(:\d+)?$/i;

/**
 * The address to put in front of a public path, or '' when there isn't a
 * usable one. Callers must treat '' as "cannot build a shareable link" rather
 * than falling back to something broken.
 */
export const publicAppUrl = () => {
  if (configured) return configured;
  const origin = typeof window === 'undefined' ? '' : window.location.origin;
  return LOOPBACK.test(origin) ? '' : origin;
};

/** Emergency card address for a member's token, or '' if it cannot be built. */
export const emergencyCardUrl = (token) => {
  const base = publicAppUrl();
  return base && token ? `${base}/id/${token}` : '';
};

/**
 * Where Supabase should send a member back to after they click a link in an
 * email. Returns undefined when there is no usable public address, which makes
 * Supabase fall back to the project's Site URL — the right outcome inside the
 * native apps, where the alternative would be mailing someone a link to
 * https://localhost.
 *
 * Every auth email must point at ONE domain: Supabase rejects any redirect not
 * on its allow-list, and silently substitutes the Site URL instead.
 */
export const authRedirectUrl = (path = '') => {
  const base = publicAppUrl();
  return base ? `${base}${path}` : undefined;
};
