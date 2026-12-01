import * as Notifications from 'expo-notifications';
import { router } from 'expo-router';
import { useEffect, useRef } from 'react';

import { roomIdFromNotification } from '../lib/notificationData';

/**
 * Opens the room of a tapped notification, also when the tap started the app.
 * `ready` is true once the user is signed in.
 */
export function useNotificationNavigation(ready: boolean): void {
  const response = Notifications.useLastNotificationResponse();
  const handled = useRef<string | null>(null);

  useEffect(() => {
    if (!ready || !response) return;
    const { identifier } = response.notification.request;
    if (handled.current === identifier) return;
    handled.current = identifier;

    const roomId = roomIdFromNotification(response);
    if (roomId) router.navigate(`/rooms/${roomId}`);
    Notifications.clearLastNotificationResponse();
  }, [ready, response]);
}
