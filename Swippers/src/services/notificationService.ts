// The phone's side of push notifications.
import * as Device from 'expo-device';
import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';

import { AppError } from '../lib/errors';
import { roomIdOf } from '../lib/notificationData';
import type { Device as PushDevice } from '../models/device';

const CHANNEL = 'messages';

// A real iPhone would need a paid Apple account, so only the Simulator works.
const isSupported = () =>
  Platform.OS === 'android' || (Platform.OS === 'ios' && !Device.isDevice);

async function readDevice(): Promise<PushDevice> {
  if (Platform.OS === 'ios') return { platform: 'ios-simulator' };
  try {
    const token = await Notifications.getDevicePushTokenAsync();
    return { platform: 'android', token: String(token.data) };
  } catch {
    throw new AppError(
      'database',
      'Push is not set up in this build. Add google-services.json and rebuild the app.',
    );
  }
}

export const notificationService = {
  isSupported,

  /** Asks for permission and returns where notifications should be sent. */
  async registerDevice(): Promise<PushDevice | 'denied' | 'unsupported'> {
    if (!isSupported()) return 'unsupported';
    // Android only shows the permission question once a channel exists.
    if (Platform.OS === 'android') {
      await Notifications.setNotificationChannelAsync(CHANNEL, {
        name: 'Messages',
        importance: Notifications.AndroidImportance.HIGH,
      });
    }
    const permission = await Notifications.requestPermissionsAsync();
    return permission.granted ? readDevice() : 'denied';
  },

  /** This phone's address if it already has permission. Never asks the user. */
  async currentDevice(): Promise<PushDevice | null> {
    if (!isSupported()) return null;
    const permission = await Notifications.getPermissionsAsync();
    return permission.granted ? readDevice() : null;
  },
};

let openRoom: string | null = null;

/** Tells which room is on screen, so it does not notify about itself. */
export function setOpenRoom(roomId: string | null): void {
  openRoom = roomId;
}

/** Shows notifications while the app is open, except for the open room. */
export function configureForegroundNotifications(): void {
  Notifications.setNotificationHandler({
    handleNotification: async (notification) => {
      const show = openRoom === null || roomIdOf(notification) !== openRoom;
      return {
        shouldShowBanner: show,
        shouldShowList: show,
        shouldPlaySound: show,
        shouldSetBadge: false,
      };
    },
  });
}
