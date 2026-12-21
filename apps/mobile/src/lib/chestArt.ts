const VERT = require('../../assets/images/coffret-vert.jpg');
const TEAL = require('../../assets/images/coffret-teal.jpg');
const OLIVE = require('../../assets/images/coffret-olive.jpg');
const BRUN = require('../../assets/images/coffret-brun.jpg');

const BY_WORD: [string, number][] = [
  ['gratitude', VERT],
  ['confiance', TEAL],
  ['humilit', OLIVE],
  ['constance', BRUN],
];

const FALLBACK = [VERT, TEAL, OLIVE, BRUN];

/** Illustration du coffret : une couleur par thème, sinon une variante stable. */
export function chestArt(title: string, index = 0): number {
  const key = title.toLowerCase();
  const match = BY_WORD.find(([word]) => key.includes(word));
  return match ? match[1] : FALLBACK[index % FALLBACK.length];
}
