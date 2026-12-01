import assert from 'node:assert/strict';
import { test } from 'node:test';

import { createPoller, type ServerMessage } from '../src/poller';

/** Message n, sent n seconds after 09:00. */
const m = (n: number): ServerMessage => ({
  id: `id${n}`,
  roomId: 'room',
  senderId: 'u1',
  sentAt: new Date(Date.UTC(2026, 11, 1, 9, 0, n)).toISOString(),
  text: `${n}`,
});

function setup(stored: ServerMessage[], onMessage?: (message: ServerMessage) => Promise<void>) {
  const heard: string[] = [];
  const source = {
    fetchNewestTime: async () => stored.at(-1)?.sentAt ?? null,
    fetchSince: async (since: string) => stored.filter((x) => x.sentAt >= since),
  };
  const poller = createPoller({
    ...source,
    onMessage: async (message) => {
      heard.push(message.id);
      await onMessage?.(message);
    },
  });
  return { poller, heard, source };
}

test('messages from before the start are not sent again', async () => {
  const { poller, heard } = setup([m(1), m(5)]);
  await poller.tick();
  await poller.tick();
  assert.deepEqual(heard, []);
});

test('a new message is announced once', async () => {
  const stored = [m(1)];
  const { poller, heard } = setup(stored);
  await poller.tick();
  stored.push(m(2));

  await poller.tick();
  await poller.tick();

  assert.deepEqual(heard, ['id2']);
});

test('the first message of empty rooms is announced', async () => {
  const stored: ServerMessage[] = [];
  const { poller, heard } = setup(stored);
  await poller.tick();
  stored.push(m(1));
  await poller.tick();
  assert.deepEqual(heard, ['id1']);
});

test('a message that appears late, behind a newer one, is still announced', async () => {
  const stored = [m(1)];
  const { poller, heard } = setup(stored);
  await poller.tick();
  stored.push(m(20));
  await poller.tick();
  stored.splice(1, 0, m(15));
  await poller.tick();
  assert.deepEqual(heard, ['id20', 'id15']);
});

test('a failing notification does not stop the others', async () => {
  const stored = [m(1)];
  const { poller, heard } = setup(stored, async (message) => {
    if (message.id === 'id2') throw new Error('push failed');
  });
  await poller.tick();
  stored.push(m(2), m(3));

  await poller.tick();
  await poller.tick();

  assert.deepEqual(heard, ['id2', 'id3']);
});

test('ticks never run at the same time', async () => {
  const stored = [m(1)];
  const { poller, heard } = setup(stored);
  await poller.tick();
  stored.push(m(2));
  await Promise.all([poller.tick(), poller.tick()]);
  assert.deepEqual(heard, ['id2']);
});

test('after a failed first check, old messages are still not sent', async () => {
  const { heard, source } = setup([m(1)]);
  const working = source.fetchNewestTime;
  let calls = 0;
  const flaky = createPoller({
    fetchNewestTime: async () => {
      if (++calls === 1) throw new Error('offline');
      return working();
    },
    fetchSince: source.fetchSince,
    onMessage: async (message) => void heard.push(message.id),
  });

  await assert.rejects(flaky.tick());
  await flaky.tick();
  await flaky.tick();

  assert.deepEqual(heard, []);
});
