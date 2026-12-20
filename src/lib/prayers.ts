import { addDays, dayKey } from './dates';
import { getDaySchedule } from './schedule';

export type PrayerId = 'fadjr' | 'tisbar' | 'takussan' | 'timis' | 'guewe';

export const PRAYER_IDS: PrayerId[] = ['fadjr', 'tisbar', 'takussan', 'timis', 'guewe'];

export const PRAYER_INFO: Record<PrayerId, { name: string; arabic: string; icon: string }> = {
  fadjr: { name: 'Fadjr', arabic: 'Fajr', icon: 'subah-prayer' },
  tisbar: { name: 'Tisbar', arabic: 'Dhuhr', icon: 'zuhar-prayer' },
  takussan: { name: 'Takussan', arabic: 'Asr', icon: 'ramadan-sunrise' },
  timis: { name: 'Timis', arabic: 'Maghrib', icon: 'maghrib-prayer' },
  guewe: { name: 'Guéwé', arabic: 'Isha', icon: 'isha-prayer' },
};

/** Comment afficher le nom des prières. */
export type NameMode = 'wolof' | 'arabe' | 'les_deux';

export function prayerName(id: PrayerId, mode: NameMode = 'wolof'): string {
  const { name, arabic } = PRAYER_INFO[id];
  if (mode === 'arabe') return arabic;
  if (mode === 'les_deux') return `${name} (${arabic})`;
  return name;
}

/** Plage de prière : de l'entrée de la prière jusqu'à la fin de son temps. */
export type PrayerWindow = {
  id: PrayerId;
  start: Date;
  end: Date;
};

export type LatLng = { latitude: number; longitude: number };

/** Dakar, utilisé tant que la position n'est pas connue. */
export const DAKAR: LatLng = { latitude: 14.6928, longitude: -17.4467 };

/** Fuseau du téléphone (les heures affichées sont celles du téléphone). */
function deviceTimeZone(): string {
  return Intl.DateTimeFormat().resolvedOptions().timeZone ?? 'Africa/Dakar';
}

/**
 * Les 5 plages d'une journée (calcul détaillé dans `schedule.ts`) :
 * Fadjr jusqu'au lever du soleil, Tisbar jusqu'à Takussan, Takussan jusqu'au coucher (Timis),
 * Timis jusqu'à Guéwé, Guéwé jusqu'à la fin du premier tiers de la nuit.
 */
export function getPrayerWindows(coords: LatLng, date: Date): PrayerWindow[] {
  // Midi : toujours après le Fadjr, donc dans la journée de prière de `date`.
  const noon = new Date(date);
  noon.setHours(12, 0, 0, 0);
  return getDaySchedule(coords.latitude, coords.longitude, noon, deviceTimeZone()).intervals.map(
    ({ id, start, end }) => ({ id, start, end }),
  );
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
 * Entre minuit et le Fadjr, on est encore dans la journée d'hier (Guéwé peut encore y être indiquée).
 */
export function prayerDay(coords: LatLng, now: Date): Date {
  const { day } = getDaySchedule(coords.latitude, coords.longitude, now, deviceTimeZone());
  return dayKey(now) === day ? now : addDays(now, -1);
}
