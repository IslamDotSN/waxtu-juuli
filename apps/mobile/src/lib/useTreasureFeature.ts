import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';

import { api, apiAvailable } from '@/lib/api';
import { dayKey } from '@/lib/dates';
import { useFeatureFlags } from '@/lib/featureFlags';
import { prayerDay } from '@/lib/prayers';
import { TreasureCollection } from '@/lib/treasures';
import { usePrayer } from '@/state/PrayerContext';
import { useNow } from '@/state/useNow';

/** Charge la collection seulement si Mixpanel a ouvert le flag `treasure_enable`. */
export function useTreasureFeature() {
  const flags = useFeatureFlags();
  const { place, log } = usePrayer();
  const now = useNow(60_000);
  const [collectionReady, setCollectionReady] = useState(false);
  const [collection, setCollection] = useState<TreasureCollection | null>(null);
  const enabled = flags.treasures;

  const load = useCallback(() => {
    if (!flags.ready) return;
    if (!flags.treasures || !apiAvailable) {
      setCollection(null);
      setCollectionReady(true);
      return;
    }
    const today = dayKey(prayerDay(place, now));
    api<TreasureCollection>('GET', `/api/treasures?today=${today}`)
      .then((data) => setCollection(data))
      .catch(() => setCollection(null))
      .finally(() => setCollectionReady(true));
  }, [flags.ready, flags.treasures, place, now]);

  useFocusEffect(
    useCallback(() => {
      load();
      // Le journal sert seulement à relancer le chargement après une coche.
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [load, log]),
  );

  return { ready: flags.ready && collectionReady, enabled, collection, reload: load };
}
