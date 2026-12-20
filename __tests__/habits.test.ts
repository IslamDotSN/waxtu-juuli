import { describe, expect, it } from '@jest/globals';

import {
  DEFAULT_MOSQUE,
  departureTime,
  khushuAverage,
  ReflectionLog,
  reflectionStreak,
  weakestPhase,
  weekCount,
  weekKeys,
  weeksAtGoal,
} from '../src/lib/habits';
import { planDepartures } from '../src/lib/reminders';
import { proposedTime } from '../src/lib/plannedTimes';
import { getDaySchedule } from '../src/lib/schedule';

// Dimanche 20 décembre 2026, à midi.
const sunday = new Date(2026, 11, 20, 12);

describe('semaines', () => {
  it('va du lundi au dimanche', () => {
    expect(weekKeys(sunday)).toEqual([
      '2026-12-14', '2026-12-15', '2026-12-16', '2026-12-17', '2026-12-18', '2026-12-19', '2026-12-20',
    ]);
  });

  it('compte les prières à la mosquée, et en groupe si demandé', () => {
    const log: ReflectionLog = {
      '2026-12-14': { fadjr: { place: 'mosque' }, tisbar: { place: 'group' } },
      '2026-12-20': { guewe: { place: 'mosque' }, timis: { place: 'alone' } },
      '2026-12-13': { fadjr: { place: 'mosque' } }, // semaine précédente
    };
    expect(weekCount(log, sunday, ['mosque'])).toBe(2);
    expect(weekCount(log, sunday, ['mosque', 'group'])).toBe(3);
    expect(weekCount(log, sunday, ['mosque'], ['fadjr'])).toBe(1);
  });

  it('compte les semaines passées d’affilée à l’objectif', () => {
    const at = (k: string) => ({ fadjr: { place: 'mosque' as const }, guewe: { place: 'mosque' as const } });
    const log: ReflectionLog = {
      '2026-11-23': at('a'), // semaine du 23/11 : 2, sous l'objectif de 3
      '2026-11-30': at('b'), '2026-12-01': at('c'), // 4
      '2026-12-07': at('d'), '2026-12-08': { fadjr: { place: 'mosque' } }, // 3
      '2026-12-14': {}, // semaine en cours : ne compte pas
    };
    expect(weeksAtGoal(log, sunday, 3, ['mosque'])).toBe(2);
    expect(weeksAtGoal({}, sunday, 3, ['mosque'])).toBe(0);
  });
});

describe('khushu', () => {
  const log: ReflectionLog = {
    '2026-12-18': { fadjr: { khushu: { start: 4, middle: 2, end: 3 } } },
    '2026-12-19': { tisbar: { khushu: 'unsure' } },
    '2026-12-20': { fadjr: { khushu: { start: 2, middle: 2, end: 5 } }, tisbar: { place: 'mosque' } },
  };

  it('fait la moyenne des notes, sans compter « je ne sais plus »', () => {
    const avg = khushuAverage(log, ['2026-12-18', '2026-12-19', '2026-12-20'])!;
    expect(avg).toEqual({ start: 3, middle: 2, end: 4, count: 2 });
    expect(khushuAverage(log, ['2026-12-19'])).toBeNull();
    expect(weakestPhase(avg)).toBe('middle');
  });

  it('compte les jours de bilan d’affilée, « je ne sais plus » compris', () => {
    expect(reflectionStreak(log, sunday)).toBe(3);
    // Un jour sans bilan (seulement le lieu) casse la série.
    expect(reflectionStreak({ ...log, '2026-12-19': { tisbar: { place: 'alone' } } }, sunday)).toBe(1);
    // Aujourd'hui sans bilan ne casse rien.
    expect(reflectionStreak({ '2026-12-19': log['2026-12-18'] }, sunday)).toBe(1);
  });
});

describe('départ pour la mosquée', () => {
  it('part avant l’heure prévue, du temps du trajet plus 5 minutes', () => {
    const at = departureTime(new Date('2026-12-20T13:30:00Z'), 10);
    expect(at.toISOString()).toBe('2026-12-20T13:15:00.000Z');
  });

  const friday = getDaySchedule(14.6928, -17.4467, new Date('2026-12-18T12:00:00Z'), 'Africa/Dakar');
  const before = new Date('2026-12-18T05:00:00Z');
  const mosque = { ...DEFAULT_MOSQUE, enabled: true, travelMinutes: 6, alertPrayers: ['fadjr' as const] };

  it('prévient pour les prières choisies et pour Al-Jumu’a le vendredi', () => {
    const plan = planDepartures(friday.day, friday.intervals, undefined, mosque, 'm', before);
    expect(plan.map((r) => r.prayer)).toEqual(['fadjr', 'tisbar']);
    expect(plan[1].jumua).toBe(true);
    expect(plan[1].at.getTime()).toBe(proposedTime(friday.intervals[1]).getTime() - 11 * 60_000);
  });

  it('pas d’Al-Jumu’a imposé pour une femme, rien si désactivé ou déjà priée', () => {
    expect(planDepartures(friday.day, friday.intervals, undefined, mosque, 'f', before).map((r) => r.prayer)).toEqual(['fadjr']);
    expect(planDepartures(friday.day, friday.intervals, undefined, { ...mosque, enabled: false }, 'm', before)).toEqual([]);
    expect(planDepartures(friday.day, friday.intervals, { fadjr: 'on_time' }, mosque, 'm', before).map((r) => r.prayer)).toEqual(['tisbar']);
  });
});
