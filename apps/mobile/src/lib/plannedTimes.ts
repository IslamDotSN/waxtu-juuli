/**
 * Heure à laquelle la personne prévoit de prier, dans la plage de chaque prière.
 * Par défaut, on propose 15 minutes après l'entrée (arrondi aux 5 minutes).
 * La plage ne change pas : prier plus tard dans la plage compte toujours à l'heure.
 */
import type { PrayerId } from './prayers';

/** Heures choisies, au format HH:MM, par prière. Absente = heure proposée. */
export type PlannedTimes = Partial<Record<PrayerId, string>>;

export const PROPOSED_DELAY_MIN = 15;
/** On garde au moins 5 minutes avant la fin de la plage. */
const END_MARGIN_MS = 5 * 60_000;
const STEP_MS = 5 * 60_000;

type Window = { id: PrayerId; start: Date; end: Date };

function clamp(at: Date, w: Window): Date {
  const latest = Math.max(w.start.getTime(), w.end.getTime() - END_MARGIN_MS);
  return new Date(Math.min(Math.max(at.getTime(), w.start.getTime()), latest));
}

/** Heure proposée : 15 minutes après l'entrée, arrondie aux 5 minutes supérieures. */
export function proposedTime(w: Window): Date {
  const raw = w.start.getTime() + PROPOSED_DELAY_MIN * 60_000;
  const rounded = Math.ceil(raw / STEP_MS) * STEP_MS;
  return clamp(new Date(rounded), w);
}

/** Place une heure HH:MM dans la plage (le lendemain si elle tombe après minuit). */
export function timeInWindow(hhmm: string, w: Window): Date {
  const [h, m] = hhmm.split(':').map(Number);
  const at = new Date(w.start);
  at.setHours(h, m, 0, 0);
  if (at < w.start && at.getTime() + 24 * 3600_000 <= w.end.getTime()) at.setDate(at.getDate() + 1);
  return clamp(at, w);
}

export function plannedTime(w: Window, planned: PlannedTimes): { at: Date; proposed: boolean } {
  const chosen = planned[w.id];
  return chosen ? { at: timeInWindow(chosen, w), proposed: false } : { at: proposedTime(w), proposed: true };
}

export function toHHMM(d: Date): string {
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
}
