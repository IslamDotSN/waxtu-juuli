import type { Locale } from '@/i18n/locales';

export const legalPages = ['privacy', 'terms', 'support'] as const;
export type LegalPage = (typeof legalPages)[number];

/** Adresses publiques, dans la langue de la page. */
export const legalSlugs: Record<LegalPage, Record<Locale, string>> = {
  privacy: { fr: 'confidentialite', en: 'privacy' },
  terms: { fr: 'conditions', en: 'terms' },
  support: { fr: 'assistance', en: 'support' },
};

export const supportEmail = 'katakeynii@gmail.com';

export function legalHref(locale: Locale, page: LegalPage): string {
  return `/${locale}/${legalSlugs[page][locale]}/`;
}

export function legalPageFromSlug(locale: Locale, slug: string): LegalPage | null {
  return legalPages.find((page) => legalSlugs[page][locale] === slug) ?? null;
}
