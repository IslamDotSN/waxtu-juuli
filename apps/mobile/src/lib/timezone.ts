import tzlookup from 'tz-lookup';

import { calendarDay } from './schedule';

/** Fuseau du téléphone, utilisé seulement si le lieu n'en a pas. */
export function deviceTimeZone(): string {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone || 'Africa/Dakar';
  } catch {
    return 'Africa/Dakar';
  }
}

export function isValidTimeZone(timeZone: string): boolean {
  try {
    Intl.DateTimeFormat('en-US', { timeZone }).format(new Date());
    return true;
  } catch {
    return false;
  }
}

type PlaceLike = { latitude: number; longitude: number; timezone?: string | null };

/** Fuseau IANA du lieu : celui enregistré, sinon déduit des coordonnées. */
export function timeZoneFor(place: PlaceLike): string {
  if (place.timezone && isValidTimeZone(place.timezone)) return place.timezone;
  try {
    const guessed = tzlookup(place.latitude, place.longitude);
    if (guessed && isValidTimeZone(guessed)) return guessed;
  } catch {
    // Coordonnées hors plage : on retombe sur le téléphone.
  }
  return deviceTimeZone();
}

let currentPlaceTimeZone = deviceTimeZone();

/** Le lieu courant de l'app : les heures et les jours suivent ce fuseau. */
export function setPlaceTimeZone(timeZone: string): void {
  currentPlaceTimeZone = isValidTimeZone(timeZone) ? timeZone : deviceTimeZone();
}

export function placeTimeZone(): string {
  return currentPlaceTimeZone;
}

function part(parts: Intl.DateTimeFormatPart[], type: Intl.DateTimeFormatPartTypes): number {
  return Number(parts.find((p) => p.type === type)?.value);
}

/** Instant UTC qui correspond à une heure civile dans `timeZone`. */
export function zonedLocalToUtc(
  y: number,
  m: number,
  d: number,
  hour: number,
  minute: number,
  second: number,
  timeZone: string,
): Date {
  const utcGuess = Date.UTC(y, m - 1, d, hour, minute, second);
  const offsetAt = (instant: number) => {
    const parts = new Intl.DateTimeFormat('en-US', {
      timeZone,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hourCycle: 'h23',
    }).formatToParts(new Date(instant));
    const asUTC = Date.UTC(
      part(parts, 'year'),
      part(parts, 'month') - 1,
      part(parts, 'day'),
      part(parts, 'hour'),
      part(parts, 'minute'),
      part(parts, 'second'),
    );
    return asUTC - instant;
  };
  const first = utcGuess - offsetAt(utcGuess);
  return new Date(utcGuess - offsetAt(first));
}

/** Midi du jour civil de `date` dans `timeZone` : toujours après le Fadjr. */
export function zonedNoon(date: Date, timeZone: string): Date {
  const { y, m, d } = calendarDay(date, timeZone);
  return zonedLocalToUtc(y, m, d, 12, 0, 0, timeZone);
}
