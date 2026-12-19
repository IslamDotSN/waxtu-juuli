import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import StreakCard from '../components/StreakCard';
import { colors, fonts } from '../constants/theme';
import { addDays, dayKey } from '../lib/dates';
import { PRAYER_IDS, prayerDay } from '../lib/prayers';
import { computeStreaks, GOALS, LATE_LIMIT_PER_DAY, PrayerStatus } from '../lib/streaks';
import { usePrayer } from '../state/PrayerContext';
import { useNow } from '../state/useNow';

const HISTORY_DAYS = 14;

const DOT_COLOR: Record<PrayerStatus, string> = {
  on_time: colors.green,
  late: colors.orange,
  missed: colors.red,
};

export default function Regularite() {
  const insets = useSafeAreaInsets();
  const { place, log } = usePrayer();
  const now = useNow(60_000);
  const today = prayerDay(place, now);
  const streaks = computeStreaks(log, today);
  const best = Math.max(streaks.complete, streaks.regular);
  const days = Array.from({ length: HISTORY_DAYS }, (_, i) => addDays(today, -i));

  return (
    <ScrollView style={styles.page} contentContainerStyle={{ paddingTop: insets.top + 16, paddingBottom: 24 }}>
      <Text style={styles.h1}>Ma régularité</Text>

      <View style={styles.streaks}>
        <StreakCard title="Série 5/5" subtitle="Les 5 prières faites" days={streaks.complete} color={colors.green} />
        <StreakCard
          title="Série régularité"
          subtitle="Les 5 prières dans leur temps"
          days={streaks.regular}
          color={colors.orange}
        />
      </View>

      <Text style={styles.h2}>Paliers</Text>
      <View style={styles.goals}>
        {GOALS.map((g) => {
          const reached = best >= g;
          return (
            <View key={g} style={[styles.goal, reached && styles.goalReached]}>
              <Text style={[styles.goalText, reached && styles.goalTextReached]}>{g} j</Text>
            </View>
          );
        })}
      </View>

      <Text style={styles.h2}>Les {HISTORY_DAYS} derniers jours</Text>
      {days.map((d) => {
        const dayLog = log[dayKey(d)] ?? {};
        return (
          <View key={dayKey(d)} style={styles.historyRow}>
            <Text style={styles.historyDate}>
              {d.toLocaleDateString('fr-FR', { weekday: 'short', day: 'numeric', month: 'short' })}
            </Text>
            <View style={styles.dots}>
              {PRAYER_IDS.map((id) => {
                const s = dayLog[id];
                return <View key={id} style={[styles.dot, { backgroundColor: s ? DOT_COLOR[s] : colors.border }]} />;
              })}
            </View>
          </View>
        );
      })}

      <Text style={styles.rules}>
        Une prière non faite remet la série 5/5 à zéro. La série régularité repart de zéro dès qu’une prière
        manque ou que {LATE_LIMIT_PER_DAY} prières d’une même journée sont faites hors de leur temps. Un oubli ?
        Reviens sur les jours précédents depuis l’écran La Prière pour corriger (jusqu’à 7 jours).
      </Text>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: '#f7f7f7' },
  h1: { fontFamily: fonts.title, fontSize: 28, color: colors.text, paddingHorizontal: 16 },
  h2: { fontFamily: fonts.title, fontSize: 18, color: colors.muted, paddingHorizontal: 16, marginTop: 16, marginBottom: 8 },
  streaks: { flexDirection: 'row', gap: 10, padding: 10 },
  goals: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, paddingHorizontal: 16 },
  goal: { borderWidth: 1, borderColor: colors.border, borderRadius: 16, paddingHorizontal: 12, paddingVertical: 6, backgroundColor: '#fff' },
  goalReached: { backgroundColor: colors.green, borderColor: colors.green },
  goalText: { fontFamily: fonts.body, color: colors.text },
  goalTextReached: { color: '#fff' },
  historyRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 16, paddingVertical: 8, borderBottomWidth: 1, borderColor: colors.border, backgroundColor: '#fff' },
  historyDate: { fontFamily: fonts.body, color: colors.text, fontSize: 15 },
  dots: { flexDirection: 'row', gap: 6 },
  dot: { width: 14, height: 14, borderRadius: 7 },
  rules: { fontFamily: fonts.body, color: colors.muted, fontSize: 12, padding: 16 },
});
