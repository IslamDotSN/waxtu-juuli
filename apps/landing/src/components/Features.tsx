import { CircleCheck, Clock, Footprints, Heart, type LucideIcon } from 'lucide-react';

import type { Locale } from '@/i18n/locales';
import type { T } from '@/i18n/translator';

import { Breath } from './Breath';
import { findScreen, Screen, type ScreenName } from './Screen';
import { Words } from './Words';

type Feature = { key: 'prayers' | 'progress' | 'time' | 'khushu'; icon: LucideIcon; screen: ScreenName; tone: string };

/** Ne présenter ici que ce qui existe dans la version publiée de l'app. */
const COLUMNS: Feature[][] = [
  [
    { key: 'prayers', icon: CircleCheck, screen: 'mark', tone: 'bg-sage' },
    { key: 'time', icon: Clock, screen: 'time', tone: 'bg-sand' },
  ],
  [
    { key: 'progress', icon: Footprints, screen: 'regularity', tone: 'bg-sand' },
    { key: 'khushu', icon: Heart, screen: 'khushu', tone: 'bg-sage' },
  ],
];
/** Ordre de lecture sur une seule colonne. */
const ORDER = { prayers: 'order-1', progress: 'order-2', time: 'order-3', khushu: 'order-4' };

export function Features({ t, locale }: { t: T; locale: Locale }) {
  return (
    <section className="bg-paper px-6 pt-20 pb-24 lg:px-20 lg:pt-32 lg:pb-36">
      <div className="mx-auto max-w-[1280px]">
        <h2 data-reveal className="mb-14 max-w-[620px] text-[34px] leading-[1.12] tracking-[-0.015em] text-balance text-forest lg:mb-18 lg:text-[50px]">
          <Words text={t('features.title')} />
        </h2>
        <div className="flex flex-col gap-18 md:flex-row md:gap-12 lg:gap-24">
          {COLUMNS.map((column, i) => (
            <div key={i} className={`contents md:flex md:flex-1 md:flex-col md:gap-18 lg:gap-26 ${i === 1 ? 'md:pt-16' : ''}`}>
              {column.map(({ key, icon: Icon, screen, tone }) => (
                <article key={key} className={`flex flex-col gap-8 ${ORDER[key]} md:order-none`}>
                  <div data-reveal className="flex max-w-[440px] flex-col gap-3.5">
                    <Icon aria-hidden="true" size={28} strokeWidth={1.5} className="icon-draw text-forest" />
                    <h3 className="text-[28px] leading-[1.2] text-forest lg:text-[30px]">{t(`features.${key}.title`)}</h3>
                    <p className="text-[19px] leading-[1.55]">{t(`features.${key}.text`)}</p>
                  </div>
                  {findScreen(screen, locale) ? (
                    <div data-reveal className={`${tone} group flex justify-center overflow-hidden rounded-[28px] px-9 pt-9`}>
                      <div className="rise w-full max-w-[390px]">
                        <Screen
                          name={screen}
                          locale={locale}
                          alt={t(`features.${key}.alt`)}
                          sizes="(min-width: 500px) 390px, 80vw"
                          className="block h-auto w-full translate-y-2 rounded-t-[30px] transition-[translate] duration-500 ease-out group-hover:translate-y-0"
                        />
                      </div>
                    </div>
                  ) : key === 'khushu' ? (
                    <Breath className={tone} />
                  ) : null}
                </article>
              ))}
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
