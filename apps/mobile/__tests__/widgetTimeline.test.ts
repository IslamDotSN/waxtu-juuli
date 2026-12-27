import { describe, expect, it } from '@jest/globals';

import type { FastPlan } from '../src/lib/fasting';
import { DAKAR, getPrayerWindows } from '../src/lib/prayers';
import { buildWidgetTimeline, widgetEntries, WidgetMoment } from '../src/lib/widgetTimeline';

const base = { place: DAKAR, names: 'wolof' as const, plan: null };
const windowsOn = (y: number, m: number, d: number) => getPrayerWindows(DAKAR, new Date(y, m - 1, d, 12));
const first = (now: Date, plan: FastPlan | null = null) => buildWidgetTimeline({ ...base, plan }, now).moments[0];
const minutes = (date: Date, n: number) => new Date(date.getTime() + n * 60_000);

describe('widgets des prières', () => {
  const [fadjr, tisbar, takussan, timis, guewe] = windowsOn(2026, 12, 28);

  it('montre la prière en cours, sa plage et la suivante', () => {
    const { prayer, day } = first(minutes(takussan.start, 10));
    expect(prayer).toMatchObject({ label: 'En cours', name: 'Takussan', until: takussan.end.getTime(), next: { name: 'Timis' } });
    expect(day.title).toBeUndefined();
    expect(day.rows.map((r) => r.state)).toEqual(['past', 'past', 'current', 'next', 'upcoming']);
    expect(day.rows[2].hours).toMatch(/^\d\d:\d\d – \d\d:\d\d$/);
  });

  it('annonce Tisbar entre le lever du soleil et midi', () => {
    const { prayer, day } = first(minutes(fadjr.end, 30));
    expect(prayer).toMatchObject({ label: 'Prochaine prière', name: 'Tisbar', until: tisbar.start.getTime() });
    expect(prayer.next).toBeUndefined();
    expect(day.rows.map((r) => r.state)).toEqual(['past', 'next', 'upcoming', 'upcoming', 'upcoming']);
  });

  it('passe à la journée suivante une fois la plage de Guéwé finie', () => {
    const { prayer, day } = first(minutes(guewe.end, 1));
    const tomorrow = windowsOn(2026, 12, 29)[0];
    expect(prayer).toMatchObject({ name: 'Fadjr', until: tomorrow.start.getTime() });
    expect(day.title).toBe('Demain');
    expect(day.rows[0].state).toBe('next');
  });

  it('change de contenu exactement à chaque entrée et fin de prière', () => {
    const { moments, expiresAt } = buildWidgetTimeline(base, minutes(fadjr.start, 5));
    const at = moments.map((m) => m.at);
    for (const w of [fadjr, tisbar, takussan, timis, guewe]) expect(at).toContain(w.end.getTime());
    expect([...at].sort((a, b) => a - b)).toEqual(at);
    expect(expiresAt).toBe(new Date(2027, 0, 4).getTime());
    for (const m of moments) expect(m.prayer.until).toBeGreaterThan(m.at);
  });

  it('garde les noms doubles pour la prière principale seulement', () => {
    const { moments } = buildWidgetTimeline({ ...base, names: 'les_deux' }, minutes(takussan.start, 1));
    expect(moments[0].prayer.name).toBe('Takussan (Asr)');
    expect(moments[0].prayer.next?.name).toBe('Timis');
    expect(moments[0].day.rows[2].name).toBe('Takussan');
  });

  it('ne garde que les changements utiles à chaque widget', () => {
    const timeline = buildWidgetTimeline(base, minutes(fadjr.start, 5));
    const prayer = widgetEntries(timeline, ['prayer']);
    expect(prayer.length).toBeLessThan(timeline.moments.length);
    prayer.slice(1).forEach((entry, i) => expect(entry.content).not.toEqual(prayer[i].content));
  });
});

describe('widget jeûne et Ramadan', () => {
  // Ramadan 1448 (Umm al-Qura) : du 8 février au 8 mars 2027.
  const at = (y: number, m: number, d: number, h: number) => new Date(y, m - 1, d, h);
  const mondays: FastPlan = { kind: 'weekdays', weekdays: [1, 4], start: '2026-12-01', end: null };

  it('compte les jours avant Ramadan sans plan de jeûne', () => {
    expect(first(at(2026, 12, 27, 15)).fast).toEqual({
      kind: 'idle',
      label: 'Ramadan',
      title: 'Dans 43 jours',
      detail: 'Vers le 8 février',
      page: 'ramadan',
    });
  });

  it('donne la fin du suhur puis la rupture pendant Ramadan', () => {
    const windows = windowsOn(2027, 2, 10);
    expect(first(at(2027, 2, 10, 3)).fast).toMatchObject({
      label: 'Ramadan · jour 3',
      title: 'Fin du suhur',
      until: windows[0].start.getTime(),
    });
    expect(first(at(2027, 2, 10, 15)).fast).toMatchObject({
      label: 'Ramadan · jour 3',
      title: 'Rupture du jeûne',
      until: windows[3].start.getTime(),
      detail: 'Il reste 27 jours',
    });
    // Après Timis, on prépare déjà le lendemain.
    expect(first(at(2027, 2, 10, 21)).fast).toMatchObject({ label: 'Ramadan · jour 4', title: 'Fin du suhur' });
  });

  it('annonce le premier suhur la veille au soir, et la fin le dernier soir', () => {
    expect(first(at(2027, 2, 7, 21)).fast).toMatchObject({ label: 'Ramadan · jour 1', title: 'Fin du suhur' });
    expect(first(at(2027, 3, 8, 15)).fast).toMatchObject({ title: 'Rupture du jeûne', detail: 'Dernier jour' });
    expect(first(at(2027, 3, 8, 21)).fast).toMatchObject({ kind: 'idle', title: 'Ramadan est terminé' });
    expect(first(at(2027, 3, 9, 9)).fast.title).toMatch(/^Dans 3\d\d jours$/);
  });

  it('suit le plan de jeûne hors Ramadan', () => {
    expect(first(at(2026, 12, 28, 15), mondays).fast).toMatchObject({
      label: 'Jeûne aujourd’hui',
      title: 'Rupture du jeûne',
      detail: 'Ramadan dans 42 jours',
      page: 'jeune',
    });
    expect(first(at(2026, 12, 29, 15), mondays).fast).toMatchObject({ label: 'Prochain jeûne', title: 'Jeudi 31 décembre' });
    expect(first(at(2026, 12, 27, 15), mondays).fast).toMatchObject({ label: 'Prochain jeûne', title: 'Demain' });
    expect(first(at(2026, 12, 27, 22), mondays).fast).toMatchObject({ label: 'Jeûne demain', title: 'Fin du suhur' });
  });

  it('suit un plan par nombre de jours', () => {
    const plan: FastPlan = { kind: 'count', start: '2026-12-28', days: 2, rhythm: 'alternate' };
    const titles = buildWidgetTimeline({ ...base, plan }, at(2026, 12, 28, 15)).moments.map((m: WidgetMoment) => m.fast.label);
    expect(titles).toContain('Jeûne aujourd’hui');
    expect(titles).toContain('Prochain jeûne');
    expect(titles).toContain('Ramadan');
  });
});
