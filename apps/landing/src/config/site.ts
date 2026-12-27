/**
 * Tout ce qui change sans toucher au code des composants.
 * Un store à `null` affiche « Bientôt disponible », sans lien mort.
 */
export type StoreId = 'appStore' | 'googlePlay';

export const stores: Record<StoreId, { name: string; url: string | null }> = {
  // ex. https://apps.apple.com/app/id0000000000
  appStore: { name: 'App Store', url: null },
  // ex. https://play.google.com/store/apps/details?id=app.aflaha
  googlePlay: { name: 'Google Play', url: null },
};

const configuredUrl = process.env.NEXT_PUBLIC_SITE_URL?.replace(/\/+$/, '') || null;

/** L'adresse réelle du site, ou `null` tant qu'elle n'est pas configurée. */
export const publicUrl = configuredUrl;
export const siteUrl = configuredUrl ?? 'http://localhost:3100';

/**
 * Jeton Mixpanel du site vitrine, distinct de l'application.
 * `NEXT_PUBLIC_MIXPANEL_TOKEN` le remplace s'il est défini.
 * À remplacer par le jeton du projet web dès qu'il est créé.
 */
export const DEFAULT_MIXPANEL_TOKEN = 'bf57e92cda8a27a0473593ee03bc326c';

const configuredMixpanel = process.env.NEXT_PUBLIC_MIXPANEL_TOKEN?.trim() || null;
export const mixpanelToken = configuredMixpanel ?? DEFAULT_MIXPANEL_TOKEN;
