import assert from 'node:assert/strict';
import { test } from 'node:test';

import type { SupabaseClient } from '@supabase/supabase-js';

import { createSupabaseDb } from '../src/db';
import { ensureRooms, joinRooms, ROOM_IDS } from '../src/rooms';

/** Records every write made through the Supabase client. */
function recordingClient() {
  const writes: { table: string; method: string; rows: unknown; options: unknown }[] = [];
  const client = {
    from(table: string) {
      const record = (method: string) => async (rows: unknown, options: unknown) => {
        writes.push({ table, method, rows, options });
        return { error: null };
      };
      return {
        upsert: record('upsert'),
        insert: record('insert'),
        update: record('update'),
        delete: record('delete'),
      };
    },
  };
  return { writes, db: createSupabaseDb(client as unknown as SupabaseClient) };
}

test('creating rooms only adds the four missing rows', async () => {
  const { writes, db } = recordingClient();

  await ensureRooms(db);

  assert.deepEqual(writes, [
    {
      table: 'chatrooms',
      method: 'upsert',
      rows: ROOM_IDS.map((id) => ({ id })),
      options: { onConflict: 'id', ignoreDuplicates: true },
    },
  ]);
  assert.equal(ROOM_IDS.length, 4);
});

test('joining adds one user to the four rooms and changes nothing else', async () => {
  const { writes, db } = recordingClient();

  await joinRooms(db, 'u1');

  assert.deepEqual(writes, [
    {
      table: 'chatroom_user',
      method: 'upsert',
      rows: ROOM_IDS.map((chatroom_id) => ({ chatroom_id, user_id: 'u1' })),
      options: { onConflict: 'chatroom_id,user_id', ignoreDuplicates: true },
    },
  ]);
});
