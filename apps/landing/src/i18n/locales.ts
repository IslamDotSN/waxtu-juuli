import en from '../../messages/en.json';
import fr from '../../messages/fr.json';

/** Ajouter une langue : un fichier dans `messages/`, puis une ligne ici. */
export const messages = { fr, en };

export type Locale = keyof typeof messages;
export type Messages = typeof fr;

export const locales = Object.keys(messages) as Locale[];
export const defaultLocale: Locale = 'fr';

export function isLocale(value: string): value is Locale {
  return value in messages;
}

/**
 * Choix déjà fait, sinon première langue du navigateur que le site connaît.
 * Fonction autonome : elle est aussi écrite telle quelle dans la page `/`, avant React.
 */
export function pickLocale(saved: string | null, wanted: readonly string[], known: readonly string[], fallback: string): string {
  if (saved && known.includes(saved)) return saved;
  for (const tag of wanted) {
    const base = tag.toLowerCase().split('-')[0];
    if (known.includes(base)) return base;
  }
  return fallback;
}
