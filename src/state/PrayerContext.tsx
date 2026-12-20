import * as Location from 'expo-location';
import { AppState } from 'react-native';
import { createContext, ReactNode, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';

import { DAKAR, LatLng, PrayerId } from '@/lib/prayers';
import { PrayerLog, PrayerStatus } from '@/lib/streaks';

import { cancelLastCall, schedulePrayerNotifications } from './notifications';
import { loadJSON, saveJSON } from './storage';

type Place = LatLng & { city: string | null };

type PrayerContextValue = {
  ready: boolean;
  place: Place;
  log: PrayerLog;
  setStatus: (day: string, prayer: PrayerId, status: PrayerStatus | null) => void;
  refreshLocation: () => Promise<void>;
};

const PrayerContext = createContext<PrayerContextValue | null>(null);

const DEFAULT_PLACE: Place = { ...DAKAR, city: 'Dakar' };

export function PrayerProvider({ children }: { children: ReactNode }) {
  const [ready, setReady] = useState(false);
  const [place, setPlace] = useState<Place>(DEFAULT_PLACE);
  const [log, setLog] = useState<PrayerLog>({});


  const refreshLocation = useCallback(async () => {
    const perm = await Location.requestForegroundPermissionsAsync();
    if (!perm.granted) return;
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
  }, []);

  useEffect(() => {
    (async () => {
      const [savedPlace, savedLog] = await Promise.all([
        loadJSON<Place>('place', DEFAULT_PLACE),
        loadJSON<PrayerLog>('log', {}),
      ]);
      setPlace(savedPlace);
      setLog(savedLog);
      setReady(true);
      // Puis on met à jour la position en arrière-plan.
      await refreshLocation().catch(() => undefined);
    })();
  }, [refreshLocation]);

  // Les rappels sont reprogrammés quand la position change (et à l'ouverture).
  // On lit le journal du moment sans relancer la programmation à chaque coche.
  const logRef = useRef(log);
  useEffect(() => {
    logRef.current = log;
  }, [log]);
  useEffect(() => {
    if (!ready) return;
    const reschedule = () => schedulePrayerNotifications(place, logRef.current).catch(() => undefined);
    reschedule();
    // Retour dans l'app : le fuseau a pu changer (voyage) et les jours programmés avancent.
    const sub = AppState.addEventListener('change', (s) => {
      if (s === 'active') reschedule();
    });
    return () => sub.remove();
  }, [ready, place]);

  const setStatus = useCallback((day: string, prayer: PrayerId, status: PrayerStatus | null) => {
    setLog((prev) => {
      const dayLog = { ...prev[day] };
      if (status) dayLog[prayer] = status;
      else delete dayLog[prayer];
      const next = { ...prev, [day]: dayLog };
      saveJSON('log', next).catch(() => undefined);
      return next;
    });
    if (status) cancelLastCall(day, prayer).catch(() => undefined);
  }, []);

  const value = useMemo(
    () => ({ ready, place, log, setStatus, refreshLocation }),
    [ready, place, log, setStatus, refreshLocation],
  );

  return <PrayerContext.Provider value={value}>{children}</PrayerContext.Provider>;
}

export function usePrayer(): PrayerContextValue {
  const ctx = useContext(PrayerContext);
  if (!ctx) throw new Error('usePrayer doit être utilisé dans PrayerProvider');
  return ctx;
}
