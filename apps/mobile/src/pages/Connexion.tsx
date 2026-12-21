import { Ionicons } from '@expo/vector-icons';
import * as AppleAuthentication from 'expo-apple-authentication';
import { useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { colors, fonts } from '@/constants/theme';
import { noteSignInProvider, track } from '@/lib/analytics';
import { authProviderEnabled, useFeatureFlags } from '@/lib/featureFlags';
import { Provider, useAuth } from '@/state/AuthContext';

/** Connexion obligatoire avec Apple, Google ou Facebook. */
export default function Connexion() {
  const insets = useSafeAreaInsets();
  const { available, appleAvailable, signIn } = useAuth();
  const flags = useFeatureFlags();
  const [busy, setBusy] = useState<Provider | null>(null);
  const [error, setError] = useState<string | null>(null);
  const showApple = appleAvailable && authProviderEnabled('apple', flags);
  const showGoogle = authProviderEnabled('google', flags);
  const showFacebook = authProviderEnabled('facebook', flags);

  const go = async (provider: Provider) => {
    if (!available) {
      setError('La connexion n’est pas encore configurée.');
      return;
    }
    if (!authProviderEnabled(provider, flags)) {
      setError('Cette connexion n’est pas disponible pour le moment.');
      return;
    }
    setError(null);
    setBusy(provider);
    noteSignInProvider(provider);
    track('Sign In Started', { provider });
    try {
      await signIn(provider);
    } catch (e) {
      // Apple renvoie ERR_REQUEST_CANCELED quand la personne ferme la fenêtre : pas une erreur.
      const code = (e as { code?: string }).code;
      if (code === 'ERR_REQUEST_CANCELED') track('Sign In Cancelled', { provider });
      else {
        track('Sign In Failed', { provider });
        setError('La connexion n’a pas marché. Réessaie.');
      }
    } finally {
      setBusy(null);
    }
  };

  return (
    <View style={[styles.page, { paddingTop: insets.top + 60, paddingBottom: insets.bottom + 24 }]}>
      <View style={styles.brand}>
        <View style={styles.logo}>
          <Ionicons name="flame" size={48} color={colors.gold} />
        </View>
        <Text style={styles.name}>Aflaha</Text>
        <Text style={styles.tagline}>Les 5 prières, chaque jour, à ton heure.</Text>
      </View>

      <View style={{ flex: 1 }} />

      <View style={styles.buttons}>
        {showApple ? (
          <AppleAuthentication.AppleAuthenticationButton
            buttonType={AppleAuthentication.AppleAuthenticationButtonType.CONTINUE}
            buttonStyle={AppleAuthentication.AppleAuthenticationButtonStyle.BLACK}
            cornerRadius={14}
            style={styles.apple}
            onPress={() => go('apple')}
          />
        ) : null}
        {showGoogle ? (
          <Pressable
            accessibilityRole="button"
            disabled={busy !== null}
            onPress={() => go('google')}
            style={[styles.btn, styles.google]}>
            {busy === 'google' ? <ActivityIndicator color={colors.text} /> : <Ionicons name="logo-google" size={20} color={colors.text} />}
            <Text style={[styles.btnText, { color: colors.text }]}>Continuer avec Google</Text>
          </Pressable>
        ) : null}
        {showFacebook ? (
          <Pressable
            accessibilityRole="button"
            disabled={busy !== null}
            onPress={() => go('facebook')}
            style={[styles.btn, styles.facebook]}>
            {busy === 'facebook' ? <ActivityIndicator color="#fff" /> : <Ionicons name="logo-facebook" size={20} color="#fff" />}
            <Text style={[styles.btnText, { color: '#fff' }]}>Continuer avec Facebook</Text>
          </Pressable>
        ) : null}
        {!showApple && !showGoogle && !showFacebook ? (
          <Text style={styles.error}>La connexion est momentanément indisponible.</Text>
        ) : null}
        {error ? <Text style={styles.error}>{error}</Text> : null}
      </View>

      <Text style={styles.terms}>
        Tes séries sont sauvegardées et te suivent sur un nouveau téléphone. On ne publie jamais rien en ton nom.
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: colors.night, paddingHorizontal: 24 },
  brand: { alignItems: 'center' },
  logo: { width: 96, height: 96, borderRadius: 28, backgroundColor: 'rgba(255,255,255,.08)', alignItems: 'center', justifyContent: 'center' },
  name: { fontFamily: fonts.title, fontSize: 40, color: '#fff', marginTop: 16 },
  tagline: { fontFamily: fonts.body, fontSize: 17, color: colors.nightMuted, marginTop: 6, textAlign: 'center' },
  buttons: { gap: 12 },
  apple: { height: 52 },
  btn: { height: 52, borderRadius: 14, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10 },
  google: { backgroundColor: '#fff' },
  facebook: { backgroundColor: '#1877f2' },
  btnText: { fontFamily: fonts.body, fontSize: 18 },
  error: { fontFamily: fonts.body, fontSize: 15, color: colors.gold, textAlign: 'center' },
  terms: { fontFamily: fonts.body, fontSize: 14, color: colors.nightMuted, textAlign: 'center', marginTop: 12 },
});
