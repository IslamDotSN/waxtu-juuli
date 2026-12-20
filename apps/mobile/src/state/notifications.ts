import * as Notifications from 'expo-notifications';
import { AndroidImportance } from 'expo-notifications';
import { Platform } from 'react-native';

import { addDays } from '@/lib/dates';
import { LatLng, PrayerId, prayerName } from '@/lib/prayers';
import { keepSoonest, planDay, planDepartures, Reminder, reminderId } from '@/lib/reminders';
import { DEFAULT_SETTINGS, getDaySchedule, ScheduleSettings } from '@/lib/schedule';
import { PrayerLog } from '@/lib/streaks';

import type { AppSettings } from './PrayerContext';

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

function content(r: Reminder, settings: AppSettings): Notifications.NotificationContentInput {
  const name = prayerName(r.prayer, settings.names);
  const minutes = settings.reminders;
  const hhmm = `${String(r.at.getHours()).padStart(2, '0')}:${String(r.at.getMinutes()).padStart(2, '0')}`;
  switch (r.kind) {
    case 'avant':
      return { title: `${name} dans ${minutes.beforeMinutes} min`, body: 'Prépare-toi pour la prière.' };
    case 'heure':
      return r.chosen
        ? { title: `C'est ton heure pour ${name}`, body: `Tu avais prévu de prier à ${hhmm}. Pense à cocher ta prière.` }
        : { title: `C'est l'heure de ${name}`, body: 'Pense à cocher ta prière dans Aflaha.' };
    case 'depart': {
      const where = settings.mosque.name.trim() || 'la mosquée';
      return r.jumua
        ? { title: "Pars maintenant pour Al-Jumu'a", body: `${settings.mosque.travelMinutes} min jusqu'à ${where}. Pense à la sourate Al-Kahf.` }
        : { title: `Pars maintenant pour ${name}`, body: `${settings.mosque.travelMinutes} min jusqu'à ${where} : en partant maintenant, tu y seras pour la première takbir.` };
    }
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
  settings: AppSettings,
  schedule: ScheduleSettings = DEFAULT_SETTINGS,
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
    const s = getDaySchedule(coords.latitude, coords.longitude, noon, timeZone, schedule);
    if (seen.has(s.day)) continue;
    seen.add(s.day);
    planned.push(...planDay(s.day, s.intervals, log[s.day], settings.reminders, now, settings.plannedTimes));
    planned.push(
      ...planDepartures(s.day, s.intervals, log[s.day], settings.mosque, settings.gender, now, settings.plannedTimes),
    );
  }
  for (const r of keepSoonest(planned)) {
    await Notifications.scheduleNotificationAsync({
      identifier: r.id,
      content: content(r, settings),
      trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date: r.at, channelId: 'prieres' },
    });
  }
}

/** La prière vient d'être cochée : son rappel d'heure, son départ et son dernier appel n'ont plus lieu d'être. */
export async function cancelRemindersFor(day: string, prayer: PrayerId): Promise<void> {
  await Notifications.cancelScheduledNotificationAsync(reminderId(day, prayer, 'heure'));
  await Notifications.cancelScheduledNotificationAsync(reminderId(day, prayer, 'depart'));
  await Notifications.cancelScheduledNotificationAsync(reminderId(day, prayer, 'dernier_appel'));
}
