import { describe, expect, it } from '@jest/globals';

import { DAKAR, getPrayerWindows, nextPrayer, prayerDay, windowState } from '../src/lib/prayers';

const DAY = new Date(2026, 11, 19, 12);

describe('getPrayerWindows', () => {
  const windows = getPrayerWindows(DAKAR, DAY);

  it('donne 5 plages dans l’ordre, chacune avec un début avant sa fin', () => {
    expect(windows.map((w) => w.id)).toEqual(['fadjr', 'tisbar', 'takussan', 'timis', 'guewe']);
    for (const w of windows) expect(w.end.getTime()).toBeGreaterThan(w.start.getTime());
    for (let i = 1; i < windows.length; i++) {
      expect(windows[i].start.getTime()).toBeGreaterThanOrEqual(windows[i - 1].end.getTime() - 1);
    }
  });

  it('enchaîne Tisbar, Takussan, Timis et Guéwé sans trou', () => {
    expect(windows[1].end.getTime()).toBe(windows[2].start.getTime());
    expect(windows[2].end.getTime()).toBe(windows[3].start.getTime());
    expect(windows[3].end.getTime()).toBe(windows[4].start.getTime());
  });

  it('fait durer Guéwé jusqu’à la fin du premier tiers de la nuit', () => {
    const tomorrow = getPrayerWindows(DAKAR, new Date(2026, 11, 20, 12));
    const night = tomorrow[0].start.getTime() - windows[3].start.getTime();
    expect(windows[4].end.getTime()).toBeCloseTo(windows[3].start.getTime() + night / 3, -1);
  });
});

describe('prayerDay et nextPrayer', () => {
  it('reste sur la veille entre minuit et le Fadjr', () => {
    const night = new Date(2026, 11, 20, 2, 0);
    expect(prayerDay(DAKAR, night).getDate()).toBe(19);
    const guewe = getPrayerWindows(DAKAR, prayerDay(DAKAR, night))[4];
    expect(windowState(guewe, night)).toBe('closed');
    expect(nextPrayer(DAKAR, night).id).toBe('fadjr');
  });
});
