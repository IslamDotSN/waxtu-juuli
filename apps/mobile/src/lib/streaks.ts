import { addDays, dayKey, fromDayKey } from './dates';
import { weekStart } from './habits';
import { PRAYER_IDS, PrayerId } from './prayers';

/** Ce que la personne a indiqué pour une prière. `excused` : dispense, proposée seulement aux femmes. */
export type PrayerStatus = 'on_time' | 'late' | 'missed' | 'excused';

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

export type DayResult = 'pending' | 'ok' | 'excused' | 'broken';

/**
 * Série 5/5 : les 5 prières faites (à l'heure ou en retard).
 * `isPast` vaut vrai si la journée est terminée : une prière non renseignée compte alors comme manquée.
 * Une dispense n'est pas un échec : journée entièrement renseignée, sans prière manquée, avec au moins
 * une dispense → la série est en pause (`excused`).
 */
export function completeDayResult(day: DayLog | undefined, isPast: boolean): DayResult {
  const statuses = PRAYER_IDS.map((id) => day?.[id]);
  if (statuses.some((s) => s === 'missed')) return 'broken';
  if (statuses.every((s) => s === 'on_time' || s === 'late')) return 'ok';
  if (statuses.every((s) => s !== undefined) && statuses.some((s) => s === 'excused')) return 'excused';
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
 * Jour des Trésors : les 5 prières à l'heure. Un retard ou un oubli casse le cycle.
 * Une dispense met le jour en pause, sans le compter ni le casser.
 */
export function treasureDayResult(day: DayLog | undefined, isPast: boolean): DayResult {
  const statuses = PRAYER_IDS.map((id) => day?.[id]);
  if (statuses.some((s) => s === 'missed' || s === 'late')) return 'broken';
  if (statuses.every((s) => s === 'on_time')) return 'ok';
  if (statuses.every((s) => s !== undefined) && statuses.some((s) => s === 'excused')) return 'excused';
  return isPast ? 'broken' : 'pending';
}

type Rule = (day: DayLog | undefined, isPast: boolean) => DayResult;

type Walk = {
  /** Série en cours, en jours. */
  current: number;
  /** Plus longue série jamais atteinte. */
  best: number;
  /** Jours ratés que le jour de grâce a couverts (AAAA-MM-JJ). */
  grace: Set<string>;
};

/**
 * Parcourt l'historique du premier jour renseigné jusqu'à aujourd'hui.
 * Aujourd'hui compte s'il est déjà validé et ne casse rien s'il est encore en cours.
 *
 * Jour de grâce : le premier jour raté de chaque semaine (du lundi au dimanche) met la série en pause
 * au lieu de la casser. Il ne compte pas dans la série. Une série encore vide n'utilise pas la grâce.
 * Rien n'est enregistré : si la prière est rattrapée, la journée redevient valide et la grâce est rendue.
 */
function walk(log: PrayerLog, today: Date, rule: Rule): Walk {
  const out: Walk = { current: 0, best: 0, grace: new Set() };
  const firstKey = Object.keys(log).sort()[0];
  if (!firstKey) return out;
  const todayKey = dayKey(today);
  let graceWeek: string | null = null;
  for (let cursor = fromDayKey(firstKey); dayKey(cursor) <= todayKey; cursor = addDays(cursor, 1)) {
    const k = dayKey(cursor);
    const result = rule(log[k], k !== todayKey);
    if (result === 'ok') {
      out.current += 1;
      out.best = Math.max(out.best, out.current);
    } else if (result === 'broken') {
      const week = dayKey(weekStart(cursor));
      if (out.current > 0 && week !== graceWeek) {
        graceWeek = week;
        out.grace.add(k);
      } else {
        out.current = 0;
      }
    }
  }
  return out;
}

/** Jours couverts par la grâce, pour une règle donnée. */
export function graceDays(log: PrayerLog, today: Date, rule: Rule): Set<string> {
  return walk(log, today, rule).grace;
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

/** Ce qu'il reste à faire pour le prochain palier. */
export function goalText(streak: number): string {
  const { target } = goalProgress(streak);
  const left = target - streak;
  return left > 0
    ? `Encore ${left} ${left > 1 ? 'jours' : 'jour'} pour le palier de ${target} jours`
    : `Palier de ${target} jours atteint`;
}

export type Streaks = {
  complete: number;
  regular: number;
};

export function computeStreaks(log: PrayerLog, today: Date): Streaks {
  return {
    complete: walk(log, today, completeDayResult).current,
    regular: walk(log, today, regularDayResult).current,
  };
}

export function computeBestStreaks(log: PrayerLog, today: Date): Streaks {
  return {
    complete: walk(log, today, completeDayResult).best,
    regular: walk(log, today, regularDayResult).best,
  };
}

export type GraceNotice = {
  /** Jour couvert : hier. */
  day: string;
  /** Série gardée, en jours. */
  streak: number;
  /** Prières marquées « pas priée ». */
  missed: PrayerId[];
  /** Prières que la personne n'a pas indiquées. */
  unanswered: PrayerId[];
};

/** Le lendemain d'un oubli : ce que la grâce a protégé dans la série 5/5, ou null s'il n'y a rien à dire. */
export function graceNotice(log: PrayerLog, today: Date): GraceNotice | null {
  const day = dayKey(addDays(today, -1));
  if (!graceDays(log, today, completeDayResult).has(day)) return null;
  return {
    day,
    streak: walk(log, addDays(today, -1), completeDayResult).current,
    missed: PRAYER_IDS.filter((id) => log[day]?.[id] === 'missed'),
    unanswered: PRAYER_IDS.filter((id) => !log[day]?.[id]),
  };
}
