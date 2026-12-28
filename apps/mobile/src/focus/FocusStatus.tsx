import { ReactNode } from 'react';
import { View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { formatTime } from '@/lib/dates';
import { prayerName } from '@/lib/prayers';
import { usePrayer } from '@/state/PrayerContext';

import type { FocusSession } from './engine';
import { useFocus } from './FocusContext';

type Action = 'pause' | 'end' | 'resume' | 'retry';

/** Texte et actions pour l'état réel. Partagé par l'accueil et la page du mode. */
export function useFocusStatus({ state, occurrence }: FocusSession): { title: string; body?: string; actions: Action[] } {
  const { t } = useTranslation();
  const { names } = usePrayer().settings;
  const { releases, status } = useFocus();
  const prayer = occurrence ? prayerName(occurrence.prayer, names) : '';
  const time = (at: number) => formatTime(new Date(at));

  switch (state) {
    case 'active':
      return {
        title: t('focus.state.active', { prayer }),
        body: occurrence
          ? t('focus.state.activeBody', { start: time(occurrence.startsAt), end: time(occurrence.expiresAt) })
          : undefined,
        actions: ['pause', 'end'],
      };
    case 'paused': {
      const until = occurrence ? releases[occurrence.prayerId] : 0;
      const stopped = !!occurrence && until >= occurrence.expiresAt;
      return {
        title: stopped ? t('focus.state.stopped') : t('focus.state.paused', { time: time(until) }),
        actions: stopped ? ['resume'] : ['resume', 'end'],
      };
    }
    case 'error':
      return { title: t('focus.state.error'), body: t('focus.state.errorBody'), actions: ['retry'] };
    case 'permissionRequired':
      return { title: t('focus.state.permission'), body: t('focus.state.permissionBody'), actions: [] };
    case 'scheduled':
      // Déjà commencée mais pas encore confirmée par le téléphone.
      return occurrence && occurrence.startsAt <= status.readAt
        ? { title: t('focus.state.starting', { prayer }), actions: [] }
        : { title: t('focus.state.scheduled', { prayer, time: occurrence ? time(occurrence.startsAt) : '' }), actions: [] };
    case 'ready':
      return { title: t('focus.state.ready'), actions: [] };
    default:
      return { title: t('focus.settings.offHint'), actions: [] };
  }
}

/** Les mêmes boutons partout. */
export function FocusActions({ actions, render }: { actions: Action[]; render: (label: string, onPress: () => void) => ReactNode }) {
  const { t } = useTranslation();
  const focus = useFocus();
  if (!actions.length) return null;
  return (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 12 }}>
      {actions.map((action) => (
        <View key={action}>{render(t(`focus.state.${action}`), focus[action])}</View>
      ))}
    </View>
  );
}

