import { Redirect } from 'expo-router';
import { ReactNode } from 'react';

/**
 * Mode Rendez-vous absent : c'est ce que contient l'app publiée.
 * Avec `PRAYER_FOCUS=1`, Metro prend `entry.experimental.tsx` à la place (voir `metro.config.js`).
 */
export function FocusProvider({ children }: { children: ReactNode }) {
  return children;
}

export function FocusSettingsRow(): ReactNode {
  return null;
}

export function FocusHomeCard(): ReactNode {
  return null;
}

export function FocusPage(): ReactNode {
  return <Redirect href="/reglages" />;
}
