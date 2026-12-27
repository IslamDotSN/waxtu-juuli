import { legalHref, type LegalPage } from '@/config/legal';
import { stores } from '@/config/site';
import { type Locale, locales } from '@/i18n/locales';
import type { T } from '@/i18n/translator';

import { Logo } from './Logo';

const DOWNLOAD = 'min-h-11 items-center rounded-xl bg-forest px-3 text-cream min-[360px]:px-4 transition-colors hover:bg-[#05382a] sm:px-5 sm:text-[17px]';

export function Header({ t, locale, page }: { t: T; locale: Locale; page?: LegalPage }) {
  const targets = [
    { os: 'desktop', store: null, url: null },
    { os: 'ios', store: 'appStore', url: stores.appStore.url },
    { os: 'android', store: 'googlePlay', url: stores.googlePlay.url },
  ] as const;
  return (
    <header className="mx-auto flex max-w-[1440px] items-center justify-between gap-2 px-4 py-3.5 min-[360px]:px-5 lg:px-20 lg:py-6">
      <Logo href={`/${locale}/`} />
      <div className="flex items-center gap-1 sm:gap-5">
        <nav aria-label={t('header.language')} className="flex">
          {locales.map((code) => (
            <a
              key={code}
              href={page ? legalHref(code, page) : `/${code}/`}
              hrefLang={code}
              lang={code}
              data-locale={code}
              aria-current={code === locale ? 'page' : undefined}
              className={`flex min-h-11 min-w-9 items-center min-[360px]:min-w-10 justify-center uppercase sm:min-w-11 ${code === locale ? 'text-forest underline underline-offset-[6px]' : 'hover:text-forest'}`}>
              {code}
            </a>
          ))}
        </nav>
        {targets.map(({ os, store, url }) => (
          <a
            key={os}
            href={url ?? `/${locale}/#download`}
            data-header-os={os}
            {...(url ? { 'data-store': store, 'data-placement': 'header' } : {})}
            className={`${os === 'desktop' ? 'flex' : ''} ${DOWNLOAD}`}>
            {t('header.download')}
          </a>
        ))}
      </div>
    </header>
  );
}
