import { requireOptionalNativeModule } from 'expo';

import { WidgetTimeline, widgetEntries } from '@/lib/widgetTimeline';

/** iOS garde la suite des moments et passe seul de l'un à l'autre. */
export function publishWidgets(timeline: WidgetTimeline): void {
  // Absent d'Expo Go et des builds d'avant les widgets : charger le module y ferait planter l'app.
  if (!requireOptionalNativeModule('ExpoWidgets')) return;
  // eslint-disable-next-line @typescript-eslint/no-require-imports -- chargé seulement si le module natif existe
  const { PriereWidget, JourneeWidget, JeuneWidget } = require('@/widgets/AflahaWidgets') as typeof import('@/widgets/AflahaWidgets');

  // Dernière entrée vide : le widget demande alors d'ouvrir l'app.
  const expired = { date: new Date(timeline.expiresAt), props: {} };
  const entries = <K extends 'prayer' | 'day' | 'fast'>(keys: K[]) =>
    // iOS n'accepte ni `null` ni `undefined` dans ces données : JSON retire les champs absents.
    widgetEntries(timeline, keys).map(({ at, content }) => ({
      date: new Date(at),
      props: JSON.parse(JSON.stringify(content)) as typeof content,
    }));

  PriereWidget.updateTimeline([...entries(['prayer']), expired]);
  JourneeWidget.updateTimeline([...entries(['prayer', 'day']), expired]);
  JeuneWidget.updateTimeline([...entries(['fast']), expired]);
}
