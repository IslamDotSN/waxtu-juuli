import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { colors, fonts } from '@/constants/theme';
import { track } from '@/lib/analytics';
import { challenges } from '@/lib/content';
import { dayKey } from '@/lib/dates';
import { usePrayer } from '@/state/PrayerContext';

import Sheet from './Sheet';

/** Choisir une seule pratique à essayer pendant 7 jours, à partir d'aujourd'hui. */
export default function ChallengeSheet({ today, onClose }: { today: Date; onClose: () => void }) {
  const { t } = useTranslation();
  const { settings, updateSettings } = usePrayer();
  const [picked, setPicked] = useState(settings.challenge?.id ?? null);

  const start = () => {
    if (!picked) return;
    const same = settings.challenge?.id === picked;
    if (!same) track('Challenge Started', { challenge: picked });
    updateSettings({ challenge: { id: picked, start: same ? settings.challenge!.start : dayKey(today) } });
    onClose();
  };

  return (
    <Sheet
      visible
      title={t('challenge.title')}
      subtitle={t('challenge.subtitle')}
      onClose={onClose}>
      <View style={styles.list}>
        {challenges().map((c) => {
          const on = picked === c.id;
          return (
            <Pressable
              key={c.id}
              accessibilityRole="radio"
              accessibilityState={{ checked: on }}
              onPress={() => setPicked(c.id)}
              style={[styles.item, on && styles.itemOn]}>
              <View style={{ flex: 1 }}>
                <Text style={styles.title}>{c.title}</Text>
                <Text style={styles.detail}>{c.detail}</Text>
              </View>
              <View style={[styles.radio, on && styles.radioOn]} />
            </Pressable>
          );
        })}
      </View>
      <Pressable
        accessibilityRole="button"
        disabled={!picked}
        onPress={start}
        style={[styles.primary, !picked && { opacity: 0.4 }]}>
        <Text style={styles.primaryText}>{settings.challenge ? t('common.save') : t('challenge.startToday')}</Text>
      </Pressable>
      {settings.challenge ? (
        <Pressable
          accessibilityRole="button"
          onPress={() => {
            track('Challenge Stopped');
            updateSettings({ challenge: null });
            onClose();
          }}
          style={styles.secondary}>
          <Text style={styles.secondaryText}>{t('challenge.stop')}</Text>
        </Pressable>
      ) : null}
    </Sheet>
  );
}

const styles = StyleSheet.create({
  list: { gap: 8, marginTop: 14 },
  item: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    borderWidth: 1.5,
    borderColor: colors.border,
    borderRadius: 14,
    paddingHorizontal: 14,
    paddingVertical: 11,
  },
  itemOn: { borderColor: colors.greenDark, backgroundColor: colors.greenSoft },
  title: { fontFamily: fonts.body, fontSize: 17, color: colors.text },
  detail: { fontFamily: fonts.body, fontSize: 14, color: colors.muted, marginTop: 2 },
  radio: { width: 22, height: 22, borderRadius: 11, borderWidth: 2, borderColor: colors.border },
  radioOn: { borderWidth: 7, borderColor: colors.greenDark },
  primary: { backgroundColor: colors.greenDark, borderRadius: 14, paddingVertical: 15, alignItems: 'center', marginTop: 16 },
  primaryText: { fontFamily: fonts.body, fontSize: 18, color: '#fff' },
  secondary: { alignItems: 'center', paddingVertical: 12 },
  secondaryText: { fontFamily: fonts.body, fontSize: 16, color: colors.muted },
});
