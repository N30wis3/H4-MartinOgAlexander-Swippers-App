import { ROOMS } from '../../config/rooms';
import type { Message } from '../../models/message';
import { sortRoomsByNewest } from '../roomSort';

const at = (sentAt: string): Message => ({
  id: sentAt,
  roomId: 'r',
  senderId: 'u',
  sentAt,
  content: { kind: 'text', text: 'x' },
});

test('rooms with messages come first, newest first, the rest keep their order', () => {
  const [r1, r2, r3, r4] = ROOMS;
  const sorted = sortRoomsByNewest(ROOMS, {
    [r3.id]: at('2026-12-01T10:00:00+00:00'),
    [r2.id]: at('2026-12-01T09:00:00+00:00'),
  });
  expect(sorted.map((s) => s.room)).toEqual([r3, r2, r1, r4]);
  expect(sorted[0].newest?.sentAt).toBe('2026-12-01T10:00:00+00:00');
});
