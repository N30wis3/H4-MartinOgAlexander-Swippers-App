import type { SupabaseClient } from '@supabase/supabase-js';

import { toAppError } from '../lib/errors';
import { parseContent, serializeContent } from '../lib/messageContent';
import { PAGE_SIZE } from '../lib/messageList';
import { supabase } from '../lib/supabase';
import type { Message, MessageContent } from '../models/message';

const BATCH_SIZE = 100;
const COLUMNS = 'id, chatroom_id, sender_id, message, sent_at';

type MessageRow = {
  id: string;
  chatroom_id: string;
  sender_id: string;
  message: string;
  sent_at: string;
};

function toMessage(row: MessageRow): Message {
  return {
    id: row.id,
    roomId: row.chatroom_id,
    senderId: row.sender_id,
    sentAt: row.sent_at,
    content: parseContent(row.message, row.sender_id),
  };
}

/** All access to the `messages` table. */
export function createMessageRepository(client: SupabaseClient) {
  const inRoom = (roomId: string) =>
    client.from('messages').select(COLUMNS).eq('chatroom_id', roomId);

  const newestFirst = (query: ReturnType<typeof inRoom>, limit: number) =>
    query.order('sent_at', { ascending: false }).order('id', { ascending: false }).limit(limit);

  async function read(
    query: PromiseLike<{ data: unknown; error: unknown }>,
  ): Promise<Message[]> {
    const { data, error } = await query;
    if (error) throw toAppError(error, 'Could not load messages.');
    return ((data ?? []) as MessageRow[]).map(toMessage);
  }

  return {
    /** The newest page of a room, newest first. */
    fetchLatest(roomId: string): Promise<Message[]> {
      return read(newestFirst(inRoom(roomId), PAGE_SIZE));
    },

    /** The page before `before`, newest first. */
    fetchOlder(roomId: string, before: Message): Promise<Message[]> {
      const at = `"${before.sentAt}"`;
      const query = inRoom(roomId).or(
        `sent_at.lt.${at},and(sent_at.eq.${at},id.lt."${before.id}")`,
      );
      return read(newestFirst(query, PAGE_SIZE));
    },

    /** Everything sent since `sinceIso`, however much that is. */
    async fetchSince(roomId: string, sinceIso: string): Promise<Message[]> {
      const messages: Message[] = [];
      for (;;) {
        const batch = await read(
          inRoom(roomId)
            .gte('sent_at', sinceIso)
            .order('sent_at', { ascending: true })
            .order('id', { ascending: true })
            .range(messages.length, messages.length + BATCH_SIZE - 1),
        );
        messages.push(...batch);
        if (batch.length < BATCH_SIZE) return messages;
      }
    },

    /** Stores a message and returns it as the database saved it. */
    async send(roomId: string, senderId: string, content: MessageContent): Promise<Message> {
      const { data, error } = await client
        .from('messages')
        .insert({ chatroom_id: roomId, sender_id: senderId, message: serializeContent(content) })
        .select(COLUMNS)
        .single();
      if (error) throw toAppError(error, 'Could not send the message.');
      return toMessage(data as MessageRow);
    },

    /** The newest message of each room, used to order the overview. */
    async fetchNewestPerRoom(
      roomIds: readonly string[],
    ): Promise<Record<string, Message | undefined>> {
      const entries = await Promise.all(
        roomIds.map(async (id) => [id, (await read(newestFirst(inRoom(id), 1)))[0]] as const),
      );
      return Object.fromEntries(entries);
    },
  };
}

/** The message repository of the app. */
export const messageRepository = createMessageRepository(supabase);
