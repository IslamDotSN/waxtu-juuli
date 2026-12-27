import { Ionicons } from '@expo/vector-icons';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { colors, fonts } from '@/constants/theme';
import { formatDate, weekdayLetters } from '@/i18n';
import { dayKey } from '@/lib/dates';
import { FastLog } from '@/lib/fasting';

type Props = {
  month: Date;
  todayKey: string;
  log: FastLog;
  planned?: (date: Date) => boolean;
  plannedLabel?: string;
  canMark: (date: Date) => boolean;
  onMonth: (offset: number) => void;
  onToggle: (date: Date) => void;
};

/** Calendrier mensuel : un jour passé ou aujourd'hui se coche s'il a été jeûné. */
export default function FastCalendar({
  month,
  todayKey,
  log,
  planned,
  plannedLabel,
  canMark,
  onMonth,
  onToggle,
}: Props) {
  const { t } = useTranslation();
  const weekdays = weekdayLetters();
  const plannedText = plannedLabel ?? t('fasting.planned');
  const daysInMonth = new Date(month.getFullYear(), month.getMonth() + 1, 0).getDate();
  const lead = (month.getDay() + 6) % 7;
  const cells: (Date | null)[] = [
    ...Array.from({ length: lead }, () => null),
    ...Array.from({ length: daysInMonth }, (_, i) => new Date(month.getFullYear(), month.getMonth(), i + 1, 12)),
  ];

  return (
    <View style={styles.card}>
      <View style={styles.monthNav}>
        <Pressable accessibilityLabel={t('calendar.prevMonth')} onPress={() => onMonth(-1)} style={styles.navBtn}>
          <Ionicons name="chevron-back" size={20} color={colors.text} />
        </Pressable>
        <Text style={styles.monthTitle}>{formatDate(month, { month: 'long', year: 'numeric' })}</Text>
        <Pressable accessibilityLabel={t('calendar.nextMonth')} onPress={() => onMonth(1)} style={styles.navBtn}>
          <Ionicons name="chevron-forward" size={20} color={colors.text} />
        </Pressable>
      </View>
      <View style={styles.grid}>
        {weekdays.map((label, index) => (
          <Text key={`w${index}`} style={[styles.cellBox, styles.weekday]}>
            {label}
          </Text>
        ))}
        {cells.map((date, index) => {
          if (!date) return <View key={`e${index}`} style={styles.cellBox} />;
          const key = dayKey(date);
          const done = !!log[key];
          const future = key > todayKey;
          const plannedDay = planned?.(date) ?? false;
          const markable = canMark(date);
          return (
            <View key={key} style={styles.cellBox}>
              <Pressable
                accessibilityRole="button"
                accessibilityState={{ selected: done, disabled: !markable }}
                accessibilityLabel={`${date.getDate()} ${done ? t('fasting.fastedDay') : plannedDay ? t('fasting.plannedDay') : t('fasting.notFasted')}`}
                disabled={!markable}
                onPress={() => onToggle(date)}
                style={[
                  styles.cell,
                  done && styles.done,
                  !done && plannedDay && styles.planned,
                  key === todayKey && !done && styles.today,
                  future && !plannedDay && styles.future,
                ]}>
                <Text style={[styles.cellText, done && styles.doneText]}>{date.getDate()}</Text>
              </Pressable>
            </View>
          );
        })}
      </View>
      <View style={styles.legend}>
        <Legend swatch={styles.done} label={t('fasting.fasted')} />
        {planned ? <Legend swatch={styles.planned} label={plannedText} /> : null}
        <Legend swatch={styles.today} label={t('common.today')} />
      </View>
    </View>
  );
}

function Legend({ swatch, label }: { swatch: object; label: string }) {
  return (
    <View style={styles.legendItem}>
      <View style={[styles.legendDot, swatch]} />
      <Text style={styles.legendText}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  card: { backgroundColor: colors.background, borderRadius: 18, padding: 16, marginHorizontal: 16, marginTop: 12 },
  monthNav: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  navBtn: { padding: 6 },
  monthTitle: { fontFamily: fonts.title, fontSize: 18, color: colors.text, textTransform: 'capitalize' },
  grid: { flexDirection: 'row', flexWrap: 'wrap', marginTop: 8 },
  cellBox: { width: `${100 / 7}%`, alignItems: 'center', paddingVertical: 3 },
  weekday: { fontFamily: fonts.body, fontSize: 14, color: colors.muted, textAlign: 'center' },
  cell: { width: 34, height: 34, borderRadius: 17, alignItems: 'center', justifyContent: 'center' },
  cellText: { fontFamily: fonts.body, fontSize: 15, color: colors.text },
  done: { backgroundColor: colors.green },
  doneText: { color: '#fff' },
  planned: { borderWidth: 1.5, borderColor: colors.greenDark },
  today: { borderWidth: 1.5, borderColor: colors.greenDark, borderStyle: 'dashed' },
  future: { opacity: 0.35 },
  legend: { flexDirection: 'row', flexWrap: 'wrap', gap: 14, marginTop: 12 },
  legendItem: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  legendDot: { width: 14, height: 14, borderRadius: 7 },
  legendText: { fontFamily: fonts.body, fontSize: 14, color: colors.muted },
});
