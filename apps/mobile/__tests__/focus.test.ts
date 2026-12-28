import { describe, expect, it } from '@jest/globals';

import {
  buildOccurrences,
  DEFAULT_FOCUS,
  FocusNative,
  FocusSettings,
  focusSession,
  lastChange,
  LEAD_CHOICES,
  nextChange,
  occurrenceState,
  release,
} from '../src/focus/engine';
import { DAKAR, getPrayerWindows, LatLng, PRAYER_IDS } from '../src/lib/prayers';
import type { PrayerLog } from '../src/lib/streaks';

const MIN = 60_000;
const windowsOn = (y: number, m: number, d: number) => getPrayerWindows(DAKAR, new Date(y, m - 1, d, 12));
const [fadjr, tisbar, takussan, timis, guewe] = windowsOn(2026, 12, 28);
const TODAY = '2026-12-28';
const at = (date: Date, minutes = 0) => new Date(date.getTime() + minutes * MIN);
const ON: FocusSettings = { ...DEFAULT_FOCUS, enabled: true, configured: true };
const OK: FocusNative = { available: true, authorized: true, applied: true, failed: false };
const build = (now: Date, settings: Partial<FocusSettings> = {}, log: PrayerLog = {}, place: LatLng = DAKAR) =>
  buildOccurrences({ settings: { ...ON, ...settings }, place, log }, now);
const activeIds = (now: Date, settings: Partial<FocusSettings> = {}, log: PrayerLog = {}) =>
  build(now, settings, log)
    .filter((o) => occurrenceState(o, {}, now) === 'active')
    .map((o) => o.prayerId);

describe('sessions du Mode Rendez-vous', () => {
  it('est désactivé par défaut', () => {
    expect(DEFAULT_FOCUS.enabled).toBe(false);
    expect(buildOccurrences({ settings: DEFAULT_FOCUS, place: DAKAR, log: {} }, tisbar.start)).toEqual([]);
  });

  it.each(LEAD_CHOICES)('commence %i min avant l’entrée', (leadMinutes) => {
    const [first] = build(at(fadjr.end, 30), { leadMinutes });
    expect(first.prayerId).toBe(`${TODAY}/tisbar`);
    expect(first.startsAt).toBe(at(tisbar.start, -leadMinutes).getTime());
    const states = [-1, 0].map((m) => occurrenceState(first, {}, at(new Date(first.startsAt), m)));
    expect(states).toEqual(['scheduled', 'active']);
  });

  it('laisse une prière avoir son propre délai', () => {
    const [first, second] = build(at(fadjr.end, 30), { leadByPrayer: { tisbar: 0 } });
    expect(first.startsAt).toBe(tisbar.start.getTime());
    expect(second.startsAt).toBe(at(takussan.start, -15).getTime());
  });

  it('s’arrête au plafond choisi, ou à la fin de la plage', () => {
    expect(build(at(fadjr.end, 30))[0].expiresAt).toBe(at(tisbar.start, 60).getTime());
    expect(build(at(fadjr.end, 30), { limitMinutes: null })[0].expiresAt).toBe(tisbar.end.getTime());
    // Timis dure moins de 90 min : la plage du moteur existant l'emporte.
    const t = build(at(takussan.end, -30), { limitMinutes: 90, prayers: ['timis'] })[0];
    expect(t.expiresAt).toBe(timis.end.getTime());
  });

  it('ne concerne que les prières choisies', () => {
    expect(build(at(fadjr.end, 30), { prayers: ['timis'] })[0].prayerId).toBe(`${TODAY}/timis`);
    expect(build(at(fadjr.end, 30), { prayers: [] })).toEqual([]);
  });

  it.each(['on_time', 'late', 'missed', 'excused'] as const)('lève la session quand la prière est « %s »', (status) => {
    const now = at(tisbar.start, 5);
    expect(activeIds(now)).toEqual([`${TODAY}/tisbar`]);
    expect(activeIds(now, {}, { [TODAY]: { tisbar: status } })).toEqual([]);
  });

  it('ne lève pas une autre prière quand on en coche une plus ancienne', () => {
    const now = at(takussan.start, 5);
    expect(activeIds(now, {}, { [TODAY]: { tisbar: 'late' } })).toEqual([`${TODAY}/takussan`]);
  });

  it('garde les deux sessions quand elles se chevauchent', () => {
    const now = at(takussan.start, -5);
    const settings = { limitMinutes: null };
    expect(activeIds(now, settings)).toEqual([`${TODAY}/tisbar`, `${TODAY}/takussan`]);
    expect(activeIds(now, settings, { [TODAY]: { tisbar: 'on_time' } })).toEqual([`${TODAY}/takussan`]);
  });

  it('suit la journée de prière autour de minuit et du Fadjr', () => {
    const tomorrow = windowsOn(2026, 12, 29)[0];
    expect(activeIds(at(tomorrow.start, -10))).toEqual(['2026-12-29/fadjr']);
    expect(build(at(guewe.start, 5))[0].prayerId).toBe(`${TODAY}/guewe`);
    const night = new Date(Date.UTC(2026, 11, 29, 0, 30));
    expect(build(night)[0].prayerId).toBe('2026-12-29/fadjr');
  });

  it('suit un changement de lieu et de fuseau', () => {
    const jakarta: LatLng = { latitude: -6.2, longitude: 106.8, timezone: 'Asia/Jakarta' };
    const now = at(fadjr.end, 30);
    const here = build(now)[0];
    const there = build(now, {}, {}, jakarta)[0];
    expect(there.startsAt).not.toBe(here.startsAt);
    expect(there.expiresAt).toBeGreaterThan(now.getTime());
  });

  it('ne bloque rien si la position est incohérente', () => {
    expect(build(tisbar.start, {}, {}, { latitude: NaN, longitude: NaN, timezone: 'Africa/Dakar' })).toEqual([]);
  });

  it('donne toujours le même résultat pour les mêmes données', () => {
    const now = at(tisbar.start, 5);
    expect(build(now)).toEqual(build(now));
    expect(new Set(build(now).map((o) => o.prayerId)).size).toBe(build(now).length);
    expect(build(now).length).toBeGreaterThan(PRAYER_IDS.length * 5);
  });
});

describe('pause et accès exceptionnel', () => {
  const now = at(tisbar.start, 5);
  const list = build(now);

  it('suspend 15 min, puis reprend seule', () => {
    const paused = release(list, {}, now, 'pause');
    expect(occurrenceState(list[0], paused, at(now, 14))).toBe('paused');
    expect(occurrenceState(list[0], paused, at(now, 15))).toBe('active');
  });

  it('termine la session en cours sans toucher aux suivantes', () => {
    const ended = release(list, {}, now, 'end');
    expect(Object.keys(ended)).toEqual([`${TODAY}/tisbar`]);
    expect(occurrenceState(list[0], ended, at(tisbar.start, 59))).toBe('paused');
    expect(occurrenceState(list[1], ended, at(takussan.start, 1))).toBe('active');
  });

  it('garde une pause plus courte que la session, et oublie les anciennes', () => {
    const late = at(tisbar.start, 55);
    expect(release(list, { old: 1 }, late, 'pause')).toEqual({ [`${TODAY}/tisbar`]: list[0].expiresAt });
  });

  it('connaît le prochain changement', () => {
    expect(nextChange(list, {}, at(fadjr.end, 30))).toBe(list[0].startsAt);
    expect(nextChange(list, {}, now)).toBe(list[0].expiresAt);
    expect(nextChange(list, release(list, {}, now, 'pause'), now)).toBe(at(now, 15).getTime());
    expect(nextChange([], {}, now)).toBeNull();
    expect(lastChange(list, {}, now)).toBe(list[0].startsAt);
    expect(lastChange([], {}, now)).toBe(0);
  });
});

describe('état montré dans l’app', () => {
  const now = at(tisbar.start, 5);
  const state = (settings: FocusSettings, native: Partial<FocusNative> = {}, when = now, releases = {}) =>
    focusSession(settings, { ...OK, ...native }, build(when, settings), releases, when).state;

  it('suit l’ordre indisponible, désactivé, autorisation, session', () => {
    expect(state(ON, { available: false })).toBe('unavailable');
    expect(state(DEFAULT_FOCUS)).toBe('disabled');
    expect(state(ON, { authorized: false })).toBe('permissionRequired');
    expect(state(ON)).toBe('active');
    expect(state(ON, {}, at(fadjr.end, 30))).toBe('scheduled');
    expect(state({ ...ON, prayers: [] })).toBe('ready');
    expect(state(ON, {}, now, release(build(now), {}, now, 'pause'))).toBe('paused');
  });

  it('ne dit jamais « active » sans confirmation du téléphone', () => {
    expect(state(ON, { applied: null })).toBe('scheduled');
    expect(state(ON, { applied: false })).toBe('error');
    expect(state(ON, { failed: true })).toBe('error');
  });

  it('montre la session la plus récente si deux se chevauchent', () => {
    const when = at(takussan.start, -5);
    const settings = { ...ON, limitMinutes: null };
    expect(focusSession(settings, OK, build(when, settings), {}, when).occurrence?.prayer).toBe('takussan');
  });
});
