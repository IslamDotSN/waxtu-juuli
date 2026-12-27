import { Fragment } from 'react';

import type { Locale } from '@/i18n/locales';
import type { T } from '@/i18n/translator';

import { QrCode } from './QrCode';
import { Screen } from './Screen';
import { StoreButtons } from './StoreButtons';

export function Hero({ t, locale }: { t: T; locale: Locale }) {
  return (
    <section className="relative overflow-hidden">
      <div className="mx-auto flex max-w-[1440px] flex-col gap-13 px-6 pt-9 pb-12 lg:flex-row lg:items-center lg:gap-12 lg:px-20 lg:pt-6 lg:pb-16">
        <div className="relative z-10 flex flex-col gap-6 lg:flex-1 lg:gap-7">
          <h1 className="text-[clamp(2.25rem,10.2vw,4.125rem)] leading-[1.08] tracking-[-0.02em] text-forest lg:text-[clamp(3rem,4.6vw,4.125rem)]">
            {/* Le titre se coupe d'abord après la virgule, dans toutes les langues. */}
            {t('hero.title')
              .split(/(?<=,) /)
              .map((part, i) => (
                <Fragment key={i}>
                  {i > 0 ? ' ' : ''}
                  <span className="inline-block text-balance">{part}</span>
                </Fragment>
              ))}
          </h1>
          <p className="max-w-[530px] text-[19px] leading-[1.55] lg:text-[21px]">{t('hero.description')}</p>
          <StoreButtons t={t} locale={locale} placement="hero" />
          <QrCode t={t} />
        </div>
        <div className="relative flex justify-center lg:w-[43%] lg:max-w-[620px]">
          {/* La courbe et son filet clair reprennent ceux qui traversent le logo. */}
          <svg
            aria-hidden="true"
            viewBox="0 0 900 760"
            preserveAspectRatio="none"
            className="absolute -bottom-12 left-1/2 h-[480px] w-[max(100vw,510px)] -translate-x-1/2 lg:-bottom-16 lg:-left-[24%] lg:h-[700px] lg:w-[max(960px,75vw)] lg:translate-x-0">
            <path d="M0 760C40 560 200 470 420 405C640 340 800 300 900 150V760Z" className="fill-forest" />
            <path d="M20 800C80 625 230 540 440 478C660 412 810 370 910 235" className="fill-none stroke-cream" strokeWidth="9" />
          </svg>
          <div className="settle relative w-[270px] rounded-[46px] bg-device p-[9px] lg:w-[318px]">
            <Screen
              name="home"
              locale={locale}
              alt={t('hero.screenAlt')}
              sizes="(min-width: 1024px) 300px, 252px"
              priority
              className="block h-auto w-full rounded-[38px]"
            />
          </div>
        </div>
      </div>
    </section>
  );
}
