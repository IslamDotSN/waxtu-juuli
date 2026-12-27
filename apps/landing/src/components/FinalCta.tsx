import type { CSSProperties } from 'react';

import type { Locale } from '@/i18n/locales';
import type { T } from '@/i18n/translator';

import { StoreButtons } from './StoreButtons';
import { Words } from './Words';

/** Petits pas posés le long de la courbe, juste sous son bord (repère du dessin : 1440 × 200). */
const STEPS = [
  [126, 188],
  [240, 164],
  [367, 150],
  [504, 141],
  [647, 133],
  [792, 124],
  [957, 110],
  [1115, 97],
  [1253, 82],
  [1372, 62],
];

export function FinalCta({ t, locale }: { t: T; locale: Locale }) {
  return (
    <section id="download" className="bg-paper">
      <svg data-reveal aria-hidden="true" viewBox="0 0 1440 200" preserveAspectRatio="none" className="-mb-px block h-18 w-full lg:h-48">
        <path d="M0 200C180 90 520 110 840 80C1120 54 1330 50 1440 0V200Z" className="fill-forest" />
        <g strokeLinecap="round" className="stroke-sun">
          {STEPS.map(([x, y], i) => (
            <path
              key={x}
              d={`M${x} ${y}h.01`}
              vectorEffect="non-scaling-stroke"
              className="step stroke-[8px] lg:stroke-[12px]"
              style={{ '--i': i } as CSSProperties}
            />
          ))}
        </g>
      </svg>
      <div data-reveal className="flex flex-col items-center gap-6 bg-forest px-6 pt-14 pb-22 text-center lg:pt-15 lg:pb-32">
        <h2 className="text-[40px] leading-[1.1] tracking-[-0.02em] text-balance text-cream lg:text-[64px]">
          <Words text={t('final.title')} />
        </h2>
        <p className="mb-3 max-w-[460px] text-[19px] leading-normal text-mist lg:text-[21px]">{t('final.description')}</p>
        <StoreButtons t={t} locale={locale} placement="footer" tone="dark" />
      </div>
    </section>
  );
}
