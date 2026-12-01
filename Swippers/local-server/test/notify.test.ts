import assert from 'node:assert/strict';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';

import { buildNotification, createNotifier, type PushSender } from '../src/notify';
import { ROOM_IDS } from '../src/rooms';
import { createStore } from '../src/store';

test('the notification shows the room, the sender and the text', () => {
  assert.deepEqual(buildNotification('General', 'Maria', { kind: 'text', text: 'Hi all' }), {
    title: 'General',
    body: 'Maria: Hi all',
  });
});

test('photos are described and long texts are cut to 120 characters', () => {
  assert.equal(buildNotification('General', 'Maria', { kind: 'photo', path: 'p' }).body, 'Maria: Photo');
  const long = buildNotification('General', 'Maria', { kind: 'text', text: '😀'.repeat(200) }).body;
  assert.equal([...long].length, 120);
  assert.ok(long.endsWith('…'));
  assert.ok(!long.includes('�') && long.isWellFormed());
});

const message = { id: 'm', roomId: ROOM_IDS[0], senderId: 'sender', sentAt: 's', text: 'Hi' };
const phone = (token: string) => ({ platform: 'android', token }) as const;

function setup(android: PushSender) {
  const store = createStore(join(mkdtempSync(join(tmpdir(), 'notify-')), 'subscriptions.json'));
  for (const user of ['a', 'b', 'sender']) {
    store.setDevice(user, phone(user));
    store.setChoice(user, ROOM_IDS[0], true);
  }
  const notify = createNotifier({
    store,
    findName: async () => 'Maria',
    senders: { android },
  });
  return { store, notify };
}

test('everyone who opted in except the sender is notified', async () => {
  const sent: unknown[] = [];
  const { notify } = setup(async (device, notification, roomId) => {
    sent.push([device, notification, roomId]);
    return 'sent';
  });

  await notify(message);

  const notification = { title: 'General', body: 'Maria: Hi' };
  assert.deepEqual(sent, [
    [phone('a'), notification, ROOM_IDS[0]],
    [phone('b'), notification, ROOM_IDS[0]],
  ]);
});

test('one failing device does not stop the others', async () => {
  const reached: string[] = [];
  const { notify } = setup(async (device) => {
    if (device.platform === 'android') reached.push(device.token);
    if (reached.length === 1) throw new Error('push failed');
    return 'sent';
  });
  await notify(message);
  assert.deepEqual(reached, ['a', 'b']);
});

test('a device that no longer exists is forgotten', async () => {
  const { notify, store } = setup(async (device) =>
    device.platform === 'android' && device.token === 'a' ? 'invalid-device' : 'sent',
  );
  await notify(message);
  assert.deepEqual(
    store.devicesFor(ROOM_IDS[0], 'sender').map((r) => r.userId),
    ['b'],
  );
});

test('a platform without a sender is skipped', async () => {
  const { store } = setup(async () => 'sent');
  const notify = createNotifier({ store, findName: async () => null, senders: {} });
  await assert.doesNotReject(notify(message));
});
