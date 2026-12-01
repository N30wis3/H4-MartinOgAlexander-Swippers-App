/**
 * Supabase remembers a failed login renewal for a minute and repeats the
 * failure, even when the connection is back. It has no public way to clear
 * this, so its internal field is reset. forgetFailedRefresh.test.ts fails if a
 * library update changes this behaviour.
 */
export function forgetFailedRefresh(auth: object): void {
  (auth as { lastRefreshFailure?: unknown }).lastRefreshFailure = null;
}
