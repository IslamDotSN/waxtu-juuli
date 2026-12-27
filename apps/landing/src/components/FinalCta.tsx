import type { Locale } from '@/i18n/locales';
import type { T } from '@/i18n/translator';

import { StoreButtons } from './StoreButtons';

export function FinalCta({ t, locale }: { t: T; locale: Locale }) {
  return (
    <section id="download" className="bg-paper">
      <svg aria-hidden="true" viewBox="0 0 1440 200" preserveAspectRatio="none" className="-mb-px block h-18 w-full lg:h-48">
        <path d="M0 200C180 90 520 110 840 80C1120 54 1330 50 1440 0V200Z" className="fill-forest" />
      </svg>
      <div className="flex flex-col items-center gap-6 bg-forest px-6 pt-14 pb-22 text-center lg:pt-15 lg:pb-32">
        <h2 className="text-[40px] leading-[1.1] tracking-[-0.02em] text-balance text-cream lg:text-[64px]">{t('final.title')}</h2>
        <p className="mb-3 max-w-[460px] text-[19px] leading-normal text-mist lg:text-[21px]">{t('final.description')}</p>
        <StoreButtons t={t} locale={locale} placement="footer" tone="dark" />
      </div>
    </section>
  );
}
