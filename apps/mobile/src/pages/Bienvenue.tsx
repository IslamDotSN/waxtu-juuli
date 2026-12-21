import { Ionicons } from '@expo/vector-icons';
import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { colors, fonts } from '@/constants/theme';
import { track } from '@/lib/analytics';
import { ensureNotificationPermission } from '@/state/notifications';
import { usePrayer } from '@/state/PrayerContext';

import Sexe from './Sexe';

const POINTS: { icon: keyof typeof Ionicons.glyphMap; text: string }[] = [
  { icon: 'time-outline', text: 'Les heures et les plages des 5 prières, là où tu es.' },
  { icon: 'notifications-outline', text: 'Des rappels avant l’entrée, à ton heure, pendant la plage et avant la fin.' },
  { icon: 'flame-outline', text: 'Ta série de jours, pour rester régulier.' },
];

/** Première ouverture : on explique pourquoi on demande la position et les notifications. */
export default function Bienvenue() {
  const insets = useSafeAreaInsets();
  const { refreshLocation, updateSettings, settings } = usePrayer();
  const [refused, setRefused] = useState(false);
  const [awaitingGender, setAwaitingGender] = useState<{ locationShared: boolean; notificationsGranted: boolean } | null>(
    null,
  );
  const askedGender = settings.gender === 'm' || settings.gender === 'f';

  useEffect(() => {
    track('Onboarding Started');
  }, []);

  const complete = (locationShared: boolean, notificationsGranted: boolean) => {
    track('Onboarding Completed', { location_shared: locationShared, notifications_granted: notificationsGranted });
    updateSettings({ onboarded: true });
  };

  const finish = async (locationShared: boolean) => {
    const notificationsGranted = await ensureNotificationPermission().catch(() => false);
    track('Notification Permission', { granted: notificationsGranted, context: 'onboarding' });
    if (!askedGender) {
      setAwaitingGender({ locationShared, notificationsGranted });
      return;
    }
    complete(locationShared, notificationsGranted);
  };

  const useLocation = async () => {
    const ok = await refreshLocation().catch(() => false);
    track('Location Permission', { granted: ok, context: 'onboarding' });
    if (!ok) {
      setRefused(true);
      return;
    }
    await finish(true);
  };

  if (awaitingGender) {
    return (
      <Sexe onDone={() => complete(awaitingGender.locationShared, awaitingGender.notificationsGranted)} />
    );
  }

  return (
    <View style={[styles.page, { paddingTop: insets.top + 40, paddingBottom: insets.bottom + 24 }]}>
      <Text style={styles.hello}>Assalamou aleykoum</Text>
      <Text style={styles.title}>Bienvenue sur Aflaha</Text>
      <View style={styles.points}>
        {POINTS.map((p) => (
          <View key={p.text} style={styles.point}>
            <View style={styles.pointIcon}>
              <Ionicons name={p.icon} size={22} color={colors.greenDark} />
            </View>
            <Text style={styles.pointText}>{p.text}</Text>
          </View>
        ))}
      </View>
      <View style={{ flex: 1 }} />
      {refused ? (
        <Text style={styles.warn}>
          Sans ta position, on utilise les heures de Dakar. Tu pourras la mettre à jour dans Réglages.
        </Text>
      ) : null}
      <Pressable accessibilityRole="button" onPress={useLocation} style={styles.primary}>
        <Text style={styles.primaryText}>Utiliser ma position</Text>
      </Pressable>
      <Pressable accessibilityRole="button" onPress={() => finish(false)} style={styles.secondary}>
        <Text style={styles.secondaryText}>{refused ? 'Continuer avec Dakar' : 'Plus tard'}</Text>
      </Pressable>
      <Text style={styles.foot}>Tes séries sont sauvegardées sur ton compte.</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: colors.background, paddingHorizontal: 24 },
  hello: { fontFamily: fonts.body, fontSize: 17, color: colors.greenDark },
  title: { fontFamily: fonts.title, fontSize: 32, color: colors.text, marginTop: 4 },
  points: { gap: 18, marginTop: 32 },
  point: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  pointIcon: { width: 44, height: 44, borderRadius: 22, backgroundColor: colors.greenSoft, alignItems: 'center', justifyContent: 'center' },
  pointText: { flex: 1, fontFamily: fonts.body, fontSize: 17, color: colors.text },
  warn: { fontFamily: fonts.body, fontSize: 14, color: colors.orange, textAlign: 'center', marginBottom: 12 },
  primary: { backgroundColor: colors.greenDark, borderRadius: 14, paddingVertical: 15, alignItems: 'center' },
  primaryText: { fontFamily: fonts.body, fontSize: 18, color: '#fff' },
  secondary: { paddingVertical: 14, alignItems: 'center' },
  secondaryText: { fontFamily: fonts.body, fontSize: 17, color: colors.greenDark },
  foot: { fontFamily: fonts.body, fontSize: 14, color: colors.muted, textAlign: 'center' },
});
