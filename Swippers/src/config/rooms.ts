// The database has no columns for room names, so the rooms are defined here.
// The local server reads the same rooms.json.
import type { Room } from '../models/room';
import rooms from './rooms.json';

/** The predefined chatrooms, in their default order. */
export const ROOMS: readonly Room[] = rooms;

/** The database ids of the predefined chatrooms. */
export const ROOM_IDS: readonly string[] = ROOMS.map((room) => room.id);

/** The room with this id, or undefined for any other chatroom. */
export function findRoom(id: string): Room | undefined {
  return ROOMS.find((room) => room.id === id);
}
