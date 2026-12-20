import { describe, expect, it } from '@jest/globals';

import { DEFAULT_REMINDERS, keepSoonest, planDay } from '../src/lib/reminders';
import { proposedTime } from '../src/lib/plannedTimes';
import { getDaySchedule } from '../src/lib/schedule';

const s = getDaySchedule(14.6928, -17.4467, new Date('2026-12-19T12:00:00Z'), 'Africa/Dakar');
const morning = new Date('2026-12-19T09:00:00Z');

describe('planDay', () => {
  it('prévoit un rappel avant, à l’heure proposée et un dernier appel pour les prières à venir', () => {
    const plan = planDay(s.day, s.intervals, undefined, DEFAULT_REMINDERS, morning);
    const tisbar = plan.filter((r) => r.prayer === 'tisbar');
    expect(tisbar.map((r) => r.kind)).toEqual(['avant', 'heure', 'dernier_appel']);
    expect(tisbar[1].at.getTime()).toBe(proposedTime(s.intervals[1]).getTime());
    expect(tisbar[1].chosen).toBe(false);
    expect(tisbar[0].at.getTime()).toBe(s.intervals[1].start.getTime() - 10 * 60_000);
    expect(tisbar[2].at.getTime()).toBe(s.intervals[1].end.getTime() - 20 * 60_000);
    expect(tisbar[2].id).toBe('2026-12-19:tisbar:dernier_appel');
    // Le Fadjr est passé : aucun rappel.
    expect(plan.some((r) => r.prayer === 'fadjr')).toBe(false);
  });

  it('saute le rappel d’heure et le dernier appel d’une prière déjà cochée', () => {
    const plan = planDay(s.day, s.intervals, { tisbar: 'on_time' }, DEFAULT_REMINDERS, morning);
    expect(plan.filter((r) => r.prayer === 'tisbar').map((r) => r.kind)).toEqual(['avant']);
  });

  it('suit l’heure choisie par la personne', () => {
    const plan = planDay(s.day, s.intervals, undefined, DEFAULT_REMINDERS, morning, { tisbar: '14:30' });
    const heure = plan.find((r) => r.prayer === 'tisbar' && r.kind === 'heure')!;
    expect(heure.at.getUTCHours()).toBe(14);
    expect(heure.at.getUTCMinutes()).toBe(30);
    expect(heure.chosen).toBe(true);
  });

  it('respecte les prières sans rappel et les rappels désactivés', () => {
    const plan = planDay(s.day, s.intervals, undefined, { ...DEFAULT_REMINDERS, beforeMinutes: null, muted: ['guewe'] }, morning);
    expect(plan.some((r) => r.kind === 'avant')).toBe(false);
    expect(plan.some((r) => r.prayer === 'guewe')).toBe(false);
  });
});

describe('keepSoonest', () => {
  it('garde les rappels les plus proches dans la limite iOS', () => {
    const plan = planDay(s.day, s.intervals, undefined, DEFAULT_REMINDERS, morning);
    const kept = keepSoonest([...plan].reverse(), 3);
    expect(kept.map((r) => r.id)).toEqual(plan.slice(0, 3).map((r) => r.id));
  });
});
