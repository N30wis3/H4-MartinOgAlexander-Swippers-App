// Uses the real Supabase client with a fake network, so a library change that
// breaks the recovery is noticed.
import { createClient } from '@supabase/supabase-js';

import { forgetFailedRefresh } from '../forgetFailedRefresh';

beforeEach(() => {
  jest.useFakeTimers();
  jest.spyOn(console, 'warn').mockImplementation(() => {});
  jest.spyOn(console, 'error').mockImplementation(() => {});
});
afterEach(() => {
  jest.useRealTimers();
  jest.restoreAllMocks();
});

test('after an offline start, the login can be renewed as soon as the connection is back', async () => {
  const user = { id: 'u1', aud: 'authenticated', email: 'a@x.test' };
  const expired = { access_token: 'old', refresh_token: 'r1', expires_at: 1, token_type: 'bearer', user };
  const saved = new Map([['key', JSON.stringify(expired)]]);
  let online = false;
  const client = createClient('http://supabase.test', 'anon', {
    auth: {
      storageKey: 'key',
      storage: {
        getItem: async (k: string) => saved.get(k) ?? null,
        setItem: async (k: string, v: string) => void saved.set(k, v),
        removeItem: async (k: string) => void saved.delete(k),
      },
      detectSessionInUrl: false,
    },
    global: {
      fetch: (async () => {
        if (!online) throw new TypeError('Network request failed');
        return new Response(
          JSON.stringify({ ...expired, access_token: 'new', expires_in: 3600, expires_at: undefined }),
          { status: 200, headers: { 'content-type': 'application/json' } },
        );
      }) as typeof fetch,
    },
  });

  const first = client.auth.getSession();
  await jest.advanceTimersByTimeAsync(40_000);
  expect((await first).error).not.toBeNull();

  online = true;
  forgetFailedRefresh(client.auth);
  const second = client.auth.getSession();
  await jest.advanceTimersByTimeAsync(1_000);

  expect((await second).data.session?.access_token).toBe('new');
  await client.auth.stopAutoRefresh();
});
