/**
 * Bilans après la prière (khushu et lieu) et objectif hebdomadaire de prière à la mosquée.
 * Logique pure, sans Expo, pour pouvoir la tester.
 */
import { addDays, dayKey, fromDayKey } from './dates';
import { PRAYER_IDS, PrayerId } from './prayers';

/** Où la prière a été faite. `group` : en groupe ailleurs qu'à la mosquée (à la maison, au travail…). */
export type PrayPlace = 'mosque' | 'group' | 'alone';

/** Concentration notée de 1 (absent) à 5 (pleinement présent), au début, au milieu et à la fin. */
export type KhushuScore = { start: number; middle: number; end: number };

export type KhushuPhase = keyof KhushuScore;
export const PHASES: KhushuPhase[] = ['start', 'middle', 'end'];

export type Reflection = {
  place?: PrayPlace;
  /** `unsure` : la personne ne se souvient plus (bilan fait après coup). */
  khushu?: KhushuScore | 'unsure';
};

export type DayReflections = Partial<Record<PrayerId, Reflection>>;

/** Bilans indexés par jour (AAAA-MM-JJ), comme le journal des prières. */
export type ReflectionLog = Record<string, DayReflections>;

export type Gender = 'm' | 'f';

export type KhushuSettings = {
  enabled: boolean;
  /** Prières pour lesquelles on demande le bilan. */
  prayers: PrayerId[];
};

export type MosqueSettings = {
  enabled: boolean;
  name: string;
  /** Minutes de trajet jusqu'à la mosquée. */
  travelMinutes: number;
  /** Prières (à la mosquée, ou en groupe pour une femme) visées par semaine. */
  weeklyGoal: number;
  /** Prières pour lesquelles on prévient quand il faut partir. */
  alertPrayers: PrayerId[];
};

export const DEFAULT_KHUSHU: KhushuSettings = { enabled: false, prayers: ['fadjr', 'guewe'] };

export const DEFAULT_MOSQUE: MosqueSettings = {
  enabled: false,
  name: '',
  travelMinutes: 5,
  weeklyGoal: 3,
  alertPrayers: ['fadjr', 'guewe'],
};

/** Faut-il proposer un bilan après cette prière ? */
export function wantsReflection(khushu: KhushuSettings, mosque: MosqueSettings, prayer: PrayerId): boolean {
  return mosque.enabled || (khushu.enabled && khushu.prayers.includes(prayer));
}

/** Paliers de l'objectif hebdomadaire, en prières par semaine. 35 = toutes. */
export const MOSQUE_GOALS = [3, 5, 7, 10, 15, 20, 35];

/** Semaines d'affilée à l'objectif avant de proposer le palier suivant. */
export const WEEKS_TO_LEVEL_UP = 3;

/** Marge pour arriver avant la première takbir. */
export const ARRIVAL_MARGIN_MIN = 5;

/** Lieux qui comptent pour l'objectif : la mosquée, ou toute prière en groupe pour une femme. */
export function countedPlaces(gender: Gender | null): PrayPlace[] {
  return gender === 'f' ? ['mosque', 'group'] : ['mosque'];
}

export function isScore(k: Reflection['khushu']): k is KhushuScore {
  return typeof k === 'object' && k !== null;
}

/** Lundi (à midi) de la semaine de `date`. */
export function weekStart(date: Date): Date {
  const d = new Date(date);
  d.setHours(12, 0, 0, 0);
  return addDays(d, -((d.getDay() + 6) % 7));
}

/** Les 7 clés de jour d'une semaine, du lundi au dimanche. */
export function weekKeys(date: Date): string[] {
  const monday = weekStart(date);
  return Array.from({ length: 7 }, (_, i) => dayKey(addDays(monday, i)));
}

/** Nombre de prières de la semaine faites dans l'un des lieux donnés. */
export function weekCount(log: ReflectionLog, date: Date, places: PrayPlace[], prayers: PrayerId[] = PRAYER_IDS): number {
  let n = 0;
  for (const k of weekKeys(date)) {
    for (const id of prayers) {
      const p = log[k]?.[id]?.place;
      if (p && places.includes(p)) n += 1;
    }
  }
  return n;
}

/**
 * Semaines terminées d'affilée où l'objectif a été atteint, juste avant la semaine de `today`.
 * Ne remonte pas avant le premier bilan.
 */
export function weeksAtGoal(log: ReflectionLog, today: Date, goal: number, places: PrayPlace[]): number {
  const keys = Object.keys(log).sort();
  if (!keys.length) return 0;
  const first = weekStart(fromDayKey(keys[0]));
  let cursor = addDays(weekStart(today), -7);
  let n = 0;
  while (cursor >= first && weekCount(log, cursor, places) >= goal) {
    n += 1;
    cursor = addDays(cursor, -7);
  }
  return n;
}

export function nextMosqueGoal(goal: number): number | null {
  return MOSQUE_GOALS.find((g) => g > goal) ?? null;
}

/**
 * Série de bilans : jours consécutifs avec au moins un bilan de khushu noté (ou « je ne sais plus »).
 * Aujourd'hui compte s'il a un bilan, sans casser la série sinon.
 */
export function reflectionStreak(log: ReflectionLog, today: Date): number {
  const has = (k: string) => Object.values(log[k] ?? {}).some((r) => r?.khushu !== undefined);
  let n = has(dayKey(today)) ? 1 : 0;
  let cursor = addDays(today, -1);
  while (has(dayKey(cursor))) {
    n += 1;
    cursor = addDays(cursor, -1);
  }
  return n;
}

export type KhushuAverage = KhushuScore & { count: number };

/** Moyennes début / milieu / fin sur des jours donnés, éventuellement pour une seule prière. */
export function khushuAverage(log: ReflectionLog, days: string[], prayer?: PrayerId): KhushuAverage | null {
  const sum = { start: 0, middle: 0, end: 0 };
  let count = 0;
  for (const k of days) {
    for (const id of prayer ? [prayer] : PRAYER_IDS) {
      const s = log[k]?.[id]?.khushu;
      if (!isScore(s)) continue;
      sum.start += s.start;
      sum.middle += s.middle;
      sum.end += s.end;
      count += 1;
    }
  }
  if (!count) return null;
  return { start: sum.start / count, middle: sum.middle / count, end: sum.end / count, count };
}

/** Les `n` derniers jours jusqu'à `today` inclus. */
export function lastDays(today: Date, n: number): string[] {
  return Array.from({ length: n }, (_, i) => dayKey(addDays(today, i - n + 1)));
}

export function overall(s: KhushuScore): number {
  return (s.start + s.middle + s.end) / 3;
}

/** Moment de la prière où la concentration est la plus basse. */
export function weakestPhase(s: KhushuScore): KhushuPhase {
  return PHASES.reduce((a, b) => (s[b] < s[a] ? b : a));
}

/** Heure à laquelle partir pour être à la mosquée avant `prayAt`. */
export function departureTime(prayAt: Date, travelMinutes: number): Date {
  return new Date(prayAt.getTime() - (travelMinutes + ARRIVAL_MARGIN_MIN) * 60_000);
}

export function formatAverage(v: number): string {
  return v.toFixed(1).replace('.', ',');
}
