import type { Locale } from '@/i18n/locales';
import type { T } from '@/i18n/translator';

import { LogoMark } from './Logo';
import { QrCode } from './QrCode';
import { Screen } from './Screen';
import { StoreButtons } from './StoreButtons';
import { Words } from './Words';

/** Filet clair de la courbe : le soleil le remonte à l'arrivée. */
const SUN_PATH = 'M20 800C80 625 230 540 440 478C660 412 810 370 910 235';

export function Hero({ t, locale }: { t: T; locale: Locale }) {
  return (
    <section className="relative overflow-hidden">
      <div className="mx-auto flex max-w-[1440px] flex-col gap-13 px-6 pt-9 pb-12 lg:flex-row lg:items-center lg:gap-12 lg:px-20 lg:pt-6 lg:pb-16">
        <div className="relative z-10 flex flex-col gap-6 lg:flex-1 lg:gap-7">
          <h1 className="enter-words text-[clamp(2.25rem,10.2vw,4.125rem)] leading-[1.08] tracking-[-0.02em] text-forest lg:text-[clamp(3rem,4.6vw,4.125rem)]">
            <Words text={t('hero.title')} />
          </h1>
          <p className="enter max-w-[530px] [--delay:350ms] text-[19px] leading-[1.55] lg:text-[21px]">{t('hero.description')}</p>
          <div className="enter flex flex-col gap-6 [--delay:480ms] lg:gap-7">
            <StoreButtons t={t} locale={locale} placement="hero" />
            <QrCode t={t} />
          </div>
        </div>
        <div className="relative flex justify-center lg:w-[43%] lg:max-w-[620px]">
          {/* La courbe et son filet clair reprennent ceux qui traversent le logo. */}
          <svg
            aria-hidden="true"
            viewBox="0 0 900 760"
            preserveAspectRatio="none"
            className="absolute -bottom-12 left-1/2 h-[480px] w-[max(100vw,510px)] -translate-x-1/2 lg:-bottom-16 lg:-left-[24%] lg:h-[700px] lg:w-[max(960px,75vw)] lg:translate-x-0">
            <path d="M0 760C40 560 200 470 420 405C640 340 800 300 900 150V760Z" className="fill-forest" />
            <path d={SUN_PATH} pathLength={1} className="trace fill-none stroke-cream" strokeWidth="9" />
            {/* Traits de longueur nulle à bouts ronds : ils restent ronds quand le dessin s'étire. */}
            <g className="sun stroke-sun" style={{ offsetPath: `path('${SUN_PATH}')` }} strokeLinecap="round">
              <path d="M0 0h.01" vectorEffect="non-scaling-stroke" strokeWidth="58" className="sun-glow" />
              <path d="M0 0h.01" vectorEffect="non-scaling-stroke" strokeWidth="26" />
            </g>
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
            <div aria-hidden="true" className="absolute inset-[9px] overflow-hidden rounded-[38px]">
              <div className="notice absolute inset-x-3 top-3 flex items-center gap-3 rounded-[22px] bg-paper p-3 shadow-[0_8px_24px_rgb(0_0_0/0.25)]">
                <span className="flex size-9 shrink-0 items-center justify-center rounded-[10px] bg-forest text-cream">
                  <LogoMark className="h-5.5 w-auto" />
                </span>
                <span className="flex flex-col text-[15px] leading-tight text-forest">
                  <span className="text-[13px] text-ink">Aflaha</span>
                  {t('hero.notice')}
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
