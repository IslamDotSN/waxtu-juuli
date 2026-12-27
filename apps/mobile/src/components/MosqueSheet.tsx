import { useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { colors, fonts } from '@/constants/theme';
import { track } from '@/lib/analytics';
import { MOSQUE_GOALS, MosqueSettings } from '@/lib/habits';
import { PRAYER_IDS, PrayerId, prayerName } from '@/lib/prayers';
import { usePrayer } from '@/state/PrayerContext';

import Sheet from './Sheet';

const TRAVEL_CHOICES = [2, 5, 10, 15, 20];

/** Activer et régler la prière à la mosquée : la mosquée, le trajet, l'objectif et les alertes de départ. */
export default function MosqueSheet({ onClose }: { onClose: () => void }) {
  const { t } = useTranslation();
  const { settings, updateSettings } = usePrayer();
  const female = settings.gender === 'f';
  const current = settings.mosque;
  const [draft, setDraft] = useState<MosqueSettings>(
    // Première activation pour une femme : pas d'alerte de départ par défaut.
    current.enabled || !female ? current : { ...current, alertPrayers: [] },
  );
  const set = (patch: Partial<MosqueSettings>) => setDraft({ ...draft, ...patch });
  const toggleAlert = (id: PrayerId) =>
    set({
      alertPrayers: draft.alertPrayers.includes(id)
        ? draft.alertPrayers.filter((p) => p !== id)
        : [...draft.alertPrayers, id],
    });

  const save = () => {
    track(current.enabled ? 'Mosque Settings Saved' : 'Mosque Tracking Enabled', { weekly_goal: draft.weeklyGoal });
    updateSettings({ mosque: { ...draft, enabled: true } });
    onClose();
  };

  return (
    <Sheet
      visible
      title={female ? t('mosque.sheetTitleF') : t('mosque.sheetTitleM')}
      subtitle={t('mosque.sheetSub')}
      onClose={onClose}>
      <View style={styles.block}>
        <Text style={styles.label}>{t('mosque.yourMosque')}</Text>
        <TextInput
          value={draft.name}
          onChangeText={(name) => set({ name })}
          placeholder={t('mosque.placeholder')}
          placeholderTextColor={colors.muted}
          accessibilityLabel={t('mosque.nameA11y')}
          style={styles.input}
        />
      </View>

      <View style={styles.block}>
        <Text style={styles.label}>{t('mosque.travelTime')}</Text>
        <View style={styles.row}>
          {TRAVEL_CHOICES.map((v) => (
            <Chip
              key={v}
              label={v === 20 ? '20+ min' : t('common.minutes', { count: v })}
              on={draft.travelMinutes === v}
              onPress={() => set({ travelMinutes: v })}
            />
          ))}
        </View>
      </View>

      <View style={styles.block}>
        <Text style={styles.label}>{t('mosque.weeklyGoal')}</Text>
        <View style={styles.row}>
          {MOSQUE_GOALS.slice(0, 4).map((g) => (
            <Chip key={g} label={`${g}`} on={draft.weeklyGoal === g} onPress={() => set({ weeklyGoal: g })} />
          ))}
        </View>
        <Text style={styles.hint}>
          {female ? t('mosque.hintF') : t('mosque.hintM')}
        </Text>
      </View>

      <View style={styles.block}>
        <Text style={styles.label}>{t('mosque.alertFor')}</Text>
        <View style={styles.row}>
          {PRAYER_IDS.map((id) => (
            <Chip
              key={id}
              label={prayerName(id, settings.names)}
              on={draft.alertPrayers.includes(id)}
              onPress={() => toggleAlert(id)}
            />
          ))}
        </View>
        <Text style={styles.hint}>{t('mosque.alertHint')}</Text>
      </View>

      <Pressable accessibilityRole="button" onPress={save} style={styles.primary}>
        <Text style={styles.primaryText}>{current.enabled ? t('common.save') : t('common.start')}</Text>
      </Pressable>
      {current.enabled ? (
        <Pressable
          accessibilityRole="button"
          onPress={() => {
            track('Mosque Tracking Disabled');
            updateSettings({ mosque: { ...current, enabled: false } });
            onClose();
          }}
          style={styles.secondary}>
          <Text style={styles.secondaryText}>{t('common.disable')}</Text>
        </Pressable>
      ) : null}
    </Sheet>
  );
}

function Chip({ label, on, onPress }: { label: string; on: boolean; onPress: () => void }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected: on }}
      onPress={onPress}
      style={[styles.chip, on && styles.chipOn]}>
      <Text style={[styles.chipText, on && { color: '#fff' }]}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  block: { marginTop: 14, gap: 8 },
  label: { fontFamily: fonts.body, fontSize: 16, color: colors.text },
  hint: { fontFamily: fonts.body, fontSize: 14, color: colors.muted },
  input: {
    height: 48,
    borderWidth: 1.5,
    borderColor: colors.border,
    borderRadius: 14,
    paddingHorizontal: 14,
    fontFamily: fonts.body,
    fontSize: 17,
    color: colors.text,
  },
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: {
    minHeight: 40,
    minWidth: 52,
    paddingHorizontal: 14,
    borderRadius: 20,
    borderWidth: 1.5,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  chipOn: { backgroundColor: colors.night, borderColor: colors.night },
  chipText: { fontFamily: fonts.body, fontSize: 15, color: colors.text },
  primary: { backgroundColor: colors.greenDark, borderRadius: 14, paddingVertical: 15, alignItems: 'center', marginTop: 18 },
  primaryText: { fontFamily: fonts.body, fontSize: 18, color: '#fff' },
  secondary: { alignItems: 'center', paddingVertical: 12 },
  secondaryText: { fontFamily: fonts.body, fontSize: 16, color: colors.muted },
});
