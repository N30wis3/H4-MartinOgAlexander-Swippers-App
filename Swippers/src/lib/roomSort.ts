import type { Message } from '../models/message';
import type { Room } from '../models/room';
import { compareNewestFirst } from './messageList';

/** A room in the overview, with its newest message if it has one. */
export type RoomSummary = { room: Room; newest?: Message };

/** Rooms ordered by newest message. Rooms without messages keep their order, last. */
export function sortRoomsByNewest(
  rooms: readonly Room[],
  newest: Record<string, Message | undefined>,
): RoomSummary[] {
  return rooms
    .map((room) => ({ room, newest: newest[room.id] }))
    .sort((a, b) => {
      if (a.newest && b.newest) return compareNewestFirst(a.newest, b.newest);
      if (a.newest) return -1;
      if (b.newest) return 1;
      return 0;
    });
}
