import { addDays, dayKey } from './dates';
import { PrayerLog, treasureDayResult } from './streaks';

export type TreasureProgress = {
  validatedDays: number;
  cycleDays: number;
  awaitingGift: boolean;
};

export type TreasureBlock = {
  type: string;
  text?: string | null;
  arabic?: string | null;
  translation?: string | null;
  source?: string | null;
  sourceReference?: string | null;
  imagePath?: string | null;
};

export type TreasureGiftState = 'LOCKED' | 'UNOPENED' | 'OPENED' | 'READ';

export type TreasureGiftCard = {
  id: string;
  title: string | null;
  contentType: string | null;
  content: string | null;
  arabicContent: string | null;
  translation: string | null;
  source: string | null;
  sourceReference: string | null;
  sourceUrl: string | null;
  pedagogicalOrder: number;
  opened: boolean;
  favorite: boolean;
  locked: boolean;
  read?: boolean;
  excerpt?: string | null;
  contentBlocks?: TreasureBlock[] | null;
  illustrationUrl?: string | null;
};

export type TreasureChestCard = {
  id: string;
  title: string;
  arabicTitle: string | null;
  description: string;
  coverImageUrl: string | null;
  quranReference: string | null;
  completionContent: string | null;
  owned: number;
  total: number;
  completed: boolean;
  discoveredAt: string;
  gifts: TreasureGiftCard[];
  primaryColor?: string | null;
  secondaryColor?: string | null;
  backgroundColor?: string | null;
  closedImageUrl?: string | null;
  openedImageUrl?: string | null;
  completedImageUrl?: string | null;
  backgroundImageUrl?: string | null;
  unopened?: number;
};

export type TreasureCollection = {
  progress: TreasureProgress;
  unopened: { giftId: string; ownedId: string }[];
  chests: TreasureChestCard[];
};

export type TreasureReading = {
  id: string;
  title: string;
  contentType: string;
  content: string;
  arabicContent: string | null;
  translation: string | null;
  source: string | null;
  sourceReference: string | null;
  sourceUrl: string | null;
  favorite: boolean;
  chestId: string;
  chestTitle: string;
  chestDescription: string;
  read?: boolean;
  excerpt?: string | null;
  contentBlocks?: TreasureBlock[];
  illustrationUrl?: string | null;
};

export const CONTENT_LABEL: Record<string, string> = {
  quran: 'Verset',
  hadith: 'Hadith',
  reminder: 'Rappel',
  reflection: 'Réflexion',
  practical_advice: 'Conseil',
  dua: 'Invocation',
};

/** Illustrations locales si l’API ne renvoie pas d’URL. */
export const DEFAULT_CHEST_CLOSED = 'coffret-ferme.png';
export const DEFAULT_CHEST_OPENED = 'coffret-ouvert.png';

export function giftState(gift: Pick<TreasureGiftCard, 'locked' | 'opened' | 'read'>): TreasureGiftState {
  if (gift.locked) return 'LOCKED';
  if (!gift.opened) return 'UNOPENED';
  return gift.read ? 'READ' : 'OPENED';
}

/** Progression locale du cycle, pour l'accueil même hors ligne. Le cadeau vient toujours du serveur. */
export function localCycleProgress(log: PrayerLog, today: Date, cycleDays = 3): number {
  const keys = Object.keys(log).sort();
  if (keys.length === 0) return 0;
  let count = 0;
  const todayKey = dayKey(today);
  for (let cursor = addDays(today, -400); dayKey(cursor) <= todayKey; cursor = addDays(cursor, 1)) {
    const key = dayKey(cursor);
    if (key < keys[0]) continue;
    const result = treasureDayResult(log[key], key !== todayKey);
    if (result === 'excused' || result === 'pending') continue;
    if (result !== 'ok') {
      count = 0;
      continue;
    }
    count += 1;
    if (count >= cycleDays) count = 0;
  }
  return count;
}
