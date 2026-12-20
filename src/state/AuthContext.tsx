import type { Session } from '@supabase/supabase-js';
import * as AppleAuthentication from 'expo-apple-authentication';
import * as Linking from 'expo-linking';
import * as WebBrowser from 'expo-web-browser';
import { createContext, ReactNode, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { AppState, Platform } from 'react-native';

import { supabase } from '@/lib/supabase';

import { loadJSON, saveJSON } from './storage';

export type Provider = 'apple' | 'google' | 'facebook';

type AuthContextValue = {
  /** Vrai une fois la session lue au démarrage. */
  ready: boolean;
  session: Session | null;
  /** La personne a choisi de continuer sans compte. */
  skipped: boolean;
  /** La connexion est-elle configurée (clés Supabase présentes) ? */
  available: boolean;
  appleAvailable: boolean;
  signIn: (provider: Provider) => Promise<void>;
  skip: () => void;
  signOut: () => Promise<void>;
};

const AuthContext = createContext<AuthContextValue | null>(null);

// Ferme la fenêtre de connexion web quand on revient dans l'app.
WebBrowser.maybeCompleteAuthSession();

/** Google et Facebook : page de connexion dans le navigateur, puis retour dans l'app avec un code. */
async function signInWithBrowser(provider: 'google' | 'facebook') {
  if (!supabase) throw new Error('Connexion non configurée');
  const redirectTo = Linking.createURL('auth/callback');
  const { data, error } = await supabase.auth.signInWithOAuth({
    provider,
    options: { redirectTo, skipBrowserRedirect: true },
  });
  if (error) throw error;
  const result = await WebBrowser.openAuthSessionAsync(data.url, redirectTo);
  if (result.type !== 'success') return;
  const { queryParams } = Linking.parse(result.url);
  const code = typeof queryParams?.code === 'string' ? queryParams.code : null;
  if (!code) throw new Error(String(queryParams?.error_description ?? 'Connexion annulée'));
  const exchanged = await supabase.auth.exchangeCodeForSession(code);
  if (exchanged.error) throw exchanged.error;
}

/** Apple : fenêtre native d'iOS, puis Supabase vérifie le jeton d'Apple. */
async function signInWithApple() {
  if (!supabase) throw new Error('Connexion non configurée');
  const credential = await AppleAuthentication.signInAsync({
    requestedScopes: [
      AppleAuthentication.AppleAuthenticationScope.FULL_NAME,
      AppleAuthentication.AppleAuthenticationScope.EMAIL,
    ],
  });
  if (!credential.identityToken) throw new Error('Apple n’a pas renvoyé de jeton');
  const { error } = await supabase.auth.signInWithIdToken({ provider: 'apple', token: credential.identityToken });
  if (error) throw error;
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [ready, setReady] = useState(false);
  const [session, setSession] = useState<Session | null>(null);
  const [skipped, setSkipped] = useState(false);
  const [appleAvailable, setAppleAvailable] = useState(false);

  useEffect(() => {
    let active = true;
    (async () => {
      const [wasSkipped, apple] = await Promise.all([
        loadJSON<boolean>('authSkipped', false),
        Platform.OS === 'ios' ? AppleAuthentication.isAvailableAsync().catch(() => false) : Promise.resolve(false),
      ]);
      const current = supabase ? (await supabase.auth.getSession()).data.session : null;
      if (!active) return;
      setSkipped(wasSkipped);
      setAppleAvailable(apple);
      setSession(current);
      setReady(true);
    })();
    if (!supabase) return () => {
      active = false;
    };
    const { data } = supabase.auth.onAuthStateChange((_event, s) => setSession(s));
    // Le jeton ne se rafraîchit que lorsque l'app est au premier plan.
    const sub = AppState.addEventListener('change', (state) => {
      if (state === 'active') supabase?.auth.startAutoRefresh();
      else supabase?.auth.stopAutoRefresh();
    });
    return () => {
      active = false;
      data.subscription.unsubscribe();
      sub.remove();
    };
  }, []);

  const signIn = useCallback(async (provider: Provider) => {
    if (provider === 'apple') await signInWithApple();
    else await signInWithBrowser(provider);
  }, []);

  const skip = useCallback(() => {
    setSkipped(true);
    saveJSON('authSkipped', true).catch(() => undefined);
  }, []);

  const signOut = useCallback(async () => {
    await supabase?.auth.signOut();
    setSkipped(false);
    await saveJSON('authSkipped', false);
  }, []);

  const value = useMemo(
    () => ({ ready, session, skipped, available: !!supabase, appleAvailable, signIn, skip, signOut }),
    [ready, session, skipped, appleAvailable, signIn, skip, signOut],
  );
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth doit être utilisé dans AuthProvider');
  return ctx;
}
