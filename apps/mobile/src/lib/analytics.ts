import AsyncStorage from '@react-native-async-storage/async-storage';
import Constants from 'expo-constants';
import { Mixpanel } from 'mixpanel-react-native';
import { Platform } from 'react-native';

import {
  applyFeatureFlags,
  FEATURE_FLAG_KEYS,
  matchFlagKey,
  resetFeatureFlags,
} from '@/lib/featureFlags';

/**
 * Suivi Mixpanel, région Europe. Sans jeton, toutes les fonctions ne font rien :
 * l'app marche de la même façon en local et tant que le projet n'est pas branché.
 *
 * Mode JavaScript (`useNative: false`) : le même code tourne sur iOS, Android et le web.
 * On n'envoie ni e-mail, ni nom, ni coordonnées GPS, ni notes de khushu.
 */
const TOKEN = process.env.EXPO_PUBLIC_MIXPANEL_TOKEN?.trim() ?? '';
export const MIXPANEL_EU_URL = 'https://api-eu.mixpanel.com';

/** Sur le web, Brave et les bloqueurs coupent Mixpanel. On passe par le serveur local. */
function mixpanelServerURL(): string {
  if (Platform.OS === 'web' && typeof window !== 'undefined') {
    return `${window.location.origin}/t`;
  }
  return MIXPANEL_EU_URL;
}

export type AnalyticsProps = Record<string, string | number | boolean | null>;

const enabled = TOKEN.length > 0;

let client: Mixpanel | null = null;
let starting: Promise<void> | null = null;
const queue: ((mixpanel: Mixpanel) => void)[] = [];

let currentScreen: string | null = null;
let screenStartedAt = 0;
let signInProvider: string | null = null;

function run(job: (mixpanel: Mixpanel) => void) {
  if (!enabled) return;
  if (client) job(client);
  else queue.push(job);
}

const FLAGS_WHEN_UNAVAILABLE = {
  fastingTracker: false,
  ramadanTracker: false,
  treasures: false,
  googleAuth: true,
  appleAuth: true,
  facebookAuth: true,
};

async function readFlag(
  mixpanel: Mixpanel,
  keys: Iterable<string>,
  wanted: string,
  fallback: boolean,
): Promise<boolean> {
  const key = matchFlagKey(keys, wanted);
  if (!key) return fallback;
  return mixpanel.flags.isEnabled(key, fallback);
}

/** Lit les flags. Un suivi absent reste fermé. Un fournisseur absent reste proposé. */
async function refreshFeatureFlags(mixpanel: Mixpanel): Promise<void> {
  try {
    await mixpanel.flags.loadFlags();
    const variants = await mixpanel.flags.getAllVariants();
    const keys = [...variants.keys()];
    applyFeatureFlags({
      fastingTracker: await readFlag(mixpanel, keys, FEATURE_FLAG_KEYS.fastingTracker, false),
      ramadanTracker: await readFlag(mixpanel, keys, FEATURE_FLAG_KEYS.ramadanTracker, false),
      treasures: await readFlag(mixpanel, keys, FEATURE_FLAG_KEYS.treasures, false),
      googleAuth: await readFlag(mixpanel, keys, FEATURE_FLAG_KEYS.googleAuth, true),
      appleAuth: await readFlag(mixpanel, keys, FEATURE_FLAG_KEYS.appleAuth, true),
      facebookAuth: await readFlag(mixpanel, keys, FEATURE_FLAG_KEYS.facebookAuth, true),
    });
  } catch {
    applyFeatureFlags(FLAGS_WHEN_UNAVAILABLE);
  }
}

/** Démarre Mixpanel une seule fois. Les appels arrivés avant la fin de l'init sont rejoués ensuite. */
export function startAnalytics(): Promise<void> {
  if (!enabled) {
    applyFeatureFlags(FLAGS_WHEN_UNAVAILABLE);
    return Promise.resolve();
  }
  if (!starting) {
    starting = (async () => {
      try {
        const mixpanel = new Mixpanel(TOKEN, false, false, AsyncStorage);
        await mixpanel.init(
          false,
          {
            app_version: Constants.expoConfig?.version ?? 'unknown',
            platform: Platform.OS,
          },
          mixpanelServerURL(),
          false,
          {
            enabled: true,
            context: { custom_properties: { platform: Platform.OS } },
          },
        );
        mixpanel.setFlushBatchSize(5);
        mixpanel.setUseIpAddressForGeolocation(false);
        client = mixpanel;
        // Accéder à `flags` démarre le chargement en mode JavaScript.
        await refreshFeatureFlags(mixpanel);
        mixpanel.track('App Opened', { cold: true });
        const jobs = queue.splice(0);
        for (const job of jobs) job(mixpanel);
        mixpanel.flush();
      } catch {
        starting = null;
        client = null;
        queue.length = 0;
        applyFeatureFlags(FLAGS_WHEN_UNAVAILABLE);
      }
    })();
  }
  return starting;
}

export function track(event: string, properties?: AnalyticsProps): void {
  run((mixpanel) => {
    mixpanel.track(event, properties);
    mixpanel.flush();
  });
}

export function identifyUser(userId: string): void {
  run((mixpanel) => {
    mixpanel
      .identify(userId)
      .then(() => refreshFeatureFlags(mixpanel))
      .catch(() => undefined);
  });
}

/** Profil Mixpanel : réglages utiles pour segmenter, sans donnée personnelle. */
export function setUserProperties(properties: AnalyticsProps): void {
  run((mixpanel) => {
    mixpanel.getPeople().set(properties);
    mixpanel.registerSuperProperties(properties);
  });
}

export function noteSignInProvider(provider: string): void {
  signInProvider = provider;
}

export function takeSignInProvider(): string | null {
  const provider = signInProvider;
  signInProvider = null;
  return provider;
}

/** Écran affiché. Le précédent est fermé avec sa durée, pour voir les pages les plus utilisées. */
export function viewScreen(screen: string): void {
  if (currentScreen === screen) return;
  const now = Date.now();
  if (currentScreen) {
    track('Screen Left', { screen: currentScreen, duration_ms: now - screenStartedAt });
  }
  currentScreen = screen;
  screenStartedAt = now;
  track('Screen Viewed', { screen });
}

export function leaveScreen(): void {
  if (!currentScreen) return;
  track('Screen Left', { screen: currentScreen, duration_ms: Date.now() - screenStartedAt });
  currentScreen = null;
}

/** À appeler après une déconnexion, pour ne pas mélanger deux comptes sur le même appareil. */
export function resetAnalytics(): void {
  currentScreen = null;
  signInProvider = null;
  resetFeatureFlags();
  run((mixpanel) => {
    mixpanel.reset();
    mixpanel.flush();
    // `reset` existe à l'exécution en mode JavaScript, mais pas encore dans les types du SDK.
    const flags = mixpanel.flags as typeof mixpanel.flags & { reset?: () => Promise<void> };
    const reloaded = flags.reset ? flags.reset() : flags.loadFlags();
    reloaded.then(() => refreshFeatureFlags(mixpanel)).catch(() => {
      applyFeatureFlags(FLAGS_WHEN_UNAVAILABLE);
    });
  });
}

export function flushAnalytics(): void {
  run((mixpanel) => mixpanel.flush());
}

/** Relit les flags, par exemple au retour sur l'onglet web après un changement dans Mixpanel. */
export function reloadFeatureFlags(): Promise<void> {
  if (!enabled) return Promise.resolve();
  if (!client) return startAnalytics();
  return refreshFeatureFlags(client);
}
