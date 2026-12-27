import * as Location from 'expo-location';
import { createContext, ReactNode, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { AppState } from 'react-native';

import { AppLanguage, isAppLanguage } from '@/i18n';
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
import { DAKAR, LatLng, NameMode, PRAYER_IDS, PrayerId, prayerDay } from '@/lib/prayers';
import { setPlaceTimeZone, timeZoneFor } from '@/lib/timezone';
import { DEFAULT_REMINDERS, ReminderSettings } from '@/lib/reminders';
import { apiAvailable, setPrayerToday } from '@/lib/api';
import { dayKey } from '@/lib/dates';
import type { Op } from '@/lib/outbox';
import { PrayerLog, PrayerStatus } from '@/lib/streaks';

import { useAuth } from './AuthContext';
import { cancelRemindersFor, schedulePrayerNotifications, setNotificationLog } from './notifications';
import { loadJSON, saveJSON } from './storage';
import { pull, push, ServerState } from './sync';

type Place = LatLng & { city: string | null; timezone?: string | null };

/** Réglages de la personne, enregistrés sur le téléphone et, avec un compte, sur le serveur. */
export type AppSettings = {
  /** Première ouverture terminée (position et rappels demandés). */
  onboarded: boolean;
  plannedTimes: PlannedTimes;
  reminders: ReminderSettings;
  names: NameMode;
  /** Dernier palier déjà fêté, pour ne pas montrer deux fois le même écran. */
  celebratedGoal: number;
  /** Dernier jour de grâce annoncé (AAAA-MM-JJ), pour ne le dire qu'une fois. */
  graceSeen: string | null;
  /** Dernier résumé du soir lu (AAAA-MM-JJ). */
  eveningSeen: string | null;
  /** Homme ou femme : mosquée, et dispense de prière pour les femmes. */
  gender: Gender | null;
  khushu: KhushuSettings;
  mosque: MosqueSettings;
  /** Défi de khushu en cours, avec son premier jour (AAAA-MM-JJ). */
  challenge: { id: string; start: string } | null;
  /** Langue choisie, ou null pour suivre celle du téléphone. */
  language: AppLanguage | null;
};

export const DEFAULT_SETTINGS: AppSettings = {
  onboarded: false,
  plannedTimes: {},
  reminders: DEFAULT_REMINDERS,
  names: 'wolof',
  celebratedGoal: 0,
  graceSeen: null,
  eveningSeen: null,
  gender: null,
  khushu: DEFAULT_KHUSHU,
  mosque: DEFAULT_MOSQUE,
  challenge: null,
  language: null,
};

type PrayerContextValue = {
  ready: boolean;
  place: Place;
  log: PrayerLog;
  reflections: ReflectionLog;
  settings: AppSettings;
  setReflection: (day: string, prayer: PrayerId, reflection: Reflection | null) => void;
  setStatus: (day: string, prayer: PrayerId, status: PrayerStatus | null) => void;
  setDayStatus: (day: string, status: PrayerStatus | null) => void;
  updateSettings: (patch: Partial<AppSettings>) => void;
  refreshLocation: () => Promise<boolean>;
};

const PrayerContext = createContext<PrayerContextValue | null>(null);

const DEFAULT_PLACE: Place = { ...DAKAR, city: 'Dakar' };

/** Réglages venus du serveur, complétés par les valeurs par défaut des options ajoutées depuis. */
function mergeSettings(saved: Partial<AppSettings>): AppSettings {
  return {
    ...DEFAULT_SETTINGS,
    ...saved,
    reminders: { ...DEFAULT_REMINDERS, ...saved.reminders },
    khushu: { ...DEFAULT_KHUSHU, ...saved.khushu },
    mosque: { ...DEFAULT_MOSQUE, ...saved.mosque },
    language: isAppLanguage(saved.language) ? saved.language : null,
  };
}

const logPath = (day: string, prayer: PrayerId) => `/api/prayer-logs/${day}/${prayer}`;
const reflectionPath = (day: string, prayer: PrayerId) => `/api/reflections/${day}/${prayer}`;

export function PrayerProvider({ children }: { children: ReactNode }) {
  const { session } = useAuth();
  /** Compte connecté dont les données passent par l'API, ou null (tout reste sur le téléphone). */
  const userId = apiAvailable ? (session?.user.id ?? null) : null;
  const userRef = useRef(userId);
  useEffect(() => {
    userRef.current = userId;
  }, [userId]);
  /** Compte les changements saisis, pour ne pas les écraser avec un état du serveur demandé avant eux. */
  const mutations = useRef(0);
  /** Envoie un changement au serveur si la personne est connectée. Sans réseau, il attend dans la file. */
  const send = useCallback((op: Op, counts = true) => {
    if (counts) mutations.current += 1;
    const user = userRef.current;
    if (user) push(user, op).catch(() => undefined);
  }, []);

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
    let timezone: string | null = null;
    try {
      const [address] = await Location.reverseGeocodeAsync(pos.coords);
      city = address?.city ?? address?.subregion ?? address?.region ?? null;
      timezone = address?.timezone ?? null;
    } catch {
      // Pas de réseau : on garde les coordonnées sans nom de ville.
    }
    const next = {
      latitude: pos.coords.latitude,
      longitude: pos.coords.longitude,
      city,
      timezone: timeZoneFor({ latitude: pos.coords.latitude, longitude: pos.coords.longitude, timezone }),
    };
    setPlace(next);
    setPlaceTimeZone(next.timezone);
    await saveJSON('place', next);
    // La position se met à jour seule à chaque ouverture : elle ne bloque pas la synchronisation.
    send(
      { method: 'PUT', path: '/api/place', body: { latitude: next.latitude, longitude: next.longitude, city: next.city } },
      false,
    );
    return true;
  }, [send]);

  useEffect(() => {
    (async () => {
      const [savedPlace, savedLog, savedSettings, savedReflections] = await Promise.all([
        loadJSON<Place>('place', DEFAULT_PLACE),
        loadJSON<PrayerLog>('log', {}),
        loadJSON<Partial<AppSettings>>('settings', {}),
        loadJSON<ReflectionLog>('reflections', {}),
      ]);
      const merged = mergeSettings(savedSettings);
      const loaded = { ...savedPlace, timezone: timeZoneFor(savedPlace) };
      setPlace(loaded);
      setPlaceTimeZone(loaded.timezone);
      setLog(savedLog);
      setReflections(savedReflections);
      setSettings(merged);
      setReady(true);
      // La position n'est demandée qu'après la première ouverture, où on explique pourquoi.
      if (merged.onboarded) await refreshLocation().catch(() => undefined);
    })();
  }, [refreshLocation]);

  // Avec un compte : à l'ouverture, à la connexion et au retour dans l'app, on envoie ce qui attend
  // puis on reprend l'état du serveur (qui peut venir d'un autre téléphone).
  const latest = useRef({ log, reflections, settings, place });
  useEffect(() => {
    latest.current = { log, reflections, settings, place };
  }, [log, reflections, settings, place]);
  useEffect(() => {
    if (!ready || !userId) return;
    let active = true;
    const sync = async () => {
      const before = mutations.current;
      const [savedSettings, savedPlace] = await Promise.all([
        loadJSON<Partial<AppSettings> | null>('settings', null),
        loadJSON<Place | null>('place', null),
      ]);
      const state = await pull(userId, () => ({
        log: latest.current.log,
        reflections: latest.current.reflections,
        // Seulement ce que la personne a vraiment réglé ou partagé sur ce téléphone.
        settings: savedSettings ? latest.current.settings : null,
        place: savedPlace ? latest.current.place : null,
      }));
      // Un changement fait pendant l'échange est déjà parti dans la file : on garde l'écran tel quel.
      if (!state || !active || userRef.current !== userId || mutations.current !== before) return;
      applyServerState(state, !!savedPlace);
    };
    const applyServerState = (state: ServerState, hasLocalPlace: boolean) => {
      setLog(state.log ?? {});
      setReflections(state.reflections ?? {});
      saveJSON('log', state.log ?? {}).catch(() => undefined);
      saveJSON('reflections', state.reflections ?? {}).catch(() => undefined);
      if (state.settings) {
        // La première ouverture (autorisations) se fait sur chaque téléphone.
        const onboarded = latest.current.settings.onboarded;
        const next = { ...mergeSettings(state.settings as Partial<AppSettings>), onboarded };
        setSettings(next);
        saveJSON('settings', next).catch(() => undefined);
      }
      // La position du téléphone est plus récente que celle du serveur.
      if (state.place && !hasLocalPlace) {
        const next = { ...state.place, timezone: timeZoneFor(state.place) };
        setPlace(next);
        setPlaceTimeZone(next.timezone);
        saveJSON('place', next).catch(() => undefined);
      }
    };
    sync().catch(() => undefined);
    const sub = AppState.addEventListener('change', (s) => {
      if (s === 'active') sync().catch(() => undefined);
    });
    return () => {
      active = false;
      sub.remove();
    };
  }, [ready, userId]);

  // Les rappels sont reprogrammés quand la position, les réglages ou le journal changent, et au retour dans l'app.
  const logRef = useRef(log);
  useEffect(() => {
    logRef.current = log;
    setNotificationLog(log);
  }, [log]);
  useEffect(() => {
    if (!ready) return;
    setPrayerToday(dayKey(prayerDay(place, new Date())));
  }, [ready, place, log]);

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
  }, [ready, place, settings, log]);

  useEffect(() => {
    setPlaceTimeZone(timeZoneFor(place));
  }, [place]);

  const setStatus = useCallback((day: string, prayer: PrayerId, status: PrayerStatus | null) => {
    const dayLog = { ...logRef.current[day] };
    if (status) dayLog[prayer] = status;
    else delete dayLog[prayer];
    const next = { ...logRef.current, [day]: dayLog };
    logRef.current = next;
    setNotificationLog(next);
    setLog(next);
    saveJSON('log', next).catch(() => undefined);
    send(status ? { method: 'PUT', path: logPath(day, prayer), body: { status } } : { method: 'DELETE', path: logPath(day, prayer) });
    if (status) cancelRemindersFor(day, prayer).catch(() => undefined);
    schedulePrayerNotifications(place, next, settings).catch(() => undefined);
  }, [send, place, settings]);

  const setDayStatus = useCallback((day: string, status: PrayerStatus | null) => {
    const dayLog = { ...logRef.current[day] };
    for (const prayer of PRAYER_IDS) {
      if (status) dayLog[prayer] = status;
      else delete dayLog[prayer];
    }
    const next = { ...logRef.current, [day]: dayLog };
    logRef.current = next;
    setNotificationLog(next);
    setLog(next);
    saveJSON('log', next).catch(() => undefined);
    for (const prayer of PRAYER_IDS) {
      send(status ? { method: 'PUT', path: logPath(day, prayer), body: { status } } : { method: 'DELETE', path: logPath(day, prayer) });
      if (status) cancelRemindersFor(day, prayer).catch(() => undefined);
    }
    schedulePrayerNotifications(place, next, settings).catch(() => undefined);
  }, [send, place, settings]);

  const setReflection = useCallback((day: string, prayer: PrayerId, reflection: Reflection | null) => {
    setReflections((prev) => {
      const dayLog = { ...prev[day] };
      if (reflection) dayLog[prayer] = reflection;
      else delete dayLog[prayer];
      const next = { ...prev, [day]: dayLog };
      saveJSON('reflections', next).catch(() => undefined);
      return next;
    });
    send(
      reflection
        ? { method: 'PUT', path: reflectionPath(day, prayer), body: reflection }
        : { method: 'DELETE', path: reflectionPath(day, prayer) },
    );
  }, [send]);

  const updateSettings = useCallback(
    (patch: Partial<AppSettings>) => {
      const next = { ...latest.current.settings, ...patch };
      latest.current = { ...latest.current, settings: next };
      setSettings(next);
      saveJSON('settings', next).catch(() => undefined);
      send({ method: 'PUT', path: '/api/settings', body: next });
    },
    [send],
  );

  const value = useMemo(
    () => ({ ready, place, log, reflections, settings, setStatus, setDayStatus, setReflection, updateSettings, refreshLocation }),
    [ready, place, log, reflections, settings, setStatus, setDayStatus, setReflection, updateSettings, refreshLocation],
  );

  return <PrayerContext.Provider value={value}>{children}</PrayerContext.Provider>;
}

export function usePrayer(): PrayerContextValue {
  const ctx = useContext(PrayerContext);
  if (!ctx) throw new Error('usePrayer doit être utilisé dans PrayerProvider');
  return ctx;
}
