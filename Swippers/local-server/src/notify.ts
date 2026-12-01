// Turns a new message into notifications for the people who asked for them.
import rooms from '../../src/config/rooms.json';
import { parseContent } from '../../src/lib/messageContent';
import type { Device } from '../../src/models/device';
import type { MessageContent } from '../../src/models/message';
import type { ServerMessage } from './poller';
import type { Store } from './store';

const BODY_LIMIT = 120;

/** What a notification says. */
export type Notification = { title: string; body: string };

/** Delivers to one kind of device. */
export type PushSender = (
  device: Device,
  notification: Notification,
  roomId: string,
) => Promise<'sent' | 'invalid-device'>;

/** The room as title; the sender and the text (or "Photo") as body. */
export function buildNotification(
  roomName: string,
  senderName: string,
  content: MessageContent,
): Notification {
  const text = `${senderName}: ${content.kind === 'photo' ? 'Photo' : content.text}`;
  // Counted in characters, so an emoji is never cut in half.
  const characters = [...text];
  const body =
    characters.length > BODY_LIMIT
      ? `${characters.slice(0, BODY_LIMIT - 1).join('')}…`
      : text;
  return { title: roomName, body };
}

type NotifierDeps = {
  store: Store;
  findName(userId: string): Promise<string | null>;
  senders: Partial<Record<Device['platform'], PushSender>>;
};

/** Creates the function that notifies everyone about one message. */
export function createNotifier({ store, findName, senders }: NotifierDeps) {
  return async function notify(message: ServerMessage): Promise<void> {
    const room = rooms.find((candidate) => candidate.id === message.roomId);
    const recipients = store.devicesFor(message.roomId, message.senderId);
    if (!room || recipients.length === 0) return;

    const name = (await findName(message.senderId)) ?? 'Someone';
    const content = parseContent(message.text, message.senderId);
    const notification = buildNotification(room.name, name, content);

    for (const { userId, device } of recipients) {
      const send = senders[device.platform];
      if (!send) continue;
      try {
        if ((await send(device, notification, room.id)) === 'invalid-device') {
          store.removeDevice(userId, device);
        }
      } catch (error) {
        console.error(`Could not send to a ${device.platform} device:`, (error as Error).message ?? error);
      }
    }
  };
}
