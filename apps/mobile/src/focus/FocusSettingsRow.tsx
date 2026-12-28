import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { Pressable, Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { colors } from '@/constants/theme';

import { useFocus } from './FocusContext';
import { ui } from './ui';

export default function FocusSettingsRow() {
  const { t } = useTranslation();
  const router = useRouter();
  const { available, settings, missing } = useFocus();
  if (!available) return null;
  const state = !settings.enabled ? 'rowOff' : missing.length ? 'rowPermission' : 'rowOn';
  return (
    <Pressable accessibilityRole="button" onPress={() => router.push('/rendez-vous')} style={[ui.row, ui.border]}>
      <View style={{ flex: 1 }}>
        <Text style={ui.title}>{t('focus.name')}</Text>
        <Text style={[ui.sub, { fontSize: 14, marginTop: 2 }]}>{t(`focus.${state}`)}</Text>
      </View>
      <Ionicons name="chevron-forward" size={18} color={colors.muted} />
    </Pressable>
  );
}
