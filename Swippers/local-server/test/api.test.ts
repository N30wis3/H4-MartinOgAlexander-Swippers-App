import assert from 'node:assert/strict';
import { mkdtempSync } from 'node:fs';
import { createServer } from 'node:http';
import type { AddressInfo } from 'node:net';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { after, test } from 'node:test';

import { createApi } from '../src/api';
import type { Db } from '../src/db';
import { ROOM_IDS } from '../src/rooms';
import { createStore } from '../src/store';

const servers: ReturnType<typeof createServer>[] = [];
after(() => servers.forEach((server) => server.close()));

const users: Record<string, { isBanned: boolean }> = {
  u1: { isBanned: false },
  banned: { isBanned: true },
};

/** Starts the API on a free port. The token "token-u1" belongs to user "u1". */
async function start() {
  const members: { chatroom_id: string; user_id: string }[] = [];
  const db: Db = {
    verifyToken: async (token) => (token.startsWith('token-') ? token.slice(6) : null),
    findUser: async (id) => users[id] ?? null,
    addRooms: async () => {},
    addMembers: async (rows) => void members.push(...rows),
  };
  const store = createStore(join(mkdtempSync(join(tmpdir(), 'api-')), 'subscriptions.json'));
  const server = createServer(createApi({ db, store }));
  servers.push(server);
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
  const base = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;

  const call = (method: string, path: string, user?: string, body?: unknown) =>
    fetch(base + path, {
      method,
      headers: user ? { authorization: `Bearer token-${user}` } : {},
      body: typeof body === 'string' ? body : body === undefined ? undefined : JSON.stringify(body),
    });
  return { call, members, store };
}

const device = { platform: 'android', token: 't' };
const notifications = `/rooms/${ROOM_IDS[0]}/notifications`;

test('joining adds the token user to four rooms, whatever the body says', async () => {
  const { call, members } = await start();

  const response = await call('POST', '/join', 'u1', { userId: 'someone-else' });

  assert.equal(response.status, 200);
  assert.deepEqual(await response.json(), { joined: ROOM_IDS });
  assert.deepEqual(members, ROOM_IDS.map((chatroom_id) => ({ chatroom_id, user_id: 'u1' })));
});

for (const [name, user, status] of [
  ['no token', undefined, 401],
  ['a banned user', 'banned', 403],
  ['a user without a profile', 'ghost', 409],
] as const) {
  test(`${name} is refused with ${status}`, async () => {
    const { call, members } = await start();
    assert.equal((await call('POST', '/join', user)).status, status);
    assert.equal((await call('PUT', notifications, user, { enabled: true, device })).status, status);
    assert.equal(members.length, 0);
  });
}

test('a notification choice is saved with the device', async () => {
  const { call, store } = await start();

  const response = await call('PUT', notifications, 'u1', { enabled: true, device });

  assert.equal(response.status, 204);
  assert.deepEqual(store.devicesFor(ROOM_IDS[0], 'x'), [{ userId: 'u1', device }]);
});

test('turning notifications off needs no device', async () => {
  const { call, store } = await start();
  await call('PUT', notifications, 'u1', { enabled: true, device });

  assert.equal((await call('PUT', notifications, 'u1', { enabled: false })).status, 204);

  assert.equal(store.devicesFor(ROOM_IDS[0], 'x').length, 0);
});

test('a device can be registered and removed', async () => {
  const { call, store } = await start();
  store.setChoice('u1', ROOM_IDS[0], true);

  assert.equal((await call('PUT', '/device', 'u1', { device })).status, 204);
  assert.equal(store.devicesFor(ROOM_IDS[0], 'x').length, 1);
  assert.equal((await call('DELETE', '/device', 'u1', { device })).status, 204);
  assert.equal(store.devicesFor(ROOM_IDS[0], 'x').length, 0);
});

test('other rooms and paths are not found', async () => {
  const { call } = await start();
  const other = '/rooms/00000000-0000-4000-8000-000000000000/notifications';
  assert.equal((await call('PUT', other, 'u1', { enabled: true, device })).status, 404);
  assert.equal((await call('GET', '/nothing', 'u1')).status, 404);
});

for (const [name, body] of [
  ['is not JSON', '{nope'],
  ['lacks the device', { enabled: true }],
  ['has an unknown platform', { enabled: true, device: { platform: 'windows' } }],
  ['has an empty token', { enabled: true, device: { platform: 'android', token: '' } }],
  ['has a text for enabled', { enabled: 'yes', device }],
  ['is over 10 kB', { enabled: true, device, padding: 'x'.repeat(11_000) }],
] as const) {
  test(`a body that ${name} is rejected`, async () => {
    const { call, store } = await start();
    assert.equal((await call('PUT', notifications, 'u1', body)).status, 400);
    assert.equal(store.devicesFor(ROOM_IDS[0], 'x').length, 0);
  });
}
