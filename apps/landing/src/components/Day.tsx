import type { T } from '@/i18n/translator';

import { DayTracker } from './DayTracker';
import { Words } from './Words';

/** Une journée à essayer : cocher les cinq prières fait avancer la série. Rien n'est enregistré. */
export function Day({ t }: { t: T }) {
  return (
    <section className="bg-forest text-mist">
      <div className="mx-auto max-w-[1440px] px-6 pt-14 pb-10 lg:px-20 lg:pt-20 lg:pb-12">
        <DayTracker
          texts={{
            list: t('day.list'),
            streak: t('day.streak'),
            counts: Array.from({ length: 6 }, (_, done) => t('day.count', { done })),
            complete: t('day.complete'),
          }}>
          <h2 data-reveal className="text-[34px] leading-[1.12] tracking-[-0.015em] text-balance text-cream lg:text-[50px]">
            <Words text={t('day.title')} />
          </h2>
          <p className="mt-4 text-[19px] leading-[1.55] lg:text-[21px]">{t('day.text')}</p>
        </DayTracker>
      </div>
      <svg aria-hidden="true" viewBox="0 0 1440 200" preserveAspectRatio="none" className="-mb-px block h-14 w-full lg:h-36">
        <path d="M0 200C180 90 520 110 840 80C1120 54 1330 50 1440 0V200Z" className="fill-paper" />
      </svg>
    </section>
  );
}
