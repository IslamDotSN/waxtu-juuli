import i18n from '@/i18n';

import en from './locales/en';
import es from './locales/es';
import fr from './locales/fr';
import id from './locales/id';

// Rangés à part de `src/i18n/locales`, pour que l'app publiée ne contienne aucun texte du mode.
Object.entries({ fr, en, es, id }).forEach(([language, focus]) =>
  i18n.addResourceBundle(language, 'translation', { focus }, true, true),
);
