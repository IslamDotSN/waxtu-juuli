import { Ionicons } from '@expo/vector-icons';
import { useFonts } from 'expo-font';
import { usePathname } from 'expo-router';
import { Tabs } from 'expo-router/js-tabs';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useRef } from 'react';
import { AppState, ColorValue } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTranslation } from 'react-i18next';

import EveningLink from '@/components/EveningLink';
import PalierModal from '@/components/PalierModal';
import WidgetBridge from '@/components/WidgetBridge';
import { colors } from '@/constants/theme';
import { FocusProvider } from '@/focus/entry';
import '@/i18n';
import LanguageBridge from '@/i18n/LanguageBridge';
import {
  flushAnalytics,
  identifyUser,
  leaveScreen,
  reloadFeatureFlags,
  resetAnalytics,
  setUserProperties,
  startAnalytics,
  takeSignInProvider,
  track,
  viewScreen,
} from '@/lib/analytics';
import AuthCallback from '@/pages/AuthCallback';
import Bienvenue from '@/pages/Bienvenue';
import Connexion from '@/pages/Connexion';
import Sexe from '@/pages/Sexe';
import { useFeatureFlags } from '@/lib/featureFlags';
import { AUTH_REQUIRED, AuthProvider, useAuth } from '@/state/AuthContext';
import { PrayerProvider, usePrayer } from '@/state/PrayerContext';

SplashScreen.preventAutoHideAsync();

function tabIcon(outline: keyof typeof Ionicons.glyphMap, solid: keyof typeof Ionicons.glyphMap) {
  return function TabIcon({ color, focused }: { color: ColorValue; focused: boolean }) {
    return <Ionicons name={focused ? solid : outline} size={24} color={color as string} />;
  };
}

function AppTabs() {
  const pathname = usePathname();
  const flags = useFeatureFlags();
  const insets = useSafeAreaInsets();
  const { t } = useTranslation();
  return (
    <>
      {/* L'accueil a un en-tête sombre ; les autres onglets sont clairs. */}
      <StatusBar style={pathname === '/' || pathname === '/soir' ? 'light' : 'dark'} />
      <Tabs
        key={`${flags.fastingTracker}-${flags.ramadanTracker}`}
        screenOptions={{
          headerShown: false,
          tabBarActiveTintColor: colors.greenDark,
          tabBarInactiveTintColor: colors.tab,
          tabBarLabelPosition: 'below-icon',
          tabBarStyle: {
            backgroundColor: colors.background,
            height: 92 + insets.bottom,
            paddingTop: 8,
            paddingBottom: insets.bottom + 16,
          },
          tabBarItemStyle: { paddingTop: 2, paddingBottom: 6 },
          tabBarLabelStyle: { fontSize: 14, lineHeight: 18, marginTop: 4 },
        }}>
        <Tabs.Screen name="index" options={{ title: t('tabs.prayer'), tabBarIcon: tabIcon('time-outline', 'time') }} />
        <Tabs.Screen name="regularite" options={{ title: t('tabs.regularity'), tabBarIcon: tabIcon('flame-outline', 'flame') }} />
        <Tabs.Screen
          name="jeune"
          options={{
            title: t('tabs.fasting'),
            href: flags.fastingTracker ? '/jeune' : null,
            tabBarIcon: tabIcon('moon-outline', 'moon'),
          }}
        />
        <Tabs.Screen
          name="ramadan"
          options={{
            title: t('tabs.ramadan'),
            href: flags.ramadanTracker ? '/ramadan' : null,
            tabBarIcon: tabIcon('star-outline', 'star'),
          }}
        />
        <Tabs.Screen name="reglages" options={{ title: t('tabs.settings'), tabBarIcon: tabIcon('settings-outline', 'settings') }} />
        {/* Pages prévues pour une prochaine version : gardées mais hors du menu. */}
        <Tabs.Screen name="les-chartes" options={{ href: null }} />
        <Tabs.Screen name="al-juma" options={{ href: null }} />
        <Tabs.Screen name="conferences" options={{ href: null }} />
        <Tabs.Screen name="rendez-vous" options={{ href: null }} />
        <Tabs.Screen name="soir" options={{ href: null, tabBarStyle: { display: 'none' } }} />
        <Tabs.Screen name="tresors" options={{ href: null }} />
        <Tabs.Screen name="coffret/[id]" options={{ href: null, tabBarStyle: { display: 'none' } }} />
        <Tabs.Screen name="cadeau/[id]" options={{ href: null, tabBarStyle: { display: 'none' } }} />
        <Tabs.Screen name="rappel/[id]" options={{ href: null, tabBarStyle: { display: 'none' } }} />
      </Tabs>
      <PalierModal />
      <EveningLink />
    </>
  );
}

/** Démarre Mixpanel, relie le compte, et note l'écran affiché. Reste monté pendant la connexion. */
function AnalyticsBridge() {
  const pathname = usePathname();
  const auth = useAuth();
  const prayer = usePrayer();
  const previousUser = useRef<string | null | undefined>(undefined);
  const screen =
    !auth.ready || !prayer.ready
      ? null
      : AUTH_REQUIRED && !auth.session
        ? pathname === '/auth/callback'
          ? 'callback'
          : 'connexion'
        : !prayer.settings.onboarded
          ? 'bienvenue'
          : pathname === '/regularite'
            ? 'regularite'
            : pathname === '/reglages' || pathname === '/rendez-vous'
              ? 'reglages'
              : pathname === '/jeune'
                ? 'jeune'
                : pathname === '/ramadan'
                  ? 'ramadan'
                  : pathname === '/soir'
                    ? 'soir'
                    : 'priere';

  useEffect(() => {
    startAnalytics().catch(() => undefined);
  }, []);

  useEffect(() => {
    let previous = AppState.currentState;
    const sub = AppState.addEventListener('change', (state) => {
      if (state === 'active' && previous !== 'active') {
        reloadFeatureFlags().catch(() => undefined);
        track('App Opened', { cold: false });
        if (screen) viewScreen(screen);
      } else if (state !== 'active' && previous === 'active') {
        leaveScreen();
        flushAnalytics();
      }
      previous = state;
    });
    return () => sub.remove();
  }, [screen]);

  useEffect(() => {
    if (!auth.ready) return;
    const userId = auth.session?.user.id ?? null;
    if (previousUser.current === undefined) {
      previousUser.current = userId;
      if (userId) identifyUser(userId);
      return;
    }
    if (userId && userId !== previousUser.current) {
      identifyUser(userId);
      track('Signed In', { provider: takeSignInProvider() });
    } else if (!userId && previousUser.current) {
      track('Signed Out');
      resetAnalytics();
    }
    previousUser.current = userId;
  }, [auth.ready, auth.session?.user.id]);

  useEffect(() => {
    if (!screen) return;
    viewScreen(screen);
  }, [screen]);

  useEffect(() => {
    if (!auth.session || !prayer.ready) return;
    setUserProperties({
      onboarded: prayer.settings.onboarded,
      khushu_enabled: prayer.settings.khushu.enabled,
      mosque_enabled: prayer.settings.mosque.enabled,
      names: prayer.settings.names,
    });
  }, [
    auth.session,
    prayer.ready,
    prayer.settings.onboarded,
    prayer.settings.khushu.enabled,
    prayer.settings.mosque.enabled,
    prayer.settings.names,
  ]);

  return null;
}

/** Connexion si elle est exigée, puis première ouverture, puis l'app. */
function Root() {
  const pathname = usePathname();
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
  // Le layout n'affiche pas les routes enfants : on rend le retour OAuth ici.
  if (AUTH_REQUIRED && pathname === '/auth/callback' && !auth.session) {
    return (
      <>
        <StatusBar style="light" />
        <AuthCallback />
      </>
    );
  }
  if (AUTH_REQUIRED && !auth.session) {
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
  if (prayer.settings.gender !== 'm' && prayer.settings.gender !== 'f') {
    return (
      <>
        <StatusBar style="dark" />
        <Sexe />
      </>
    );
  }
  return <AppTabs />;
}

export default function RootLayout() {
  return (
    <AuthProvider>
      <PrayerProvider>
        <LanguageBridge />
        <AnalyticsBridge />
        <WidgetBridge />
        <FocusProvider>
          <Root />
        </FocusProvider>
      </PrayerProvider>
    </AuthProvider>
  );
}
