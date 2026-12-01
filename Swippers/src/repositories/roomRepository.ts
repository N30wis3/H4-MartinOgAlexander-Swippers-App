import type { SupabaseClient } from '@supabase/supabase-js';

import { ROOM_IDS } from '../config/rooms';
import { toAppError } from '../lib/errors';
import { supabase } from '../lib/supabase';

/** Reads room membership. The app cannot change it; the local server does. */
export function createRoomRepository(client: SupabaseClient) {
  return {
    /** Which of the chat app rooms the user is a member of. */
    async fetchJoinedRoomIds(userId: string): Promise<string[]> {
      const { data, error } = await client
        .from('chatroom_user')
        .select('chatroom_id')
        .eq('user_id', userId)
        .in('chatroom_id', [...ROOM_IDS]);
      if (error) throw toAppError(error, 'Could not load your rooms.');
      return (data ?? []).map((row) => row.chatroom_id as string);
    },
  };
}

/** The room repository of the app. */
export const roomRepository = createRoomRepository(supabase);
