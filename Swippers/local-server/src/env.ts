import { resolve } from 'node:path';

/** The server settings from `.env`. */
export function readSettings(env: NodeJS.ProcessEnv = process.env) {
  const supabaseUrl = env.SUPABASE_URL;
  const secretKey = env.SUPABASE_SECRET_KEY;
  if (!supabaseUrl || !secretKey) {
    throw new Error('Set SUPABASE_URL and SUPABASE_SECRET_KEY in local-server/.env (see .env.example).');
  }
  return {
    supabaseUrl,
    secretKey,
    serviceAccountFile: resolve(env.FIREBASE_SERVICE_ACCOUNT || './service-account.json'),
    port: Number(env.SERVER_PORT) || 4000,
    dataFile: resolve('data/subscriptions.json'),
  };
}
