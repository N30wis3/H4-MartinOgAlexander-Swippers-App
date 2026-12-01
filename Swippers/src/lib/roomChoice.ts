// Saving notification choices and keeping this phone tied to the right user.
import type { Device } from '../models/device';

type ChoiceDeps = {
  registerDevice(): Promise<Device | 'denied' | 'unsupported'>;
  saveOnServer(roomId: string, enabled: boolean, device?: Device): Promise<void>;
  saveDevice(device: Device): Promise<void>;
  saveChoice(userId: string, roomId: string, enabled: boolean): Promise<void>;
};

/**
 * Saves a choice on the server first and then on the phone, so a failure means
 * the user is asked again. Only "yes" needs the phone's permission.
 */
export async function applyChoice(
  userId: string,
  roomId: string,
  enabled: boolean,
  deps: ChoiceDeps,
): Promise<'saved' | 'denied' | 'unsupported'> {
  let device: Device | undefined;
  if (enabled) {
    const registration = await deps.registerDevice();
    if (registration === 'denied' || registration === 'unsupported') return registration;
    device = registration;
  }
  await deps.saveOnServer(roomId, enabled, device);
  if (device) await deps.saveDevice(device);
  await deps.saveChoice(userId, roomId, enabled);
  return 'saved';
}

type SyncDeps = {
  lastDevice(): Promise<Device | null>;
  currentDevice(): Promise<Device | null>;
  saveDevice(device: Device): Promise<void>;
  setDevice(device: Device): Promise<void>;
};

/**
 * Runs after sign-in. A phone that was registered before is moved to the
 * signed-in user, so it stops receiving the previous user's notifications.
 * Failures are ignored; it runs again when the app is next opened.
 */
export async function syncDevice(deps: SyncDeps): Promise<void> {
  try {
    const stored = await deps.lastDevice();
    if (!stored) return;
    const current = await deps.currentDevice().catch(() => null);
    if (current) await deps.saveDevice(current);
    await deps.setDevice(current ?? stored);
  } catch {
    // See above.
  }
}

/** Runs before sign-out: stops notifications to this phone, if the server is on. */
export async function releaseDevice(deps: {
  lastDevice(): Promise<Device | null>;
  removeDevice(device: Device): Promise<void>;
}): Promise<void> {
  try {
    const stored = await deps.lastDevice();
    if (stored) await deps.removeDevice(stored);
  } catch {
    // Signing out must not fail because the server is off.
  }
}
