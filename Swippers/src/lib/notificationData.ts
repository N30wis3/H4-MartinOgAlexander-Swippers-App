// Finds which room a notification is about. The data is treated as untrusted:
// only the ids of the app's own rooms are accepted.
import { findRoom } from '../config/rooms';

type Data = { roomId?: unknown } | undefined;

type Notification = {
  request?: {
    content?: { data?: Data };
    // Android keeps the raw Firebase data here.
    trigger?: { remoteMessage?: { data?: { body?: string } } } | null;
  };
};

function parse(json: string | undefined): Data {
  try {
    return json ? JSON.parse(json) : undefined;
  } catch {
    return undefined;
  }
}

/** The room of one notification, or null. */
export function roomIdOf(notification: unknown): string | null {
  const request = (notification as Notification | null | undefined)?.request;
  const roomId =
    request?.content?.data?.roomId ?? parse(request?.trigger?.remoteMessage?.data?.body)?.roomId;
  return typeof roomId === 'string' && findRoom(roomId) ? roomId : null;
}

/** The room of a tapped notification, or null. */
export function roomIdFromNotification(response: unknown): string | null {
  return roomIdOf((response as { notification?: unknown } | null | undefined)?.notification);
}
