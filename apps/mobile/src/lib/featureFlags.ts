import { useSyncExternalStore } from 'react';

/**
 * Flags Mixpanel gérés par l'app.
 * Les clés du tableau de bord peuvent arriver avec des espaces, des tirets ou une autre casse.
 */
export const FEATURE_FLAG_KEYS = {
  fastingTracker: 'fasting tracker',
  ramadanTracker: 'Ramadan tracker',
  treasures: 'treasure_enable',
  googleAuth: 'google_auth_provider',
  appleAuth: 'apple_auth_provider',
  facebookAuth: 'facebook_auth_provider',
} as const;

export type FeatureFlags = {
  ready: boolean;
  fastingTracker: boolean;
  ramadanTracker: boolean;
  treasures: boolean;
  googleAuth: boolean;
  appleAuth: boolean;
  facebookAuth: boolean;
};

/** Suivis fermés par défaut. Connexion ouverte tant que Mixpanel n'a pas dit le contraire. */
const OFF: FeatureFlags = {
  ready: false,
  fastingTracker: false,
  ramadanTracker: false,
  treasures: false,
  googleAuth: true,
  appleAuth: true,
  facebookAuth: true,
};

let state: FeatureFlags = OFF;
const listeners = new Set<() => void>();

export function normalizeFlagKey(key: string): string {
  return key.trim().toLowerCase().replace(/[\s_]+/g, '-');
}

/** Retrouve la clé Mixpanel réelle, quelle que soit l'orthographe du tableau de bord. */
export function matchFlagKey(keys: Iterable<string>, wanted: string): string | null {
  const target = normalizeFlagKey(wanted);
  for (const key of keys) {
    if (normalizeFlagKey(key) === target) return key;
  }
  return null;
}

export function getFeatureFlags(): FeatureFlags {
  return state;
}

export function subscribeFeatureFlags(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function applyFeatureFlags(next: Omit<FeatureFlags, 'ready'>): void {
  state = {
    ready: true,
    fastingTracker: next.fastingTracker,
    ramadanTracker: next.ramadanTracker,
    treasures: next.treasures,
    googleAuth: next.googleAuth,
    appleAuth: next.appleAuth,
    facebookAuth: next.facebookAuth,
  };
  for (const listener of listeners) listener();
}

export function resetFeatureFlags(): void {
  state = OFF;
  for (const listener of listeners) listener();
}

/** Un fournisseur reste proposé tant que son flag n'est pas explicitement désactivé. */
export function authProviderEnabled(provider: 'apple' | 'google' | 'facebook', flags = getFeatureFlags()): boolean {
  if (provider === 'apple') return flags.appleAuth;
  if (provider === 'google') return flags.googleAuth;
  return flags.facebookAuth;
}

export function useFeatureFlags(): FeatureFlags {
  return useSyncExternalStore(subscribeFeatureFlags, getFeatureFlags, getFeatureFlags);
}
