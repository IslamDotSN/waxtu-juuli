import { addDays, dayKey } from '@/lib/dates';
import { getPrayerWindows, LatLng, PRAYER_IDS, PrayerId, prayerDay } from '@/lib/prayers';
import type { PrayerLog } from '@/lib/streaks';

/**
 * Mode Rendez-vous : sessions de concentration autour des prières. Logique pure, testée.
 * Les horaires viennent du moteur existant (`schedule.ts`) ; rien ici ne coche une prière.
 */

const MINUTE = 60_000;

/** Minutes entre le début de la session et l'entrée de la prière. */
export const LEAD_CHOICES = [0, 5, 10, 15, 20, 30];
/** Durée maximale après l'entrée de la prière. `null` : toute la plage. */
export const LIMIT_CHOICES: (number | null)[] = [30, 60, 90, null];
/** Durée d'une pause. */
export const PAUSE_MINUTES = 15;
/** Jours préparés à l'avance. Sans ouvrir l'app pendant ce temps, le mode s'arrête de lui-même. */
const HORIZON_DAYS = 7;

/** Accords donnés dans l'app, avec leur date (ISO). Distincts des autorisations du téléphone. */
export type FocusConsent = 'apps' | 'usage' | 'overlay' | 'screenTime';

export type FocusSettings = {
  /** Le mode est en marche. Faux par défaut. */
  enabled: boolean;
  /** Première configuration terminée. */
  configured: boolean;
  /** L'invitation de l'accueil a été fermée : on ne la montre plus. */
  inviteDismissed: boolean;
  consents: Partial<Record<FocusConsent, string>>;
  leadMinutes: number;
  /** Délai propre à une prière ; absent, elle suit `leadMinutes`. */
  leadByPrayer: Partial<Record<PrayerId, number>>;
  limitMinutes: number | null;
  prayers: PrayerId[];
  /** Android : applis choisies. */
  apps: string[];
  /** iPhone : nombre d'éléments choisis. Apple ne dit pas lesquels. */
  selectionCount: number;
};

export const DEFAULT_FOCUS: FocusSettings = {
  enabled: false,
  configured: false,
  inviteDismissed: false,
  consents: {},
  leadMinutes: 15,
  leadByPrayer: {},
  limitMinutes: 60,
  prayers: PRAYER_IDS,
  apps: [],
  selectionCount: 0,
};

export const leadFor = (settings: FocusSettings, prayer: PrayerId): number =>
  settings.leadByPrayer[prayer] ?? settings.leadMinutes;

/** Une prière d'un jour donné. Les instants sont en millisecondes. */
export type FocusOccurrence = {
  /** `AAAA-MM-JJ/prière` : le même identifiant que dans le journal des prières. */
  prayerId: string;
  day: string;
  prayer: PrayerId;
  startsAt: number;
  entersAt: number;
  expiresAt: number;
};

/** Sessions suspendues par la personne : identifiant de la prière → fin de la suspension. */
export type FocusReleases = Record<string, number>;

type Input = { settings: FocusSettings; place: LatLng; log: PrayerLog };

/** Horaires incohérents (date invalide, fin avant le début) : pas de session, plutôt que bloquer à tort. */
const coherent = (o: FocusOccurrence) =>
  [o.startsAt, o.entersAt, o.expiresAt].every(Number.isFinite) && o.startsAt <= o.entersAt && o.entersAt < o.expiresAt;

/**
 * Sessions en cours et à venir, dans l'ordre. Une prière qui a une réponse (faite, manquée ou dispensée)
 * n'en a pas : c'est ce qui lève les restrictions, avec ou sans réseau.
 */
export function buildOccurrences({ settings, place, log }: Input, now: Date): FocusOccurrence[] {
  if (!settings.enabled) return [];
  const occurrences: FocusOccurrence[] = [];
  try {
    const today = prayerDay(place, now);
    for (let i = 0; i < HORIZON_DAYS; i += 1) {
      const date = addDays(today, i);
      const day = dayKey(date);
      for (const { id, start, end } of getPrayerWindows(place, date)) {
        if (!settings.prayers.includes(id) || log[day]?.[id]) continue;
        const entersAt = start.getTime();
        const limit = settings.limitMinutes === null ? Infinity : entersAt + settings.limitMinutes * MINUTE;
        const occurrence: FocusOccurrence = {
          prayerId: `${day}/${id}`,
          day,
          prayer: id,
          startsAt: entersAt - leadFor(settings, id) * MINUTE,
          entersAt,
          expiresAt: Math.min(end.getTime(), limit),
        };
        if (coherent(occurrence) && occurrence.expiresAt > now.getTime()) occurrences.push(occurrence);
      }
    }
  } catch {
    // Pas de lever ou de coucher du soleil calculable à cet endroit : aucune restriction.
    return [];
  }
  return occurrences.sort((a, b) => a.startsAt - b.startsAt);
}

export type OccurrenceState = 'scheduled' | 'active' | 'paused' | 'expired';

export function occurrenceState(o: FocusOccurrence, releases: FocusReleases, now: Date): OccurrenceState {
  const at = now.getTime();
  if (at >= o.expiresAt) return 'expired';
  if (at < o.startsAt) return 'scheduled';
  return (releases[o.prayerId] ?? 0) > at ? 'paused' : 'active';
}

/** `completed` et `expired` ne durent pas : la session disparaît, et la suivante est montrée. */
export type FocusState =
  | 'unavailable'
  | 'disabled'
  | 'permissionRequired'
  | 'ready'
  | 'scheduled'
  | 'active'
  | 'paused'
  | 'error';

/** Ce que dit le téléphone. `applied` : restrictions posées, `null` pendant la vérification. */
export type FocusNative = { available: boolean; authorized: boolean; applied: boolean | null; failed: boolean };

export type FocusSession = {
  state: FocusState;
  /** La session en cours ou en pause, sinon la prochaine. */
  occurrence: FocusOccurrence | null;
};

/**
 * État unique montré par l'app. Une session n'est « active » que si le téléphone confirme
 * que les restrictions sont posées : sinon l'app dit qu'elles ne marchent pas.
 */
export function focusSession(
  settings: FocusSettings,
  native: FocusNative,
  occurrences: FocusOccurrence[],
  releases: FocusReleases,
  now: Date,
): FocusSession {
  const none = (state: FocusState): FocusSession => ({ state, occurrence: null });
  if (!native.available) return none('unavailable');
  if (!settings.enabled) return none('disabled');
  if (!native.authorized) return none('permissionRequired');

  // Deux sessions peuvent se chevaucher : on montre la plus récente.
  const inState = (state: OccurrenceState) => occurrences.filter((o) => occurrenceState(o, releases, now) === state);
  const active = inState('active').at(-1);
  if (active) {
    if (native.failed || native.applied === false) return { state: 'error', occurrence: active };
    return { state: native.applied ? 'active' : 'scheduled', occurrence: active };
  }
  if (native.failed) return none('error');
  const paused = inState('paused').at(-1);
  if (paused) return { state: 'paused', occurrence: paused };
  const next = inState('scheduled')[0];
  return next ? { state: 'scheduled', occurrence: next } : none('ready');
}

/** Retire les suspensions finies. */
const pending = (releases: FocusReleases, now: Date): FocusReleases =>
  Object.fromEntries(Object.entries(releases).filter(([, until]) => until > now.getTime()));

/** Suspend toutes les sessions en cours, pour une pause ou jusqu'à leur fin. Ne coche aucune prière. */
export function release(
  occurrences: FocusOccurrence[],
  releases: FocusReleases,
  now: Date,
  until: 'pause' | 'end',
): FocusReleases {
  const next = pending(releases, now);
  for (const o of occurrences) {
    const state = occurrenceState(o, releases, now);
    if (state !== 'active' && state !== 'paused') continue;
    next[o.prayerId] = until === 'end' ? o.expiresAt : Math.min(o.expiresAt, now.getTime() + PAUSE_MINUTES * MINUTE);
  }
  return next;
}

/** Prochain instant où l'état change : début, fin ou reprise après une pause. */
export function nextChange(occurrences: FocusOccurrence[], releases: FocusReleases, now: Date): number | null {
  const times = [...occurrences.flatMap((o) => [o.startsAt, o.expiresAt]), ...Object.values(releases)];
  const later = times.filter((time) => time > now.getTime());
  return later.length ? Math.min(...later) : null;
}

/** Dernier changement déjà passé. Un état lu avant lui ne dit plus rien de la session en cours. */
export function lastChange(occurrences: FocusOccurrence[], releases: FocusReleases, now: Date): number {
  const times = [...occurrences.flatMap((o) => [o.startsAt, o.expiresAt]), ...Object.values(releases)];
  return Math.max(0, ...times.filter((time) => time <= now.getTime()));
}
