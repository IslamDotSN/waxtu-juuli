import { Pressable, StyleSheet, Text, View } from 'react-native';

import { colors, fonts } from '../constants/theme';
import { dayKey } from '../lib/dates';
import { PrayerWindow } from '../lib/prayers';
import { usePrayer } from '../state/PrayerContext';
import PrayItem from './PrayItem';

type Props = {
  day: Date;
  windows: PrayerWindow[];
  now: Date;
  onPrev?: () => void;
  onNext?: () => void;
};

export default function PraysList({ day, windows, now, onPrev, onNext }: Props) {
  const { log, setStatus } = usePrayer();
  const key = dayKey(day);
  const dayLog = log[key] ?? {};
  const label = day.toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' });

  return (
    <View style={styles.page_container}>
      <View style={styles.dayBar}>
        <Pressable onPress={onPrev} disabled={!onPrev} hitSlop={12} accessibilityLabel="Jour précédent">
          <Text style={[styles.arrow, !onPrev && styles.arrowOff]}>‹</Text>
        </Pressable>
        <Text style={styles.date}>{label.toUpperCase()}</Text>
        <Pressable onPress={onNext} disabled={!onNext} hitSlop={12} accessibilityLabel="Jour suivant">
          <Text style={[styles.arrow, !onNext && styles.arrowOff]}>›</Text>
        </Pressable>
      </View>
      {windows.map((w) => (
        <PrayItem
          key={w.id}
          window={w}
          now={now}
          status={dayLog[w.id]}
          onChange={(s) => setStatus(key, w.id, s)}
        />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  page_container: {
    padding: 10,
    backgroundColor: colors.background,
  },
  date: {
    fontFamily: fonts.title,
    color: colors.muted,
    textAlign: 'center',
    fontSize: 20,
  },
  dayBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 4,
  },
  arrow: {
    fontSize: 32,
    color: colors.text,
    paddingHorizontal: 12,
  },
  arrowOff: {
    color: colors.border,
  },
});
