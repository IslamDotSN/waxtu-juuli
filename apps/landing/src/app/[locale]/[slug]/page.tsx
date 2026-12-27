import type { Metadata } from 'next';
import { notFound } from 'next/navigation';

import { Footer } from '@/components/Footer';
import { Header } from '@/components/Header';
import { LegalDocument } from '@/components/LegalDocument';
import { PageBehavior } from '@/components/PageBehavior';
import { legalHref, legalPageFromSlug, legalPages, legalSlugs } from '@/config/legal';
import { publicUrl, siteUrl } from '@/config/site';
import { type Locale, locales } from '@/i18n/locales';
import { getT } from '@/i18n/translator';

type Props = { params: Promise<{ locale: string; slug: string }> };

export const dynamicParams = false;

export function generateStaticParams() {
  return locales.flatMap((locale) => legalPages.map((page) => ({ locale, slug: legalSlugs[page][locale] })));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale, slug } = await params;
  const page = legalPageFromSlug(locale as Locale, slug);
  if (!page) return {};
  const t = getT(locale as Locale);
  const title = `${t(`legal.${page}.title`)} · Aflaha`;
  const description = t(`legal.${page}.intro`);
  return {
    metadataBase: new URL(siteUrl),
    title,
    description,
    robots: publicUrl ? undefined : { index: false },
    alternates: {
      canonical: legalHref(locale as Locale, page),
      languages: Object.fromEntries(locales.map((l) => [l, legalHref(l, page)])),
    },
  };
}

export default async function Legal({ params }: Props) {
  const { locale: raw, slug } = await params;
  const locale = raw as Locale;
  const page = legalPageFromSlug(locale, slug);
  if (!page) notFound();
  const t = getT(locale);
  return (
    <>
      <a
        href="#content"
        className="sr-only focus:not-sr-only focus:absolute focus:top-3 focus:left-3 focus:z-30 focus:rounded-xl focus:bg-forest focus:px-5 focus:py-3 focus:text-cream">
        {t('header.skip')}
      </a>
      <Header t={t} locale={locale} page={page} />
      <main id="content">
        <LegalDocument t={t} locale={locale} page={page} />
      </main>
      <Footer t={t} locale={locale} />
      <PageBehavior
        texts={{ label: t('consent.label'), text: t('consent.text'), accept: t('consent.accept'), refuse: t('consent.refuse') }}
      />
    </>
  );
}
