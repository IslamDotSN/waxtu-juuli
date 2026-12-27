import { supportEmail, type LegalPage } from '@/config/legal';
import type { Locale } from '@/i18n/locales';
import { messages } from '@/i18n/locales';
import type { T } from '@/i18n/translator';

type Section = { title: string; body: string };

export function LegalDocument({ t, locale, page }: { t: T; locale: Locale; page: LegalPage }) {
  const doc = messages[locale].legal[page];
  const sections = doc.sections as Section[];
  return (
    <article className="mx-auto max-w-[760px] px-6 pt-8 pb-20 lg:px-0 lg:pt-12 lg:pb-28">
      <p className="mb-6">
        <a href={`/${locale}/`} className="text-forest underline underline-offset-4">
          {t('legal.back')}
        </a>
      </p>
      <h1 className="text-[34px] leading-[1.12] tracking-[-0.015em] text-forest lg:text-[46px]">{doc.title}</h1>
      <p className="mt-4 text-[15px]">{t('legal.updated')}</p>
      <p className="mt-8 text-[19px] leading-[1.55]">{doc.intro}</p>
      {page === 'support' ? (
        <p className="mt-6 text-[19px] leading-[1.55]">
          <a href={`mailto:${supportEmail}`} className="text-forest underline underline-offset-4">
            {supportEmail}
          </a>
        </p>
      ) : null}
      <div className="mt-12 flex flex-col gap-10">
        {sections.map((section) => (
          <section key={section.title}>
            <h2 className="text-[24px] leading-[1.25] text-forest">{section.title}</h2>
            <p className="mt-3 text-[18px] leading-[1.6] whitespace-pre-line">{section.body}</p>
          </section>
        ))}
      </div>
    </article>
  );
}
