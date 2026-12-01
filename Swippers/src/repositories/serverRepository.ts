import { Platform } from 'react-native';

import { localServerUrl } from '../config/env';
import { AppError } from '../lib/errors';
import { supabase } from '../lib/supabase';
import type { Device } from '../models/device';

const UNREACHABLE = 'Start the local server on your Mac, then try again.';

type ServerDeps = {
  baseUrl: string;
  getToken(): Promise<string | undefined>;
  fetchImpl: typeof fetch;
  timeoutMs?: number;
};

/** The local server: room membership and notification choices. */
export function createServerRepository({ baseUrl, getToken, fetchImpl, timeoutMs = 5000 }: ServerDeps) {
  async function call(method: string, path: string, body?: object): Promise<void> {
    const token = await getToken();
    if (!token) throw new AppError('auth', 'Sign in again.');

    const abort = new AbortController();
    const timer = setTimeout(() => abort.abort(), timeoutMs);
    let response: Response;
    try {
      response = await fetchImpl(`${baseUrl}${path}`, {
        method,
        headers: { authorization: `Bearer ${token}`, 'content-type': 'application/json' },
        body: body && JSON.stringify(body),
        signal: abort.signal,
      });
    } catch {
      throw new AppError('server-unreachable', UNREACHABLE);
    } finally {
      clearTimeout(timer);
    }

    if (response.ok) return;
    const reply = (await response.json().catch(() => ({}))) as { error?: string };
    const code = response.status === 401 || response.status === 403 ? 'auth' : 'database';
    throw new AppError(code, reply.error ?? 'The local server could not do that.');
  }

  return {
    /** Asks to be made a member of the chat rooms. */
    join: () => call('POST', '/join'),
    /** Sends this device's notifications to the signed-in user. */
    setDevice: (device: Device) => call('PUT', '/device', { device }),
    /** Stops the user's notifications to this device. */
    removeDevice: (device: Device) => call('DELETE', '/device', { device }),
    /** Saves whether the user wants notifications from a room. Yes needs a device. */
    setChoice: (roomId: string, enabled: boolean, device?: Device) =>
      call('PUT', `/rooms/${roomId}/notifications`, { enabled, device }),
  };
}

/** The server repository of the app. */
export const serverRepository = createServerRepository({
  baseUrl: localServerUrl(Platform.OS),
  getToken: async () => (await supabase.auth.getSession()).data.session?.access_token,
  fetchImpl: (input, init) => fetch(input, init),
});
