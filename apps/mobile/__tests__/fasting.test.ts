import { beforeAll, describe, expect, it } from '@jest/globals';

import i18n from '../src/i18n';
import { dayKey } from '../src/lib/dates';
import {
  FastLog,
  FastPlan,
  fastingStreak,
  isPlanned,
  isRamadanDay,
  planSummary,
  ramadanSpan,
  ramadanStatus,
  ramadanStreak,
} from '../src/lib/fasting';

const day = (year: number, month: number, date: number) => new Date(year, month - 1, date, 12);

beforeAll(async () => {
  await i18n.changeLanguage('fr');
});

describe('plan de jeûne', () => {
  const weekdays: FastPlan = { kind: 'weekdays', weekdays: [1, 4], start: '2026-12-21', end: null };

  it('prévoit le lundi et le jeudi, sans date de fin', () => {
    expect(isPlanned(weekdays, day(2026, 12, 21))).toBe(true); // lundi
    expect(isPlanned(weekdays, day(2026, 12, 24))).toBe(true); // jeudi
    expect(isPlanned(weekdays, day(2026, 12, 22))).toBe(false);
    expect(isPlanned(weekdays, day(2026, 12, 14))).toBe(false);
  });

  it('s’arrête à la date de fin', () => {
    const plan: FastPlan = { ...weekdays, end: '2026-12-24' };
    expect(isPlanned(plan, day(2026, 12, 24))).toBe(true);
    expect(isPlanned(plan, day(2026, 12, 28))).toBe(false);
  });

  it('compte les jours d’affilée', () => {
    const plan: FastPlan = { kind: 'count', start: '2026-12-21', days: 3, rhythm: 'consecutive' };
    expect(isPlanned(plan, day(2026, 12, 21))).toBe(true);
    expect(isPlanned(plan, day(2026, 12, 23))).toBe(true);
    expect(isPlanned(plan, day(2026, 12, 24))).toBe(false);
  });

  it('saute un jour sur deux, comme le jeûne de Daoud', () => {
    const plan: FastPlan = { kind: 'count', start: '2026-12-21', days: 3, rhythm: 'alternate' };
    expect(isPlanned(plan, day(2026, 12, 21))).toBe(true);
    expect(isPlanned(plan, day(2026, 12, 22))).toBe(false);
    expect(isPlanned(plan, day(2026, 12, 23))).toBe(true);
    expect(isPlanned(plan, day(2026, 12, 25))).toBe(true);
    expect(isPlanned(plan, day(2026, 12, 27))).toBe(false);
  });

  it('saute les jours de la semaine retirés, et prolonge le plan', () => {
    const consecutive: FastPlan = {
      kind: 'count',
      start: '2026-12-21',
      days: 3,
      rhythm: 'consecutive',
      skipWeekdays: [2],
    };
    expect(isPlanned(consecutive, day(2026, 12, 21))).toBe(true); // lundi
    expect(isPlanned(consecutive, day(2026, 12, 22))).toBe(false); // mardi retiré
    expect(isPlanned(consecutive, day(2026, 12, 23))).toBe(true);
    expect(isPlanned(consecutive, day(2026, 12, 24))).toBe(true);
    expect(planSummary(consecutive)).toContain('sauf le mardi');

    const alternate: FastPlan = {
      kind: 'count',
      start: '2026-12-21',
      days: 3,
      rhythm: 'alternate',
      skipWeekdays: [3],
    };
    expect(isPlanned(alternate, day(2026, 12, 21))).toBe(true);
    expect(isPlanned(alternate, day(2026, 12, 23))).toBe(false); // mercredi retiré
    expect(isPlanned(alternate, day(2026, 12, 25))).toBe(true);
    expect(isPlanned(alternate, day(2026, 12, 27))).toBe(true);
  });

  it('résume le plan en français', () => {
    expect(planSummary(weekdays)).toContain('Lundi et jeudi');
    expect(planSummary(weekdays)).toContain('sans date de fin');
  });
});

describe('série de jeûne', () => {
  const today = day(2026, 12, 24);
  const log = (keys: string[]): FastLog => Object.fromEntries(keys.map((key) => [key, true]));

  it('ne pénalise pas la journée en cours', () => {
    expect(fastingStreak(log(['2026-12-22', '2026-12-23']), today, null)).toBe(2);
  });

  it('ignore les jours de repos d’un plan', () => {
    const plan: FastPlan = { kind: 'weekdays', weekdays: [1, 4], start: '2026-12-01', end: null };
    const planned = (date: Date) => isPlanned(plan, date);
    // lundi 21 et jeudi 17 jeûnés ; aujourd'hui jeudi pas encore noté
    expect(fastingStreak(log(['2026-12-17', '2026-12-21']), today, planned)).toBe(2);
  });

  it('casse la série si un jour prévu manque', () => {
    const plan: FastPlan = { kind: 'weekdays', weekdays: [1, 4], start: '2026-12-01', end: null };
    const planned = (date: Date) => isPlanned(plan, date);
    expect(fastingStreak(log(['2026-12-21']), day(2026, 12, 25), planned)).toBe(0);
  });
});

describe('Ramadan', () => {
  it('place le Ramadan 1448 du 8 février au 8 mars 2027', () => {
    const span = ramadanSpan(day(2026, 12, 21));
    expect(dayKey(span.start)).toBe('2027-02-08');
    expect(dayKey(span.end)).toBe('2027-03-08');
    expect(isRamadanDay(day(2027, 2, 8))).toBe(true);
    expect(isRamadanDay(day(2027, 3, 9))).toBe(false);
  });

  it('compte les jours avant le début, puis les jours restants', () => {
    expect(ramadanStatus(day(2026, 12, 21))).toMatchObject({ phase: 'before', untilStart: 49 });
    expect(ramadanStatus(day(2027, 2, 8))).toMatchObject({ phase: 'during', remaining: 29 });
    expect(ramadanStatus(day(2027, 3, 8))).toMatchObject({ phase: 'during', remaining: 1 });
  });

  it('compte la série seulement sur les jours de Ramadan', () => {
    const log: FastLog = { '2027-02-08': true, '2027-02-09': true };
    expect(ramadanStreak(log, day(2027, 2, 10))).toBe(2);
    expect(ramadanStreak(log, day(2027, 2, 9))).toBe(2);
  });
});
