import { LOCALES, type Locale, type Messages } from './types';
import tr from './locales/tr';
import en from './locales/en';

export { LOCALES, type Locale, type Messages };

const VALID_LOCALES = new Set<Locale>(LOCALES.map((l) => l.id));

const LOCALE_LOADERS: Record<Locale, () => Promise<{ default: Messages }>> = {
  tr: async () => ({ default: tr }),
  en: () => import('./locales/en'),
  de: () => import('./locales/de'),
  fr: () => import('./locales/fr'),
  es: () => import('./locales/es'),
  it: () => import('./locales/it'),
  ru: () => import('./locales/ru'),
  zh: () => import('./locales/zh'),
  ja: () => import('./locales/ja'),
};

const loadedMessages: Partial<Record<Locale, Messages>> = { tr, en };

export async function loadLocaleMessages(locale: Locale): Promise<Messages> {
  const cached = loadedMessages[locale];
  if (cached) return cached;
  const loader = LOCALE_LOADERS[locale] ?? LOCALE_LOADERS.tr;
  const mod = await loader();
  loadedMessages[locale] = mod.default;
  return mod.default;
}

export function detectInitialLocale(): Locale {
  if (typeof window === 'undefined') return 'tr';
  try {
    const saved = window.localStorage.getItem('onewrap.locale') as Locale | null;
    if (saved && VALID_LOCALES.has(saved)) return saved;
    const nav = window.navigator.language.slice(0, 2).toLowerCase() as Locale;
    if (VALID_LOCALES.has(nav)) return nav;
  } catch {
    // Ignore storage access errors
  }
  return 'tr';
}

export const TRANSLATIONS: Record<Locale, Messages> = new Proxy(
  {} as Record<Locale, Messages>,
  {
    get(_target, prop) {
      return loadedMessages[prop as Locale] ?? (prop === 'tr' ? tr : en);
    },
  }
);
