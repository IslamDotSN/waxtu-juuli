/**
 * Rappels et défis montrés après les bilans. Écrits en dur pour l'instant ; un back-office viendra plus tard.
 * Les références sont à faire relire avant la mise en ligne.
 */
import type { Gender } from './habits';

export type Reminder = { text: string; source: string };

export const KHUSHU_REMINDERS: Reminder[] = [
  { text: 'Ont réussi les croyants, ceux qui sont humbles dans leur prière.', source: 'Sourate Al-Mu’minun, versets 1 et 2' },
  {
    text: 'Cherchez secours dans l’endurance et la prière : c’est une lourde obligation, sauf pour les humbles.',
    source: 'Sourate Al-Baqara, verset 45',
  },
  {
    text: 'Adore Allah comme si tu Le voyais ; car si tu ne Le vois pas, Lui te voit.',
    source: 'Rapporté par Al-Bukhari et Muslim',
  },
  { text: 'Quand l’un de vous prie, il est en conversation intime avec son Seigneur.', source: 'Rapporté par Al-Bukhari' },
];

export const MOSQUE_REMINDERS: Reminder[] = [
  { text: 'La prière en groupe dépasse la prière seul de vingt-sept degrés.', source: 'Rapporté par Al-Bukhari et Muslim' },
  {
    text: 'Celui qui prie Guéwé en groupe, c’est comme s’il avait prié la moitié de la nuit ; et celui qui prie aussi le Fadjr en groupe, c’est comme s’il avait prié toute la nuit.',
    source: 'Rapporté par Muslim',
  },
  { text: 'Multiplier les pas vers les mosquées efface les péchés et élève les degrés.', source: 'Rapporté par Muslim' },
  {
    text: 'Celui qui va à la mosquée le matin ou le soir, Allah lui prépare une demeure au Paradis à chaque aller et retour.',
    source: 'Rapporté par Al-Bukhari et Muslim',
  },
];

export const WOMEN_REMINDERS: Reminder[] = [
  { text: 'La prière de la femme dans sa maison est meilleure.', source: 'Rapporté par Abou Dawoud' },
  { text: 'N’empêchez pas les servantes d’Allah d’aller aux mosquées d’Allah.', source: 'Rapporté par Al-Bukhari et Muslim' },
  { text: 'La prière en groupe dépasse la prière seul de vingt-sept degrés.', source: 'Rapporté par Al-Bukhari et Muslim' },
];

export function mosqueReminders(gender: Gender | null): Reminder[] {
  return gender === 'f' ? WOMEN_REMINDERS : MOSQUE_REMINDERS;
}

/** Un rappel différent à chaque fois, mais stable pour une même graine (jour + prière). */
export function pickReminder(list: Reminder[], seed: string): Reminder {
  let h = 0;
  for (const c of seed) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  return list[h % list.length];
}

export type Challenge = { id: string; title: string; detail: string };

export const CHALLENGES: Challenge[] = [
  { id: 'fatiha', title: 'Comprendre Al-Fatiha', detail: 'Le sens de chaque verset, 5 minutes par jour' },
  { id: 'phone', title: 'Téléphone en mode avion', detail: 'Dès l’appel, jusqu’après les invocations' },
  { id: 'early', title: 'Arriver 5 minutes avant', detail: 'Ablutions calmes, sans courir' },
  { id: 'gaze', title: 'Regarder le lieu de prosternation', detail: 'Le regard posé, du début à la fin' },
  { id: 'ruku', title: 'Ralentir le ruku’ et le sujud', detail: 'Prendre le temps (tuma’nina) à chaque position' },
  { id: 'dua', title: 'Rester 2 minutes après', detail: 'Dhikr et invocations avant de se lever' },
];
