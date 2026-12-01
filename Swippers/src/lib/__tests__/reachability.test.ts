import { createReachabilityCheck } from '../reachability';

const check = (fetchImpl: jest.Mock) =>
  createReachabilityCheck({
    url: 'http://supabase.test',
    anonKey: 'key',
    fetchImpl: fetchImpl as unknown as typeof fetch,
    timeoutMs: 20,
  });

test.each([200, 401, 500])('any answer (%i) means the server can be reached', async (status) => {
  const fetchImpl = jest.fn(async () => ({ status }));
  await expect(check(fetchImpl)()).resolves.toBe(true);
  expect(fetchImpl).toHaveBeenCalledWith('http://supabase.test/auth/v1/health', {
    headers: { apikey: 'key' },
    signal: expect.anything(),
  });
});

test('a failed connection means it cannot', async () => {
  await expect(
    check(jest.fn(async () => Promise.reject(new TypeError('Network request failed'))))(),
  ).resolves.toBe(false);
});

test('no answer in time means it cannot', async () => {
  const hanging = jest.fn(
    (_url: string, init: RequestInit) =>
      new Promise((_resolve, reject) => {
        init.signal!.addEventListener('abort', () => reject(new Error('aborted')));
      }),
  );
  await expect(check(hanging)()).resolves.toBe(false);
});
