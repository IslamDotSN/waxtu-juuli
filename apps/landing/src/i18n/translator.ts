import { createTranslator } from 'next-intl';

import { type Locale, messages } from './locales';

/**
 * Les textes sont résolus à la construction du site : aucune traduction n'est envoyée au navigateur.
 * Les composants client reçoivent leurs textes en propriétés.
 */
export function getT(locale: Locale) {
  return createTranslator({ locale, messages: messages[locale] });
}

export type T = ReturnType<typeof getT>;
