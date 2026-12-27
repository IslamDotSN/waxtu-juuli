import { describe, expect, it } from '@jest/globals';

import { addDays, dayKey } from '../src/lib/dates';
import { DayLog, PrayerLog, computeBestStreaks, computeStreaks, graceNotice, goalProgress } from '../src/lib/streaks';

const TODAY = new Date(2026, 11, 19, 12);
const key = (offset: number) => dayKey(addDays(TODAY, offset));

const allOnTime: DayLog = { fadjr: 'on_time', tisbar: 'on_time', takussan: 'on_time', timis: 'on_time', guewe: 'on_time' };
const oneLate: DayLog = { ...allOnTime, takussan: 'late' };
const twoLate: DayLog = { ...allOnTime, takussan: 'late', guewe: 'late' };
const oneMissed: DayLog = { ...allOnTime, fadjr: 'missed' };
const allExcused: DayLog = { fadjr: 'excused', tisbar: 'excused', takussan: 'excused', timis: 'excused', guewe: 'excused' };
const mixedExcused: DayLog = { fadjr: 'on_time', tisbar: 'on_time', takussan: 'excused', timis: 'excused', guewe: 'excused' };

function logOf(days: Record<number, DayLog>): PrayerLog {
  return Object.fromEntries(Object.entries(days).map(([o, d]) => [key(Number(o)), d]));
}

describe('computeStreaks', () => {
  it('compte 0 pour un historique vide', () => {
    expect(computeStreaks({}, TODAY)).toEqual({ complete: 0, regular: 0 });
  });

  it('compte les jours consécutifs validés, sans pénaliser la journée en cours', () => {
    const log = logOf({ [-3]: allOnTime, [-2]: allOnTime, [-1]: allOnTime, 0: { fadjr: 'on_time' } });
    expect(computeStreaks(log, TODAY)).toEqual({ complete: 3, regular: 3 });
  });

  it("compte aujourd'hui une fois les 5 prières faites", () => {
    const log = logOf({ [-1]: allOnTime, 0: allOnTime });
    expect(computeStreaks(log, TODAY)).toEqual({ complete: 2, regular: 2 });
  });

  it('une prière en retard garde les deux séries, deux cassent la régularité', () => {
    expect(computeStreaks(logOf({ [-1]: allOnTime, 0: oneLate }), TODAY)).toEqual({ complete: 2, regular: 2 });
    expect(computeStreaks(logOf({ [-1]: allOnTime, 0: twoLate }), TODAY)).toEqual({ complete: 2, regular: 1 });
  });

  it('le premier jour raté de la semaine met la série en pause, sans compter', () => {
    expect(computeStreaks(logOf({ [-1]: allOnTime, 0: oneMissed }), TODAY)).toEqual({ complete: 1, regular: 1 });
    expect(computeStreaks(logOf({ [-2]: allOnTime, [-1]: oneMissed, 0: allOnTime }), TODAY)).toEqual({
      complete: 2,
      regular: 2,
    });
    // Une journée oubliée est couverte de la même façon.
    expect(computeStreaks(logOf({ [-3]: allOnTime, [-1]: allOnTime }), TODAY)).toEqual({ complete: 2, regular: 2 });
  });

  it('un deuxième jour raté dans la même semaine remet la série à zéro', () => {
    expect(computeStreaks(logOf({ [-4]: allOnTime, [-3]: oneMissed, [-2]: allOnTime, [-1]: oneMissed }), TODAY)).toEqual({
      complete: 0,
      regular: 0,
    });
    expect(computeStreaks(logOf({ [-3]: allOnTime }), TODAY)).toEqual({ complete: 0, regular: 0 });
  });

  it('la grâce revient le lundi', () => {
    // TODAY est un samedi : -6 est le dimanche précédent, -5 le lundi.
    const log = logOf({ [-7]: allOnTime, [-6]: oneMissed, [-5]: oneMissed, [-4]: allOnTime, [-3]: allOnTime, [-2]: allOnTime, [-1]: allOnTime });
    expect(computeStreaks(log, TODAY).complete).toBe(5);
  });

  it('un jour raté sans série en cours n’utilise pas la grâce', () => {
    const log = logOf({ [-5]: oneMissed, [-4]: allOnTime, [-3]: oneMissed, [-2]: allOnTime, [-1]: allOnTime });
    expect(computeStreaks(log, TODAY).complete).toBe(3);
  });

  it('deux retards utilisent la grâce de la série régularité seulement', () => {
    const log = logOf({ [-3]: allOnTime, [-2]: twoLate, [-1]: allOnTime, 0: allOnTime });
    expect(computeStreaks(log, TODAY)).toEqual({ complete: 4, regular: 3 });
  });

  it('une dispense met la série en pause sans la casser', () => {
    expect(computeStreaks(logOf({ [-2]: allOnTime, [-1]: allExcused, 0: allOnTime }), TODAY)).toEqual({
      complete: 2,
      regular: 2,
    });
    expect(computeStreaks(logOf({ [-2]: allOnTime, [-1]: mixedExcused, 0: allOnTime }), TODAY)).toEqual({
      complete: 2,
      regular: 2,
    });
    expect(computeStreaks(logOf({ [-1]: allOnTime, 0: allExcused }), TODAY)).toEqual({ complete: 1, regular: 1 });
    expect(computeStreaks(logOf({ [-1]: allExcused, 0: oneMissed }), TODAY)).toEqual({ complete: 0, regular: 0 });
  });
});

describe('goalProgress', () => {
  it('vise 3 jours au départ', () => {
    expect(goalProgress(0)).toEqual({ target: 3, reached: 0, ratio: 0 });
  });
  it('passe au palier suivant une fois atteint', () => {
    expect(goalProgress(3)).toMatchObject({ target: 5, reached: 3, ratio: 0 });
    expect(goalProgress(10)).toMatchObject({ target: 15, reached: 7 });
    expect(goalProgress(45)).toMatchObject({ target: 90, reached: 45 });
  });
});

describe('computeBestStreaks', () => {
  it('retrouve la plus longue série passée', () => {
    const log = logOf({ [-6]: allOnTime, [-5]: allOnTime, [-4]: allOnTime, [-3]: oneMissed, [-2]: allOnTime, [-1]: twoLate });
    expect(computeBestStreaks(log, TODAY)).toEqual({ complete: 5, regular: 4 });
  });

  it('un jour couvert par la grâce ne coupe pas le record, le suivant si', () => {
    const log = logOf({ [-5]: allOnTime, [-3]: allOnTime, [-1]: oneLate });
    expect(computeBestStreaks(log, TODAY)).toEqual({ complete: 2, regular: 2 });
  });

  it('une dispense n’allonge pas la meilleure série et ne la remet pas à zéro', () => {
    const log = logOf({ [-3]: allOnTime, [-2]: allExcused, [-1]: allOnTime, 0: allOnTime });
    expect(computeBestStreaks(log, TODAY)).toEqual({ complete: 3, regular: 3 });
  });
});

describe('graceNotice', () => {
  it('dit le lendemain ce que la grâce a gardé', () => {
    const log = logOf({ [-3]: allOnTime, [-2]: allOnTime, [-1]: oneMissed, 0: allOnTime });
    expect(graceNotice(log, TODAY)).toEqual({ day: key(-1), streak: 2, missed: ['fadjr'], unanswered: [] });
  });

  it('distingue une prière non indiquée d’une prière manquée', () => {
    const { guewe, ...noGuewe } = allOnTime;
    expect(guewe).toBe('on_time');
    expect(graceNotice(logOf({ [-2]: allOnTime, [-1]: noGuewe }), TODAY)).toMatchObject({ missed: [], unanswered: ['guewe'] });
  });

  it('ne dit rien si la prière est rattrapée, si la série est cassée ou s’il n’y avait pas de série', () => {
    expect(graceNotice(logOf({ [-2]: allOnTime, [-1]: oneLate }), TODAY)).toBeNull();
    expect(graceNotice(logOf({ [-4]: allOnTime, [-3]: oneMissed, [-2]: allOnTime, [-1]: oneMissed }), TODAY)).toBeNull();
    expect(graceNotice(logOf({ [-1]: oneMissed }), TODAY)).toBeNull();
  });
});
