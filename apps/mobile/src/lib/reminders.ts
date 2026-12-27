/**
 * Plan des rappels : logique pure, sans Expo, pour pouvoir la tester.
 * Rappels possibles par prière :
 * - `avant` : quelques minutes avant l'entrée de la plage ;
 * - `entree` : à l'entrée, au début de la plage ;
 * - `avant_heure` : 5 ou 10 minutes avant l'heure choisie ou proposée ;
 * - `heure` : à l'heure prévue par la personne (par défaut, l'heure proposée dans la plage) ;
 * - `durant` : au milieu de la plage ;
 * - `resume` : le résumé du soir, une heure après l'entrée de Guéwé, une fois par jour ;
 * - `dernier_appel` : peu avant la fin de la plage, seulement si la prière n'est pas encore cochée.
 */
import { departureTime, Gender, MosqueSettings } from './habits';
import { PlannedTimes, plannedTime } from './plannedTimes';
import { PrayerInterval } from './schedule';
import { DayLog } from './streaks';
import type { PrayerId } from './prayers';

/** `depart` : il est temps de partir pour prier à la mosquée. */
export type ReminderKind = 'avant' | 'entree' | 'avant_heure' | 'heure' | 'durant' | 'dernier_appel' | 'depart' | 'resume';

export type ReminderSettings = {
  /** Minutes avant l'entrée. 0 ou null : pas de rappel « avant ». */
  beforeMinutes: number | null;
  /** Rappel à l'entrée, au début de la plage. */
  atEntry: boolean;
  /** Minutes avant l'heure choisie ou proposée. 0 ou null : pas de rappel. */
  beforePlannedMinutes: number | null;
  /** Rappel à l'heure prévue pour la prière. */
  atPlanned: boolean;
  /** Rappel au milieu de la plage. */
  during: boolean;
  /** Minutes avant la fin de la plage. 0 ou null : pas de dernier appel. */
  lastCallMinutes: number | null;
  /** Résumé du soir. */
  evening: boolean;
  /** Prières sans aucun rappel. */
  muted: PrayerId[];
};

export const DEFAULT_REMINDERS: ReminderSettings = {
  beforeMinutes: 10,
  atEntry: true,
  beforePlannedMinutes: 10,
  atPlanned: true,
  during: true,
  lastCallMinutes: 20,
  evening: true,
  muted: [],
};

export type Reminder = {
  /** Identifiant stable, pour pouvoir annuler un rappel précis : `2026-12-19:tisbar:dernier_appel`. */
  id: string;
  day: string;
  prayer: PrayerId;
  kind: ReminderKind;
  at: Date;
  /** Pour `heure` : vrai si la personne a choisi cette heure elle-même. */
  chosen?: boolean;
  /** Pour `depart` : vrai le vendredi pour Tisbar (Al-Jumu'a). */
  jumua?: boolean;
};

/** iOS garde au plus 64 notifications locales en attente ; on garde une marge. */
export const IOS_PENDING_LIMIT = 60;

/** Si deux rappels tombent au même moment, on garde le plus précis. */
const KIND_PRIORITY: Record<ReminderKind, number> = {
  heure: 6,
  entree: 5,
  avant_heure: 4,
  durant: 3,
  dernier_appel: 2,
  avant: 1,
  depart: 0,
  resume: 0,
};

export function reminderId(day: string, prayer: PrayerId, kind: ReminderKind): string {
  return `${day}:${prayer}:${kind}`;
}

const DURING_WINDOW: ReminderKind[] = ['entree', 'avant_heure', 'heure', 'durant', 'depart', 'dernier_appel'];

/** Un rappel de plage n'a plus lieu d'être dès que la prière est cochée. */
export function reminderStillNeeded(id: string, log: { [day: string]: DayLog | undefined }): boolean {
  const [day, prayer, kind] = id.split(':');
  if (!day || !prayer || !kind) return true;
  if (!DURING_WINDOW.includes(kind as ReminderKind)) return true;
  return !log[day]?.[prayer as PrayerId];
}

/** Rappels d'une journée, après `now`. */
export function planDay(
  day: string,
  intervals: PrayerInterval[],
  log: DayLog | undefined,
  settings: ReminderSettings,
  now: Date,
  planned: PlannedTimes = {},
  timeZone?: string,
): Reminder[] {
  const out: Reminder[] = [];
  const add = (prayer: PrayerId, kind: ReminderKind, at: Date, chosen?: boolean) => {
    if (at > now) out.push({ id: reminderId(day, prayer, kind), day, prayer, kind, at, ...(chosen === undefined ? {} : { chosen }) });
  };
  for (const w of intervals) {
    if (settings.muted.includes(w.id)) continue;
    const length = w.end.getTime() - w.start.getTime();
    const done = !!log?.[w.id];
    if (settings.beforeMinutes) add(w.id, 'avant', new Date(w.start.getTime() - settings.beforeMinutes * 60_000));
    if (settings.atEntry && !done) add(w.id, 'entree', w.start);
    const p = plannedTime(w, planned, timeZone);
    if (settings.beforePlannedMinutes && !done) {
      add(w.id, 'avant_heure', new Date(p.at.getTime() - settings.beforePlannedMinutes * 60_000));
    }
    // Pas besoin de rappeler une prière déjà cochée.
    if (settings.atPlanned && !done) add(w.id, 'heure', p.at, !p.proposed);
    if (settings.during && !done && length > 0) {
      add(w.id, 'durant', new Date(w.start.getTime() + Math.floor(length / 2)));
    }
    // Dernier appel : pas si la prière est déjà cochée, ni si la plage est plus courte que le délai.
    if (settings.lastCallMinutes && !done && length > settings.lastCallMinutes * 60_000) {
      add(w.id, 'dernier_appel', new Date(w.end.getTime() - settings.lastCallMinutes * 60_000));
    }
  }
  return dropSameMoment(out);
}

/** Garde un seul rappel par prière et par instant. */
function dropSameMoment(reminders: Reminder[]): Reminder[] {
  const best = new Map<string, Reminder>();
  for (const r of reminders) {
    const key = `${r.prayer}:${r.at.getTime()}`;
    const current = best.get(key);
    if (!current || KIND_PRIORITY[r.kind] > KIND_PRIORITY[current.kind]) best.set(key, r);
  }
  return [...best.values()].sort((a, b) => a.at.getTime() - b.at.getTime());
}

/** Garde les rappels les plus proches dans la limite iOS. */
export function keepSoonest(reminders: Reminder[], limit = IOS_PENDING_LIMIT): Reminder[] {
  return [...reminders].sort((a, b) => a.at.getTime() - b.at.getTime()).slice(0, limit);
}

/**
 * Alertes « Pars maintenant » : à l'heure prévue de la prière, moins le trajet, moins une marge.
 * Le vendredi, Tisbar (Al-Jumu'a) est toujours prévenu, sauf pour une femme pour qui il n'est pas obligatoire.
 */
export function planDepartures(
  day: string,
  intervals: PrayerInterval[],
  log: DayLog | undefined,
  mosque: MosqueSettings,
  gender: Gender | null,
  now: Date,
  planned: PlannedTimes = {},
  timeZone?: string,
): Reminder[] {
  if (!mosque.enabled) return [];
  const [y, m, d] = day.split('-').map(Number);
  const friday = new Date(y, m - 1, d, 12).getDay() === 5;
  const out: Reminder[] = [];
  for (const w of intervals) {
    const jumua = friday && w.id === 'tisbar' && gender !== 'f';
    if (!jumua && !mosque.alertPrayers.includes(w.id)) continue;
    if (log?.[w.id]) continue;
    const at = departureTime(plannedTime(w, planned, timeZone).at, mosque.travelMinutes);
    if (at > now) out.push({ id: reminderId(day, w.id, 'depart'), day, prayer: w.id, kind: 'depart', at, ...(jumua ? { jumua } : {}) });
  }
  return out;
}

/** Délai entre l'entrée de Guéwé et le résumé du soir. */
export const EVENING_DELAY_MIN = 60;

/**
 * Résumé du soir. Rien si la personne l'a déjà lu (`seenDay`), ni pour une journée entièrement dispensée.
 */
export function planEvening(
  day: string,
  intervals: PrayerInterval[],
  log: DayLog | undefined,
  settings: ReminderSettings,
  seenDay: string | null,
  now: Date,
): Reminder[] {
  const guewe = intervals.find((w) => w.id === 'guewe');
  if (!settings.evening || !guewe || seenDay === day) return [];
  if (intervals.every((w) => log?.[w.id] === 'excused')) return [];
  const at = new Date(guewe.start.getTime() + EVENING_DELAY_MIN * 60_000);
  return at > now ? [{ id: reminderId(day, 'guewe', 'resume'), day, prayer: 'guewe', kind: 'resume', at }] : [];
}

/** Jour du résumé annoncé par une notification, ou null si c'est un autre rappel. */
export function eveningDayOf(id: string): string | null {
  const [day, , kind] = id.split(':');
  return kind === 'resume' ? day : null;
}
