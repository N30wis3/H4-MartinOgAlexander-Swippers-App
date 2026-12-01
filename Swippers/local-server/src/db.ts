// Everything the server does in the shared database. It only ever adds rows
// that are missing: nothing is updated or deleted.
import type { SupabaseClient } from '@supabase/supabase-js';

import type { ServerMessage } from './poller';
import { ROOM_IDS } from './rooms';

/** The database operations the server needs. */
export type Db = {
  /** The user id a login token belongs to, or null if it is not valid. */
  verifyToken(token: string): Promise<string | null>;
  findUser(id: string): Promise<{ isBanned: boolean } | null>;
  addRooms(ids: string[]): Promise<void>;
  addMembers(rows: { chatroom_id: string; user_id: string }[]): Promise<void>;
};

/** The operations backed by Supabase, using the secret key. */
export function createSupabaseDb(client: SupabaseClient): Db {
  return {
    async verifyToken(token) {
      const { data, error } = await client.auth.getUser(token);
      // A server or network problem is not the same as a bad token.
      if (error && (error.status === undefined || error.status >= 500 || error.status === 0)) {
        throw error;
      }
      return data.user?.id ?? null;
    },

    async findUser(id) {
      const { data, error } = await client
        .from('users')
        .select('is_banned')
        .eq('id', id)
        .maybeSingle();
      if (error) throw error;
      return data ? { isBanned: data.is_banned === true } : null;
    },

    async addRooms(ids) {
      const { error } = await client.from('chatrooms').upsert(
        ids.map((id) => ({ id })),
        { onConflict: 'id', ignoreDuplicates: true },
      );
      if (error) throw error;
    },

    async addMembers(rows) {
      const { error } = await client
        .from('chatroom_user')
        .upsert(rows, { onConflict: 'chatroom_id,user_id', ignoreDuplicates: true });
      if (error) throw error;
    },
  };
}

const BATCH_SIZE = 100;

/** Reads new messages of the chat rooms, and sender names, for notifications. */
export function createMessageSource(client: SupabaseClient) {
  return {
    async fetchNewestTime(): Promise<string | null> {
      const { data, error } = await client
        .from('messages')
        .select('sent_at')
        .in('chatroom_id', ROOM_IDS)
        .order('sent_at', { ascending: false })
        .limit(1);
      if (error) throw error;
      return data[0]?.sent_at ?? null;
    },

    async fetchSince(sinceIso: string): Promise<ServerMessage[]> {
      const messages: ServerMessage[] = [];
      for (;;) {
        const { data, error } = await client
          .from('messages')
          .select('id, chatroom_id, sender_id, message, sent_at')
          .in('chatroom_id', ROOM_IDS)
          .gte('sent_at', sinceIso)
          .order('sent_at', { ascending: true })
          .order('id', { ascending: true })
          .range(messages.length, messages.length + BATCH_SIZE - 1);
        if (error) throw error;
        messages.push(
          ...data.map((row) => ({
            id: row.id,
            roomId: row.chatroom_id,
            senderId: row.sender_id,
            sentAt: row.sent_at,
            text: row.message,
          })),
        );
        if (data.length < BATCH_SIZE) return messages;
      }
    },

    async findName(userId: string): Promise<string | null> {
      const { data, error } = await client
        .from('users')
        .select('fornavn, efternavn')
        .eq('id', userId)
        .maybeSingle();
      if (error) throw error;
      return data ? `${data.fornavn} ${data.efternavn}`.trim() || null : null;
    },
  };
}
