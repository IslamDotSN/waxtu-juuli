import type { Mixpanel } from 'mixpanel-browser';

import { mixpanelToken, type StoreId } from '@/config/site';

import type { Os } from './platform';
import { trafficSource } from './source';

type Events = {
  landing_page_viewed: Record<string, never>;
  store_download_clicked: { store: StoreId; placement: Placement };
  qr_code_displayed: Record<string, never>;
  language_changed: { from: string; to: string };
};
export type Placement = 'header' | 'hero' | 'footer';
export type Consent = 'granted' | 'denied';

const CONSENT_KEY = 'aflaha-analytics-consent';

let client: Mixpanel | null = null;
/** Événements en attente d'une réponse au bandeau. En mémoire seulement : un refus les efface. */
let queue: { event: string; props: object }[] = [];

export const analyticsEnabled = mixpanelToken !== null;

export function readConsent(): Consent | null {
  // Un navigateur qui demande à ne pas être suivi vaut un refus.
  if ((navigator as { globalPrivacyControl?: boolean }).globalPrivacyControl) return 'denied';
  try {
    const value = localStorage.getItem(CONSENT_KEY);
    return value === 'granted' || value === 'denied' ? value : null;
  } catch {
    return null;
  }
}

export async function setConsent(consent: Consent): Promise<void> {
  try {
    localStorage.setItem(CONSENT_KEY, consent);
  } catch {
    // Stockage bloqué : le choix vaut pour cette page seulement.
  }
  if (consent === 'granted') return startAnalytics();
  queue = [];
  if (client) {
    client.opt_out_tracking();
    client = null;
  }
}

/** Charge Mixpanel seulement après un accord : sans accord, aucune requête ne part. */
export async function startAnalytics(): Promise<void> {
  if (!mixpanelToken || client) return;
  const { default: mixpanel } = await import('mixpanel-browser');
  if (readConsent() === 'denied') return;
  mixpanel.init(mixpanelToken, {
    api_host: 'https://api-eu.mixpanel.com',
    persistence: 'localStorage',
    ip: false,
    autocapture: false,
    track_pageview: false,
    batch_requests: false,
    // Données ajoutées d'office par Mixpanel : elles contiennent l'adresse complète des pages.
    property_blacklist: ['$current_url', '$referrer', '$initial_referrer'],
  });
  if (mixpanel.has_opted_out_tracking()) mixpanel.opt_in_tracking({ track: () => {} });
  client = mixpanel;
  for (const { event, props } of queue) send(event, props);
  queue = [];
}

export function track<E extends keyof Events>(event: E, props: Events[E]): void {
  if (!analyticsEnabled || readConsent() === 'denied') return;
  const full = {
    ...trafficSource(location.search, document.referrer, location.host),
    os: (document.documentElement.dataset.os ?? 'desktop') as Os,
    language: document.documentElement.lang,
    ...props,
  };
  if (client) send(event, full);
  else queue.push({ event, props: full });
}

function send(event: string, props: object) {
  // sendBeacon : l'envoi aboutit même si le clic quitte la page.
  client?.track(event, props, { transport: 'sendBeacon' });
}
