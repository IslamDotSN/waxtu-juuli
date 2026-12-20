import { describe, expect, it } from '@jest/globals';

import { calendarDay, DEFAULT_SETTINGS, formatClock, getDaySchedule } from '../src/lib/schedule';

const DAKAR = { lat: 14.6928, lng: -17.4467, tz: 'Africa/Dakar' };
const UNTIL_FADJR = { ...DEFAULT_SETTINGS, ishaEnd: 'fadjr' as const };
const at = (iso: string) => new Date(iso);
const dakar = (iso: string, settings = DEFAULT_SETTINGS) =>
  getDaySchedule(DAKAR.lat, DAKAR.lng, at(iso), DAKAR.tz, settings);

describe('getDaySchedule à Dakar', () => {
  const s = dakar('2026-12-19T15:13:00Z');

  it('donne les 5 prières dans l’ordre, avec des plages qui se suivent', () => {
    expect(s.day).toBe('2026-12-19');
    expect(s.intervals.map((w) => w.id)).toEqual(['fadjr', 'tisbar', 'takussan', 'timis', 'guewe']);
    const [, tisbar, takussan, timis, guewe] = s.intervals;
    expect(tisbar.end).toEqual(takussan.start);
    expect(takussan.end).toEqual(timis.start);
    expect(timis.end).toEqual(guewe.start);
  });

  it('garde les secondes', () => {
    expect(s.intervals.some((w) => w.start.getUTCSeconds() !== 0)).toBe(true);
    expect(formatClock(s.intervals[0].start, DAKAR.tz)).toMatch(/^\d\d:\d\d:\d\d$/);
  });

  it('donne des heures plausibles pour Dakar en décembre', () => {
    const hour = (d: Date) => d.getUTCHours() + d.getUTCMinutes() / 60;
    const [fadjr, tisbar, takussan, timis, guewe] = s.intervals;
    expect(hour(fadjr.start)).toBeGreaterThan(5.8);
    expect(hour(fadjr.start)).toBeLessThan(6.5);
    expect(hour(s.sunrise)).toBeGreaterThan(7);
    expect(hour(tisbar.start)).toBeGreaterThan(13);
    expect(hour(takussan.start)).toBeGreaterThan(16);
    expect(hour(timis.start)).toBeGreaterThan(18.7);
    expect(hour(guewe.start)).toBeGreaterThan(19.8);
  });

  it('indique la prière en cours, son avancement et le temps restant', () => {
    expect(s.current?.id).toBe('tisbar');
    expect(s.current!.progress).toBeGreaterThan(0);
    expect(s.current!.progress).toBeLessThan(1);
    expect(s.current!.remainingMs).toBe(s.intervals[1].end.getTime() - at('2026-12-19T15:13:00Z').getTime());
    expect(s.next.id).toBe('takussan');
    expect(s.intervals.map((w) => w.status)).toEqual(['passe', 'en_cours', 'a_venir', 'a_venir', 'a_venir']);
  });

  it('donne les temps de choix et de nécessité malékites', () => {
    const [, tisbar, takussan, timis, guewe] = s.intervals;
    expect(tisbar.necessityEnd).toEqual(timis.start);
    expect(takussan.preferredEnd!.getTime()).toBeGreaterThan(takussan.start.getTime());
    expect(takussan.preferredEnd!.getTime()).toBeLessThan(takussan.end.getTime());
    // Par défaut, Guéwé s'arrête au premier tiers de la nuit ; le temps de nécessité court jusqu'au Fadjr.
    const night = guewe.necessityEnd.getTime() - timis.start.getTime();
    expect(guewe.end.getTime()).toBeCloseTo(timis.start.getTime() + night / 3, -1);
    expect(guewe.preferredEnd).toBeNull();
  });

  it('montre le temps de choix de Guéwé quand la plage va jusqu’au Fadjr', () => {
    const guewe = dakar('2026-12-19T15:13:00Z', UNTIL_FADJR).intervals[4];
    expect(guewe.preferredEnd).not.toBeNull();
    expect(guewe.necessityEnd).toEqual(guewe.end);
  });

  it('passe en temps de nécessité à la fin du temps de choix de Takussan', () => {
    const late = new Date(s.intervals[2].preferredEnd!.getTime() + 60_000);
    const later = dakar(late.toISOString());
    expect(later.current).toMatchObject({ id: 'takussan', phase: 'necessite' });
  });

  it('n’a pas de prière en cours entre le lever du soleil et Tisbar', () => {
    const morning = dakar('2026-12-19T10:00:00Z');
    expect(morning.current).toBeNull();
    expect(morning.next.id).toBe('tisbar');
  });
});

describe('passage de minuit', () => {
  it('reste sur la journée de la veille jusqu’au Fadjr, sans prière en cours après le premier tiers', () => {
    const night = dakar('2026-12-20T02:00:00Z');
    expect(night.day).toBe('2026-12-19');
    expect(night.intervals[4].status).toBe('passe');
    expect(night.current).toBeNull();
    expect(night.next.id).toBe('fadjr');
  });

  it('garde Guéwé en cours après minuit si elle va jusqu’au Fadjr', () => {
    const night = dakar('2026-12-20T02:00:00Z', UNTIL_FADJR);
    expect(night.day).toBe('2026-12-19');
    expect(night.current?.id).toBe('guewe');
    expect(night.next.id).toBe('fadjr');
    expect(night.next.start.getUTCDate()).toBe(20);
  });

  it('ferme Guéwé au milieu de la nuit si ce réglage est choisi', () => {
    const night = dakar('2026-12-20T02:00:00Z', { ...DEFAULT_SETTINGS, ishaEnd: 'milieu_nuit' });
    expect(night.intervals[4].end).toEqual(night.midnight);
    expect(night.intervals[4].status).toBe('passe');
    expect(night.current).toBeNull();
    expect(night.next.id).toBe('fadjr');
  });

  it('utilise le jour du fuseau demandé, pas celui du téléphone', () => {
    // 23:30 UTC le 19 = 00:30 le 20 à Paris, avant le Fadjr : journée du 19.
    expect(calendarDay(at('2026-12-19T23:30:00Z'), 'Europe/Paris')).toEqual({ y: 2026, m: 12, d: 20 });
    const paris = getDaySchedule(48.8566, 2.3522, at('2026-12-19T23:30:00Z'), 'Europe/Paris', UNTIL_FADJR);
    expect(paris.day).toBe('2026-12-19');
    expect(paris.current?.id).toBe('guewe');
  });
});

describe('hautes latitudes', () => {
  it('applique une règle à Oslo en juin, sans planter', () => {
    const oslo = getDaySchedule(59.9139, 10.7522, at('2026-06-21T12:00:00Z'), 'Europe/Oslo');
    expect(oslo.highLatitudeAdjusted).toBe(true);
    expect(oslo.intervals[0].start.getTime()).toBeLessThan(oslo.sunrise.getTime());
  });

  it('donne quand même des heures au-delà du cercle polaire (Tromsø en juin)', () => {
    const tromso = getDaySchedule(69.6492, 18.9553, at('2026-06-21T12:00:00Z'), 'Europe/Oslo');
    for (const w of tromso.intervals) expect(Number.isNaN(w.start.getTime())).toBe(false);
  });

  it('n’applique pas de règle à Dakar', () => {
    expect(dakar('2026-06-21T12:00:00Z').highLatitudeAdjusted).toBe(false);
  });
});
