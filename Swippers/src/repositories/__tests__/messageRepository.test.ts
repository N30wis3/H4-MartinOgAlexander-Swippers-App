import { createMessageRepository } from '../messageRepository';
import { fakeClient, step } from './fakeClient';

const row = (n: number, text = `m${n}`) => ({
  id: `id${n}`,
  chatroom_id: 'room',
  sender_id: 'u1',
  message: text,
  sent_at: `2026-12-01T09:00:00.${String(n).padStart(6, '0')}+00:00`,
});

test('the latest page asks for 25 messages, newest first', async () => {
  const { client, calls } = fakeClient(() => ({ data: [row(1, '[photo]:u1/chat/a.jpg')] }));

  const messages = await createMessageRepository(client).fetchLatest('room');

  expect(step(calls[0], 'eq')).toEqual(['chatroom_id', 'room']);
  expect(step(calls[0], 'limit')).toEqual([25]);
  expect(calls[0].steps.filter(([n]) => n === 'order')).toEqual([
    ['order', 'sent_at', { ascending: false }],
    ['order', 'id', { ascending: false }],
  ]);
  expect(messages[0]).toEqual({
    id: 'id1',
    roomId: 'room',
    senderId: 'u1',
    sentAt: row(1).sent_at,
    content: { kind: 'photo', path: 'u1/chat/a.jpg' },
  });
});

test('an older page continues before the oldest message, ties broken by id', async () => {
  const { client, calls } = fakeClient(() => ({ data: [] }));
  const repo = createMessageRepository(client);

  await repo.fetchOlder('room', {
    id: 'abc',
    roomId: 'room',
    senderId: 'u1',
    sentAt: '2026-12-01T09:00:00.5+00:00',
    content: { kind: 'text', text: 'x' },
  });

  const t = '2026-12-01T09:00:00.5+00:00';
  expect(step(calls[0], 'or')).toEqual([`sent_at.lt."${t}",and(sent_at.eq."${t}",id.lt."abc")`]);
  expect(step(calls[0], 'limit')).toEqual([25]);
});

test('fetching new messages reads batches of 100 until none are left', async () => {
  const all = Array.from({ length: 130 }, (_, i) => row(i));
  const { client, calls } = fakeClient((call) => {
    const [from, to] = step(call, 'range') as [number, number];
    return { data: all.slice(from, to + 1) };
  });

  const messages = await createMessageRepository(client).fetchSince('room', 'since');

  expect(messages).toHaveLength(130);
  expect(calls).toHaveLength(2);
  expect(step(calls[0], 'gte')).toEqual(['sent_at', 'since']);
});

test('sending stores the text and leaves the time to the database', async () => {
  const { client, calls } = fakeClient(() => ({ data: row(1, 'hi') }));

  await createMessageRepository(client).send('room', 'u1', { kind: 'text', text: 'hi' });

  expect(step(calls[0], 'insert')).toEqual([{ chatroom_id: 'room', sender_id: 'u1', message: 'hi' }]);
});

test('newest per room gives each room its last message or nothing', async () => {
  const { client } = fakeClient((call) => ({
    data: step(call, 'eq')?.[1] === 'a' ? [row(1)] : [],
  }));

  const newest = await createMessageRepository(client).fetchNewestPerRoom(['a', 'b']);

  expect(newest.a?.id).toBe('id1');
  expect(newest.b).toBeUndefined();
});

test('a database error becomes a database AppError', async () => {
  const { client } = fakeClient(() => ({ error: { message: 'permission denied', code: '42501' } }));

  await expect(createMessageRepository(client).fetchLatest('room')).rejects.toMatchObject({
    name: 'AppError',
    code: 'database',
  });
});
