/**
 * Returns a quick "can Supabase be reached?" check. The login steps do not
 * report a missing connection by themselves, or only after a long time.
 */
export function createReachabilityCheck({
  url,
  anonKey,
  fetchImpl,
  timeoutMs = 4000,
}: {
  url: string;
  anonKey: string;
  fetchImpl: typeof fetch;
  timeoutMs?: number;
}): () => Promise<boolean> {
  return async () => {
    const abort = new AbortController();
    const timer = setTimeout(() => abort.abort(), timeoutMs);
    try {
      // Any answer will do; only the connection matters.
      await fetchImpl(`${url}/auth/v1/health`, { headers: { apikey: anonKey }, signal: abort.signal });
      return true;
    } catch {
      return false;
    } finally {
      clearTimeout(timer);
    }
  };
}
