import { requireOptionalNativeModule } from 'expo';
import Constants from 'expo-constants';

import type { FocusOccurrence, FocusReleases } from './engine';

/** Autorisations du téléphone. iPhone : Temps d'écran. Android : données d'utilisation et affichage par-dessus. */
export type FocusPermission = 'usage' | 'overlay' | 'screenTime';

export type FocusApp = { id: string; label: string; icon: string };

/** Ce qui est remis au téléphone. Les textes sont déjà traduits : l'app est fermée quand ils s'affichent. */
export type FocusPlan = {
  /** Android seulement. Sur iPhone, le choix d'Apple est gardé par le module natif. */
  apps: string[];
  occurrences: (FocusOccurrence & { body: string; waiting: string; running: string })[];
  texts: Record<'channel' | 'title' | 'subtitle' | 'back' | 'open' | 'leave' | 'pause' | 'end' | 'close', string>;
};

/** Contrat commun aux modules Swift et Kotlin (`experimental/prayer-focus/modules/aflaha-focus`). */
export type FocusNativeModule = {
  isSupported(): boolean;
  missingPermissions(): FocusPermission[];
  /** iPhone : fenêtre d'Apple. Android : ouvre la page de réglage, la réponse se lit au retour. */
  requestPermission(permission: FocusPermission): Promise<void>;
  /** Rend l'autorisation, ou ouvre la page qui permet de la retirer. */
  revokePermissions(): Promise<void>;
  /** Android : applis de la liste courte présentes sur le téléphone. */
  listApps(): Promise<FocusApp[]>;
  /** iPhone : sélecteur d'Apple. Renvoie le nombre d'éléments choisis, jamais lesquels. */
  selectApps(): Promise<number>;
  clearSelection(): void;
  /** Enregistre le plan et l'applique. Peut être rappelé autant de fois que voulu. */
  configure(plan: string): void;
  /** Recalcule l'état à l'heure du téléphone. */
  reconcile(): void;
  releases(): FocusReleases;
  setReleases(releases: FocusReleases): void;
  /** Lève nos restrictions et oublie le plan. */
  disableAndClear(): void;
  status(): { applied: boolean | null; failed: boolean };
  /** La personne a demandé une pause depuis l'écran de restriction, ou la surveillance a changé d'état. */
  addListener(event: 'onChange', listener: () => void): { remove(): void };
};

/**
 * Le module n'existe que dans la variante expérimentale. `extra.prayerFocus` est l'interrupteur local :
 * absent, le mode reste indisponible même si le module est là.
 */
export function loadFocusModule(): FocusNativeModule | null {
  if (Constants.expoConfig?.extra?.prayerFocus !== true) return null;
  const native = requireOptionalNativeModule<FocusNativeModule>('AflahaFocus');
  return native?.isSupported() ? native : null;
}
