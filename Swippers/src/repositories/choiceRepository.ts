// Notification choices remembered on the phone between runs.
import AsyncStorage from '@react-native-async-storage/async-storage';

import type { Device } from '../models/device';

const choiceKey = (userId: string, roomId: string) => `notify:${userId}:${roomId}`;
const DEVICE_KEY = 'notify:device';

/** What the user answered per room, and which device was registered. */
export const choiceRepository = {
  async get(userId: string, roomId: string): Promise<boolean | undefined> {
    const value = await AsyncStorage.getItem(choiceKey(userId, roomId));
    return value === null ? undefined : value === 'yes';
  },

  set(userId: string, roomId: string, enabled: boolean): Promise<void> {
    return AsyncStorage.setItem(choiceKey(userId, roomId), enabled ? 'yes' : 'no');
  },

  async lastDevice(): Promise<Device | null> {
    const value = await AsyncStorage.getItem(DEVICE_KEY);
    return value ? (JSON.parse(value) as Device) : null;
  },

  saveDevice(device: Device): Promise<void> {
    return AsyncStorage.setItem(DEVICE_KEY, JSON.stringify(device));
  },
};
