import { describe, expect, it } from '@jest/globals';

import { addDays, dayKey } from '../src/lib/dates';
import { DayLog, PrayerLog } from '../src/lib/streaks';
import { localCycleProgress } from '../src/lib/treasures';

const TODAY = new Date(2026, 11, 21, 12);
const key = (offset: number) => dayKey(addDays(TODAY, offset));
const allOnTime: DayLog = { fadjr: 'on_time', tisbar: 'on_time', takussan: 'on_time', timis: 'on_time', guewe: 'on_time' };
const oneLate: DayLog = { ...allOnTime, takussan: 'late' };

function logOf(days: Record<number, DayLog>): PrayerLog {
  return Object.fromEntries(Object.entries(days).map(([o, d]) => [key(Number(o)), d]));
}

describe('localCycleProgress', () => {
  it('compte les jours à l’heure du cycle en cours', () => {
    expect(localCycleProgress(logOf({ [-1]: allOnTime, 0: allOnTime }), TODAY)).toBe(2);
  });

  it('repart après trois jours validés', () => {
    expect(localCycleProgress(logOf({ [-2]: allOnTime, [-1]: allOnTime, 0: allOnTime }), TODAY)).toBe(0);
  });

  it('un retard remet le cycle à zéro', () => {
    expect(localCycleProgress(logOf({ [-1]: allOnTime, 0: oneLate }), TODAY)).toBe(0);
  });
});
