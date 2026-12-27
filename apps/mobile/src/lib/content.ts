/**
 * Rappels et défis montrés après les bilans. Écrits en dur pour l'instant ; un back-office viendra plus tard.
 * Les références sont à faire relire avant la mise en ligne.
 */
import i18n from '@/i18n';

import type { Gender } from './habits';

export type Reminder = { text: string; source: string };

const KHUSHU_KEYS = ['khushu1', 'khushu2', 'khushu3', 'khushu4'] as const;
const MOSQUE_KEYS = ['mosque1', 'mosque2', 'mosque3', 'mosque4'] as const;
const WOMEN_KEYS = ['women1', 'women2', 'women3'] as const;

function reminders(keys: readonly string[]): Reminder[] {
  return keys.map((key) => ({
    text: i18n.t(`content.${key}.text`),
    source: i18n.t(`content.${key}.source`),
  }));
}

export function khushuReminders(): Reminder[] {
  return reminders(KHUSHU_KEYS);
}

export function mosqueReminders(gender: Gender | null): Reminder[] {
  return reminders(gender === 'f' ? WOMEN_KEYS : MOSQUE_KEYS);
}

/** Un rappel différent à chaque fois, mais stable pour une même graine (jour + prière). */
export function pickReminder(list: Reminder[], seed: string): Reminder {
  let h = 0;
  for (const c of seed) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  return list[h % list.length];
}

export type Challenge = { id: string; title: string; detail: string };

const CHALLENGE_IDS = ['fatiha', 'phone', 'early', 'gaze', 'ruku', 'dua'] as const;

export function challenges(): Challenge[] {
  return CHALLENGE_IDS.map((id) => ({
    id,
    title: i18n.t(`challenges.${id}.title`),
    detail: i18n.t(`challenges.${id}.detail`),
  }));
}

export function challengeById(id: string): Challenge | undefined {
  return challenges().find((c) => c.id === id);
}
