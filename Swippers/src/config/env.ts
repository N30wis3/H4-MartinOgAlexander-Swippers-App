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
