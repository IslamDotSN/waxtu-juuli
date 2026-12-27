import { Day } from '@/components/Day';
import { Features } from '@/components/Features';
import { FinalCta } from '@/components/FinalCta';
import { Footer } from '@/components/Footer';
import { Header } from '@/components/Header';
import { Hero } from '@/components/Hero';
import { PageBehavior } from '@/components/PageBehavior';
import type { Locale } from '@/i18n/locales';
import { getT } from '@/i18n/translator';
import { mobileApplication } from '@/lib/structuredData';

export default async function Landing({ params }: { params: Promise<{ locale: string }> }) {
  const locale = (await params).locale as Locale;
  const t = getT(locale);
  return (
    <>
      <a
        href="#content"
        className="sr-only focus:not-sr-only focus:absolute focus:top-3 focus:left-3 focus:z-30 focus:rounded-xl focus:bg-forest focus:px-5 focus:py-3 focus:text-cream">
        {t('header.skip')}
      </a>
      <Header t={t} locale={locale} />
      <main id="content">
        <Hero t={t} locale={locale} />
        <Day t={t} />
        <Features t={t} locale={locale} />
        <FinalCta t={t} locale={locale} />
      </main>
      <Footer t={t} locale={locale} />
      <PageBehavior
        texts={{ label: t('consent.label'), text: t('consent.text'), accept: t('consent.accept'), refuse: t('consent.refuse') }}
      />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: mobileApplication(locale) }} />
    </>
  );
}
