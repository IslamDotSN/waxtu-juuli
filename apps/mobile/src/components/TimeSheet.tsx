import { Ionicons } from '@expo/vector-icons';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { colors, fonts } from '@/constants/theme';
import { formatTime } from '@/lib/dates';
import { proposedTime, toHHMM } from '@/lib/plannedTimes';
import { PrayerWindow } from '@/lib/prayers';

import Sheet from './Sheet';

const STEP_MS = 5 * 60_000;
const END_MARGIN_MS = 5 * 60_000;

type Props = {
  name: string;
  window: PrayerWindow;
  /** Heure actuellement prévue. */
  initial: Date;
  onSave: (hhmm: string | null) => void;
  onClose: () => void;
};

/** Choisir à quelle heure on prévoit de prier, dans la plage. Ouvert depuis Réglages. */
export default function TimeSheet({ name, window: w, initial, onSave, onClose }: Props) {
  const { t } = useTranslation();
  const [at, setAt] = useState(initial);
  const proposed = proposedTime(w);
  const latest = Math.max(w.start.getTime(), w.end.getTime() - END_MARGIN_MS);
  const clamp = (t: number) => new Date(Math.min(Math.max(t, w.start.getTime()), latest));
  const move = (ms: number) => setAt(clamp(at.getTime() + ms));
  const progress = (at.getTime() - w.start.getTime()) / Math.max(1, w.end.getTime() - w.start.getTime());
  const isProposed = toHHMM(at) === toHHMM(proposed);

  const chips: { label: string; at: Date }[] = [
    { label: t('timeSheet.proposed', { time: formatTime(proposed) }), at: proposed },
    { label: t('timeSheet.atEntry'), at: w.start },
    ...[30, 60, 90]
      .map((min) => ({ label: `+${t('common.minutes', { count: min })}`, at: new Date(w.start.getTime() + min * 60_000) }))
      .filter((c) => c.at.getTime() <= latest),
  ];

  return (
    <Sheet
      visible
      title={t('timeSheet.title', { name })}
      subtitle={t('mark.range', { range: `${formatTime(w.start)} – ${formatTime(w.end)}` })}
      onClose={onClose}>
      <View style={styles.picker}>
        <Pressable accessibilityLabel={t('timeSheet.earlier')} onPress={() => move(-STEP_MS)} style={styles.step}>
          <Ionicons name="remove" size={28} color={colors.greenDark} />
        </Pressable>
        <Text style={styles.time} accessibilityLiveRegion="polite">
          {formatTime(at)}
        </Text>
        <Pressable accessibilityLabel={t('timeSheet.later')} onPress={() => move(STEP_MS)} style={styles.step}>
          <Ionicons name="add" size={28} color={colors.greenDark} />
        </Pressable>
      </View>

      <View style={styles.track}>
        <View style={[styles.trackFill, { width: `${Math.round(progress * 100)}%` }]} />
        <View style={[styles.marker, { left: `${Math.round(progress * 100)}%` }]} />
      </View>
      <View style={styles.trackLabels}>
        <Text style={styles.trackLabel}>{formatTime(w.start)}</Text>
        <Text style={styles.trackLabel}>{formatTime(w.end)}</Text>
      </View>

      <View style={styles.chips}>
        {chips.map((c) => {
          const selected = toHHMM(c.at) === toHHMM(at);
          return (
            <Pressable
              key={c.label}
              onPress={() => setAt(clamp(c.at.getTime()))}
              style={[styles.chip, selected && styles.chipSelected]}>
              <Text style={[styles.chipText, selected && styles.chipTextSelected]}>{c.label}</Text>
            </Pressable>
          );
        })}
      </View>

      <Text style={styles.note}>{t('timeSheet.note')}</Text>

      <Pressable
        accessibilityRole="button"
        style={styles.save}
        onPress={() => onSave(isProposed ? null : toHHMM(at))}>
        <Text style={styles.saveText}>{t('common.save')}</Text>
      </Pressable>
    </Sheet>
  );
}

const styles = StyleSheet.create({
  picker: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 24, marginTop: 20 },
  step: {
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: colors.greenSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  time: { fontFamily: fonts.title, fontSize: 48, color: colors.text, minWidth: 140, textAlign: 'center' },
  track: { height: 8, borderRadius: 4, backgroundColor: colors.chip, marginTop: 20, justifyContent: 'center' },
  trackFill: { position: 'absolute', left: 0, top: 0, bottom: 0, borderRadius: 4, backgroundColor: colors.green },
  marker: {
    position: 'absolute',
    width: 18,
    height: 18,
    marginLeft: -9,
    borderRadius: 9,
    backgroundColor: colors.background,
    borderWidth: 3,
    borderColor: colors.green,
  },
  trackLabels: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 6 },
  trackLabel: { fontFamily: fonts.body, fontSize: 14, color: colors.muted },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 16 },
  chip: { borderRadius: 16, paddingHorizontal: 12, paddingVertical: 7, backgroundColor: colors.chip },
  chipSelected: { backgroundColor: colors.green },
  chipText: { fontFamily: fonts.body, fontSize: 15, color: colors.text },
  chipTextSelected: { color: '#fff' },
  note: { fontFamily: fonts.body, fontSize: 14, color: colors.muted, marginTop: 16 },
  save: { backgroundColor: colors.greenDark, borderRadius: 14, paddingVertical: 15, alignItems: 'center', marginTop: 16 },
  saveText: { fontFamily: fonts.body, fontSize: 18, color: '#fff' },
});
