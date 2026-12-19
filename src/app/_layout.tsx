import { useFonts } from 'expo-font';
import { Tabs } from 'expo-router/js-tabs';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { ColorValue } from 'react-native';

import IslamIcon from '@/assets/Icons';
import { colors } from '@/constants/theme';
import { PrayerProvider, usePrayer } from '@/state/PrayerContext';

SplashScreen.preventAutoHideAsync();

function tabIcon(name: string) {
  return function TabIcon({ color }: { color: ColorValue }) {
    return <IslamIcon name={name} size={28} color={color as string} />;
  };
}

function AppTabs() {
  const { ready } = usePrayer();
  const [fontsLoaded] = useFonts({
    Anton: require('../../assets/fonts/Anton.ttf'),
    Questrial: require('../../assets/fonts/Questrial-Regular.ttf'),
    fontello: require('../../assets/fonts/fontello.ttf'),
  });

  useEffect(() => {
    if (ready && fontsLoaded) SplashScreen.hideAsync();
  }, [ready, fontsLoaded]);

  if (!ready || !fontsLoaded) return null;

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: colors.green,
        tabBarInactiveTintColor: colors.tab,
        tabBarStyle: { backgroundColor: colors.tabBar },
      }}>
      <Tabs.Screen name="index" options={{ title: 'La Prière', tabBarIcon: tabIcon('muslim-praying') }} />
      <Tabs.Screen name="regularite" options={{ title: 'Régularité', tabBarIcon: tabIcon('prayer-beads') }} />
      <Tabs.Screen name="les-chartes" options={{ title: 'Les Chartes', tabBarIcon: tabIcon('quran-book') }} />
      <Tabs.Screen name="al-juma" options={{ title: 'Al Juma', tabBarIcon: tabIcon('islamic-friday-prayer') }} />
      <Tabs.Screen name="conferences" options={{ title: 'Conférences', tabBarIcon: tabIcon('muslim-man') }} />
    </Tabs>
  );
}

export default function RootLayout() {
  return (
    <PrayerProvider>
      <StatusBar style="light" />
      <AppTabs />
    </PrayerProvider>
  );
}
