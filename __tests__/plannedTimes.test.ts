import { describe, expect, it } from '@jest/globals';

import { plannedTime, proposedTime, timeInWindow, toHHMM } from '../src/lib/plannedTimes';

// Le fuseau des tests est UTC : les heures locales sont les heures UTC.
const w = { id: 'tisbar' as const, start: new Date('2026-12-19T13:07:53Z'), end: new Date('2026-12-19T16:20:26Z') };

describe('heure prévue', () => {
  it('propose 15 minutes après l’entrée, arrondi aux 5 minutes', () => {
    expect(toHHMM(proposedTime(w))).toBe('13:25');
  });

  it('place l’heure choisie dans la plage', () => {
    expect(toHHMM(timeInWindow('14:30', w))).toBe('14:30');
    expect(plannedTime(w, { tisbar: '14:30' })).toMatchObject({ proposed: false });
    expect(plannedTime(w, {})).toMatchObject({ proposed: true });
  });

  it('ramène une heure hors plage au début ou à 5 minutes de la fin', () => {
    expect(timeInWindow('12:00', w).getTime()).toBe(w.start.getTime());
    expect(toHHMM(timeInWindow('17:00', w))).toBe('16:15');
  });

  it('gère une plage qui passe minuit', () => {
    const night = { id: 'guewe' as const, start: new Date('2026-12-19T19:56:00Z'), end: new Date('2026-12-20T06:12:00Z') };
    expect(timeInWindow('01:00', night).toISOString()).toBe('2026-12-20T01:00:00.000Z');
  });
});
