// Starts the local server: `npm run server` in the local-server folder.
import { createServer } from 'node:http';

import { createClient } from '@supabase/supabase-js';

import { createApi } from './api';
import { createSupabaseDb } from './db';
import { readSettings } from './env';
import { ensureRooms } from './rooms';
import { createStore } from './store';

async function main() {
  const settings = readSettings();
  const client = createClient(settings.supabaseUrl, settings.secretKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const db = createSupabaseDb(client);
  const store = createStore(settings.dataFile);

  await ensureRooms(db);

  // Only this Mac can connect. The Android emulator reaches it as 10.0.2.2.
  createServer(createApi({ db, store })).listen(settings.port, '127.0.0.1', () => {
    console.log(`Local server running on http://127.0.0.1:${settings.port}`);
  });
}

main().catch((error) => {
  console.error('The local server could not start:', error.message ?? error);
  process.exit(1);
});
