import { CalculationMethod, Coordinates, Madhab, PrayerTimes } from 'adhan';

import { addDays } from './dates';

export type PrayerId = 'fadjr' | 'tisbar' | 'takussan' | 'timis' | 'guewe';

export const PRAYER_IDS: PrayerId[] = ['fadjr', 'tisbar', 'takussan', 'timis', 'guewe'];

export const PRAYER_INFO: Record<PrayerId, { name: string; icon: string }> = {
  fadjr: { name: 'Fadjr', icon: 'subah-prayer' },
  tisbar: { name: 'Tisbar', icon: 'zuhar-prayer' },
  takussan: { name: 'Takussan', icon: 'ramadan-sunrise' },
  timis: { name: 'Timis', icon: 'maghrib-prayer' },
  guewe: { name: 'Guéwé', icon: 'isha-prayer' },
};

/** Plage de prière : de l'entrée de la prière jusqu'à la fin de son temps. */
export type PrayerWindow = {
  id: PrayerId;
  start: Date;
  end: Date;
};

export type LatLng = { latitude: number; longitude: number };

/** Dakar, utilisé tant que la position n'est pas connue. */
export const DAKAR: LatLng = { latitude: 14.6928, longitude: -17.4467 };

function computeTimes(coords: LatLng, date: Date): PrayerTimes {
  const params = CalculationMethod.MuslimWorldLeague();
  // Rite malékite : l'ombre égale à la hauteur de l'objet (même calcul que « Shafi » dans adhan).
  params.madhab = Madhab.Shafi;
  return new PrayerTimes(new Coordinates(coords.latitude, coords.longitude), date, params);
}

/**
 * Les 5 plages d'une journée :
 * Fadjr jusqu'au lever du soleil, Tisbar jusqu'à Takussan, Takussan jusqu'au coucher (Timis),
 * Timis jusqu'à Guéwé, Guéwé jusqu'au Fadjr du lendemain.
 */
export function getPrayerWindows(coords: LatLng, date: Date): PrayerWindow[] {
  const t = computeTimes(coords, date);
  const tomorrow = computeTimes(coords, addDays(date, 1));
  return [
    { id: 'fadjr', start: t.fajr, end: t.sunrise },
    { id: 'tisbar', start: t.dhuhr, end: t.asr },
    { id: 'takussan', start: t.asr, end: t.maghrib },
    { id: 'timis', start: t.maghrib, end: t.isha },
    { id: 'guewe', start: t.isha, end: tomorrow.fajr },
  ];
}

export type WindowState = 'upcoming' | 'open' | 'closed';

export function windowState(w: PrayerWindow, now: Date): WindowState {
  if (now < w.start) return 'upcoming';
  if (now < w.end) return 'open';
  return 'closed';
}

/** Prochaine entrée de prière après `now` (aujourd'hui ou demain). */
export function nextPrayer(coords: LatLng, now: Date): PrayerWindow {
  const candidates = [...getPrayerWindows(coords, now), ...getPrayerWindows(coords, addDays(now, 1))];
  return candidates.find((w) => w.start > now) ?? candidates[candidates.length - 1];
}

/**
 * Journée de prière en cours : elle commence au Fadjr.
 * Entre minuit et le Fadjr, on est encore dans la journée d'hier (Guéwé est toujours ouverte).
 */
export function prayerDay(coords: LatLng, now: Date): Date {
  const today = computeTimes(coords, now);
  return now < today.fajr ? addDays(now, -1) : now;
}
