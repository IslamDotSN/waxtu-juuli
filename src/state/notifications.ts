import * as Notifications from 'expo-notifications';
import { AndroidImportance } from 'expo-notifications';
import { Platform } from 'react-native';

import { addDays } from '@/lib/dates';
import { getPrayerWindows, LatLng, PRAYER_INFO } from '@/lib/prayers';

const DAYS_AHEAD = 7;

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
  }),
});

export async function ensureNotificationPermission(): Promise<boolean> {
  if (Platform.OS === 'android') {
    await Notifications.setNotificationChannelAsync('prieres', {
      name: 'Heures de prière',
      importance: AndroidImportance.HIGH,
    });
  }
  const current = await Notifications.getPermissionsAsync();
  if (current.granted) return true;
  const asked = await Notifications.requestPermissionsAsync();
  return asked.granted;
}

/** Programme une notification à l'entrée de chaque prière pour les 7 prochains jours. */
export async function schedulePrayerNotifications(coords: LatLng): Promise<void> {
  const granted = await ensureNotificationPermission();
  if (!granted) return;
  await Notifications.cancelAllScheduledNotificationsAsync();
  const now = new Date();
  for (let i = 0; i < DAYS_AHEAD; i++) {
    for (const w of getPrayerWindows(coords, addDays(now, i))) {
      if (w.start <= now) continue;
      await Notifications.scheduleNotificationAsync({
        content: {
          title: `C'est l'heure de ${PRAYER_INFO[w.id].name}`,
          body: "Pense à indiquer ta prière dans WaxtuJuuli.",
        },
        trigger: {
          type: Notifications.SchedulableTriggerInputTypes.DATE,
          date: w.start,
          channelId: 'prieres',
        },
      });
    }
  }
}
