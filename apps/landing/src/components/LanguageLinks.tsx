import { locales, messages } from '@/i18n/locales';

import { Logo } from './Logo';

/** Page minimale : logo et une phrase par langue, chacune menant à sa version. */
export function LanguageLinks() {
  return (
    <main className="flex min-h-dvh flex-col items-center justify-center gap-8 px-6 text-center">
      <Logo />
      <ul className="flex flex-col gap-3">
        {locales.map((code) => (
          <li key={code} lang={code}>
            <a href={`/${code}/`} hrefLang={code} className="inline-flex min-h-11 items-center text-xl text-forest underline underline-offset-4">
              {messages[code].hero.title}
            </a>
          </li>
        ))}
      </ul>
    </main>
  );
}
