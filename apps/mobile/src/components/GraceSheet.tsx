import { Ionicons } from '@expo/vector-icons';
import { useEffect } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { colors, fonts } from '@/constants/theme';
import { track } from '@/lib/analytics';
import { addDays, dayKey } from '@/lib/dates';
import { listNames } from '@/lib/evening';
import { weekKeys } from '@/lib/habits';
import { NameMode, PrayerId, prayerName } from '@/lib/prayers';
import { completeDayResult, GraceNotice } from '@/lib/streaks';
import { usePrayer } from '@/state/PrayerContext';

import Sheet from './Sheet';

type Props = {
  notice: GraceNotice;
  today: Date;
  onClose: () => void;
  /** La seule prière manquée d'hier est rattrapée. */
  onCaughtUp: (prayer: PrayerId) => void;
  /** Ouvre la journée d'hier pour la compléter. */
  onComplete: () => void;
};

const WEEKDAYS = ['L', 'M', 'M', 'J', 'V', 'S', 'D'];

/** Ce qui a manqué hier, sans reproche. */
function what({ missed, unanswered }: GraceNotice, names: NameMode): string {
  if (missed.length + unanswered.length > 2) return 'Hier, la journée est restée incomplète.';
  if (!unanswered.length) return `Hier, ${listNames(missed, names)} ${missed.length > 1 ? 'ont' : 'a'} manqué.`;
  if (!missed.length) {
    return `Hier, ${listNames(unanswered, names)} ${unanswered.length > 1 ? 'ne sont pas indiquées' : 'n’est pas indiquée'}.`;
  }
  return 'Hier, la journée est restée incomplète.';
}

/** Le lendemain d'un oubli : la série continue, mais la prière reste à rattraper. Montrée une seule fois. */
export default function GraceSheet({ notice, today, onClose, onCaughtUp, onComplete }: Props) {
  const { log, settings } = usePrayer();
  const only = notice.missed.length === 1 && !notice.unanswered.length ? notice.missed[0] : null;
  const todayKey = dayKey(today);
  useEffect(() => {
    track('Grace Day Shown', { streak: notice.streak });
  }, [notice.streak]);

  return (
    <Sheet
      visible
      title="Ta série continue"
      subtitle={`${what(notice, settings.names)} Ton jour de grâce de la semaine a gardé ${
        notice.streak > 1 ? `tes ${notice.streak} jours` : 'ton premier jour'
      }.`}
      onClose={onClose}>
      <View style={styles.week}>
        {weekKeys(addDays(today, -1)).map((k, i) => {
          const covered = k === notice.day;
          const ok = !covered && completeDayResult(log[k], k < todayKey) === 'ok';
          return (
            <View key={k} style={styles.weekCol}>
              <Text style={styles.weekday}>{WEEKDAYS[i]}</Text>
              <View style={[styles.dot, ok && styles.dotOk, covered && styles.dotGrace, k === todayKey && !ok && styles.dotToday]}>
                {ok ? <Ionicons name="checkmark" size={18} color="#fff" /> : null}
                {covered ? <Ionicons name="moon" size={16} color={colors.gold} /> : null}
              </View>
            </View>
          );
        })}
      </View>

      <View style={styles.quote}>
        <Text style={styles.quoteText}>
          La grâce protège ta série, elle ne remplace pas la prière. Une prière oubliée se rattrape dès qu’on s’en
          souvient.
        </Text>
        <Text style={styles.quoteSource}>D’après Al-Bukhari (597) et Muslim (684)</Text>
      </View>

      <Pressable accessibilityRole="button" onPress={() => (only ? onCaughtUp(only) : onComplete())} style={styles.primary}>
        <Text style={styles.primaryText}>
          {only ? `J’ai rattrapé ${prayerName(only, settings.names)}` : 'Compléter la journée d’hier'}
        </Text>
      </Pressable>
      <Pressable accessibilityRole="button" onPress={onClose} style={styles.secondary}>
        <Text style={styles.secondaryText}>Plus tard</Text>
      </Pressable>
    </Sheet>
  );
}

const styles = StyleSheet.create({
  week: { flexDirection: 'row', backgroundColor: colors.page, borderRadius: 16, paddingVertical: 14, paddingHorizontal: 6, marginTop: 16 },
  weekCol: { flex: 1, alignItems: 'center', gap: 6 },
  weekday: { fontFamily: fonts.body, fontSize: 14, color: colors.muted },
  dot: { width: 34, height: 34, borderRadius: 17, backgroundColor: colors.border, alignItems: 'center', justifyContent: 'center' },
  dotOk: { backgroundColor: colors.green },
  dotGrace: { backgroundColor: colors.night },
  dotToday: { backgroundColor: 'transparent', borderWidth: 1.5, borderColor: colors.greenDark },
  quote: { backgroundColor: colors.night, borderRadius: 16, padding: 16, marginTop: 14, gap: 8 },
  quoteText: { fontFamily: fonts.body, fontSize: 17, lineHeight: 25, color: '#fff' },
  quoteSource: { fontFamily: fonts.body, fontSize: 14, color: colors.nightMuted },
  primary: { backgroundColor: colors.greenDark, borderRadius: 14, paddingVertical: 15, alignItems: 'center', marginTop: 18 },
  primaryText: { fontFamily: fonts.body, fontSize: 18, color: '#fff' },
  secondary: { alignItems: 'center', paddingVertical: 12 },
  secondaryText: { fontFamily: fonts.body, fontSize: 17, color: colors.muted },
});
