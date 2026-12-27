export type Os = 'ios' | 'android' | 'desktop';

/**
 * Fonction autonome : elle est aussi écrite telle quelle dans le <head>, pour que
 * le bon bouton soit en avant dès le premier affichage. Un iPad se présente comme un Mac tactile.
 */
export function detectOs(userAgent: string, touchPoints: number): Os {
  if (/android/i.test(userAgent)) return 'android';
  if (/iphone|ipad|ipod/i.test(userAgent)) return 'ios';
  if (/macintosh/i.test(userAgent) && touchPoints > 1) return 'ios';
  return 'desktop';
}

export const osScript = `document.documentElement.dataset.os=(${detectOs.toString()})(navigator.userAgent,navigator.maxTouchPoints||0)`;
