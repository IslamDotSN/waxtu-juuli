import { Ionicons } from '@expo/vector-icons';
import { useEffect } from 'react';
import { Modal, Pressable, Share, StyleSheet, Text, View } from 'react-native';

import { colors, fonts } from '@/constants/theme';
import { prayerDay } from '@/lib/prayers';
import { computeStreaks, GOALS, goalProgress } from '@/lib/streaks';
import { usePrayer } from '@/state/PrayerContext';
import { useNow } from '@/state/useNow';

/** Écran de fête quand la série 5/5 atteint un nouveau palier. Montré une seule fois par palier. */
export default function PalierModal() {
  const { place, log, settings, updateSettings } = usePrayer();
  const now = useNow(60_000);
  const streak = computeStreaks(log, prayerDay(place, now)).complete;
  const { reached } = goalProgress(streak);

  // Série retombée : on baisse le palier fêté sans rien montrer, pour fêter à nouveau la prochaine fois.
  useEffect(() => {
    if (reached < settings.celebratedGoal) updateSettings({ celebratedGoal: reached });
  }, [reached, settings.celebratedGoal, updateSettings]);

  const visible = reached > settings.celebratedGoal;
  const close = () => updateSettings({ celebratedGoal: reached });
  const nextGoal = GOALS.find((g) => g > reached);

  return (
    <Modal visible={visible} animationType="fade" onRequestClose={close}>
      <View style={styles.page}>
        <Ionicons name="flame" size={96} color={colors.gold} />
        <Text style={styles.big}>{reached} jours</Text>
        <Text style={styles.title}>Palier atteint, macha Allah !</Text>
        <Text style={styles.sub}>Les 5 prières chaque jour, {reached} jours de suite.</Text>
        {nextGoal ? <Text style={styles.next}>Prochain palier : {nextGoal} jours</Text> : null}
        <Pressable accessibilityRole="button" onPress={close} style={styles.primary}>
          <Text style={styles.primaryText}>Continuer</Text>
        </Pressable>
        <Pressable
          accessibilityRole="button"
          onPress={() =>
            Share.share({ message: `${reached} jours de suite avec les 5 prières sur WaxtuJuuli.` }).catch(
              () => undefined,
            )
          }
          style={styles.secondary}>
          <Text style={styles.secondaryText}>Partager</Text>
        </Pressable>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: colors.greenDark, alignItems: 'center', justifyContent: 'center', padding: 32 },
  big: { fontFamily: fonts.title, fontSize: 64, color: '#fff', marginTop: 8 },
  title: { fontFamily: fonts.title, fontSize: 24, color: '#fff', textAlign: 'center', marginTop: 8 },
  sub: { fontFamily: fonts.body, fontSize: 16, color: '#e3f4ea', textAlign: 'center', marginTop: 8 },
  next: { fontFamily: fonts.body, fontSize: 15, color: colors.gold, marginTop: 16 },
  primary: { alignSelf: 'stretch', backgroundColor: '#fff', borderRadius: 14, paddingVertical: 15, alignItems: 'center', marginTop: 40 },
  primaryText: { fontFamily: fonts.body, fontSize: 17, color: colors.greenDark },
  secondary: { alignSelf: 'stretch', paddingVertical: 15, alignItems: 'center', marginTop: 8 },
  secondaryText: { fontFamily: fonts.body, fontSize: 17, color: '#fff' },
});
