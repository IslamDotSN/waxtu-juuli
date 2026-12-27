'use client';

import { useEffect, useState } from 'react';

import type { StoreId } from '@/config/site';
import { LOCALE_KEY } from '@/i18n/locale-key';
import { analyticsEnabled, type Consent, type Placement, readConsent, setConsent, startAnalytics, track } from '@/lib/analytics';
import { startReveal } from '@/lib/reveal';
import { externalHost } from '@/lib/source';

type Props = { texts: { label: string; text: string; accept: string; refuse: string } };

/**
 * Tout le JavaScript propre au site : choix de langue, apparitions au défilement, mesure et bandeau de consentement.
 * Les boutons restent de simples liens rendus en HTML, repérés par leurs attributs `data-*`.
 */
export function PageBehavior({ texts }: Props) {
  const [asking, setAsking] = useState(false);

  useEffect(() => {
    const consent = analyticsEnabled ? readConsent() : 'denied';
    if (consent === 'granted') void startAnalytics();
    setAsking(consent === null);
    track('landing_page_viewed', {});

    const onClick = (event: MouseEvent) => {
      const target = (event.target as Element).closest<HTMLElement>('[data-store],[data-locale],[data-open-consent]');
      if (!target) return;
      const { store, placement, locale } = target.dataset;
      if (store) track('store_download_clicked', { store: store as StoreId, placement: placement as Placement });
      else if (locale) onLocale(target as HTMLAnchorElement, locale);
      else setAsking(true);
    };
    document.addEventListener('click', onClick);

    const qr = document.querySelector('[data-qr]');
    const seen = new IntersectionObserver((entries) => {
      if (!entries.some((e) => e.isIntersecting)) return;
      track('qr_code_displayed', {});
      seen.disconnect();
    });
    if (qr) seen.observe(qr);

    return () => {
      document.removeEventListener('click', onClick);
      seen.disconnect();
    };
  }, []);

  useEffect(startReveal, []);

  if (!asking) return null;

  const answer = (consent: Consent) => {
    setAsking(false);
    void setConsent(consent);
  };
  const button = 'min-h-11 flex-1 cursor-pointer rounded-xl border border-forest px-5 text-forest hover:bg-sage';
  return (
    <section
      aria-label={texts.label}
      className="enter fixed inset-x-4 bottom-4 z-20 flex flex-col gap-3 rounded-2xl bg-paper p-4 shadow-[0_8px_40px_rgb(7_76_54/0.22)] sm:right-auto sm:left-6 sm:max-w-[400px]">
      <p className="text-[15px] leading-snug">{texts.text}</p>
      <div className="flex gap-3">
        <button type="button" className={button} onClick={() => answer('denied')}>
          {texts.refuse}
        </button>
        <button type="button" className={button} onClick={() => answer('granted')}>
          {texts.accept}
        </button>
      </div>
    </section>
  );
}

function onLocale(link: HTMLAnchorElement, to: string) {
  const from = document.documentElement.lang;
  try {
    localStorage.setItem(LOCALE_KEY, to);
  } catch {
    // Stockage bloqué : la langue change quand même, sans être retenue.
  }
  if (to === from) return;
  track('language_changed', { from, to });
  // La campagne et l'origine de la visite suivent le changement de langue.
  const params = new URLSearchParams(location.search);
  const host = externalHost(document.referrer, location.host);
  if (host && !params.has('ref')) params.set('ref', host);
  link.search = params.toString();
}
