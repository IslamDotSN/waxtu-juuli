import { getLocales } from 'expo-localization';
import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';

import { placeTimeZone } from '@/lib/timezone';

import en from './locales/en';
import es from './locales/es';
import fr from './locales/fr';
import id from './locales/id';

export const APP_LANGUAGES = ['fr', 'en', 'es', 'id'] as const;
export type AppLanguage = (typeof APP_LANGUAGES)[number];

export const LANGUAGE_FLAGS: Record<AppLanguage, string> = {
  fr: '🇫🇷',
  en: '🇬🇧',
  es: '🇪🇸',
  id: '🇮🇩',
};

export function isAppLanguage(value: unknown): value is AppLanguage {
  return typeof value === 'string' && (APP_LANGUAGES as readonly string[]).includes(value);
}

/** Langue du téléphone si elle est prise en charge, sinon le français. */
export function detectDeviceLanguage(): AppLanguage {
  try {
    const code = getLocales()[0]?.languageCode;
    return isAppLanguage(code) ? code : 'fr';
  } catch {
    return 'fr';
  }
}

export function dateLocale(language: string = i18n.resolvedLanguage ?? i18n.language): string {
  if (language.startsWith('en')) return 'en-GB';
  if (language.startsWith('es')) return 'es-ES';
  if (language.startsWith('id')) return 'id-ID';
  return 'fr-FR';
}

export function formatDate(date: Date, options: Intl.DateTimeFormatOptions): string {
  return date.toLocaleDateString(dateLocale(), { timeZone: placeTimeZone(), ...options });
}

const WEEKDAY_LONG = [
  'calendar.sunday',
  'calendar.monday',
  'calendar.tuesday',
  'calendar.wednesday',
  'calendar.thursday',
  'calendar.friday',
  'calendar.saturday',
] as const;

const WEEKDAY_SHORT_MON = [
  'calendar.mon',
  'calendar.tue',
  'calendar.wed',
  'calendar.thu',
  'calendar.fri',
  'calendar.sat',
  'calendar.sun',
] as const;

const WEEKDAY_CHIP_MON = [
  'calendar.monShort',
  'calendar.tueShort',
  'calendar.wedShort',
  'calendar.thuShort',
  'calendar.friShort',
  'calendar.satShort',
  'calendar.sunShort',
] as const;

// i18next expose aussi `t` en export nommé ; on passe par l’instance initialisée.
// eslint-disable-next-line import/no-named-as-default-member
const translate = (key: string) => String(i18n.t(key));

/** Jour JS (0 = dimanche) vers le nom long. */
export function weekdayLong(day: number): string {
  return translate(WEEKDAY_LONG[day] ?? 'calendar.sunday');
}

/** Lettres lundi → dimanche pour les calendriers. */
export function weekdayLetters(): string[] {
  return WEEKDAY_SHORT_MON.map((key) => translate(key));
}

/** Abréviations lundi → dimanche, avec la valeur JS (0 = dimanche). */
export function weekdayChips(): [number, string][] {
  return [1, 2, 3, 4, 5, 6, 0].map((day, index) => [day, translate(WEEKDAY_CHIP_MON[index])]);
}

// eslint-disable-next-line import/no-named-as-default-member
const attachPlugin = i18n.use.bind(i18n);
void attachPlugin(initReactI18next).init({
  resources: {
    fr: { translation: fr },
    en: { translation: en },
    es: { translation: es },
    id: { translation: id },
  },
  lng: detectDeviceLanguage(),
  fallbackLng: 'fr',
  interpolation: { escapeValue: false },
  returnNull: false,
});

export default i18n;
