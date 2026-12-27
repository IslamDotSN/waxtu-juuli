import { type StoreId, stores } from '@/config/site';
import type { Locale } from '@/i18n/locales';
import type { T } from '@/i18n/translator';
import type { Placement } from '@/lib/analytics';

/** Badges officiels fournis par Apple et Google : ne pas les redessiner ni les recolorer. */
const BADGES: Record<StoreId, { src: (locale: Locale) => string; width: number; height: number }> = {
  appStore: { src: (l) => `/badges/app-store-${l}.svg`, width: 164, height: 52 },
  googlePlay: { src: (l) => `/badges/google-play-${l}.png`, width: 175, height: 52 },
};
const ORDER: StoreId[] = ['appStore', 'googlePlay'];

type Props = { t: T; locale: Locale; placement: Placement; tone?: 'light' | 'dark' };

export function StoreButtons({ t, locale, placement, tone = 'light' }: Props) {
  const dark = tone === 'dark';
  return (
    <div className={`flex flex-wrap items-center gap-3 ${dark ? 'justify-center' : ''}`}>
      {ORDER.map((id) => {
        const { name, url } = stores[id];
        if (!url) {
          return (
            <p
              key={id}
              data-soon={id}
              className={`flex min-h-14 min-w-44 flex-1 flex-col justify-center rounded-xl border px-5 py-2 text-left sm:flex-none ${dark ? 'border-mist/60 text-cream' : 'border-ink/60 text-forest'}`}>
              <span className="text-sm leading-tight">{t('stores.soon')}</span>
              <span className="text-xl leading-tight">{name}</span>
            </p>
          );
        }
        const badge = BADGES[id];
        return (
          <a key={id} href={url} data-badge={id} data-store={id} data-placement={placement} className="rounded-lg">
            <img src={badge.src(locale)} width={badge.width} height={badge.height} alt={t(`stores.${id}`)} className="h-[52px] w-auto" />
          </a>
        );
      })}
      {ORDER.map((id) => {
        const { name, url } = stores[id];
        return url ? (
          <a
            key={id}
            href={url}
            data-also={id}
            data-store={id}
            data-placement={placement}
            className={`min-h-11 items-center px-2 underline underline-offset-4 ${dark ? 'text-cream' : 'text-forest'}`}>
            {t('stores.also', { store: name })}
          </a>
        ) : null;
      })}
    </div>
  );
}
