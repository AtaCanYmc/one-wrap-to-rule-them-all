import { LOCALES, type Locale, type Messages } from './types';
import tr from './locales/tr';
import en from './locales/en';
import de from './locales/de';
import fr from './locales/fr';
import es from './locales/es';
import it from './locales/it';
import ru from './locales/ru';
import zh from './locales/zh';
import ja from './locales/ja';

export { LOCALES, type Locale, type Messages };

const VALID_LOCALES = new Set<Locale>(LOCALES.map((l) => l.id));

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

export const TRANSLATIONS: Record<Locale, Messages> = {
  tr,
  en,
  de,
  fr,
  es,
  it,
  ru,
  zh,
  ja,
};
