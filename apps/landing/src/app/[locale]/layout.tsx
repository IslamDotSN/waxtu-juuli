import '../globals.css';

import type { Metadata, Viewport } from 'next';
import type { ReactNode } from 'react';

import { publicUrl, siteUrl } from '@/config/site';
import { type Locale, locales } from '@/i18n/locales';
import { getT } from '@/i18n/translator';
import { questrial } from '@/lib/font';
import { osScript } from '@/lib/platform';

type Props = { params: Promise<{ locale: string }> };

export const dynamicParams = false;
export const viewport: Viewport = { themeColor: '#fbf6ef' };

export function generateStaticParams() {
  return locales.map((locale) => ({ locale }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const locale = (await params).locale as Locale;
  const t = getT(locale);
  const title = t('meta.title');
  const description = t('meta.description');
  const image = { url: `/og/${locale}.png`, width: 1200, height: 630, alt: title };
  return {
    metadataBase: new URL(siteUrl),
    title,
    description,
    applicationName: 'Aflaha',
    // Sans adresse publique, le site n'est pas prêt à être indexé.
    robots: publicUrl ? undefined : { index: false },
    alternates: {
      canonical: `/${locale}/`,
      languages: { ...Object.fromEntries(locales.map((l) => [l, `/${l}/`])), 'x-default': '/' },
    },
    openGraph: {
      type: 'website',
      siteName: 'Aflaha',
      title,
      description,
      url: `/${locale}/`,
      locale: t('meta.ogLocale'),
      images: [image],
    },
    twitter: { card: 'summary_large_image', title, description, images: [image] },
  };
}

export default async function LocaleLayout({ children, params }: Props & { children: ReactNode }) {
  const { locale } = await params;
  return (
    <html lang={locale} className={questrial.variable} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: osScript }} />
      </head>
      <body className="font-sans">{children}</body>
    </html>
  );
}
