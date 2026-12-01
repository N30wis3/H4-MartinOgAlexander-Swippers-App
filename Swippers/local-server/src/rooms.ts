import rooms from '../../src/config/rooms.json';
import type { Db } from './db';

/** The only chatrooms this server ever touches. */
export const ROOM_IDS: string[] = rooms.map((room) => room.id);

/** Creates the chat app rooms that are missing. */
export function ensureRooms(db: Pick<Db, 'addRooms'>): Promise<void> {
  return db.addRooms(ROOM_IDS);
}

/** Makes one user a member of the chat app rooms. */
export function joinRooms(db: Pick<Db, 'addMembers'>, userId: string): Promise<void> {
  return db.addMembers(ROOM_IDS.map((chatroom_id) => ({ chatroom_id, user_id: userId })));
}
