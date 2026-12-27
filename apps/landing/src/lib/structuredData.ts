import { siteUrl, stores } from '@/config/site';
import type { Locale } from '@/i18n/locales';
import { getT } from '@/i18n/translator';

/** Fiche Schema.org de l'app. Ni note ni prix : rien qui ne soit vérifiable sur les stores. */
export function mobileApplication(locale: Locale): string {
  const urls = Object.values(stores).flatMap((s) => (s.url ? [s.url] : []));
  return JSON.stringify({
    '@context': 'https://schema.org',
    '@type': 'MobileApplication',
    name: 'Aflaha',
    description: getT(locale)('meta.description'),
    url: `${siteUrl}/${locale}/`,
    image: `${siteUrl}/og/${locale}.png`,
    inLanguage: locale,
    applicationCategory: 'LifestyleApplication',
    operatingSystem: 'iOS, Android',
    ...(urls.length ? { downloadUrl: urls } : {}),
  }).replace(/</g, '\\u003c');
}
