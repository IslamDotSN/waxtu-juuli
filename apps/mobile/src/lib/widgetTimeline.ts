/**
 * Contenu des widgets de l'écran d'accueil : logique pure, commune à iOS et Android.
 *
 * Un widget ne fait pas tourner l'app. On prépare donc d'avance une suite de « moments » : à chaque
 * entrée ou fin de prière, et à minuit, le téléphone affiche seul le moment suivant. Les textes sont
 * déjà écrits ici, pour que les deux plateformes disent exactement la même chose.
 */
import { addDays, dayKey, formatTime, fromDayKey } from './dates';
import { countPlanDays, daysBetween, FastPlan, isPlanned, ramadanStatus, RamadanStatus } from './fasting';
import { getPrayerWindows, LatLng, NameMode, PrayerId, prayerName, PrayerWindow } from './prayers';
import { calendarDay } from './schedule';
import { timeZoneFor, zonedLocalToUtc, zonedNoon } from './timezone';

/** Jours préparés d'avance. Au-delà, le widget demande d'ouvrir l'app plutôt que de montrer de vieilles heures. */
export const WIDGET_DAYS = 7;

/** Prochain plan de jeûne cherché sur deux mois. */
const PLAN_LOOKAHEAD_DAYS = 60;

export type PrayerWidget = {
  /** « En cours », ou « Prochaine prière » entre deux plages. */
  label: string;
  name: string;
  /** Plage de la prière en cours, ou heure d'entrée de la prochaine. */
  hours: string;
  /** Texte devant le compte à rebours. */
  countdownLabel: string;
  /** Instant visé par le compte à rebours, en millisecondes. */
  until: number;
  /** Prière suivante, seulement quand une prière est en cours. */
  next?: { name: string; time: string };
};

export type DayRow = {
  id: PrayerId;
  name: string;
  time: string;
  hours: string;
  state: 'past' | 'current' | 'next' | 'upcoming';
};

export type DayWidget = {
  /** « Demain » quand la dernière plage est passée avant minuit. Absent pour aujourd'hui. */
  title?: string;
  rows: DayRow[];
};

export type FastWidget = {
  /** `fasting` : un jeûne est en cours ou commence au prochain Fadjr. */
  kind: 'fasting' | 'idle';
  label: string;
  title: string;
  /** Heure de la rupture ou de la fin du suhur. */
  time?: string;
  until?: number;
  detail?: string;
  /** Page ouverte quand on touche le widget. */
  page: 'ramadan' | 'jeune';
};

export type WidgetMoment = {
  /** Instant à partir duquel ce contenu est affiché, en millisecondes. */
  at: number;
  prayer: PrayerWidget;
  day: DayWidget;
  fast: FastWidget;
};

export type WidgetInput = {
  place: LatLng;
  names: NameMode;
  /** Plan de jeûne hors Ramadan, ou null. */
  plan: FastPlan | null;
};

export type WidgetTimeline = {
  moments: WidgetMoment[];
  /** Fin des heures préparées, en millisecondes. */
  expiresAt: number;
};

const plural = (n: number) => `${n} ${n > 1 ? 'jours' : 'jour'}`;
const hours = (w: PrayerWindow, timeZone: string) =>
  `${formatTime(w.start, timeZone)} – ${formatTime(w.end, timeZone)}`;

function longDay(date: Date, timeZone: string): string {
  return date.toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long', timeZone });
}

const capitalize = (value: string) => value.charAt(0).toUpperCase() + value.slice(1);

function midnight(date: Date, timeZone: string): Date {
  const { y, m, d } = calendarDay(date, timeZone);
  return zonedLocalToUtc(y, m, d, 0, 0, 0, timeZone);
}

/** Prépare les moments des widgets à partir de `now`. */
export function buildWidgetTimeline(input: WidgetInput, now: Date, days = WIDGET_DAYS): WidgetTimeline {
  const { place, names, plan } = input;
  const timeZone = timeZoneFor(place);
  const today = zonedNoon(now, timeZone);

  // De la veille (Guéwé peut finir après minuit) au lendemain du dernier jour (Fadjr suivant).
  const windowsByDay = new Map<string, PrayerWindow[]>();
  const windowsOf = (date: Date) => {
    const key = dayKey(date, timeZone);
    let windows = windowsByDay.get(key);
    if (!windows) {
      windows = getPrayerWindows(place, date);
      windowsByDay.set(key, windows);
    }
    return windows;
  };

  // Le calendrier hégirien est lent à parcourir : on garde chaque Ramadan trouvé.
  const found = [ramadanStatus(today)];
  const ramadanOn = (date: Date): RamadanStatus => {
    let ramadan = found.find((r) => dayKey(date, timeZone) <= dayKey(r.end, timeZone));
    if (!ramadan) {
      ramadan = ramadanStatus(date);
      found.push(ramadan);
    }
    const during = dayKey(date, timeZone) >= dayKey(ramadan.start, timeZone) && dayKey(date, timeZone) <= dayKey(ramadan.end, timeZone);
    return {
      ...ramadan,
      phase: during ? 'during' : 'before',
      remaining: during ? daysBetween(date, ramadan.end) + 1 : 0,
      untilStart: during ? 0 : daysBetween(date, ramadan.start),
    };
  };

  const countDays = plan?.kind === 'count' ? new Set(countPlanDays(plan)) : null;
  const planned = (date: Date) => (countDays ? countDays.has(dayKey(date, timeZone)) : isPlanned(plan, date));

  const end = midnight(addDays(today, days), timeZone);
  const changes = new Set<number>([now.getTime()]);
  for (let i = -1; i < days; i += 1) {
    const date = addDays(today, i);
    changes.add(midnight(date, timeZone).getTime());
    for (const w of windowsOf(date)) {
      changes.add(w.start.getTime());
      changes.add(w.end.getTime());
    }
  }

  const moments = [...changes]
    .filter((at) => at >= now.getTime() && at < end.getTime())
    .sort((a, b) => a - b)
    .map((at) => {
      const instant = new Date(at);
      const date = zonedNoon(instant, timeZone);
      const around = [addDays(date, -1), date, addDays(date, 1)].map((d) => ({ date: d, windows: windowsOf(d) }));
      return {
        at,
        ...prayerAndDay(around, instant, date, names, timeZone),
        fast: fastWidget(instant, date, windowsOf, ramadanOn, plan ? planned : null, timeZone),
      };
    });

  return { moments, expiresAt: end.getTime() };
}

function prayerAndDay(
  around: { date: Date; windows: PrayerWindow[] }[],
  now: Date,
  today: Date,
  names: NameMode,
  timeZone: string,
): { prayer: PrayerWidget; day: DayWidget } {
  const all = around.flatMap(({ date, windows }) => windows.map((w) => ({ date, w })));
  const current = all.find(({ w }) => now >= w.start && now < w.end);
  // Il y a toujours une prière suivante : `around` va jusqu'au lendemain.
  const next = all.find(({ w }) => w.start > now) ?? all[all.length - 1];

  // Peu de place : pas de « Takussan (Asr) » ailleurs que pour le nom principal.
  const short: NameMode = names === 'les_deux' ? 'wolof' : names;

  const prayer: PrayerWidget = current
    ? {
        label: 'En cours',
        name: prayerName(current.w.id, names),
        hours: hours(current.w, timeZone),
        countdownLabel: 'Il reste',
        until: current.w.end.getTime(),
        next: { name: prayerName(next.w.id, short), time: formatTime(next.w.start, timeZone) },
      }
    : {
        label: 'Prochaine prière',
        name: prayerName(next.w.id, names),
        hours: `Entrée à ${formatTime(next.w.start, timeZone)}`,
        countdownLabel: 'Dans',
        until: next.w.start.getTime(),
      };

  // La journée affichée est celle de la prière en cours, sinon celle de la prochaine.
  const shown = (current ?? next).date;
  const { windows } = around.find(({ date }) => date === shown)!;
  const offset = daysBetween(today, shown);
  const title = offset === 0 ? undefined : offset > 0 ? 'Demain' : 'Hier soir';
  return {
    prayer,
    day: {
      ...(title ? { title } : {}),
      rows: windows.map((w) => ({
        id: w.id,
        name: prayerName(w.id, short),
        time: formatTime(w.start, timeZone),
        hours: hours(w, timeZone),
        state: w === current?.w ? 'current' : w === next.w ? 'next' : w.end <= now ? 'past' : 'upcoming',
      })),
    },
  };
}

function fastWidget(
  now: Date,
  today: Date,
  windowsOf: (date: Date) => PrayerWindow[],
  ramadanOn: (date: Date) => RamadanStatus,
  planned: ((date: Date) => boolean) | null,
  timeZone: string,
): FastWidget {
  const tomorrow = addDays(today, 1);
  const isRamadan = (date: Date) => ramadanOn(date).phase === 'during';
  const fasts = (date: Date) => isRamadan(date) || !!planned?.(date);
  const fadjr = (date: Date) => windowsOf(date)[0].start;
  const timis = (date: Date) => windowsOf(date)[3].start;

  const labelFor = (date: Date, plannedLabel: string) => {
    const status = ramadanOn(date);
    return status.phase === 'during' ? `Ramadan · jour ${daysBetween(status.start, date) + 1}` : plannedLabel;
  };
  const detailFor = (date: Date): string => {
    const status = ramadanOn(date);
    if (status.phase === 'during') return status.remaining === 1 ? 'Dernier jour' : `Il reste ${plural(status.remaining)}`;
    return `Ramadan dans ${plural(status.untilStart)}`;
  };
  const suhur = (date: Date, plannedLabel: string): FastWidget => ({
    kind: 'fasting',
    label: labelFor(date, plannedLabel),
    title: 'Fin du suhur',
    time: formatTime(fadjr(date), timeZone),
    until: fadjr(date).getTime(),
    detail: detailFor(date),
    page: isRamadan(date) ? 'ramadan' : 'jeune',
  });

  const afterTimis = now >= timis(today);
  if (!afterTimis && fasts(today)) {
    if (now < fadjr(today)) return suhur(today, 'Jeûne aujourd’hui');
    return {
      kind: 'fasting',
      label: labelFor(today, 'Jeûne aujourd’hui'),
      title: 'Rupture du jeûne',
      time: formatTime(timis(today), timeZone),
      until: timis(today).getTime(),
      detail: detailFor(today),
      page: isRamadan(today) ? 'ramadan' : 'jeune',
    };
  }
  if (afterTimis && fasts(tomorrow)) return suhur(tomorrow, 'Jeûne demain');

  if (isRamadan(today)) {
    // Dernier soir : demain, ce n'est plus Ramadan.
    return { kind: 'idle', label: 'Ramadan', title: 'Ramadan est terminé', page: 'ramadan' };
  }

  const status = ramadanOn(today);
  if (planned) {
    for (let i = 1; i <= PLAN_LOOKAHEAD_DAYS; i += 1) {
      const date = addDays(today, i);
      if (dayKey(date, timeZone) >= dayKey(status.start, timeZone)) break;
      if (!planned(date)) continue;
      return {
        kind: 'idle',
        label: 'Prochain jeûne',
        title: i === 1 ? 'Demain' : capitalize(longDay(date, timeZone)),
        detail: detailFor(today),
        page: 'jeune',
      };
    }
  }
  return {
    kind: 'idle',
    label: 'Ramadan',
    title: status.untilStart === 1 ? 'Demain' : `Dans ${plural(status.untilStart)}`,
    // Calcul Umm al-Qura : l'observation de la lune peut décaler d'un jour.
    detail: `Vers le ${fromDayKey(dayKey(status.start, timeZone), timeZone).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', timeZone })}`,
    page: 'ramadan',
  };
}

/** Garde un moment seulement quand le contenu d'un widget change. */
export function widgetEntries<K extends 'prayer' | 'day' | 'fast'>(
  timeline: WidgetTimeline,
  keys: K[],
): { at: number; content: Pick<WidgetMoment, K> }[] {
  const out: { at: number; content: Pick<WidgetMoment, K>; signature: string }[] = [];
  for (const moment of timeline.moments) {
    const content = Object.fromEntries(keys.map((key) => [key, moment[key]])) as Pick<WidgetMoment, K>;
    const signature = JSON.stringify(content);
    if (out[out.length - 1]?.signature !== signature) out.push({ at: moment.at, content, signature });
  }
  return out.map(({ at, content }) => ({ at, content }));
}
