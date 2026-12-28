import { Redirect, useIsFocused, useRouter } from 'expo-router';
import { ScrollView } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { colors } from '@/constants/theme';

import { useFocus } from './FocusContext';
import FocusSettingsView from './FocusSettingsView';
import FocusSetup from './FocusSetup';

export default function FocusPage() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { available, loaded, settings } = useFocus();
  // L'onglet reste monté : on repart du début à chaque visite.
  const focused = useIsFocused();
  const leave = () => router.navigate('/reglages');

  if (!available) return <Redirect href="/reglages" />;
  if (!loaded || !focused) return null;
  return (
    <ScrollView
      key={String(settings.configured)}
      keyboardShouldPersistTaps="handled"
      style={{ flex: 1, backgroundColor: colors.page }}
      contentContainerStyle={{ paddingTop: insets.top + 12, paddingBottom: 32 }}>
      {settings.configured ? <FocusSettingsView onLeave={leave} /> : <FocusSetup onLeave={leave} />}
    </ScrollView>
  );
}
