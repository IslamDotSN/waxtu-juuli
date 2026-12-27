import type { FastPlan } from '@/lib/fasting';
import type { LatLng, NameMode } from '@/lib/prayers';
import { buildWidgetTimeline } from '@/lib/widgetTimeline';

import { loadJSON } from './storage';
import { publishWidgets } from './widgetPublisher';

export const FAST_PLAN_KEY = 'fasting-plan';

type WidgetSettings = {
  place: LatLng;
  names: NameMode;
  /** Suivi du jeûne ouvert : sinon le plan enregistré n'est pas montré. */
  fasting: boolean;
};

let last: WidgetSettings | null = null;

/** Recalcule les prochains jours et les envoie aux widgets. Une erreur ici ne doit jamais gêner l'app. */
export async function updateWidgets(settings: WidgetSettings): Promise<void> {
  last = settings;
  try {
    const plan = settings.fasting ? await loadJSON<FastPlan | null>(FAST_PLAN_KEY, null) : null;
    // Un appel plus récent est parti pendant la lecture : c'est lui qui compte.
    if (last !== settings) return;
    publishWidgets(buildWidgetTimeline({ place: settings.place, names: settings.names, plan }, new Date()));
  } catch (error) {
    console.warn('Widgets non mis à jour', error);
  }
}

/** À appeler quand une donnée enregistrée change (le plan de jeûne). */
export async function refreshWidgets(): Promise<void> {
  if (last) await updateWidgets({ ...last });
}
