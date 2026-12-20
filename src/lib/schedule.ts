/**
 * Intervalles de prière d'une journée, à la seconde, dans un fuseau donné.
 *
 * Calcul astronomique : bibliothèque `adhan` (algorithmes de Jean Meeus, testée sur de nombreuses villes).
 * Ce module ajoute par-dessus ce qui est propre à l'app : les noms wolof, la journée de prière
 * (qui commence au Fadjr), les temps de choix et de nécessité du rite malékite, et l'état en direct.
 */
import {
  CalculationMethod,
  CalculationParameters,
  Coordinates,
  HighLatitudeRule,
  Madhab,
  PolarCircleResolution,
  PrayerTimes,
  Rounding,
} from 'adhan';

import type { PrayerId } from './prayers';

// ---------------------------------------------------------------------------
// Réglages
// ---------------------------------------------------------------------------

/** Méthodes proposées. Chaque méthode fixe les angles du Fadjr et de Guéwé. */
export const METHODS = {
  /** Ligue islamique mondiale : Fadjr 18°, Guéwé 17°. Méthode actuelle de l'app. */
  mwl: () => CalculationMethod.MuslimWorldLeague(),
  /** Autorité égyptienne : Fadjr 19,5°, Guéwé 17,5°. */
  egypte: () => CalculationMethod.Egyptian(),
  /** Umm al-Qura (Arabie saoudite) : Fadjr 18,5°, Guéwé 90 min après Timis. */
  umm_al_qura: () => CalculationMethod.UmmAlQura(),
  /** Moonsighting Committee : angles ajustés selon la saison, adaptée aux latitudes moyennes. */
  moonsighting: () => CalculationMethod.MoonsightingCommittee(),
  /** Amérique du Nord (ISNA) : 15° et 15°. */
  isna: () => CalculationMethod.NorthAmerica(),
  /** Angles 12° et 12°, souvent utilisés en France. */
  france_12: () => {
    const p = CalculationMethod.Other();
    p.fajrAngle = 12;
    p.ishaAngle = 12;
    return p;
  },
} satisfies Record<string, () => CalculationParameters>;

export type MethodId = keyof typeof METHODS;

/**
 * Fin affichée pour Guéwé.
 * - `fadjr` : jusqu'au Fadjr du lendemain (fin du temps de nécessité).
 * - `milieu_nuit` : jusqu'au milieu de la nuit (de Timis au Fadjr).
 * - `premier_tiers` : jusqu'à la fin du premier tiers de la nuit (temps de choix malékite). Par défaut.
 */
export type IshaEnd = 'fadjr' | 'milieu_nuit' | 'premier_tiers';

export type ScheduleSettings = {
  method: MethodId;
  ishaEnd: IshaEnd;
  /** Hautes latitudes : `auto` laisse adhan choisir selon la latitude. */
  highLatitude: 'auto' | 'milieu_nuit' | 'septieme_nuit' | 'angle';
  /** Décalages manuels en minutes, pour s'aligner sur un calendrier local (mosquée, association). */
  adjustments: Partial<Record<PrayerId | 'sunrise', number>>;
};

export const DEFAULT_SETTINGS: ScheduleSettings = {
  method: 'mwl',
  // Choix produit : Guéwé « à l'heure » jusqu'à la fin du premier tiers de la nuit (temps de choix malékite).
  ishaEnd: 'premier_tiers',
  highLatitude: 'auto',
  adjustments: {},
};

// ---------------------------------------------------------------------------
// Modèle de données
// ---------------------------------------------------------------------------

export type IntervalStatus = 'passe' | 'en_cours' | 'a_venir';

/**
 * Une prière de la journée.
 * `start` → `end` : la plage affichée (elles se suivent sans se chevaucher, sauf après la fin de Guéwé).
 * `preferredEnd` : fin du temps de choix (ikhtiyârî) s'il est plus court que la plage, sinon null.
 * `necessityEnd` : fin du temps de nécessité (darûrî, rite malékite), au-delà la prière est à rattraper.
 */
export type PrayerInterval = {
  id: PrayerId;
  start: Date;
  end: Date;
  preferredEnd: Date | null;
  necessityEnd: Date;
  status: IntervalStatus;
};

export type CurrentPrayer = {
  id: PrayerId;
  /** Avancement dans la plage, de 0 à 1. */
  progress: number;
  elapsedMs: number;
  /** Temps restant avant `end`. */
  remainingMs: number;
  /** `choix` tant qu'on est avant `preferredEnd`, ensuite `necessite`. */
  phase: 'choix' | 'necessite';
};

export type DaySchedule = {
  /** Journée de prière (AAAA-MM-JJ) dans le fuseau demandé. Avant le Fadjr, c'est encore la veille. */
  day: string;
  timeZone: string;
  sunrise: Date;
  /** Milieu de la nuit, de Timis au Fadjr du lendemain. */
  midnight: Date;
  intervals: PrayerInterval[];
  /** Prière dont la plage contient `now`, ou null (entre le lever du soleil et Tisbar, par exemple). */
  current: CurrentPrayer | null;
  /** Prochaine entrée de prière après `now`. */
  next: { id: PrayerId; start: Date; msUntil: number };
  /** Vrai si une règle de haute latitude a dû remplacer un angle (pas de nuit astronomique ce jour-là). */
  highLatitudeAdjusted: boolean;
};

export class PolarDayError extends Error {
  constructor(day: string) {
    super(`Pas de lever ou de coucher du soleil le ${day} à cette position.`);
    this.name = 'PolarDayError';
  }
}

// ---------------------------------------------------------------------------
// Dates dans un fuseau
// ---------------------------------------------------------------------------

/** Jour calendaire (année, mois, jour) de `instant` dans `timeZone`. */
export function calendarDay(instant: Date, timeZone: string): { y: number; m: number; d: number } {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(instant);
  const get = (type: string) => Number(parts.find((p) => p.type === type)?.value);
  return { y: get('year'), m: get('month'), d: get('day') };
}

function shiftDay(c: { y: number; m: number; d: number }, days: number) {
  const t = new Date(Date.UTC(c.y, c.m - 1, c.d + days));
  return { y: t.getUTCFullYear(), m: t.getUTCMonth() + 1, d: t.getUTCDate() };
}

function key(c: { y: number; m: number; d: number }): string {
  return `${c.y}-${String(c.m).padStart(2, '0')}-${String(c.d).padStart(2, '0')}`;
}

/** Heure HH:MM:SS de `instant` dans `timeZone`. */
export function formatClock(instant: Date, timeZone: string): string {
  return new Intl.DateTimeFormat('fr-FR', {
    timeZone,
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hourCycle: 'h23',
  }).format(instant);
}

// ---------------------------------------------------------------------------
// Calcul
// ---------------------------------------------------------------------------

const HIGH_LAT = {
  milieu_nuit: HighLatitudeRule.MiddleOfTheNight,
  septieme_nuit: HighLatitudeRule.SeventhOfTheNight,
  angle: HighLatitudeRule.TwilightAngle,
} as const;

function params(coords: Coordinates, settings: ScheduleSettings, madhab: 'shafi' | 'hanafi') {
  const p = METHODS[settings.method]();
  // Malékite : ombre = 1 fois la taille (adhan appelle ce calcul « Shafi »).
  p.madhab = madhab === 'hanafi' ? Madhab.Hanafi : Madhab.Shafi;
  p.highLatitudeRule =
    settings.highLatitude === 'auto' ? HighLatitudeRule.recommended(coords) : HIGH_LAT[settings.highLatitude];
  // Près des pôles, on prend les heures du jour le plus proche qui en a, plutôt que des dates invalides.
  p.polarCircleResolution = PolarCircleResolution.AqrabYaum;
  // Secondes conservées : adhan arrondit à la minute par défaut.
  p.rounding = Rounding.None;
  const a = settings.adjustments;
  p.adjustments = {
    fajr: a.fadjr ?? 0,
    sunrise: a.sunrise ?? 0,
    dhuhr: a.tisbar ?? 0,
    asr: a.takussan ?? 0,
    maghrib: a.timis ?? 0,
    isha: a.guewe ?? 0,
  };
  return p;
}

function timesFor(
  coords: Coordinates,
  c: { y: number; m: number; d: number },
  settings: ScheduleSettings,
  madhab: 'shafi' | 'hanafi' = 'shafi',
): PrayerTimes {
  // adhan lit l'année, le mois et le jour de la date passée : on lui donne le jour du fuseau demandé.
  const t = new PrayerTimes(coords, new Date(c.y, c.m - 1, c.d, 12), params(coords, settings, madhab));
  for (const v of [t.fajr, t.sunrise, t.dhuhr, t.asr, t.maghrib, t.isha]) {
    if (Number.isNaN(v.getTime())) throw new PolarDayError(key(c));
  }
  return t;
}

/** Heures avec les angles bruts (sans règle de haute latitude), pour savoir si une règle a servi. */
function needsHighLatitudeRule(coords: Coordinates, c: { y: number; m: number; d: number }, s: ScheduleSettings) {
  const p = params(coords, s, 'shafi');
  const night = new PrayerTimes(coords, new Date(c.y, c.m - 1, c.d, 12), p);
  p.highLatitudeRule = HighLatitudeRule.TwilightAngle;
  const raw = new PrayerTimes(coords, new Date(c.y, c.m - 1, c.d, 12), p);
  // La règle « angle » coïncide avec les angles bruts tant qu'il y a une vraie nuit astronomique.
  return night.fajr.getTime() !== raw.fajr.getTime() || night.isha.getTime() !== raw.isha.getTime();
}

const between = (a: Date, b: Date, ratio: number) => new Date(a.getTime() + (b.getTime() - a.getTime()) * ratio);

/**
 * État complet de la journée de prière à l'instant `now`.
 *
 * @param latitude, longitude  position en degrés décimaux
 * @param now                  instant présent (l'heure du téléphone)
 * @param timeZone             fuseau IANA du lieu, par ex. « Africa/Dakar »
 * @param settings             méthode de calcul et règles produit
 */
export function getDaySchedule(
  latitude: number,
  longitude: number,
  now: Date,
  timeZone: string,
  settings: ScheduleSettings = DEFAULT_SETTINGS,
): DaySchedule {
  const coords = new Coordinates(latitude, longitude);
  let day = calendarDay(now, timeZone);
  let t = timesFor(coords, day, settings);
  // Entre minuit et le Fadjr, on est encore dans la journée de prière de la veille (Guéwé).
  if (now < t.fajr) {
    day = shiftDay(day, -1);
    t = timesFor(coords, day, settings);
  }
  const tomorrow = timesFor(coords, shiftDay(day, 1), settings);
  const asrDouble = timesFor(coords, day, settings, 'hanafi').asr;

  const nightStart = t.maghrib;
  const nightEnd = tomorrow.fajr;
  const midnight = between(nightStart, nightEnd, 1 / 2);
  const firstThird = between(nightStart, nightEnd, 1 / 3);
  const ishaEnd = { fadjr: nightEnd, milieu_nuit: midnight, premier_tiers: firstThird }[settings.ishaEnd];

  const raw: Omit<PrayerInterval, 'status'>[] = [
    { id: 'fadjr', start: t.fajr, end: t.sunrise, preferredEnd: null, necessityEnd: t.sunrise },
    // Tisbar : temps de choix jusqu'à Takussan, temps de nécessité jusqu'au coucher du soleil.
    { id: 'tisbar', start: t.dhuhr, end: t.asr, preferredEnd: null, necessityEnd: t.maghrib },
    // Takussan : temps de choix jusqu'à ce que l'ombre fasse 2 fois la taille (avant que le soleil jaunisse).
    { id: 'takussan', start: t.asr, end: t.maghrib, preferredEnd: asrDouble, necessityEnd: t.maghrib },
    { id: 'timis', start: t.maghrib, end: t.isha, preferredEnd: null, necessityEnd: nightEnd },
    {
      id: 'guewe',
      start: t.isha,
      end: ishaEnd > t.isha ? ishaEnd : nightEnd,
      preferredEnd: firstThird > t.isha && firstThird < ishaEnd ? firstThird : null,
      necessityEnd: nightEnd,
    },
  ];

  const intervals: PrayerInterval[] = raw.map((w) => ({
    ...w,
    status: now < w.start ? 'a_venir' : now < w.end ? 'en_cours' : 'passe',
  }));

  const open = intervals.find((w) => w.status === 'en_cours');
  const current: CurrentPrayer | null = open
    ? {
        id: open.id,
        elapsedMs: now.getTime() - open.start.getTime(),
        remainingMs: open.end.getTime() - now.getTime(),
        progress: (now.getTime() - open.start.getTime()) / (open.end.getTime() - open.start.getTime()),
        phase: open.preferredEnd && now >= open.preferredEnd ? 'necessite' : 'choix',
      }
    : null;

  const upcoming = intervals.find((w) => w.start > now);
  const next = upcoming
    ? { id: upcoming.id, start: upcoming.start }
    : { id: 'fadjr' as PrayerId, start: tomorrow.fajr };

  return {
    day: key(day),
    timeZone,
    sunrise: t.sunrise,
    midnight,
    intervals,
    current,
    next: { ...next, msUntil: next.start.getTime() - now.getTime() },
    highLatitudeAdjusted: needsHighLatitudeRule(coords, day, settings),
  };
}
