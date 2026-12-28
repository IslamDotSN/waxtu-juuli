import { Ionicons } from '@expo/vector-icons';
import { ReactNode } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { colors, fonts } from '@/constants/theme';

export function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <View>
      <Text accessibilityRole="header" style={ui.h2}>
        {title}
      </Text>
      <View style={ui.card}>{children}</View>
    </View>
  );
}

type ButtonProps = { label: string; onPress: () => void; disabled?: boolean };

export function Primary({ label, onPress, disabled }: ButtonProps) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled: !!disabled }}
      disabled={disabled}
      onPress={onPress}
      style={[ui.primary, disabled && { opacity: 0.4 }]}>
      <Text style={ui.primaryText}>{label}</Text>
    </Pressable>
  );
}

export function Secondary({ label, onPress }: ButtonProps) {
  return (
    <Pressable accessibilityRole="button" onPress={onPress} style={ui.secondary}>
      <Text style={ui.secondaryText}>{label}</Text>
    </Pressable>
  );
}

export function Back({ label, onPress }: ButtonProps) {
  return (
    <Pressable accessibilityRole="button" onPress={onPress} hitSlop={8} style={ui.back}>
      <Ionicons name="chevron-back" size={24} color={colors.text} />
      <Text style={ui.backText}>{label}</Text>
    </Pressable>
  );
}

type ChipsProps<T> = {
  options: { value: T; label: string }[];
  selected: (value: T) => boolean;
  onPress: (value: T) => void;
  /** Plusieurs réponses possibles. */
  multiple?: boolean;
};

export function Chips<T>({ options, selected, onPress, multiple }: ChipsProps<T>) {
  return (
    <View style={ui.chips} accessibilityRole={multiple ? undefined : 'radiogroup'}>
      {options.map(({ value, label }) => {
        const on = selected(value);
        return (
          <Pressable
            key={label}
            accessibilityRole={multiple ? 'checkbox' : 'radio'}
            accessibilityState={{ checked: on }}
            onPress={() => onPress(value)}
            style={[ui.chip, on && ui.chipOn]}>
            <Text style={[ui.chipText, on && { color: '#fff' }]}>{label}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

export const ui = StyleSheet.create({
  h1: { fontFamily: fonts.title, fontSize: 28, color: colors.text, paddingHorizontal: 20 },
  h2: { fontFamily: fonts.body, fontSize: 14, color: colors.muted, textTransform: 'uppercase', marginTop: 20, marginBottom: 6, paddingHorizontal: 20 },
  explain: { fontFamily: fonts.body, fontSize: 15, color: colors.muted, paddingHorizontal: 20, marginTop: 8 },
  card: { backgroundColor: colors.background, borderRadius: 16, marginHorizontal: 16, overflow: 'hidden' },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 16, paddingVertical: 13, minHeight: 52 },
  block: { paddingHorizontal: 16, paddingVertical: 13 },
  border: { borderTopWidth: 1, borderColor: colors.border },
  title: { fontFamily: fonts.body, fontSize: 17, color: colors.text },
  sub: { fontFamily: fonts.body, fontSize: 15, color: colors.muted, marginTop: 3 },
  link: { fontFamily: fonts.body, fontSize: 16, color: colors.greenDark },
  back: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 12, minHeight: 44, alignSelf: 'flex-start' },
  backText: { fontFamily: fonts.body, fontSize: 16, color: colors.text },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 10 },
  chip: { borderRadius: 22, paddingHorizontal: 16, minHeight: 44, justifyContent: 'center', backgroundColor: colors.chip },
  chipOn: { backgroundColor: colors.greenDark },
  chipText: { fontFamily: fonts.body, fontSize: 15, color: colors.text },
  primary: { backgroundColor: colors.greenDark, borderRadius: 14, paddingVertical: 15, paddingHorizontal: 16, alignItems: 'center' },
  primaryText: { fontFamily: fonts.body, fontSize: 17, color: '#fff', textAlign: 'center' },
  secondary: { paddingVertical: 14, paddingHorizontal: 16, alignItems: 'center' },
  secondaryText: { fontFamily: fonts.body, fontSize: 17, color: colors.greenDark, textAlign: 'center' },
});
