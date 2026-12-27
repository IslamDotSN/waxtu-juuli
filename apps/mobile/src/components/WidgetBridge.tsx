import { useEffect } from 'react';
import { AppState } from 'react-native';

import { useFeatureFlags } from '@/lib/featureFlags';
import { usePrayer } from '@/state/PrayerContext';
import { updateWidgets } from '@/state/widgets';

/** Garde les widgets à jour : position, noms des prières, plan de jeûne, et à chaque retour dans l'app. */
export default function WidgetBridge() {
  const { ready, place, settings } = usePrayer();
  const flags = useFeatureFlags();
  const { latitude, longitude } = place;
  const { names } = settings;
  // Tant que Mixpanel n'a pas répondu, on garde le plan déjà enregistré.
  const fasting = !flags.ready || flags.fastingTracker;

  useEffect(() => {
    if (!ready) return;
    const update = () => updateWidgets({ place: { latitude, longitude }, names, fasting });
    update();
    const sub = AppState.addEventListener('change', (state) => {
      if (state === 'active') update();
    });
    return () => sub.remove();
  }, [ready, latitude, longitude, names, fasting]);

  return null;
}
