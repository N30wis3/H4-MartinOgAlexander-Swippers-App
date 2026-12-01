// Everything the server does in the shared database. It only ever adds rows
// that are missing: nothing is updated or deleted.
import type { SupabaseClient } from '@supabase/supabase-js';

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
