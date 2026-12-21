import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { colors, fonts } from '@/constants/theme';
import { dayKey, fromDayKey } from '@/lib/dates';
import { FastPlan } from '@/lib/fasting';

import Sheet from './Sheet';

const WEEKDAYS: [number, string][] = [
  [1, 'Lun'],
  [2, 'Mar'],
  [3, 'Mer'],
  [4, 'Jeu'],
  [5, 'Ven'],
  [6, 'Sam'],
  [0, 'Dim'],
];

type Props = {
  today: Date;
  plan: FastPlan | null;
  onSave: (plan: FastPlan) => void;
  onClear: () => void;
  onClose: () => void;
};

/** Configure un jeûne hors Ramadan : jours de la semaine, ou un nombre de jours. */
export default function FastPlanSheet({ today, plan, onSave, onClear, onClose }: Props) {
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
      title="Mon jeûne"
      subtitle="Hors Ramadan : des jours fixes, ou un nombre de jours à partir d’une date."
      onClose={onClose}>
      <ScrollView style={styles.scroll} contentContainerStyle={styles.body}>
        <View style={styles.segment}>
          {(
            [
              ['weekdays', 'Jours de la semaine'],
              ['count', 'Nombre de jours'],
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
            <Text style={styles.label}>Je jeûne</Text>
            <View style={styles.chips}>
              {WEEKDAYS.map(([value, label]) => {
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
            <DateRow label="À partir du" value={start} onPress={() => setPicking('start')} />
            <View style={styles.chips}>
              <Pressable
                accessibilityRole="button"
                accessibilityState={{ selected: openEnded }}
                onPress={() => setOpenEnded(true)}
                style={[styles.chip, openEnded && styles.chipOn]}>
                <Text style={[styles.chipText, openEnded && styles.chipTextOn]}>Sans date de fin</Text>
              </Pressable>
              <Pressable
                accessibilityRole="button"
                accessibilityState={{ selected: !openEnded }}
                onPress={() => {
                  setOpenEnded(false);
                  if (!end) setEnd(start);
                }}
                style={[styles.chip, !openEnded && styles.chipOn]}>
                <Text style={[styles.chipText, !openEnded && styles.chipTextOn]}>Jusqu’à une date</Text>
              </Pressable>
            </View>
            {!openEnded ? <DateRow label="Jusqu’au" value={end ?? start} onPress={() => setPicking('end')} /> : null}
          </View>
        ) : (
          <View style={styles.block}>
            <DateRow label="À partir du" value={start} onPress={() => setPicking('start')} />
            <Text style={styles.label}>Nombre de jours</Text>
            <View style={styles.stepper}>
              <Pressable accessibilityLabel="Moins de jours" onPress={() => setDays(Math.max(1, days - 1))} style={styles.step}>
                <Text style={styles.stepText}>−</Text>
              </Pressable>
              <Text style={styles.stepValue}>{days}</Text>
              <Pressable accessibilityLabel="Plus de jours" onPress={() => setDays(Math.min(366, days + 1))} style={styles.step}>
                <Text style={styles.stepText}>+</Text>
              </Pressable>
            </View>
            <Text style={styles.label}>Rythme</Text>
            <View style={styles.chips}>
              <Pressable
                accessibilityRole="button"
                accessibilityState={{ selected: rhythm === 'consecutive' }}
                onPress={() => setRhythm('consecutive')}
                style={[styles.chip, rhythm === 'consecutive' && styles.chipOn]}>
                <Text style={[styles.chipText, rhythm === 'consecutive' && styles.chipTextOn]}>Jours d’affilée</Text>
              </Pressable>
              <Pressable
                accessibilityRole="button"
                accessibilityState={{ selected: rhythm === 'alternate' }}
                onPress={() => setRhythm('alternate')}
                style={[styles.chip, rhythm === 'alternate' && styles.chipOn]}>
                <Text style={[styles.chipText, rhythm === 'alternate' && styles.chipTextOn]}>Un jour sur deux</Text>
              </Pressable>
            </View>
            <Text style={styles.hint}>Un jour sur deux, c’est le jeûne du prophète Daoud : un jour jeûné, un jour sans jeûne.</Text>
            <Text style={styles.label}>Jours où je jeûne</Text>
            <View style={styles.chips}>
              {WEEKDAYS.map(([value, label]) => {
                const on = fastWeekdays.includes(value);
                return (
                  <Pressable
                    key={value}
                    accessibilityRole="button"
                    accessibilityState={{ selected: on }}
                    accessibilityLabel={`${label} ${on ? 'jeûné' : 'sans jeûne'}`}
                    onPress={() => setFastWeekdays(on ? fastWeekdays.filter((day) => day !== value) : [...fastWeekdays, value])}
                    style={[styles.chip, on && styles.chipOn]}>
                    <Text style={[styles.chipText, on && styles.chipTextOn]}>{label}</Text>
                  </Pressable>
                );
              })}
            </View>
            <Text style={styles.hint}>Touche un jour pour l’enlever si tu ne jeûnes pas ce jour-là. Le nombre de jours se prolonge jusqu’à atteindre le total.</Text>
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
          <Text style={styles.primaryText}>Enregistrer</Text>
        </Pressable>
        {plan ? (
          <Pressable
            accessibilityRole="button"
            onPress={() => {
              onClear();
              onClose();
            }}
            style={styles.secondary}>
            <Text style={styles.secondaryText}>Arrêter ce jeûne</Text>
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
      <Text style={styles.dateValue}>{fromDayKey(value).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' })}</Text>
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
        <Text style={styles.pickerTitle}>{month.toLocaleDateString('fr-FR', { month: 'long', year: 'numeric' })}</Text>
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
