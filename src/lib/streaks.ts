import { addDays, dayKey, fromDayKey } from './dates';
import { PRAYER_IDS, PrayerId } from './prayers';

/** Ce que la personne a indiqué pour une prière. */
export type PrayerStatus = 'on_time' | 'late' | 'missed';

export type DayLog = Partial<Record<PrayerId, PrayerStatus>>;

/** Historique complet, indexé par jour (AAAA-MM-JJ). */
export type PrayerLog = Record<string, DayLog>;

/** Paliers successifs, en jours. */
export const GOALS = [3, 5, 7, 15, 30, 45, 90, 180, 365];

/**
 * Nombre de prières hors de leur temps qui fait sauter la série « régularité » dans une journée.
 * Avec 2 : une prière en retard est tolérée, la deuxième remet la série à zéro.
 */
export const LATE_LIMIT_PER_DAY = 2;

export type DayResult = 'pending' | 'ok' | 'broken';

/**
 * Série 5/5 : les 5 prières faites (à l'heure ou en retard).
 * `isPast` vaut vrai si la journée est terminée : une prière non renseignée compte alors comme manquée.
 */
export function completeDayResult(day: DayLog | undefined, isPast: boolean): DayResult {
  const statuses = PRAYER_IDS.map((id) => day?.[id]);
  if (statuses.some((s) => s === 'missed')) return 'broken';
  if (statuses.every((s) => s === 'on_time' || s === 'late')) return 'ok';
  return isPast ? 'broken' : 'pending';
}

/** Série régularité : les 5 prières faites, et moins de LATE_LIMIT_PER_DAY prières en retard. */
export function regularDayResult(day: DayLog | undefined, isPast: boolean): DayResult {
  const statuses = PRAYER_IDS.map((id) => day?.[id]);
  const late = statuses.filter((s) => s === 'late').length;
  if (late >= LATE_LIMIT_PER_DAY) return 'broken';
  return completeDayResult(day, isPast);
}

/**
 * Longueur de la série en cours, en jours consécutifs jusqu'à aujourd'hui.
 * Aujourd'hui compte s'il est déjà validé, ne casse rien s'il est encore en cours,
 * et remet la série à zéro dès qu'il est raté.
 */
export function currentStreak(
  log: PrayerLog,
  today: Date,
  rule: (day: DayLog | undefined, isPast: boolean) => DayResult,
): number {
  const todayResult = rule(log[dayKey(today)], false);
  if (todayResult === 'broken') return 0;
  let streak = todayResult === 'ok' ? 1 : 0;
  // On ne remonte pas avant le premier jour renseigné.
  const keys = Object.keys(log).sort();
  const firstKey = keys[0];
  let cursor = addDays(today, -1);
  while (firstKey && dayKey(cursor) >= firstKey) {
    if (rule(log[dayKey(cursor)], true) !== 'ok') break;
    streak += 1;
    cursor = addDays(cursor, -1);
  }
  return streak;
}

export type GoalProgress = {
  /** Palier visé (le prochain à atteindre). */
  target: number;
  /** Dernier palier atteint, ou 0. */
  reached: number;
  /** Avancement vers le palier visé, entre 0 et 1. */
  ratio: number;
};

export function goalProgress(streak: number): GoalProgress {
  const reached = [...GOALS].reverse().find((g) => streak >= g) ?? 0;
  const target = GOALS.find((g) => g > streak) ?? GOALS[GOALS.length - 1];
  const ratio = target === reached ? 1 : (streak - reached) / (target - reached);
  return { target, reached, ratio: Math.min(1, Math.max(0, ratio)) };
}

export type Streaks = {
  complete: number;
  regular: number;
};

export function computeStreaks(log: PrayerLog, today: Date): Streaks {
  return {
    complete: currentStreak(log, today, completeDayResult),
    regular: currentStreak(log, today, regularDayResult),
  };
}

/**
 * Plus longue série jamais atteinte, en jours consécutifs, jusqu'à aujourd'hui inclus.
 * Les jours passés non renseignés comptent comme ratés ; aujourd'hui compte seulement s'il est déjà validé.
 */
export function bestStreak(
  log: PrayerLog,
  today: Date,
  rule: (day: DayLog | undefined, isPast: boolean) => DayResult,
): number {
  const keys = Object.keys(log).sort();
  if (keys.length === 0) return 0;
  let best = 0;
  let run = 0;
  const todayKey = dayKey(today);
  for (let cursor = fromDayKey(keys[0]); dayKey(cursor) <= todayKey; cursor = addDays(cursor, 1)) {
    const k = dayKey(cursor);
    const result = rule(log[k], k !== todayKey);
    if (result === 'ok') {
      run += 1;
      best = Math.max(best, run);
    } else if (result === 'broken') {
      run = 0;
    }
  }
  return best;
}

export function computeBestStreaks(log: PrayerLog, today: Date): Streaks {
  return {
    complete: bestStreak(log, today, completeDayResult),
    regular: bestStreak(log, today, regularDayResult),
  };
}
