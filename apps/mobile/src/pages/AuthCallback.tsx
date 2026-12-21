import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';

import { colors, fonts } from '@/constants/theme';
import { track } from '@/lib/analytics';
import { supabase } from '@/lib/supabase';

function first(value: string | string[] | undefined): string | null {
  if (Array.isArray(value)) return value[0] ?? null;
  return value ?? null;
}

/** Retour Google / Facebook : échange le code PKCE contre une session, puis entre dans l'app. */
export default function AuthCallback() {
  const params = useLocalSearchParams<{ code?: string; error_description?: string }>();
  const [error, setError] = useState<string | null>(null);
  const started = useRef(false);

  useEffect(() => {
    if (started.current) return;
    started.current = true;
    let active = true;
    (async () => {
      const description = first(params.error_description);
      const code = first(params.code);
      if (!supabase) {
        track('Auth Callback Failed', { reason: 'not_configured' });
        if (active) setError('Connexion non configurée');
        return;
      }
      if (description) {
        track('Auth Callback Failed', { reason: 'provider_error' });
        if (active) setError(description);
        return;
      }
      if (!code) {
        track('Auth Callback Failed', { reason: 'missing_code' });
        if (active) setError('Code de connexion manquant');
        return;
      }
      const { error: exchanged } = await supabase.auth.exchangeCodeForSession(code);
      if (!active) return;
      if (exchanged) {
        track('Auth Callback Failed', { reason: 'exchange_failed' });
        setError('La connexion n’a pas marché. Réessaie.');
        return;
      }
      router.replace('/');
    })();
    return () => {
      active = false;
    };
  }, [params.code, params.error_description]);

  return (
    <View style={styles.page}>
      {error ? (
        <>
          <Text style={styles.error}>{error}</Text>
          <Pressable accessibilityRole="button" onPress={() => router.replace('/')} style={styles.retry}>
            <Text style={styles.retryText}>Retour</Text>
          </Pressable>
        </>
      ) : (
        <>
          <ActivityIndicator color={colors.gold} />
          <Text style={styles.wait}>Connexion…</Text>
        </>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: colors.night, alignItems: 'center', justifyContent: 'center', padding: 24, gap: 16 },
  wait: { fontFamily: fonts.body, fontSize: 17, color: colors.nightMuted },
  error: { fontFamily: fonts.body, fontSize: 17, color: colors.gold, textAlign: 'center' },
  retry: { paddingVertical: 12, paddingHorizontal: 20 },
  retryText: { fontFamily: fonts.body, fontSize: 17, color: '#fff' },
});
