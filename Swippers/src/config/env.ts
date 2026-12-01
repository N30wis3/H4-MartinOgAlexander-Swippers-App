/** Settings read from `.env` when the app is bundled. */

/** The Supabase project address and its public key. */
export function supabaseSettings(): { url: string; anonKey: string } {
  const url = process.env.EXPO_PUBLIC_SUPABASE_URL;
  const anonKey = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !anonKey) {
    throw new Error(
      'Missing EXPO_PUBLIC_SUPABASE_URL or EXPO_PUBLIC_SUPABASE_ANON_KEY — add them to your .env file.',
    );
  }
  return { url, anonKey };
}

/**
 * Where the local server runs. The Android emulator reaches the Mac as
 * 10.0.2.2. Set EXPO_PUBLIC_LOCAL_SERVER_URL to override, e.g. for a real phone.
 */
export function localServerUrl(platform: string): string {
  return (
    process.env.EXPO_PUBLIC_LOCAL_SERVER_URL ||
    `http://${platform === 'android' ? '10.0.2.2' : 'localhost'}:4000`
  );
}
