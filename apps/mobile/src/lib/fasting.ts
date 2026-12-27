import i18n, { formatDate, weekdayLong } from '@/i18n';

import { addDays, dayKey, fromDayKey } from './dates';

/** Jours notés comme jeûnés, indexés par AAAA-MM-JJ. */
export type FastLog = Record<string, boolean>;

/**
 * Plan de jeûne hors Ramadan.
 * `weekdays` : jours de la semaine (0 = dimanche), jusqu'à une date ou sans fin.
 * `count` : un nombre de jours à partir d'une date, d'affilée ou un jour sur deux.
 */
export type FastPlan =
  | { kind: 'weekdays'; weekdays: number[]; start: string; end: string | null }
  | {
      kind: 'count';
      start: string;
      days: number;
      rhythm: 'consecutive' | 'alternate';
      /** Jours de la semaine sans jeûne (0 = dimanche). Absent sur les anciens plans. */
      skipWeekdays?: number[];
    };

const hijri = new Intl.DateTimeFormat('en-u-ca-islamic-umalqura', {
  day: 'numeric',
  month: 'numeric',
  year: 'numeric',
});

/** Midi local, pour comparer des jours sans l'heure. */
export function noon(date: Date): Date {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate(), 12);
}

/** Écart en jours civils entre deux dates. */
export function daysBetween(from: Date, to: Date): number {
  return Math.round((fromDayKey(dayKey(to)).getTime() - fromDayKey(dayKey(from)).getTime()) / 86_400_000);
}

export function hijriParts(date: Date): { year: number; month: number; day: number } {
  const parts = hijri.formatToParts(date);
  const read = (type: Intl.DateTimeFormatPartTypes) => Number(parts.find((part) => part.type === type)?.value);
  return { year: read('year'), month: read('month'), day: read('day') };
}

export function isRamadanDay(date: Date): boolean {
  return hijriParts(date).month === 9;
}

/**
 * Ramadan en cours, sinon le prochain.
 * Les dates suivent le calendrier Umm al-Qura ; l'observation locale peut décaler d'un jour.
 */
export function ramadanSpan(today: Date): { start: Date; end: Date } {
  let cursor = noon(today);
  if (isRamadanDay(cursor)) {
    while (isRamadanDay(addDays(cursor, -1))) cursor = addDays(cursor, -1);
  } else {
    for (let i = 0; i < 400 && !isRamadanDay(cursor); i += 1) cursor = addDays(cursor, 1);
  }
  const start = cursor;
  let end = start;
  while (isRamadanDay(addDays(end, 1))) end = addDays(end, 1);
  return { start, end };
}

export type RamadanStatus = {
  start: Date;
  end: Date;
  /** Jours restants, aujourd'hui compris, pendant Ramadan. */
  remaining: number;
  /** Jours avant le début, hors Ramadan. */
  untilStart: number;
  phase: 'before' | 'during' | 'after';
};

export function ramadanStatus(today: Date): RamadanStatus {
  const day = noon(today);
  const { start, end } = ramadanSpan(day);
  if (dayKey(day) < dayKey(start)) {
    return { start, end, remaining: 0, untilStart: daysBetween(day, start), phase: 'before' };
  }
  if (dayKey(day) > dayKey(end)) {
    return { start, end, remaining: 0, untilStart: 0, phase: 'after' };
  }
  return {
    start,
    end,
    remaining: daysBetween(day, end) + 1,
    untilStart: 0,
    phase: 'during',
  };
}

/** Vrai si ce jour fait partie du plan. */
export function isPlanned(plan: FastPlan | null, date: Date): boolean {
  if (!plan) return false;
  const key = dayKey(date);
  if (plan.kind === 'weekdays') {
    if (key < plan.start) return false;
    if (plan.end && key > plan.end) return false;
    return plan.weekdays.includes(date.getDay());
  }
  if (key < plan.start) return false;
  return countPlanDays(plan).includes(key);
}

/** Jours prévus d'un plan par nombre de jours, en sautant les jours de la semaine exclus. */
export function countPlanDays(plan: Extract<FastPlan, { kind: 'count' }>): string[] {
  const skip = new Set(plan.skipWeekdays ?? []);
  const planned: string[] = [];
  let cursor = fromDayKey(plan.start);
  for (let offset = 0; offset < 800 && planned.length < plan.days; offset += 1) {
    const slot = plan.rhythm === 'consecutive' || offset % 2 === 0;
    if (slot && !skip.has(cursor.getDay())) planned.push(dayKey(cursor));
    cursor = addDays(cursor, 1);
  }
  return planned;
}

/**
 * Série en cours.
 * Sans plan, ce sont les jours civils consécutifs jeûnés.
 * Avec un plan, seuls les jours prévus comptent : un jour de repos ne casse pas la série.
 * Aujourd'hui ne casse rien tant qu'il n'est pas terminé.
 */
export function fastingStreak(log: FastLog, today: Date, planned: ((date: Date) => boolean) | null): number {
  const counts = planned ?? (() => true);
  let cursor = noon(today);
  if (counts(cursor) && !log[dayKey(cursor)]) cursor = addDays(cursor, -1);

  let streak = 0;
  for (let i = 0; i < 800; i += 1) {
    if (!counts(cursor)) {
      cursor = addDays(cursor, -1);
      continue;
    }
    if (!log[dayKey(cursor)]) break;
    streak += 1;
    cursor = addDays(cursor, -1);
  }
  return streak;
}

/** Série de Ramadan : les jours de Ramadan jeûnés d'affilée. Hors Ramadan, la série du dernier jour. */
export function ramadanStreak(log: FastLog, today: Date): number {
  const day = noon(today);
  if (isRamadanDay(day)) return fastingStreak(log, day, isRamadanDay);

  const { start, end } = ramadanSpan(day);
  if (dayKey(day) < dayKey(start)) {
    // Avant ce Ramadan : reprendre la série à la fin du Ramadan précédent.
    let cursor = addDays(start, -1);
    for (let i = 0; i < 400 && !isRamadanDay(cursor); i += 1) cursor = addDays(cursor, -1);
    if (!isRamadanDay(cursor)) return 0;
    return fastingStreak(log, cursor, isRamadanDay);
  }
  return fastingStreak(log, end, isRamadanDay);
}

export function fastedCount(log: FastLog, from?: Date, to?: Date): number {
  return Object.entries(log).filter(([key, done]) => {
    if (!done) return false;
    if (from && key < dayKey(from)) return false;
    if (to && key > dayKey(to)) return false;
    return true;
  }).length;
}

export function planSummary(plan: FastPlan): string {
  if (plan.kind === 'weekdays') {
    const days = [...plan.weekdays]
      .sort((a, b) => ((a + 6) % 7) - ((b + 6) % 7))
      .map((day) => weekdayLong(day));
    const list =
      days.length === 1 ? days[0] : i18n.t('fasting.listAnd', { head: days.slice(0, -1).join(', '), last: days[days.length - 1] });
    const end = plan.end ? i18n.t('fasting.summaryUntil', { date: formatLong(plan.end) }) : i18n.t('fasting.summaryNoEnd');
    return i18n.t('fasting.summaryWeekdays', { days: capitalize(list), end });
  }
  const rhythm = plan.rhythm === 'alternate' ? i18n.t('fasting.rhythmAlternate') : i18n.t('fasting.rhythmConsecutive');
  const skipped = [...(plan.skipWeekdays ?? [])]
    .sort((a, b) => ((a + 6) % 7) - ((b + 6) % 7))
    .map((day) => weekdayLong(day));
  const except =
    skipped.length === 0
      ? ''
      : skipped.length === 1
        ? i18n.t('fasting.exceptOne', { day: skipped[0] })
        : i18n.t('fasting.exceptMany', { days: skipped.slice(0, -1).join(', '), last: skipped[skipped.length - 1] });
  return i18n.t('fasting.summaryCount', {
    count: plan.days,
    unit: i18n.t('common.day', { count: plan.days }).replace(/^\d+\s/, ''),
    rhythm,
    date: formatLong(plan.start),
    except,
  });
}

function formatLong(key: string): string {
  return formatDate(fromDayKey(key), { day: 'numeric', month: 'long', year: 'numeric' });
}

function capitalize(value: string): string {
  return value.charAt(0).toUpperCase() + value.slice(1);
}
