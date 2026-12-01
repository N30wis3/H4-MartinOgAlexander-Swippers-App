// Starts the local server: `npm run server` in the local-server folder.
import { existsSync, readFileSync } from 'node:fs';
import { createServer } from 'node:http';

import { createClient } from '@supabase/supabase-js';
import { cert, initializeApp } from 'firebase-admin/app';
import { getMessaging } from 'firebase-admin/messaging';

import { createApi } from './api';
import { createMessageSource, createSupabaseDb } from './db';
import { readSettings } from './env';
import { createNotifier, type PushSender } from './notify';
import { createPoller } from './poller';
import { ensureRooms } from './rooms';
import { createAndroidSender } from './senders/android';
import { createIosSimulatorSender } from './senders/iosSimulator';
import { createStore } from './store';

const CHECK_INTERVAL_MS = 3000;

function androidSender(serviceAccountFile: string): PushSender | undefined {
  if (!existsSync(serviceAccountFile)) {
    console.warn(`Android push is off: ${serviceAccountFile} was not found.`);
    return undefined;
  }
  const account = JSON.parse(readFileSync(serviceAccountFile, 'utf8'));
  const messaging = getMessaging(initializeApp({ credential: cert(account) }));
  return createAndroidSender((message) => messaging.send(message));
}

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

  const messages = createMessageSource(client);
  const poller = createPoller({
    fetchNewestTime: messages.fetchNewestTime,
    fetchSince: messages.fetchSince,
    onMessage: createNotifier({
      store,
      findName: messages.findName,
      senders: {
        android: androidSender(settings.serviceAccountFile),
        'ios-simulator': createIosSimulatorSender(),
      },
    }),
  });
  const check = () =>
    poller.tick().catch((error) => console.error('Could not check for messages:', error.message ?? error));
  check();
  setInterval(check, CHECK_INTERVAL_MS);
}

main().catch((error) => {
  console.error('The local server could not start:', error.message ?? error);
  process.exit(1);
});
