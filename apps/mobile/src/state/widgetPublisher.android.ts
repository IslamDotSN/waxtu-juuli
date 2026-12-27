import { requireOptionalNativeModule } from 'expo';

import type { WidgetTimeline } from '@/lib/widgetTimeline';

type AflahaWidgetsModule = { setTimeline(json: string): void };

/** Android : le module local `modules/aflaha-widgets` garde la suite des moments et se réveille à chacun. */
export function publishWidgets(timeline: WidgetTimeline): void {
  requireOptionalNativeModule<AflahaWidgetsModule>('AflahaWidgets')?.setTimeline(JSON.stringify(timeline));
}
