// Notification choices and devices, kept in a file because the database has no
// tables for them.
import { existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs';
import { dirname } from 'node:path';

import type { Device } from '../../src/models/device';

type Data = {
  devices: Record<string, Device[]>;
  choices: Record<string, Record<string, boolean>>;
};

const empty = (): Data => ({ devices: {}, choices: {} });

const key = (device: Device) => (device.platform === 'android' ? `android:${device.token}` : device.platform);

const isRecord = (value: unknown): boolean =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

function read(file: string): Data {
  if (!existsSync(file)) return empty();
  try {
    const data = JSON.parse(readFileSync(file, 'utf8'));
    if (isRecord(data) && isRecord(data.devices) && isRecord(data.choices)) return data;
  } catch {
    // Handled below.
  }
  console.warn(`Could not read ${file}. It was renamed to ${file}.bad.`);
  renameSync(file, `${file}.bad`);
  return empty();
}

/** Opens the store saved in `file`. */
export function createStore(file: string) {
  const data = read(file);

  function save() {
    mkdirSync(dirname(file), { recursive: true });
    // Write a copy first, so a crash cannot leave half a file.
    writeFileSync(`${file}.tmp`, JSON.stringify(data, null, 2));
    renameSync(`${file}.tmp`, file);
  }

  function without(userId: string, device: Device): Device[] {
    return (data.devices[userId] ?? []).filter((other) => key(other) !== key(device));
  }

  return {
    /** Registers a device. A phone only gets the notifications of its latest user. */
    setDevice(userId: string, device: Device): void {
      for (const other of Object.keys(data.devices)) data.devices[other] = without(other, device);
      data.devices[userId] = [...without(userId, device), device];
      save();
    },

    removeDevice(userId: string, device: Device): void {
      data.devices[userId] = without(userId, device);
      save();
    },

    setChoice(userId: string, roomId: string, enabled: boolean): void {
      data.choices[userId] = { ...data.choices[userId], [roomId]: enabled };
      save();
    },

    /** The devices to notify about a message in a room, leaving out its sender. */
    devicesFor(roomId: string, exceptUserId: string): { userId: string; device: Device }[] {
      return Object.entries(data.choices)
        .filter(([userId, rooms]) => userId !== exceptUserId && rooms[roomId] === true)
        .flatMap(([userId]) => (data.devices[userId] ?? []).map((device) => ({ userId, device })));
    },
  };
}

/** The saved choices and devices. */
export type Store = ReturnType<typeof createStore>;
