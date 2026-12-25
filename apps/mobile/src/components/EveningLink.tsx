import * as Notifications from 'expo-notifications';
import { useRouter } from 'expo-router';
import { useEffect } from 'react';
import { Platform } from 'react-native';

import { track } from '@/lib/analytics';
import { eveningDayOf } from '@/lib/reminders';

/** Un appui sur la notification du soir ouvre le résumé, même si l'app était fermée. */
function NativeEveningLink() {
  const router = useRouter();
  const response = Notifications.useLastNotificationResponse();
  const id = response?.notification.request.identifier;

  useEffect(() => {
    const day = id ? eveningDayOf(id) : null;
    if (!day) return;
    Notifications.clearLastNotificationResponse();
    track('Evening Notification Opened');
    router.push({ pathname: '/soir', params: { day } });
  }, [id, router]);

  return null;
}

/** Le web n'a pas ces notifications. */
export default function EveningLink() {
  return Platform.OS === 'web' ? null : <NativeEveningLink />;
}
