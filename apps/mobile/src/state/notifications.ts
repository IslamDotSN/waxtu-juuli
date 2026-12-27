import * as Notifications from 'expo-notifications';
import { AndroidImportance } from 'expo-notifications';
import { Platform } from 'react-native';

import i18n from '@/i18n';
import { formatTime } from '@/lib/dates';
import { eveningSummary, eveningText, eveningTitle } from '@/lib/evening';
import { LatLng, PrayerId, prayerName } from '@/lib/prayers';
import { keepSoonest, planDay, planDepartures, planEvening, Reminder, reminderId, reminderStillNeeded } from '@/lib/reminders';
import { calendarDay, DEFAULT_SETTINGS, getDaySchedule, ScheduleSettings } from '@/lib/schedule';
import { PrayerLog } from '@/lib/streaks';
import { timeZoneFor, zonedLocalToUtc } from '@/lib/timezone';

import type { AppSettings } from './PrayerContext';

/** On prépare 5 jours de rappels ; la limite iOS (64 en attente) coupe au besoin les plus lointains. */
const DAYS_AHEAD = 5;

/** Journal courant, pour taire un rappel de plage si la prière vient d'être cochée. */
let currentLog: PrayerLog = {};

export function setNotificationLog(log: PrayerLog): void {
  currentLog = log;
}

const SHOW = {
  shouldShowBanner: true,
  shouldShowList: true,
  shouldPlaySound: true,
  shouldSetBadge: false,
};

const HIDE = {
  shouldShowBanner: false,
  shouldShowList: false,
  shouldPlaySound: false,
  shouldSetBadge: false,
};

Notifications.setNotificationHandler({
  handleNotification: async (notification) =>
    reminderStillNeeded(notification.request.identifier, currentLog) ? SHOW : HIDE,
});

export async function ensureNotificationPermission(): Promise<boolean> {
  if (Platform.OS === 'android') {
    await Notifications.setNotificationChannelAsync('prieres', {
      name: i18n.t('notifications.channel'),
      importance: AndroidImportance.HIGH,
    });
  }
  const current = await Notifications.getPermissionsAsync();
  if (current.granted) return true;
  const asked = await Notifications.requestPermissionsAsync();
  return asked.granted;
}

function content(
  r: Reminder,
  settings: AppSettings,
  log: PrayerLog,
  timeZone: string,
): Notifications.NotificationContentInput {
  const name = prayerName(r.prayer, settings.names);
  const minutes = settings.reminders;
  const hhmm = formatTime(r.at, timeZone);
  switch (r.kind) {
    case 'avant':
      return {
        title: i18n.t('notifications.beforeTitle', { name, count: minutes.beforeMinutes }),
        body: i18n.t('notifications.beforeBody'),
      };
    case 'entree':
      return { title: i18n.t('notifications.entryTitle', { name }), body: i18n.t('notifications.entryBody') };
    case 'avant_heure':
      return {
        title: i18n.t('notifications.beforeTitle', { name, count: minutes.beforePlannedMinutes }),
        body: i18n.t('notifications.beforePlannedBody'),
      };
    case 'heure':
      return r.chosen
        ? {
            title: i18n.t('notifications.chosenTitle', { name }),
            body: i18n.t('notifications.chosenBody', { time: hhmm }),
          }
        : { title: i18n.t('notifications.timeTitle', { name }), body: i18n.t('notifications.timeBody') };
    case 'durant':
      return { title: i18n.t('notifications.duringTitle', { name }), body: i18n.t('notifications.notMarked') };
    case 'depart': {
      const where = settings.mosque.name.trim() || i18n.t('notifications.mosqueFallback');
      return r.jumua
        ? {
            title: i18n.t('notifications.leaveJumua'),
            body: i18n.t('notifications.leaveJumuaBody', { count: settings.mosque.travelMinutes, place: where }),
          }
        : {
            title: i18n.t('notifications.leaveTitle', { name }),
            body: i18n.t('notifications.leaveBody', { count: settings.mosque.travelMinutes, place: where }),
          };
    }
    case 'resume': {
      const summary = eveningSummary(log[r.day]);
      // Les jours suivants sont programmés d'avance, encore vides : on ne parle pas de prières manquantes.
      if (summary.unanswered.length === 5) return { title: 'Ta journée en un regard', body: 'Tes prières du jour, et ce qui t’attend demain.' };
      return { title: eveningTitle(summary), body: eveningText(summary, settings.names) };
    }
    case 'dernier_appel':
      return {
        title: i18n.t('notifications.lastTitle', { name, count: minutes.lastCallMinutes }),
        body: i18n.t('notifications.notMarked'),
      };
  }
}

/**
 * Reprogramme tous les rappels. À appeler à l'ouverture de l'app, quand la position, les réglages,
 * le journal ou le fuseau changent : les notifications locales gardent l'heure absolue calculée
 * au moment où elles ont été programmées.
 */
let scheduleChain: Promise<void> = Promise.resolve();
let scheduleGeneration = 0;

export function schedulePrayerNotifications(
  coords: LatLng,
  log: PrayerLog,
  settings: AppSettings,
  schedule: ScheduleSettings = DEFAULT_SETTINGS,
): Promise<void> {
  setNotificationLog(log);
  const generation = ++scheduleGeneration;
  const run = () => scheduleNow(coords, log, settings, schedule, generation);
  scheduleChain = scheduleChain.then(run, run);
  return scheduleChain;
}

async function scheduleNow(
  coords: LatLng,
  log: PrayerLog,
  settings: AppSettings,
  schedule: ScheduleSettings,
  generation: number,
): Promise<void> {
  if (generation !== scheduleGeneration) return;
  const granted = await ensureNotificationPermission();
  if (!granted || generation !== scheduleGeneration) return;
  await Notifications.cancelAllScheduledNotificationsAsync();
  if (generation !== scheduleGeneration) return;
  const now = new Date();
  const timeZone = timeZoneFor(coords);
  const planned: Reminder[] = [];
  const seen = new Set<string>();
  const start = calendarDay(now, timeZone);
  for (let i = 0; i <= DAYS_AHEAD; i++) {
    // Midi du lieu : on tombe toujours après le Fadjr, donc sur la bonne journée de prière.
    const noon = zonedLocalToUtc(start.y, start.m, start.d + i, 12, 0, 0, timeZone);
    const s = getDaySchedule(coords.latitude, coords.longitude, noon, timeZone, schedule);
    if (seen.has(s.day)) continue;
    seen.add(s.day);
    planned.push(...planDay(s.day, s.intervals, log[s.day], settings.reminders, now, settings.plannedTimes, timeZone));
    planned.push(
      ...planDepartures(
        s.day,
        s.intervals,
        log[s.day],
        settings.mosque,
        settings.gender,
        now,
        settings.plannedTimes,
        timeZone,
      ),
    );
    planned.push(...planEvening(s.day, s.intervals, log[s.day], settings.reminders, settings.eveningSeen, now));
  }
  for (const r of keepSoonest(planned)) {
    if (generation !== scheduleGeneration) return;
    await Notifications.scheduleNotificationAsync({
      identifier: r.id,
      content: content(r, settings, log, timeZone),
      trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date: r.at, channelId: 'prieres' },
    });
  }
}

const WINDOW_KINDS = ['entree', 'avant_heure', 'heure', 'durant', 'depart', 'dernier_appel'] as const;

/** La prière vient d'être cochée : les rappels encore utiles seulement si elle n'est pas faite n'ont plus lieu d'être. */
export async function cancelRemindersFor(day: string, prayer: PrayerId): Promise<void> {
  await Promise.all(
    WINDOW_KINDS.map(async (kind) => {
      const id = reminderId(day, prayer, kind);
      await Notifications.cancelScheduledNotificationAsync(id);
      await Notifications.dismissNotificationAsync(id).catch(() => undefined);
    }),
  );
}
