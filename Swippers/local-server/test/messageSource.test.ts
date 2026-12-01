import assert from 'node:assert/strict';
import { test } from 'node:test';

import type { SupabaseClient } from '@supabase/supabase-js';

import { createMessageSource } from '../src/db';
import { ROOM_IDS } from '../src/rooms';

test('only the four chat rooms are read, in batches until none are left', async () => {
  const rows = Array.from({ length: 130 }, (_, i) => ({
    id: `${i}`,
    chatroom_id: ROOM_IDS[0],
    sender_id: 'u',
    message: 'x',
    sent_at: 's',
  }));
  const filters: unknown[] = [];
  const client = {
    from() {
      let range = [0, 0];
      const query = {
        select: () => query,
        in: (...args: unknown[]) => (filters.push(args), query),
        gte: () => query,
        order: () => query,
        range: (from: number, to: number) => ((range = [from, to]), query),
        then: (resolve: (r: unknown) => void) =>
          resolve({ data: rows.slice(range[0], range[1] + 1), error: null }),
      };
      return query;
    },
  };

  const messages = await createMessageSource(client as unknown as SupabaseClient).fetchSince('since');

  assert.equal(messages.length, 130);
  assert.deepEqual(messages[0], { id: '0', roomId: ROOM_IDS[0], senderId: 'u', text: 'x', sentAt: 's' });
  assert.deepEqual(filters, [
    ['chatroom_id', ROOM_IDS],
    ['chatroom_id', ROOM_IDS],
  ]);
});
