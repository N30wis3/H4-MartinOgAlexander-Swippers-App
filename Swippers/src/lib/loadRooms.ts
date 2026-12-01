import { ROOM_IDS, ROOMS } from '../config/rooms';
import type { Message } from '../models/message';
import { AppError } from './errors';
import { sortRoomsByNewest, type RoomSummary } from './roomSort';

/** What loading the overview needs. */
export type LoadRoomsDeps = {
  fetchJoinedRoomIds(userId: string): Promise<string[]>;
  join(): Promise<void>;
  fetchNewestPerRoom(roomIds: string[]): Promise<Record<string, Message | undefined>>;
};

/**
 * The user's rooms, newest message first. The local server is only needed when
 * a room is missing, and its absence only matters when there are no rooms at all.
 */
export async function loadRooms(userId: string, deps: LoadRoomsDeps): Promise<RoomSummary[]> {
  let joined = await deps.fetchJoinedRoomIds(userId);

  if (joined.length < ROOM_IDS.length) {
    try {
      await deps.join();
      joined = await deps.fetchJoinedRoomIds(userId);
    } catch (error) {
      if (joined.length === 0) throw error;
    }
  }
  if (joined.length === 0) {
    throw new AppError('database', 'You are not in any chat room yet. Try again.');
  }

  const rooms = ROOMS.filter((room) => joined.includes(room.id));
  return sortRoomsByNewest(rooms, await deps.fetchNewestPerRoom(joined));
}
