import { createContext, ReactNode, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { AppState, Platform } from 'react-native';
import { useTranslation } from 'react-i18next';

import './i18n';
import { formatTime } from '@/lib/dates';
import { prayerName } from '@/lib/prayers';
import { AUTH_REQUIRED, useAuth } from '@/state/AuthContext';
import { usePrayer } from '@/state/PrayerContext';
import { loadJSON, saveJSON } from '@/state/storage';
import { useNow } from '@/state/useNow';

import {
  buildOccurrences,
  DEFAULT_FOCUS,
  FocusOccurrence,
  FocusReleases,
  FocusSession,
  focusSession,
  FocusSettings,
  lastChange,
  nextChange,
  release,
} from './engine';
import { FocusApp, FocusNativeModule, FocusPermission, loadFocusModule } from './native';

/** Gardé sur le téléphone seulement : ces réglages ne passent pas par la synchronisation du compte. */
const STORAGE_KEY = 'prayer-focus';
/** Le service Android met quelques secondes à démarrer : on relit son état avant d'annoncer un échec. */
const RECHECK_MS = [1_000, 3_000, 6_000];
const HOUR = 3_600_000;

type Status = { applied: boolean | null; failed: boolean; readAt: number };

type FocusContextValue = {
  /** Faux dans l'app publiée, sur le web, dans Expo Go, et si l'interrupteur local est coupé. */
  available: boolean;
  loaded: boolean;
  settings: FocusSettings;
  update: (patch: Partial<FocusSettings>) => void;
  /** Nombre d'applis (Android) ou d'éléments (iPhone) choisis. */
  count: number;
  missing: FocusPermission[];
  requestPermission: (permission: FocusPermission) => Promise<void>;
  revokePermissions: () => Promise<void>;
  listApps: () => Promise<FocusApp[]>;
  selectApps: () => Promise<void>;
  pause: () => void;
  end: () => void;
  resume: () => void;
  retry: () => void;
  /** Désactive le mode et oublie les choix. */
  erase: () => void;
  occurrences: FocusOccurrence[];
  releases: FocusReleases;
  status: Status;
};

const FocusContext = createContext<FocusContextValue | null>(null);

export function FocusProvider({ children, module }: { children: ReactNode; module?: FocusNativeModule | null }) {
  const { ready, place, log, settings: app } = usePrayer();
  const auth = useAuth();
  const { t, i18n } = useTranslation();
  const [native] = useState(() => (module === undefined ? loadFocusModule() : module));
  const [settings, setSettings] = useState<FocusSettings | null>(null);
  const [missing, setMissing] = useState<FocusPermission[]>(() => native?.missingPermissions() ?? []);
  const [releases, setReleases] = useState<FocusReleases>({});
  const [occurrences, setOccurrences] = useState<FocusOccurrence[]>([]);
  const [status, setStatus] = useState<Status>({ applied: null, failed: false, readAt: 0 });

  useEffect(() => {
    if (!native) return;
    loadJSON<Partial<FocusSettings>>(STORAGE_KEY, {}).then((saved) => setSettings({ ...DEFAULT_FOCUS, ...saved }));
  }, [native]);

  const update = useCallback((patch: Partial<FocusSettings>) => {
    setSettings((prev) => {
      const next = { ...DEFAULT_FOCUS, ...prev, ...patch };
      saveJSON(STORAGE_KEY, next).catch(() => undefined);
      return next;
    });
  }, []);

  /** Relit ce que dit le téléphone. */
  const refresh = useCallback(() => {
    if (!native) return;
    const nextMissing = native.missingPermissions();
    // Même liste : on garde l'ancienne pour ne pas tout recalculer à chaque retour dans l'app.
    setMissing((prev) => (prev.join() === nextMissing.join() ? prev : nextMissing));
    setReleases(native.releases());
    setStatus({ ...native.status(), readAt: Date.now() });
  }, [native]);

  const count = !settings ? 0 : Platform.OS === 'ios' ? settings.selectionCount : settings.apps.length;
  // Sans compte ouvert, la personne ne peut pas cocher sa prière : on ne pose rien.
  const canMark = app.onboarded && (!AUTH_REQUIRED || !!auth.session);
  const loaded = ready && auth.ready && !!settings;

  // Réglages, prière cochée, lieu, langue ou retour dans l'app : on redonne le plan au téléphone.
  // Le journal change avant tout envoi au serveur, donc le déblocage ne dépend pas du réseau.
  useEffect(() => {
    if (!native || !loaded || !settings) return;
    let timers: ReturnType<typeof setTimeout>[] = [];
    const clearTimers = () => {
      timers.forEach(clearTimeout);
      timers = [];
    };
    const publish = () => {
      clearTimers();
      const now = new Date();
      const list = count > 0 && canMark ? buildOccurrences({ settings, place, log }, now) : [];
      setOccurrences(list);
      try {
        if (!list.length) native.disableAndClear();
        else {
          native.configure(
            JSON.stringify({
              apps: settings.apps,
              occurrences: list.map((o) => {
                const prayer = prayerName(o.prayer, app.names);
                return {
                  ...o,
                  body: t('focus.shield.before', { prayer, time: formatTime(new Date(o.entersAt)) }),
                  waiting: t('focus.shield.waiting', { prayer, time: formatTime(new Date(o.startsAt)) }),
                  running: t('focus.shield.running', { prayer }),
                };
              }),
              texts: {
                channel: t('focus.name'),
                title: t('focus.shield.title'),
                subtitle: t('focus.shield.subtitle'),
                back: t('focus.shield.back'),
                open: t('focus.shield.open'),
                leave: t('focus.shield.leave'),
                close: t('focus.shield.close'),
                pause: t('focus.state.pause'),
                end: t('focus.state.end'),
              },
            }),
          );
        }
        refresh();
      } catch {
        // Aucun détail dans le journal : le plan contient les applis choisies.
        setStatus({ applied: false, failed: true, readAt: Date.now() });
      }
      if (!list.length) return;
      timers = RECHECK_MS.map((delay) => setTimeout(refresh, delay));
      const change = nextChange(list, native.releases(), now);
      if (change) timers.push(setTimeout(publish, Math.min(change - now.getTime() + 300, HOUR)));
    };
    publish();
    const app$ = AppState.addEventListener('change', (state) => {
      if (state === 'active') publish();
    });
    const native$ = native.addListener('onChange', refresh);
    return () => {
      clearTimers();
      app$.remove();
      native$.remove();
    };
  }, [native, loaded, settings, count, canMark, place, log, app.names, t, i18n.language, missing, refresh]);

  const value = useMemo<FocusContextValue>(() => {
    const current = settings ?? DEFAULT_FOCUS;
    const setRelease = (next: FocusReleases) => {
      native?.setReleases(next);
      refresh();
    };
    return {
      available: !!native,
      loaded,
      settings: current,
      update,
      count,
      missing,
      requestPermission: async (permission) => {
        try {
          await native?.requestPermission(permission);
        } catch {
          // Refus : `missing` le dira.
        }
        refresh();
      },
      revokePermissions: async () => {
        try {
          await native?.revokePermissions();
        } finally {
          refresh();
        }
      },
      listApps: async () => (await native?.listApps()) ?? [],
      selectApps: async () => {
        if (native) update({ selectionCount: await native.selectApps() });
      },
      pause: () => setRelease(release(occurrences, releases, new Date(), 'pause')),
      end: () => setRelease(release(occurrences, releases, new Date(), 'end')),
      resume: () => setRelease({}),
      retry: () => {
        native?.reconcile();
        refresh();
        RECHECK_MS.forEach((delay) => setTimeout(refresh, delay));
      },
      erase: () => {
        native?.disableAndClear();
        native?.clearSelection();
        update({ ...DEFAULT_FOCUS, inviteDismissed: true });
      },
      occurrences,
      releases,
      status,
    };
  }, [native, loaded, settings, update, count, missing, refresh, occurrences, releases, status]);

  return <FocusContext.Provider value={value}>{children}</FocusContext.Provider>;
}

export function useFocus(): FocusContextValue {
  const ctx = useContext(FocusContext);
  if (!ctx) throw new Error('useFocus doit être utilisé dans FocusProvider');
  return ctx;
}

/** L'état à montrer maintenant. */
export function useFocusSession(): FocusSession {
  const { available, missing, settings, occurrences, releases, status } = useFocus();
  const now = useNow(5_000);
  // Lu avant le dernier changement, l'état du téléphone ne vaut plus : on attend la prochaine lecture.
  const fresh = status.readAt >= lastChange(occurrences, releases, now);
  return focusSession(
    settings,
    { available, authorized: missing.length === 0, applied: fresh ? status.applied : null, failed: status.failed },
    occurrences,
    releases,
    now,
  );
}
