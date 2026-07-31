import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';

import en from './locales/en.json';
import gu from './locales/gu.json';
import hi from './locales/hi.json';

/** Persisted across sessions so a member picks their language once. */
export const LANGUAGE_STORAGE_KEY = 'lohana_language';

/**
 * Shown in the switcher. `native` is deliberately in the language itself —
 * a member who cannot read English still has to be able to find their row.
 */
export const SUPPORTED_LANGUAGES = [
  { code: 'en', label: 'English', native: 'English' },
  { code: 'gu', label: 'Gujarati', native: 'ગુજરાતી' },
  { code: 'hi', label: 'Hindi', native: 'हिन्दी' },
];

const SUPPORTED_CODES = SUPPORTED_LANGUAGES.map(l => l.code);

/**
 * Saved choice wins. Failing that, fall back to the browser/device language so
 * a Gujarati handset opens in Gujarati on first run, then default to English.
 */
function detectInitialLanguage() {
  try {
    const saved = localStorage.getItem(LANGUAGE_STORAGE_KEY);
    if (saved && SUPPORTED_CODES.includes(saved)) return saved;
  } catch {
    // Private-mode Safari throws on localStorage access; fall through.
  }

  const browser = (navigator.language || 'en').slice(0, 2).toLowerCase();
  return SUPPORTED_CODES.includes(browser) ? browser : 'en';
}

i18n.use(initReactI18next).init({
  resources: {
    en: { translation: en },
    gu: { translation: gu },
    hi: { translation: hi },
  },
  lng: detectInitialLanguage(),
  fallbackLng: 'en',
  interpolation: {
    // React already escapes rendered values.
    escapeValue: false,
  },
  returnEmptyString: false,
});

/** Persists the choice and updates <html lang> for screen readers. */
export function changeLanguage(code) {
  if (!SUPPORTED_CODES.includes(code)) return;
  i18n.changeLanguage(code);
  try {
    localStorage.setItem(LANGUAGE_STORAGE_KEY, code);
  } catch {
    // Non-fatal: the language still applies for this session.
  }
  document.documentElement.lang = code;
}

document.documentElement.lang = i18n.language;

export default i18n;
