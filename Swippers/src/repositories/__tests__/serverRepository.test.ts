import { createServerRepository } from '../serverRepository';

function setup(fetchImpl = jest.fn(async () => ({ ok: true, status: 204, json: async () => ({}) }))) {
  const repo = createServerRepository({
    baseUrl: 'http://mac.test:4000',
    getToken: async () => 'token-1',
    fetchImpl: fetchImpl as unknown as typeof fetch,
    timeoutMs: 20,
  });
  return { repo, fetchImpl };
}
const request = (fetchImpl: jest.Mock) => {
  const [url, init] = fetchImpl.mock.calls[0];
  return { url, method: init.method, headers: init.headers, body: init.body && JSON.parse(init.body) };
};

test('join sends the login token', async () => {
  const { repo, fetchImpl } = setup();
  await repo.join();
  expect(request(fetchImpl)).toMatchObject({
    url: 'http://mac.test:4000/join',
    method: 'POST',
    headers: { authorization: 'Bearer token-1' },
  });
});

test('devices and choices are sent to their paths', async () => {
  const device = { platform: 'ios-simulator' } as const;
  for (const [run, expected] of [
    [(r) => r.setDevice(device), { method: 'PUT', url: 'http://mac.test:4000/device', body: { device } }],
    [(r) => r.removeDevice(device), { method: 'DELETE', url: 'http://mac.test:4000/device', body: { device } }],
    [
      (r) => r.setChoice('room', true, device),
      { method: 'PUT', url: 'http://mac.test:4000/rooms/room/notifications', body: { enabled: true, device } },
    ],
  ] as [(r: ReturnType<typeof createServerRepository>) => Promise<void>, object][]) {
    const { repo, fetchImpl } = setup();
    await run(repo);
    expect(request(fetchImpl)).toMatchObject(expected);
  }
});

const unreachable = {
  code: 'server-unreachable',
  message: 'Start the local server on your Mac, then try again.',
};

test('no connection means the server is unreachable', async () => {
  const { repo } = setup(jest.fn(async () => Promise.reject(new TypeError('Network request failed'))));
  await expect(repo.join()).rejects.toMatchObject(unreachable);
});

test('a server that does not answer is given up on', async () => {
  const hanging = jest.fn(
    (_url: string, init: RequestInit) =>
      new Promise<never>((_resolve, reject) => {
        init.signal!.addEventListener('abort', () => reject(new Error('aborted')));
      }),
  );
  const { repo } = setup(hanging as never);
  await expect(repo.join()).rejects.toMatchObject(unreachable);
});

test('a refusal shows the reason the server gave', async () => {
  const { repo } = setup(
    jest.fn(async () => ({ ok: false, status: 403, json: async () => ({ error: 'This account is banned.' }) })),
  );
  await expect(repo.join()).rejects.toMatchObject({ code: 'auth', message: 'This account is banned.' });
});
