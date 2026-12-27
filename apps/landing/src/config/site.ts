/**
 * Tout ce qui change sans toucher au code des composants.
 * Une valeur `null` n'affiche jamais de lien mort :
 * - store à `null` : le bouton devient « Bientôt disponible » ;
 * - lien à `null` : il disparaît du pied de page.
 */
export type StoreId = 'appStore' | 'googlePlay';

export const stores: Record<StoreId, { name: string; url: string | null }> = {
  // ex. https://apps.apple.com/app/id0000000000
  appStore: { name: 'App Store', url: null },
  // ex. https://play.google.com/store/apps/details?id=app.aflaha
  googlePlay: { name: 'Google Play', url: null },
};

export const links: Record<'privacy' | 'terms' | 'support', string | null> = {
  privacy: null,
  terms: null,
  // ex. mailto:assistance@…
  support: null,
};

const configuredUrl = process.env.NEXT_PUBLIC_SITE_URL?.replace(/\/+$/, '') || null;

/** L'adresse réelle du site, ou `null` tant qu'elle n'est pas configurée. */
export const publicUrl = configuredUrl;
export const siteUrl = configuredUrl ?? 'http://localhost:3100';

export const mixpanelToken = process.env.NEXT_PUBLIC_MIXPANEL_TOKEN || null;
