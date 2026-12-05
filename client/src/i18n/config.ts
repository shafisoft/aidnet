import i18n from 'i18next'
import { initReactI18next } from 'react-i18next'

import bn from './locales/bn.json'

export const STORAGE_KEY = 'donate.language'

export const LANGUAGES = [
  { code: 'bn', label: 'বাংলা' },
  { code: 'en', label: 'English' },
] as const

export type LanguageCode = (typeof LANGUAGES)[number]['code']

function isLanguageCode(value: string | null): value is LanguageCode {
  return value === 'en' || value === 'bn'
}

// Resolution order: saved preference → browser language → Bangla (default).
export function detectLanguage(): LanguageCode {
  if (typeof window === 'undefined') return 'bn'
  const stored = window.localStorage.getItem(STORAGE_KEY)
  if (isLanguageCode(stored)) return stored
  return navigator.language.toLowerCase().startsWith('en') ? 'en' : 'bn'
}

// The app is a client-only static export: one global instance, initialised
// at import time. Hydration law: the static export always renders Bangla, so
// the first client render must be Bangla too — the saved/browser preference is
// applied after mount via syncLanguage(). Components use useTranslation();
// explicit switching goes through persistLanguage so the choice survives
// reloads.
//
// Only Bangla is compiled into the initial bundle: it is the baked first-paint
// language, so it must be available synchronously. English is fetched on
// demand (loadEnglish) the first time a visitor needs it — the locale JSON is
// bigger than the code that reads it, and most visitors never leave Bangla.
if (!i18n.isInitialized) {
  void i18n.use(initReactI18next).init({
    resources: {
      bn: { translation: bn },
    },
    lng: 'bn',
    // English first when present, then Bangla: bn covers every en key
    // (locales.test.ts enforces parity), so a missing key can only appear
    // while en is still loading.
    fallbackLng: ['en', 'bn'],
    interpolation: { escapeValue: false },
    react: { useSuspense: false },
  })
}

let english: Promise<void> | null = null

/** Fetch the English bundle once; resolves immediately when already loaded. */
export function loadEnglish(): Promise<void> {
  if (i18n.hasResourceBundle('en', 'translation')) return Promise.resolve()
  english ??= import('./locales/en.json').then(module => {
    i18n.addResourceBundle('en', 'translation', module.default, true, true)
  })
  return english
}

// English visitors need the bundle the moment the post-hydration language
// sync runs. Starting the fetch during module evaluation lets it land with
// the rest of the page chunks instead of after hydration; Bangla visitors
// (the baked default) never request it.
if (typeof window !== 'undefined' && detectLanguage() === 'en') {
  void loadEnglish()
}

// Called once from I18nProvider after mount: applies the saved preference
// (or browser language) post-hydration, so server and client first paint agree.
export async function syncLanguage() {
  const language = detectLanguage()
  if (language === 'en') await loadEnglish()
  return i18n.changeLanguage(language)
}

export async function persistLanguage(language: LanguageCode) {
  if (typeof window !== 'undefined') {
    window.localStorage.setItem(STORAGE_KEY, language)
  }
  if (language === 'en') await loadEnglish()
  return i18n.changeLanguage(language)
}

export default i18n
