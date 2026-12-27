import { describe, expect, it } from '@jest/globals';

import { DEFAULT_REMINDERS, eveningDayOf, keepSoonest, planDay, planEvening, reminderStillNeeded } from '../src/lib/reminders';
import { proposedTime } from '../src/lib/plannedTimes';
import { getDaySchedule } from '../src/lib/schedule';

const s = getDaySchedule(14.6928, -17.4467, new Date('2026-12-19T12:00:00Z'), 'Africa/Dakar');
const morning = new Date('2026-12-19T09:00:00Z');

describe('planDay', () => {
  it('combine les rappels de plage et ceux de l’heure choisie ou proposée', () => {
    const plan = planDay(s.day, s.intervals, undefined, DEFAULT_REMINDERS, morning);
    const window = s.intervals[1];
    const tisbar = plan.filter((r) => r.prayer === 'tisbar');
    const proposed = proposedTime(window);
    expect(tisbar.map((r) => r.kind)).toEqual(['avant', 'entree', 'avant_heure', 'heure', 'durant', 'dernier_appel']);
    expect(tisbar.find((r) => r.kind === 'avant')!.at.getTime()).toBe(window.start.getTime() - 10 * 60_000);
    expect(tisbar.find((r) => r.kind === 'entree')!.at.getTime()).toBe(window.start.getTime());
    expect(tisbar.find((r) => r.kind === 'avant_heure')!.at.getTime()).toBe(proposed.getTime() - 10 * 60_000);
    expect(tisbar.find((r) => r.kind === 'heure')!.at.getTime()).toBe(proposed.getTime());
    expect(tisbar.find((r) => r.kind === 'heure')!.chosen).toBe(false);
    expect(tisbar.find((r) => r.kind === 'durant')!.at.getTime()).toBe(
      window.start.getTime() + Math.floor((window.end.getTime() - window.start.getTime()) / 2),
    );
    expect(tisbar.find((r) => r.kind === 'dernier_appel')!.at.getTime()).toBe(window.end.getTime() - 20 * 60_000);
    expect(tisbar.find((r) => r.kind === 'dernier_appel')!.id).toBe('2026-12-19:tisbar:dernier_appel');
    // Le Fadjr est passé : aucun rappel.
    expect(plan.some((r) => r.prayer === 'fadjr')).toBe(false);
  });

  it('saute les rappels d’une prière déjà cochée, sauf celui d’avant l’entrée', () => {
    const plan = planDay(s.day, s.intervals, { tisbar: 'on_time' }, DEFAULT_REMINDERS, morning);
    expect(plan.filter((r) => r.prayer === 'tisbar').map((r) => r.kind)).toEqual(['avant']);
  });

  it('suit l’heure choisie par la personne, et le rappel qui la précède', () => {
    const plan = planDay(s.day, s.intervals, undefined, DEFAULT_REMINDERS, morning, { tisbar: '14:30' });
    const heure = plan.find((r) => r.prayer === 'tisbar' && r.kind === 'heure')!;
    const avantHeure = plan.find((r) => r.prayer === 'tisbar' && r.kind === 'avant_heure')!;
    expect(heure.at.getUTCHours()).toBe(14);
    expect(heure.at.getUTCMinutes()).toBe(30);
    expect(heure.chosen).toBe(true);
    expect(avantHeure.at.getTime()).toBe(heure.at.getTime() - 10 * 60_000);
  });

  it('respecte les prières sans rappel et les rappels désactivés', () => {
    const plan = planDay(
      s.day,
      s.intervals,
      undefined,
      { ...DEFAULT_REMINDERS, beforeMinutes: null, atEntry: false, beforePlannedMinutes: null, during: false, muted: ['guewe'] },
      morning,
    );
    expect(plan.some((r) => r.kind === 'avant' || r.kind === 'entree' || r.kind === 'avant_heure' || r.kind === 'durant')).toBe(
      false,
    );
    expect(plan.some((r) => r.prayer === 'guewe')).toBe(false);
  });

  it('garde un seul rappel quand deux tombent au même moment', () => {
    const window = s.intervals[1];
    const sameAsEntry = `${String(window.start.getUTCHours()).padStart(2, '0')}:${String(window.start.getUTCMinutes()).padStart(2, '0')}`;
    const plan = planDay(s.day, s.intervals, undefined, { ...DEFAULT_REMINDERS, beforePlannedMinutes: 0 }, morning, {
      tisbar: sameAsEntry,
    });
    const atEntry = plan.filter((r) => r.prayer === 'tisbar' && r.at.getTime() === window.start.getTime());
    expect(atEntry.map((r) => r.kind)).toEqual(['heure']);
  });
});

describe('reminderStillNeeded', () => {
  it('tait les rappels de plage dès que la prière est cochée', () => {
    const log = { '2026-12-19': { tisbar: 'on_time' as const } };
    expect(reminderStillNeeded('2026-12-19:tisbar:durant', log)).toBe(false);
    expect(reminderStillNeeded('2026-12-19:tisbar:heure', log)).toBe(false);
    expect(reminderStillNeeded('2026-12-19:tisbar:dernier_appel', log)).toBe(false);
    expect(reminderStillNeeded('2026-12-19:tisbar:avant', log)).toBe(true);
    expect(reminderStillNeeded('2026-12-19:takussan:durant', log)).toBe(true);
  });
});

describe('keepSoonest', () => {
  it('garde les rappels les plus proches dans la limite iOS', () => {
    const plan = planDay(s.day, s.intervals, undefined, DEFAULT_REMINDERS, morning);
    const kept = keepSoonest([...plan].reverse(), 3);
    expect(kept.map((r) => r.id)).toEqual(plan.slice(0, 3).map((r) => r.id));
  });
});

describe('planEvening', () => {
  const plan = (log = {}, settings = DEFAULT_REMINDERS, seen: string | null = null, now = morning) =>
    planEvening(s.day, s.intervals, log, settings, seen, now);

  it('prévient une heure après l’entrée de Guéwé, même si les cinq prières sont cochées', () => {
    const [r] = plan();
    expect(r.at.getTime()).toBe(s.intervals[4].start.getTime() + 60 * 60_000);
    expect(eveningDayOf(r.id)).toBe(s.day);
    expect(reminderStillNeeded(r.id, { [s.day]: { guewe: 'on_time' } })).toBe(true);
  });

  it('se tait si c’est désactivé, déjà lu, passé, ou si la journée est dispensée', () => {
    const excused = { fadjr: 'excused', tisbar: 'excused', takussan: 'excused', timis: 'excused', guewe: 'excused' };
    expect(plan({}, { ...DEFAULT_REMINDERS, evening: false })).toEqual([]);
    expect(plan({}, DEFAULT_REMINDERS, s.day)).toEqual([]);
    expect(plan({}, DEFAULT_REMINDERS, null, s.intervals[4].end)).toEqual([]);
    expect(plan(excused)).toEqual([]);
  });

  it('ne confond pas les autres rappels', () => {
    expect(eveningDayOf('2026-12-19:guewe:entree')).toBeNull();
  });
});
