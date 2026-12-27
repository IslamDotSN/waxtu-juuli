import { calendarDay } from './schedule';
import { placeTimeZone, zonedLocalToUtc } from './timezone';

const pad = (n: number) => String(n).padStart(2, '0');

/** Clé de jour AAAA-MM-JJ dans le fuseau du lieu (celui du téléphone par défaut). */
export function dayKey(date: Date, timeZone = placeTimeZone()): string {
  const { y, m, d } = calendarDay(date, timeZone);
  return `${y}-${pad(m)}-${pad(d)}`;
}

/** Date à midi dans le fuseau, pour une clé AAAA-MM-JJ (midi évite les soucis de changement d'heure). */
export function fromDayKey(key: string, timeZone = placeTimeZone()): Date {
  const [y, m, d] = key.split('-').map(Number);
  return zonedLocalToUtc(y, m, d, 12, 0, 0, timeZone);
}

export function addDays(date: Date, days: number): Date {
  const copy = new Date(date);
  copy.setDate(copy.getDate() + days);
  return copy;
}

export function formatTime(date: Date, timeZone = placeTimeZone()): string {
  return new Intl.DateTimeFormat('en-GB', {
    timeZone,
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  }).format(date);
}

/** Durée restante au format HH:MM:SS. */
export function formatCountdown(ms: number): string {
  const total = Math.max(0, Math.floor(ms / 1000));
  const h = String(Math.floor(total / 3600)).padStart(2, '0');
  const m = String(Math.floor((total % 3600) / 60)).padStart(2, '0');
  const s = String(total % 60).padStart(2, '0');
  return `${h}:${m}:${s}`;
}
