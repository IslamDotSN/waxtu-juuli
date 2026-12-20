/**
 * Plan des rappels : logique pure, sans Expo, pour pouvoir la tester.
 * Trois rappels possibles par prière :
 * - `avant` : quelques minutes avant l'entrée de la prière ;
 * - `heure` : à l'heure prévue par la personne (par défaut, l'heure proposée dans la plage) ;
 * - `dernier_appel` : peu avant la fin de la plage, seulement si la prière n'est pas encore cochée.
 */
import { PlannedTimes, plannedTime } from './plannedTimes';
import { PrayerInterval } from './schedule';
import { DayLog } from './streaks';
import type { PrayerId } from './prayers';

export type ReminderKind = 'avant' | 'heure' | 'dernier_appel';

export type ReminderSettings = {
  /** Minutes avant l'entrée. 0 ou null : pas de rappel « avant ». */
  beforeMinutes: number | null;
  /** Rappel à l'heure prévue pour la prière. */
  atPlanned: boolean;
  /** Minutes avant la fin de la plage. 0 ou null : pas de dernier appel. */
  lastCallMinutes: number | null;
  /** Prières sans aucun rappel. */
  muted: PrayerId[];
};

export const DEFAULT_REMINDERS: ReminderSettings = {
  beforeMinutes: 10,
  atPlanned: true,
  lastCallMinutes: 20,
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
};

/** iOS garde au plus 64 notifications locales en attente ; on garde une marge. */
export const IOS_PENDING_LIMIT = 60;

export function reminderId(day: string, prayer: PrayerId, kind: ReminderKind): string {
  return `${day}:${prayer}:${kind}`;
}

/** Rappels d'une journée, après `now`. */
export function planDay(
  day: string,
  intervals: PrayerInterval[],
  log: DayLog | undefined,
  settings: ReminderSettings,
  now: Date,
  planned: PlannedTimes = {},
): Reminder[] {
  const out: Reminder[] = [];
  const add = (prayer: PrayerId, kind: ReminderKind, at: Date, chosen?: boolean) => {
    if (at > now) out.push({ id: reminderId(day, prayer, kind), day, prayer, kind, at, ...(chosen === undefined ? {} : { chosen }) });
  };
  for (const w of intervals) {
    if (settings.muted.includes(w.id)) continue;
    const length = w.end.getTime() - w.start.getTime();
    if (settings.beforeMinutes) add(w.id, 'avant', new Date(w.start.getTime() - settings.beforeMinutes * 60_000));
    if (settings.atPlanned) {
      const p = plannedTime(w, planned);
      // Pas besoin de rappeler une prière déjà cochée.
      if (!log?.[w.id]) add(w.id, 'heure', p.at, !p.proposed);
    }
    // Dernier appel : pas si la prière est déjà cochée, ni si la plage est plus courte que le délai.
    if (settings.lastCallMinutes && !log?.[w.id] && length > settings.lastCallMinutes * 60_000) {
      add(w.id, 'dernier_appel', new Date(w.end.getTime() - settings.lastCallMinutes * 60_000));
    }
  }
  return out;
}

/** Garde les rappels les plus proches dans la limite iOS. */
export function keepSoonest(reminders: Reminder[], limit = IOS_PENDING_LIMIT): Reminder[] {
  return [...reminders].sort((a, b) => a.at.getTime() - b.at.getTime()).slice(0, limit);
}
