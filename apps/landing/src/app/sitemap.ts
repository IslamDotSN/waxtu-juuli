import type { MetadataRoute } from 'next';

import { siteUrl } from '@/config/site';
import { locales } from '@/i18n/locales';

export const dynamic = 'force-static';

export default function sitemap(): MetadataRoute.Sitemap {
  const languages = Object.fromEntries(locales.map((l) => [l, `${siteUrl}/${l}/`]));
  return locales.map((l) => ({ url: `${siteUrl}/${l}/`, alternates: { languages } }));
}
