export type ContentBlock = {
  type: string;
  text?: string | null;
  arabic?: string | null;
  translation?: string | null;
  source?: string | null;
  sourceReference?: string | null;
  imagePath?: string | null;
};

export type Chest = {
  id: string;
  slug: string;
  title: string;
  arabicTitle: string | null;
  description: string;
  coverImageUrl: string | null;
  quranReference: string | null;
  completionContent: string | null;
  status: string;
  distributionEnabled: boolean;
  distributionWeight: number;
  compositionFrozen: boolean;
  publishedAt: string | null;
  primaryColor: string | null;
  secondaryColor: string | null;
  backgroundColor: string | null;
  closedImagePath: string | null;
  openedImagePath: string | null;
  completedImagePath: string | null;
  backgroundImagePath: string | null;
  closedImageUrl: string | null;
  openedImageUrl: string | null;
  completedImageUrl: string | null;
  backgroundImageUrl: string | null;
};

export type Gift = {
  id: string;
  chestId: string;
  title: string;
  contentType: string;
  content: string;
  arabicContent: string | null;
  translation: string | null;
  source: string | null;
  sourceReference: string | null;
  sourceUrl: string | null;
  pedagogicalOrder: number;
  status: string;
  excerpt: string | null;
  contentBlocks: ContentBlock[];
  illustrationPath: string | null;
  illustrationUrl: string | null;
  sourceVerified: boolean;
};

export type ChestStats = {
  gifts: number;
  published_gifts: number;
  discovered: number;
  completed: number;
  awarded: number;
};

export type Settings = {
  distributionEnabled: boolean;
  cycleDays: number;
  suspendFrom: string | null;
  suspendUntil: string | null;
  weightsJson: string;
  awardBatchLimit: number | null;
};

export const CONTENT_TYPES = [
  ['quran', 'Coran'],
  ['hadith', 'Hadith'],
  ['reminder', 'Rappel'],
  ['reflection', 'Réflexion'],
  ['practical_advice', 'Conseil'],
  ['dua', 'Invocation'],
] as const;

export const BLOCK_TYPES = [
  ['heading', 'Titre'],
  ['paragraph', 'Paragraphe'],
  ['quran_verse', 'Verset'],
  ['hadith', 'Hadith'],
  ['dua', 'Invocation'],
  ['reflection', 'À méditer'],
  ['practical_action', 'À mettre en pratique'],
  ['image', 'Image'],
] as const;

export const STATUS_LABEL: Record<string, string> = {
  draft: 'Brouillon',
  published: 'Publié',
  disabled: 'Désactivé',
};

export const DEFAULT_CLOSED_ART = '/coffret-ferme.png';
export const DEFAULT_OPENED_ART = '/coffret-ouvert.png';

export function emptyGift(chestId: string): Omit<Gift, 'id'> {
  return {
    chestId,
    title: '',
    contentType: 'reminder',
    content: '[TEST] Contenu de développement',
    arabicContent: '',
    translation: '',
    source: '',
    sourceReference: '',
    sourceUrl: '',
    pedagogicalOrder: 0,
    status: 'draft',
    excerpt: '',
    contentBlocks: [{ type: 'paragraph', text: '[TEST] Contenu de développement' }],
    illustrationPath: '',
    illustrationUrl: '',
    sourceVerified: false,
  };
}

export function blocksFromGift(gift: Pick<Gift, 'contentType' | 'content' | 'arabicContent' | 'translation' | 'source' | 'sourceReference' | 'contentBlocks'>): ContentBlock[] {
  if (gift.contentBlocks && gift.contentBlocks.length > 0) return gift.contentBlocks;
  const type =
    gift.contentType === 'quran' ? 'quran_verse' : gift.contentType === 'hadith' || gift.contentType === 'dua' ? gift.contentType : 'paragraph';
  return [
    {
      type,
      text: gift.content,
      arabic: gift.arabicContent,
      translation: gift.translation,
      source: gift.source,
      sourceReference: gift.sourceReference,
    },
  ];
}
