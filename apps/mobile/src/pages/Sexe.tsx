import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { colors, fonts } from '@/constants/theme';
import { track } from '@/lib/analytics';
import { Gender } from '@/lib/habits';
import { usePrayer } from '@/state/PrayerContext';

const CHOICES: { gender: Gender; label: string }[] = [
  { gender: 'm', label: 'Un homme' },
  { gender: 'f', label: 'Une femme' },
];

/** Demande le sexe : sert à la mosquée, et à proposer la dispense seulement aux femmes. */
export default function Sexe({ onDone }: { onDone?: () => void }) {
  const insets = useSafeAreaInsets();
  const { updateSettings } = usePrayer();

  const choose = (gender: Gender) => {
    track('Gender Preference Set', { answered: true, context: onDone ? 'onboarding' : 'required' });
    updateSettings({ gender });
    onDone?.();
  };

  return (
    <View style={[styles.page, { paddingTop: insets.top + 40, paddingBottom: insets.bottom + 24 }]}>
      <Text style={styles.hello}>Pour adapter l’app</Text>
      <Text style={styles.title}>Tu es</Text>
      <Text style={styles.lead}>
        Cette information reste sur ton compte. Elle sert à la partie mosquée, et à proposer la dispense de prière
        seulement si tu es une femme.
      </Text>
      <View style={styles.choices}>
        {CHOICES.map((c) => (
          <Pressable key={c.gender} accessibilityRole="button" onPress={() => choose(c.gender)} style={styles.choice}>
            <Text style={styles.choiceText}>{c.label}</Text>
          </Pressable>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: colors.background, paddingHorizontal: 24 },
  hello: { fontFamily: fonts.body, fontSize: 17, color: colors.greenDark },
  title: { fontFamily: fonts.title, fontSize: 32, color: colors.text, marginTop: 4 },
  lead: { fontFamily: fonts.body, fontSize: 17, color: colors.muted, marginTop: 16, lineHeight: 24 },
  choices: { gap: 12, marginTop: 32 },
  choice: {
    borderWidth: 1.5,
    borderColor: colors.border,
    borderRadius: 14,
    paddingVertical: 16,
    alignItems: 'center',
    backgroundColor: colors.page,
  },
  choiceText: { fontFamily: fonts.body, fontSize: 19, color: colors.text },
});
