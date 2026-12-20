import * as Notifications from 'expo-notifications';
import { AndroidImportance } from 'expo-notifications';
import { Platform } from 'react-native';

import { addDays } from '@/lib/dates';
import { LatLng, PRAYER_INFO } from '@/lib/prayers';
import { DEFAULT_REMINDERS, keepSoonest, planDay, Reminder, reminderId, ReminderSettings } from '@/lib/reminders';
import { DEFAULT_SETTINGS, getDaySchedule, ScheduleSettings } from '@/lib/schedule';
import { PrayerLog } from '@/lib/streaks';

/** On prépare 5 jours de rappels ; la limite iOS (64 en attente) coupe au besoin les plus lointains. */
const DAYS_AHEAD = 5;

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

export function deviceTimeZone(): string {
  return Intl.DateTimeFormat().resolvedOptions().timeZone ?? 'Africa/Dakar';
}

function content(r: Reminder, minutes: ReminderSettings): Notifications.NotificationContentInput {
  const name = PRAYER_INFO[r.prayer].name;
  switch (r.kind) {
    case 'avant':
      return { title: `${name} dans ${minutes.beforeMinutes} min`, body: 'Prépare-toi pour la prière.' };
    case 'entree':
      return { title: `C'est l'heure de ${name}`, body: 'Pense à cocher ta prière dans WaxtuJuuli.' };
    case 'dernier_appel':
      return {
        title: `${name} se termine dans ${minutes.lastCallMinutes} min`,
        body: "Tu n'as pas encore coché cette prière.",
      };
  }
}

/**
 * Reprogramme tous les rappels. À appeler à l'ouverture de l'app, quand la position, les réglages
 * ou le fuseau changent : les notifications locales gardent l'heure absolue calculée au moment
 * où elles ont été programmées.
 */
export async function schedulePrayerNotifications(
  coords: LatLng,
  log: PrayerLog,
  settings: ScheduleSettings = DEFAULT_SETTINGS,
  reminders: ReminderSettings = DEFAULT_REMINDERS,
): Promise<void> {
  const granted = await ensureNotificationPermission();
  if (!granted) return;
  await Notifications.cancelAllScheduledNotificationsAsync();
  const now = new Date();
  const timeZone = deviceTimeZone();
  const planned: Reminder[] = [];
  const seen = new Set<string>();
  for (let i = 0; i <= DAYS_AHEAD; i++) {
    // Midi de chaque jour : on tombe toujours après le Fadjr, donc sur la bonne journée de prière.
    const noon = addDays(now, i);
    noon.setHours(12, 0, 0, 0);
    const s = getDaySchedule(coords.latitude, coords.longitude, noon, timeZone, settings);
    if (seen.has(s.day)) continue;
    seen.add(s.day);
    planned.push(...planDay(s.day, s.intervals, log[s.day], reminders, now));
  }
  for (const r of keepSoonest(planned)) {
    await Notifications.scheduleNotificationAsync({
      identifier: r.id,
      content: content(r, reminders),
      trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date: r.at, channelId: 'prieres' },
    });
  }
}

/** La prière vient d'être cochée : son dernier appel n'a plus lieu d'être. */
export async function cancelLastCall(day: string, prayer: keyof typeof PRAYER_INFO): Promise<void> {
  await Notifications.cancelScheduledNotificationAsync(reminderId(day, prayer, 'dernier_appel'));
}
