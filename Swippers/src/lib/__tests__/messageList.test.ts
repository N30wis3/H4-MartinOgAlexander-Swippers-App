import type { Message } from '../../models/message';
import { mergeMessages } from '../messageList';

const m = (id: string, sentAt: string): Message => ({
  id,
  roomId: 'r',
  senderId: 'u',
  sentAt,
  content: { kind: 'text', text: id },
});

test('merging drops duplicates and orders newest first, whatever the fraction length', () => {
  const merged = mergeMessages(
    [m('b', '2026-12-01T09:00:00.1+00:00')],
    [
      m('b', '2026-12-01T09:00:00.1+00:00'),
      m('c', '2026-12-01T09:00:00.12+00:00'),
      m('a', '2026-12-01T09:00:00+00:00'),
    ],
  );
  expect(merged.map((x) => x.id)).toEqual(['c', 'b', 'a']);
});

test('messages sent at the same moment are ordered by id', () => {
  const at = '2026-12-01T09:00:00+00:00';
  expect(mergeMessages([], [m('a', at), m('b', at)]).map((x) => x.id)).toEqual(['b', 'a']);
});
