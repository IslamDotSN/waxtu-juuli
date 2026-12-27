import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { colors, fonts } from '@/constants/theme';
import { formatDate, weekdayChips } from '@/i18n';
import { dayKey, fromDayKey } from '@/lib/dates';
import { FastPlan } from '@/lib/fasting';

import Sheet from './Sheet';

type Props = {
  today: Date;
  plan: FastPlan | null;
  onSave: (plan: FastPlan) => void;
  onClear: () => void;
  onClose: () => void;
};

/** Configure un jeûne hors Ramadan : jours de la semaine, ou un nombre de jours. */
export default function FastPlanSheet({ today, plan, onSave, onClear, onClose }: Props) {
  const { t } = useTranslation();
  const weekdaysLabels = weekdayChips();
  const todayKey = dayKey(today);
  const [kind, setKind] = useState<FastPlan['kind']>(plan?.kind ?? 'weekdays');
  const [weekdays, setWeekdays] = useState<number[]>(plan?.kind === 'weekdays' ? plan.weekdays : [1, 4]);
  const [start, setStart] = useState(plan?.start ?? todayKey);
  const [end, setEnd] = useState<string | null>(plan?.kind === 'weekdays' ? plan.end : null);
  const [openEnded, setOpenEnded] = useState(plan?.kind === 'weekdays' ? plan.end === null : true);
  const [days, setDays] = useState(plan?.kind === 'count' ? plan.days : 10);
  const [rhythm, setRhythm] = useState<'consecutive' | 'alternate'>(plan?.kind === 'count' ? plan.rhythm : 'consecutive');
  const [fastWeekdays, setFastWeekdays] = useState<number[]>(
    plan?.kind === 'count' ? [0, 1, 2, 3, 4, 5, 6].filter((day) => !(plan.skipWeekdays ?? []).includes(day)) : [0, 1, 2, 3, 4, 5, 6],
  );
  const [picking, setPicking] = useState<'start' | 'end' | null>(null);

  const valid =
    kind === 'weekdays'
      ? weekdays.length > 0 && (openEnded || (!!end && end >= start))
      : days >= 1 && days <= 366 && fastWeekdays.length > 0;

  const save = () => {
    if (!valid) return;
    if (kind === 'weekdays') onSave({ kind, weekdays, start, end: openEnded ? null : end });
    else {
      onSave({
        kind,
        start,
        days,
        rhythm,
        skipWeekdays: [0, 1, 2, 3, 4, 5, 6].filter((day) => !fastWeekdays.includes(day)),
      });
    }
    onClose();
  };

  return (
    <Sheet
      visible
      title={t('fasting.myFast')}
      subtitle={t('fasting.planSubtitle')}
      onClose={onClose}>
      <ScrollView style={styles.scroll} contentContainerStyle={styles.body}>
        <View style={styles.segment}>
          {(
            [
              ['weekdays', t('fasting.weekdays')],
              ['count', t('fasting.dayCount')],
            ] as const
          ).map(([value, label]) => (
            <Pressable
              key={value}
              accessibilityRole="button"
              accessibilityState={{ selected: kind === value }}
              onPress={() => setKind(value)}
              style={[styles.segmentItem, kind === value && styles.segmentOn]}>
              <Text style={[styles.segmentText, kind === value && styles.segmentTextOn]}>{label}</Text>
            </Pressable>
          ))}
        </View>

        {kind === 'weekdays' ? (
          <View style={styles.block}>
            <Text style={styles.label}>{t('fasting.iFast')}</Text>
            <View style={styles.chips}>
              {weekdaysLabels.map(([value, label]) => {
                const on = weekdays.includes(value);
                return (
                  <Pressable
                    key={value}
                    accessibilityRole="button"
                    accessibilityState={{ selected: on }}
                    onPress={() => setWeekdays(on ? weekdays.filter((day) => day !== value) : [...weekdays, value])}
                    style={[styles.chip, on && styles.chipOn]}>
                    <Text style={[styles.chipText, on && styles.chipTextOn]}>{label}</Text>
                  </Pressable>
                );
              })}
            </View>
            <DateRow label={t('fasting.fromDate')} value={start} onPress={() => setPicking('start')} />
            <View style={styles.chips}>
              <Pressable
                accessibilityRole="button"
                accessibilityState={{ selected: openEnded }}
                onPress={() => setOpenEnded(true)}
                style={[styles.chip, openEnded && styles.chipOn]}>
                <Text style={[styles.chipText, openEnded && styles.chipTextOn]}>{t('fasting.noEnd')}</Text>
              </Pressable>
              <Pressable
                accessibilityRole="button"
                accessibilityState={{ selected: !openEnded }}
                onPress={() => {
                  setOpenEnded(false);
                  if (!end) setEnd(start);
                }}
                style={[styles.chip, !openEnded && styles.chipOn]}>
                <Text style={[styles.chipText, !openEnded && styles.chipTextOn]}>{t('fasting.untilDate')}</Text>
              </Pressable>
            </View>
            {!openEnded ? <DateRow label={t('fasting.until')} value={end ?? start} onPress={() => setPicking('end')} /> : null}
          </View>
        ) : (
          <View style={styles.block}>
            <DateRow label={t('fasting.fromDate')} value={start} onPress={() => setPicking('start')} />
            <Text style={styles.label}>{t('fasting.dayCount')}</Text>
            <View style={styles.stepper}>
              <Pressable accessibilityLabel={t('fasting.fewerDays')} onPress={() => setDays(Math.max(1, days - 1))} style={styles.step}>
                <Text style={styles.stepText}>−</Text>
              </Pressable>
              <Text style={styles.stepValue}>{days}</Text>
              <Pressable accessibilityLabel={t('fasting.moreDays')} onPress={() => setDays(Math.min(366, days + 1))} style={styles.step}>
                <Text style={styles.stepText}>+</Text>
              </Pressable>
            </View>
            <Text style={styles.label}>{t('fasting.rhythm')}</Text>
            <View style={styles.chips}>
              <Pressable
                accessibilityRole="button"
                accessibilityState={{ selected: rhythm === 'consecutive' }}
                onPress={() => setRhythm('consecutive')}
                style={[styles.chip, rhythm === 'consecutive' && styles.chipOn]}>
                <Text style={[styles.chipText, rhythm === 'consecutive' && styles.chipTextOn]}>{t('fasting.consecutive')}</Text>
              </Pressable>
              <Pressable
                accessibilityRole="button"
                accessibilityState={{ selected: rhythm === 'alternate' }}
                onPress={() => setRhythm('alternate')}
                style={[styles.chip, rhythm === 'alternate' && styles.chipOn]}>
                <Text style={[styles.chipText, rhythm === 'alternate' && styles.chipTextOn]}>{t('fasting.alternate')}</Text>
              </Pressable>
            </View>
            <Text style={styles.hint}>{t('fasting.dawud')}</Text>
            <Text style={styles.label}>{t('fasting.fastDays')}</Text>
            <View style={styles.chips}>
              {weekdaysLabels.map(([value, label]) => {
                const on = fastWeekdays.includes(value);
                return (
                  <Pressable
                    key={value}
                    accessibilityRole="button"
                    accessibilityState={{ selected: on }}
                    accessibilityLabel={`${label} ${on ? t('fasting.fastedDay') : t('fasting.notFasted')}`}
                    onPress={() => setFastWeekdays(on ? fastWeekdays.filter((day) => day !== value) : [...fastWeekdays, value])}
                    style={[styles.chip, on && styles.chipOn]}>
                    <Text style={[styles.chipText, on && styles.chipTextOn]}>{label}</Text>
                  </Pressable>
                );
              })}
            </View>
            <Text style={styles.hint}>{t('fasting.skipHint')}</Text>
          </View>
        )}

        {picking ? (
          <DayPicker
            value={picking === 'start' ? start : (end ?? start)}
            onPick={(key) => {
              if (picking === 'start') {
                setStart(key);
                if (end && end < key) setEnd(key);
              } else setEnd(key);
              setPicking(null);
            }}
          />
        ) : null}

        <Pressable accessibilityRole="button" disabled={!valid} onPress={save} style={[styles.primary, !valid && { opacity: 0.4 }]}>
          <Text style={styles.primaryText}>{t('common.save')}</Text>
        </Pressable>
        {plan ? (
          <Pressable
            accessibilityRole="button"
            onPress={() => {
              onClear();
              onClose();
            }}
            style={styles.secondary}>
            <Text style={styles.secondaryText}>{t('fasting.stop')}</Text>
          </Pressable>
        ) : null}
      </ScrollView>
    </Sheet>
  );
}

function DateRow({ label, value, onPress }: { label: string; value: string; onPress: () => void }) {
  return (
    <Pressable accessibilityRole="button" onPress={onPress} style={styles.dateRow}>
      <Text style={styles.label}>{label}</Text>
      <Text style={styles.dateValue}>{formatDate(fromDayKey(value), { day: 'numeric', month: 'long', year: 'numeric' })}</Text>
    </Pressable>
  );
}

function DayPicker({ value, onPick }: { value: string; onPick: (key: string) => void }) {
  const selected = fromDayKey(value);
  const [month, setMonth] = useState(new Date(selected.getFullYear(), selected.getMonth(), 1, 12));
  const daysInMonth = new Date(month.getFullYear(), month.getMonth() + 1, 0).getDate();
  const lead = (month.getDay() + 6) % 7;
  const cells: (Date | null)[] = [
    ...Array.from({ length: lead }, () => null),
    ...Array.from({ length: daysInMonth }, (_, i) => new Date(month.getFullYear(), month.getMonth(), i + 1, 12)),
  ];

  return (
    <View style={styles.picker}>
      <View style={styles.pickerNav}>
        <Pressable onPress={() => setMonth(new Date(month.getFullYear(), month.getMonth() - 1, 1, 12))}>
          <Text style={styles.pickerNavText}>‹</Text>
        </Pressable>
        <Text style={styles.pickerTitle}>{formatDate(month, { month: 'long', year: 'numeric' })}</Text>
        <Pressable onPress={() => setMonth(new Date(month.getFullYear(), month.getMonth() + 1, 1, 12))}>
          <Text style={styles.pickerNavText}>›</Text>
        </Pressable>
      </View>
      <View style={styles.pickerGrid}>
        {cells.map((date, index) => {
          if (!date) return <View key={`e${index}`} style={styles.pickerCell} />;
          const key = dayKey(date);
          const on = key === value;
          return (
            <Pressable key={key} onPress={() => onPick(key)} style={[styles.pickerCell, on && styles.pickerOn]}>
              <Text style={[styles.pickerDay, on && styles.pickerDayOn]}>{date.getDate()}</Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  scroll: { maxHeight: 520 },
  body: { paddingBottom: 8 },
  segment: { flexDirection: 'row', backgroundColor: colors.chip, borderRadius: 12, padding: 3, marginTop: 14 },
  segmentItem: { flex: 1, paddingVertical: 9, borderRadius: 10, alignItems: 'center' },
  segmentOn: { backgroundColor: colors.background },
  segmentText: { fontFamily: fonts.body, fontSize: 14, color: colors.muted },
  segmentTextOn: { color: colors.text },
  block: { marginTop: 14, gap: 10 },
  label: { fontFamily: fonts.body, fontSize: 15, color: colors.muted },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: { borderRadius: 16, paddingHorizontal: 12, paddingVertical: 8, backgroundColor: colors.chip },
  chipOn: { backgroundColor: colors.green },
  chipText: { fontFamily: fonts.body, fontSize: 15, color: colors.text },
  chipTextOn: { color: '#fff' },
  dateRow: { backgroundColor: colors.chip, borderRadius: 12, paddingHorizontal: 12, paddingVertical: 10 },
  dateValue: { fontFamily: fonts.body, fontSize: 17, color: colors.text, marginTop: 2 },
  stepper: { flexDirection: 'row', alignItems: 'center', gap: 16 },
  step: { width: 40, height: 40, borderRadius: 20, backgroundColor: colors.chip, alignItems: 'center', justifyContent: 'center' },
  stepText: { fontFamily: fonts.title, fontSize: 22, color: colors.text },
  stepValue: { fontFamily: fonts.title, fontSize: 28, color: colors.text, minWidth: 48, textAlign: 'center' },
  hint: { fontFamily: fonts.body, fontSize: 14, color: colors.muted },
  picker: { marginTop: 12, borderWidth: 1, borderColor: colors.border, borderRadius: 14, padding: 10 },
  pickerNav: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  pickerNavText: { fontFamily: fonts.title, fontSize: 22, color: colors.text, paddingHorizontal: 8 },
  pickerTitle: { fontFamily: fonts.body, fontSize: 16, color: colors.text, textTransform: 'capitalize' },
  pickerGrid: { flexDirection: 'row', flexWrap: 'wrap', marginTop: 6 },
  pickerCell: { width: `${100 / 7}%`, height: 34, alignItems: 'center', justifyContent: 'center', borderRadius: 17 },
  pickerOn: { backgroundColor: colors.green },
  pickerDay: { fontFamily: fonts.body, fontSize: 15, color: colors.text },
  pickerDayOn: { color: '#fff' },
  primary: { backgroundColor: colors.greenDark, borderRadius: 14, paddingVertical: 15, alignItems: 'center', marginTop: 16 },
  primaryText: { fontFamily: fonts.body, fontSize: 18, color: '#fff' },
  secondary: { alignItems: 'center', paddingVertical: 12 },
  secondaryText: { fontFamily: fonts.body, fontSize: 16, color: colors.muted },
});
