import { Ionicons } from '@expo/vector-icons';
import { useFonts } from 'expo-font';
import { usePathname } from 'expo-router';
import { Tabs } from 'expo-router/js-tabs';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { ColorValue } from 'react-native';

import PalierModal from '@/components/PalierModal';
import { colors } from '@/constants/theme';
import Bienvenue from '@/pages/Bienvenue';
import Connexion from '@/pages/Connexion';
import { AuthProvider, useAuth } from '@/state/AuthContext';
import { PrayerProvider, usePrayer } from '@/state/PrayerContext';

SplashScreen.preventAutoHideAsync();

function tabIcon(name: keyof typeof Ionicons.glyphMap) {
  return function TabIcon({ color }: { color: ColorValue }) {
    return <Ionicons name={name} size={26} color={color as string} />;
  };
}

function AppTabs() {
  const pathname = usePathname();
  return (
    <>
      {/* L'accueil a un en-tête sombre ; les autres onglets sont clairs. */}
      <StatusBar style={pathname === '/' ? 'light' : 'dark'} />
      <Tabs
        screenOptions={{
          headerShown: false,
          tabBarActiveTintColor: colors.greenDark,
          tabBarInactiveTintColor: colors.tab,
          tabBarStyle: { backgroundColor: colors.background },
        }}>
        <Tabs.Screen name="index" options={{ title: 'Prière', tabBarIcon: tabIcon('time-outline') }} />
        <Tabs.Screen name="regularite" options={{ title: 'Régularité', tabBarIcon: tabIcon('flame-outline') }} />
        <Tabs.Screen name="reglages" options={{ title: 'Réglages', tabBarIcon: tabIcon('settings-outline') }} />
        {/* Pages prévues pour une prochaine version : gardées mais hors du menu. */}
        <Tabs.Screen name="les-chartes" options={{ href: null }} />
        <Tabs.Screen name="al-juma" options={{ href: null }} />
        <Tabs.Screen name="conferences" options={{ href: null }} />
      </Tabs>
      <PalierModal />
    </>
  );
}

/** Connexion, puis première ouverture, puis l'app. */
function Root() {
  const prayer = usePrayer();
  const auth = useAuth();
  const [fontsLoaded] = useFonts({
    Anton: require('../../assets/fonts/Anton.ttf'),
    Questrial: require('../../assets/fonts/Questrial-Regular.ttf'),
    fontello: require('../../assets/fonts/fontello.ttf'),
  });
  const loaded = prayer.ready && auth.ready && fontsLoaded;

  useEffect(() => {
    if (loaded) SplashScreen.hideAsync();
  }, [loaded]);

  if (!loaded) return null;
  if (!auth.session && !auth.skipped) {
    return (
      <>
        <StatusBar style="light" />
        <Connexion />
      </>
    );
  }
  if (!prayer.settings.onboarded) {
    return (
      <>
        <StatusBar style="dark" />
        <Bienvenue />
      </>
    );
  }
  return <AppTabs />;
}

export default function RootLayout() {
  return (
    <AuthProvider>
      <PrayerProvider>
        <Root />
      </PrayerProvider>
    </AuthProvider>
  );
}
