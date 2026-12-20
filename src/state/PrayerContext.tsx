import * as Location from 'expo-location';
import { createContext, ReactNode, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { AppState } from 'react-native';

import {
  DEFAULT_KHUSHU,
  DEFAULT_MOSQUE,
  Gender,
  KhushuSettings,
  MosqueSettings,
  Reflection,
  ReflectionLog,
} from '@/lib/habits';
import { PlannedTimes } from '@/lib/plannedTimes';
import { DAKAR, LatLng, NameMode, PrayerId } from '@/lib/prayers';
import { DEFAULT_REMINDERS, ReminderSettings } from '@/lib/reminders';
import { PrayerLog, PrayerStatus } from '@/lib/streaks';

import { cancelRemindersFor, schedulePrayerNotifications } from './notifications';
import { loadJSON, saveJSON } from './storage';

type Place = LatLng & { city: string | null };

/** Réglages de la personne, enregistrés sur le téléphone. */
export type AppSettings = {
  /** Première ouverture terminée (position et rappels demandés). */
  onboarded: boolean;
  plannedTimes: PlannedTimes;
  reminders: ReminderSettings;
  names: NameMode;
  /** Dernier palier déjà fêté, pour ne pas montrer deux fois le même écran. */
  celebratedGoal: number;
  /** Facultatif : sert seulement à adapter la partie mosquée. */
  gender: Gender | null;
  khushu: KhushuSettings;
  mosque: MosqueSettings;
  /** Défi de khushu en cours, avec son premier jour (AAAA-MM-JJ). */
  challenge: { id: string; start: string } | null;
};

export const DEFAULT_SETTINGS: AppSettings = {
  onboarded: false,
  plannedTimes: {},
  reminders: DEFAULT_REMINDERS,
  names: 'wolof',
  celebratedGoal: 0,
  gender: null,
  khushu: DEFAULT_KHUSHU,
  mosque: DEFAULT_MOSQUE,
  challenge: null,
};

type PrayerContextValue = {
  ready: boolean;
  place: Place;
  log: PrayerLog;
  reflections: ReflectionLog;
  settings: AppSettings;
  setReflection: (day: string, prayer: PrayerId, reflection: Reflection | null) => void;
  setStatus: (day: string, prayer: PrayerId, status: PrayerStatus | null) => void;
  updateSettings: (patch: Partial<AppSettings>) => void;
  refreshLocation: () => Promise<boolean>;
};

const PrayerContext = createContext<PrayerContextValue | null>(null);

const DEFAULT_PLACE: Place = { ...DAKAR, city: 'Dakar' };

export function PrayerProvider({ children }: { children: ReactNode }) {
  const [ready, setReady] = useState(false);
  const [place, setPlace] = useState<Place>(DEFAULT_PLACE);
  const [log, setLog] = useState<PrayerLog>({});
  const [reflections, setReflections] = useState<ReflectionLog>({});
  const [settings, setSettings] = useState<AppSettings>(DEFAULT_SETTINGS);

  /** Demande la position (si besoin) et met à jour la ville. Renvoie faux si la personne refuse. */
  const refreshLocation = useCallback(async () => {
    const perm = await Location.requestForegroundPermissionsAsync();
    if (!perm.granted) return false;
    const pos =
      (await Location.getLastKnownPositionAsync()) ??
      (await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Low }));
    let city: string | null = null;
    try {
      const [address] = await Location.reverseGeocodeAsync(pos.coords);
      city = address?.city ?? address?.subregion ?? address?.region ?? null;
    } catch {
      // Pas de réseau : on garde les coordonnées sans nom de ville.
    }
    const next = { latitude: pos.coords.latitude, longitude: pos.coords.longitude, city };
    setPlace(next);
    await saveJSON('place', next);
    return true;
  }, []);

  useEffect(() => {
    (async () => {
      const [savedPlace, savedLog, savedSettings, savedReflections] = await Promise.all([
        loadJSON<Place>('place', DEFAULT_PLACE),
        loadJSON<PrayerLog>('log', {}),
        loadJSON<Partial<AppSettings>>('settings', {}),
        loadJSON<ReflectionLog>('reflections', {}),
      ]);
      const merged: AppSettings = {
        ...DEFAULT_SETTINGS,
        ...savedSettings,
        reminders: { ...DEFAULT_REMINDERS, ...savedSettings.reminders },
        khushu: { ...DEFAULT_KHUSHU, ...savedSettings.khushu },
        mosque: { ...DEFAULT_MOSQUE, ...savedSettings.mosque },
      };
      setPlace(savedPlace);
      setLog(savedLog);
      setReflections(savedReflections);
      setSettings(merged);
      setReady(true);
      // La position n'est demandée qu'après la première ouverture, où on explique pourquoi.
      if (merged.onboarded) await refreshLocation().catch(() => undefined);
    })();
  }, [refreshLocation]);

  // Les rappels sont reprogrammés quand la position ou les réglages changent, et au retour dans l'app.
  // On lit le journal du moment sans relancer la programmation à chaque coche.
  const logRef = useRef(log);
  useEffect(() => {
    logRef.current = log;
  }, [log]);
  useEffect(() => {
    if (!ready || !settings.onboarded) return;
    const reschedule = () =>
      schedulePrayerNotifications(place, logRef.current, settings).catch(() => undefined);
    reschedule();
    // Retour dans l'app : le fuseau a pu changer (voyage) et les jours programmés avancent.
    const sub = AppState.addEventListener('change', (s) => {
      if (s === 'active') reschedule();
    });
    return () => sub.remove();
  }, [ready, place, settings]);

  const setStatus = useCallback((day: string, prayer: PrayerId, status: PrayerStatus | null) => {
    setLog((prev) => {
      const dayLog = { ...prev[day] };
      if (status) dayLog[prayer] = status;
      else delete dayLog[prayer];
      const next = { ...prev, [day]: dayLog };
      saveJSON('log', next).catch(() => undefined);
      return next;
    });
    if (status) cancelRemindersFor(day, prayer).catch(() => undefined);
  }, []);

  const setReflection = useCallback((day: string, prayer: PrayerId, reflection: Reflection | null) => {
    setReflections((prev) => {
      const dayLog = { ...prev[day] };
      if (reflection) dayLog[prayer] = reflection;
      else delete dayLog[prayer];
      const next = { ...prev, [day]: dayLog };
      saveJSON('reflections', next).catch(() => undefined);
      return next;
    });
  }, []);

  const updateSettings = useCallback((patch: Partial<AppSettings>) => {
    setSettings((prev) => {
      const next = { ...prev, ...patch };
      saveJSON('settings', next).catch(() => undefined);
      return next;
    });
  }, []);

  const value = useMemo(
    () => ({ ready, place, log, reflections, settings, setStatus, setReflection, updateSettings, refreshLocation }),
    [ready, place, log, reflections, settings, setStatus, setReflection, updateSettings, refreshLocation],
  );

  return <PrayerContext.Provider value={value}>{children}</PrayerContext.Provider>;
}

export function usePrayer(): PrayerContextValue {
  const ctx = useContext(PrayerContext);
  if (!ctx) throw new Error('usePrayer doit être utilisé dans PrayerProvider');
  return ctx;
}
