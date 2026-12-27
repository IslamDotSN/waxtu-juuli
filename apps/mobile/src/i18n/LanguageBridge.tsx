import { useEffect } from 'react';
import { AppState } from 'react-native';

import { usePrayer } from '@/state/PrayerContext';

import i18n, { detectDeviceLanguage } from './index';

/** Applique la langue enregistrée, ou celle du téléphone si aucun choix n’a été fait. */
export default function LanguageBridge() {
  const { ready, settings } = usePrayer();

  useEffect(() => {
    const apply = () => {
      const next = settings.language ?? detectDeviceLanguage();
      if (i18n.language !== next) void i18n.changeLanguage(next);
    };
    if (ready) apply();
    const sub = AppState.addEventListener('change', (state) => {
      if (state === 'active' && !settings.language) apply();
    });
    return () => sub.remove();
  }, [ready, settings.language]);

  return null;
}
