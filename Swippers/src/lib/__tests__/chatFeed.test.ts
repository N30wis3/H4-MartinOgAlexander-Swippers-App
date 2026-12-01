import type { Message } from '../../models/message';
import { createChatFeed, type FeedRepository } from '../chatFeed';
import { compareNewestFirst } from '../messageList';

/** Message number n, sent n seconds after 09:00. */
const m = (n: number): Message => ({
  id: `id${String(n).padStart(4, '0')}`,
  roomId: 'room',
  senderId: 'u1',
  sentAt: new Date(Date.UTC(2026, 11, 1, 9, 0, n)).toISOString(),
  content: { kind: 'text', text: `${n}` },
});
const range = (from: number, to: number) => Array.from({ length: to - from }, (_, i) => m(from + i));

/** An in-memory stand-in for the message repository. */
function fakeRepo(stored: Message[]) {
  const newestFirst = () => [...stored].sort(compareNewestFirst);
  return {
    stored,
    fetchLatest: jest.fn(async () => newestFirst().slice(0, 25)),
    fetchOlder: jest.fn(async (_room: string, before: Message) =>
      newestFirst().filter((x) => compareNewestFirst(x, before) > 0).slice(0, 25),
    ),
    fetchSince: jest.fn(async (_room: string, since: string) =>
      stored.filter((x) => Date.parse(x.sentAt) >= Date.parse(since)),
    ),
  } satisfies FeedRepository & { stored: Message[] };
}

test.each([
  [25, true],
  [24, false],
])('after loading %i messages hasOlder is %s', async (count, hasOlder) => {
  const feed = createChatFeed(fakeRepo(range(0, count)), 'room');
  await feed.load();
  expect(feed.getState()).toMatchObject({ status: 'ready', hasOlder });
  expect(feed.getState().messages).toHaveLength(count);
});

test('older pages are added once even when asked twice at the same time', async () => {
  const repo = fakeRepo(range(0, 60));
  const feed = createChatFeed(repo, 'room');
  await feed.load();

  await Promise.all([feed.loadOlder(), feed.loadOlder()]);

  expect(repo.fetchOlder).toHaveBeenCalledTimes(1);
  expect(feed.getState().messages).toHaveLength(50);
});

test('more than a page of new messages all appear without duplicates', async () => {
  const repo = fakeRepo(range(0, 25));
  const feed = createChatFeed(repo, 'room');
  await feed.load();
  repo.stored.push(...range(25, 155));

  await feed.refreshNew();

  const ids = feed.getState().messages.map((x) => x.id);
  expect(ids).toHaveLength(155);
  expect(new Set(ids).size).toBe(155);
});

test('sending after being offline does not skip messages from others', async () => {
  const repo = fakeRepo(range(0, 5));
  const feed = createChatFeed(repo, 'room');
  await feed.load();
  repo.stored.push(m(100), m(500));
  feed.add(m(500));

  await feed.refreshNew();

  expect(feed.getState().messages.map((x) => x.id)).toContain(m(100).id);
});

test('an empty room picks up its first messages', async () => {
  const repo = fakeRepo([]);
  const feed = createChatFeed(repo, 'room');
  await feed.load();
  repo.stored.push(m(1));

  await feed.refreshNew();

  expect(feed.getState().messages).toHaveLength(1);
});

test('a failed load shows an error and can be retried', async () => {
  const repo = fakeRepo(range(0, 3));
  repo.fetchLatest.mockRejectedValueOnce(new Error('boom'));
  const feed = createChatFeed(repo, 'room');

  await feed.load();
  expect(feed.getState().status).toBe('error');
  expect(feed.getState().error).toEqual(expect.any(String));

  await feed.load();
  expect(feed.getState()).toMatchObject({ status: 'ready', error: null });
});

test('a failed refresh keeps the messages and clears the error on success', async () => {
  const repo = fakeRepo(range(0, 3));
  const feed = createChatFeed(repo, 'room');
  await feed.load();
  repo.fetchSince.mockRejectedValueOnce(new TypeError('Network request failed'));

  await feed.refreshNew();
  expect(feed.getState()).toMatchObject({ status: 'ready' });
  expect(feed.getState().messages).toHaveLength(3);
  expect(feed.getState().error).toEqual(expect.any(String));

  await feed.refreshNew();
  expect(feed.getState().error).toBeNull();
});

test('subscribers hear about changes until they unsubscribe', async () => {
  const feed = createChatFeed(fakeRepo([]), 'room');
  const listener = jest.fn();
  const unsubscribe = feed.subscribe(listener);

  feed.add(m(1));
  unsubscribe();
  feed.add(m(2));

  expect(listener).toHaveBeenCalledTimes(1);
});
