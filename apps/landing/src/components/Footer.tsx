import { links, mixpanelToken, type StoreId, stores } from '@/config/site';
import type { T } from '@/i18n/translator';

import { CurrentYear } from './CurrentYear';
import { Logo } from './Logo';

const ITEM = 'inline-flex min-h-11 items-center text-forest hover:underline underline-offset-4';

export function Footer({ t }: { t: T }) {
  return (
    <footer className="mx-auto flex max-w-[1440px] flex-col gap-8 px-6 pt-11 pb-9 lg:px-20 lg:pt-14 lg:pb-12">
      <div className="flex flex-col gap-7 lg:flex-row lg:items-center lg:justify-between">
        <Logo />
        <nav aria-label={t('footer.nav')}>
          <ul className="flex flex-col sm:flex-row sm:flex-wrap sm:gap-x-8">
            {(['privacy', 'terms', 'support'] as const).map((key) =>
              links[key] ? (
                <li key={key}>
                  <a href={links[key]} className={ITEM}>
                    {t(`footer.${key}`)}
                  </a>
                </li>
              ) : null,
            )}
            {(Object.keys(stores) as StoreId[]).map((id) => {
              const { name, url } = stores[id];
              return url ? (
                <li key={id}>
                  <a href={url} data-store={id} data-placement="footer" className={ITEM}>
                    {name}
                  </a>
                </li>
              ) : null;
            })}
            {mixpanelToken ? (
              <li>
                <button type="button" data-open-consent className={`${ITEM} cursor-pointer`}>
                  {t('footer.consent')}
                </button>
              </li>
            ) : null}
          </ul>
        </nav>
      </div>
      <p className="text-[15px]">
        © <CurrentYear built={new Date().getFullYear()} /> Aflaha
      </p>
    </footer>
  );
}
