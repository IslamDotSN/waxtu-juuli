import { describe, expect, it } from '@jest/globals';

import { formatTime } from '../src/lib/dates';
import { getPrayerWindows, nextPrayer } from '../src/lib/prayers';
import { timeZoneFor } from '../src/lib/timezone';

const SF = { latitude: 37.7749, longitude: -122.4194 };
const DAKAR = { latitude: 14.6928, longitude: -17.4467 };

describe('fuseau du lieu', () => {
  it('déduit America/Los_Angeles pour San Francisco et Africa/Dakar pour Dakar', () => {
    expect(timeZoneFor(SF)).toBe('America/Los_Angeles');
    expect(timeZoneFor(DAKAR)).toBe('Africa/Dakar');
  });

  it('affiche les heures de San Francisco même si le téléphone est à Dakar', () => {
    const now = new Date('2026-12-27T22:52:00Z');
    const windows = getPrayerWindows(SF, now);
    const tz = timeZoneFor(SF);
    expect(formatTime(windows[0].start, tz)).toBe('05:49');
    expect(formatTime(windows[0].end, tz)).toBe('07:23');
    expect(formatTime(windows[1].start, tz)).toBe('12:11');
    expect(formatTime(windows[2].start, tz)).toBe('14:40');
    const next = nextPrayer(SF, now);
    expect(next.id).toBe('timis');
    expect(formatTime(next.start, tz)).toBe('16:57');
  });
});
