import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';

import { ROOM_IDS } from '../../config/rooms';
import {
  configureForegroundNotifications,
  notificationService,
  setOpenRoom,
} from '../notificationService';

const mockDevice = { isDevice: false };
jest.mock('expo-device', () => ({
  get isDevice() {
    return mockDevice.isDevice;
  },
}));
jest.mock('expo-notifications', () => ({
  AndroidImportance: { HIGH: 4 },
  setNotificationChannelAsync: jest.fn(),
  getPermissionsAsync: jest.fn(),
  requestPermissionsAsync: jest.fn(),
  getDevicePushTokenAsync: jest.fn(),
  setNotificationHandler: jest.fn(),
}));
const notifications = jest.mocked(Notifications);
const os = Platform.OS;

beforeEach(() => {
  jest.clearAllMocks();
  mockDevice.isDevice = false;
  notifications.requestPermissionsAsync.mockResolvedValue({ granted: true } as never);
  notifications.getPermissionsAsync.mockResolvedValue({ granted: true } as never);
  notifications.getDevicePushTokenAsync.mockResolvedValue({ type: 'android', data: 'fcm' } as never);
});
afterEach(() => {
  Platform.OS = os;
});

test('Android creates the channel before asking, and returns the token', async () => {
  Platform.OS = 'android';

  await expect(notificationService.registerDevice()).resolves.toEqual({ platform: 'android', token: 'fcm' });

  expect(notifications.setNotificationChannelAsync).toHaveBeenCalledWith('messages', {
    name: 'Messages',
    importance: 4,
  });
  expect(notifications.setNotificationChannelAsync.mock.invocationCallOrder[0]).toBeLessThan(
    notifications.requestPermissionsAsync.mock.invocationCallOrder[0],
  );
});

test('Android without Firebase set up explains what is missing', async () => {
  Platform.OS = 'android';
  notifications.getDevicePushTokenAsync.mockRejectedValue(new Error('no firebase'));
  await expect(notificationService.registerDevice()).rejects.toMatchObject({
    message: expect.stringContaining('google-services.json'),
  });
});

test('the iPhone Simulator needs only permission', async () => {
  Platform.OS = 'ios';
  await expect(notificationService.registerDevice()).resolves.toEqual({ platform: 'ios-simulator' });
  expect(notifications.getDevicePushTokenAsync).not.toHaveBeenCalled();
});

test('a real iPhone is not supported', async () => {
  Platform.OS = 'ios';
  mockDevice.isDevice = true;
  expect(notificationService.isSupported()).toBe(false);
  await expect(notificationService.registerDevice()).resolves.toBe('unsupported');
  expect(notifications.requestPermissionsAsync).not.toHaveBeenCalled();
});

test('refused permission is reported', async () => {
  Platform.OS = 'ios';
  notifications.requestPermissionsAsync.mockResolvedValue({ granted: false } as never);
  await expect(notificationService.registerDevice()).resolves.toBe('denied');
});

test('the current device is read without asking the user', async () => {
  Platform.OS = 'android';
  notifications.getPermissionsAsync.mockResolvedValue({ granted: false } as never);
  await expect(notificationService.currentDevice()).resolves.toBeNull();
  expect(notifications.requestPermissionsAsync).not.toHaveBeenCalled();
});

test('in the app, notifications show except for the room that is open', async () => {
  configureForegroundNotifications();
  const handler = notifications.setNotificationHandler.mock.calls[0][0]!;
  const show = async (roomId: string) =>
    (await handler.handleNotification({ request: { content: { data: { roomId } } } } as never))
      .shouldShowBanner;

  setOpenRoom(ROOM_IDS[0]);
  await expect(show(ROOM_IDS[0])).resolves.toBe(false);
  await expect(show(ROOM_IDS[1])).resolves.toBe(true);
  setOpenRoom(null);
  await expect(show(ROOM_IDS[0])).resolves.toBe(true);
});
