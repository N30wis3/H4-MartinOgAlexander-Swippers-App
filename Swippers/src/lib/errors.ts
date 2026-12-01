/** The kinds of failure the app tells apart. */
export type AppErrorCode = 'network' | 'server-unreachable' | 'permission' | 'auth' | 'database';

/** An error with a message that can be shown to the user. */
export class AppError extends Error {
  constructor(
    readonly code: AppErrorCode,
    message: string,
  ) {
    super(message);
    this.name = 'AppError';
  }
}

const NETWORK_FAILURE = /network request failed|failed to fetch|fetch failed|AuthRetryableFetchError/i;

/** Turns anything thrown or returned by a library into an AppError. */
export function toAppError(error: unknown, fallback: string): AppError {
  if (error instanceof AppError) return error;

  const details = error as { name?: string; message?: string } | null | undefined;
  if (NETWORK_FAILURE.test(`${details?.name} ${details?.message}`)) {
    return new AppError('network', 'No connection. Check your internet and try again.');
  }
  return new AppError('database', fallback);
}
