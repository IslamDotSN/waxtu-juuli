/**
 * Résumé du soir : où en est la journée de prière, et ce qu'on en dit.
 * Logique pure, sans Expo, pour pouvoir la tester.
 */
import { NameMode, PRAYER_IDS, PrayerId, prayerName } from './prayers';
import type { DayLog } from './streaks';

export type EveningSummary = {
  /** Prières faites, à l'heure ou en retard. */
  done: number;
  allOnTime: boolean;
  /** Prières marquées « pas priée ». */
  missed: PrayerId[];
  /** Prières pas encore indiquées. */
  unanswered: PrayerId[];
  excused: PrayerId[];
};

export function eveningSummary(day: DayLog | undefined): EveningSummary {
  const having = (...statuses: (string | undefined)[]) => PRAYER_IDS.filter((id) => statuses.includes(day?.[id]));
  return {
    done: having('on_time', 'late').length,
    allOnTime: having('on_time').length === PRAYER_IDS.length,
    missed: having('missed'),
    unanswered: having(undefined),
    excused: having('excused'),
  };
}

const COUNT = ['Aucune prière', 'Une prière', 'Deux prières', 'Trois prières', 'Quatre prières', 'Cinq prières'];

export function eveningTitle(s: EveningSummary): string {
  if (s.excused.length === PRAYER_IDS.length) return 'Journée dispensée';
  if (s.excused.length > 0 && !s.missed.length && !s.unanswered.length) return 'Ta journée est complète';
  if (s.done === 0) return 'Où en est ta journée ?';
  return `${COUNT[s.done]} sur cinq`;
}

/** « Tisbar », « Tisbar et Timis », « Tisbar, Timis et Guéwé ». */
export function listNames(ids: PrayerId[], names: NameMode): string {
  const all = ids.map((id) => prayerName(id, names));
  return all.length > 1 ? `${all.slice(0, -1).join(', ')} et ${all[all.length - 1]}` : (all[0] ?? '');
}

/** Une phrase sous le titre. Le ton reste doux quand il manque une prière. */
export function eveningText(s: EveningSummary, names: NameMode): string {
  if (s.excused.length === PRAYER_IDS.length) return 'Ta série est en pause, elle n’est pas cassée.';
  if (s.unanswered.length > 0) {
    return `Il reste ${listNames(s.unanswered, names)}, pas encore ${s.unanswered.length > 1 ? 'indiquées' : 'indiquée'}.`;
  }
  if (s.missed.length > 0) {
    return `${listNames(s.missed, names)} ${s.missed.length > 1 ? 'ont' : 'a'} manqué. Demain est un nouveau jour.`;
  }
  return s.allOnTime ? 'Al hamdoulillah. Toutes à l’heure aujourd’hui.' : 'Al hamdoulillah.';
}
