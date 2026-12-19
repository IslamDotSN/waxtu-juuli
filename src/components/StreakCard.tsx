import { StyleSheet, Text, View } from 'react-native';

import { colors, fonts } from '../constants/theme';
import { goalProgress } from '../lib/streaks';

type Props = {
  title: string;
  subtitle: string;
  days: number;
  color: string;
};

export default function StreakCard({ title, subtitle, days, color }: Props) {
  const goal = goalProgress(days);
  return (
    <View style={styles.card}>
      <Text style={styles.title}>{title}</Text>
      <Text style={[styles.days, { color }]}>
        {days} <Text style={styles.unit}>{days > 1 ? 'jours' : 'jour'}</Text>
      </Text>
      <View style={styles.track}>
        <View style={[styles.fill, { width: `${goal.ratio * 100}%`, backgroundColor: color }]} />
      </View>
      <Text style={styles.goal}>Objectif : {goal.target} jours</Text>
      <Text style={styles.subtitle}>{subtitle}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    flex: 1,
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 12,
    borderWidth: 1,
    borderColor: colors.border,
  },
  title: {
    fontFamily: fonts.body,
    color: colors.muted,
    fontSize: 13,
  },
  days: {
    fontFamily: fonts.title,
    fontSize: 34,
  },
  unit: {
    fontFamily: fonts.body,
    fontSize: 14,
    color: colors.muted,
  },
  track: {
    height: 6,
    borderRadius: 3,
    backgroundColor: colors.border,
    overflow: 'hidden',
    marginVertical: 6,
  },
  fill: {
    height: 6,
    borderRadius: 3,
  },
  goal: {
    fontFamily: fonts.body,
    fontSize: 12,
    color: colors.text,
  },
  subtitle: {
    fontFamily: fonts.body,
    fontSize: 11,
    color: colors.muted,
    marginTop: 4,
  },
});
