// Android push through Firebase Cloud Messaging.
import type { PushSender } from '../notify';

const GONE = ['messaging/registration-token-not-registered', 'messaging/invalid-registration-token'];

/** The message handed to Firebase. */
export type FcmMessage = {
  token: string;
  android: { priority: 'high' };
  data: Record<string, string>;
};

/**
 * A data-only message: expo-notifications shows it from `title`, `message` and
 * `channelId`, and gives the app the parsed `body` when it is tapped.
 */
export function createAndroidSender(send: (message: FcmMessage) => Promise<unknown>): PushSender {
  return async (device, notification, roomId) => {
    if (device.platform !== 'android') throw new Error('Not an Android device.');
    try {
      await send({
        token: device.token,
        android: { priority: 'high' },
        data: {
          title: notification.title,
          message: notification.body,
          channelId: 'messages',
          body: JSON.stringify({ roomId }),
        },
      });
      return 'sent';
    } catch (error) {
      if (GONE.includes((error as { code?: string }).code ?? '')) return 'invalid-device';
      throw error;
    }
  };
}
