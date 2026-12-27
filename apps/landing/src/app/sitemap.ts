import type { MetadataRoute } from 'next';

import { legalHref, legalPages } from '@/config/legal';
import { siteUrl } from '@/config/site';
import { locales } from '@/i18n/locales';

export const dynamic = 'force-static';

export default function sitemap(): MetadataRoute.Sitemap {
  const home = Object.fromEntries(locales.map((l) => [l, `${siteUrl}/${l}/`]));
  return [
    ...locales.map((l) => ({ url: `${siteUrl}/${l}/`, alternates: { languages: home } })),
    ...legalPages.flatMap((page) => {
      const languages = Object.fromEntries(locales.map((l) => [l, `${siteUrl}${legalHref(l, page)}`]));
      return locales.map((l) => ({ url: `${siteUrl}${legalHref(l, page)}`, alternates: { languages } }));
    }),
  ];
}
