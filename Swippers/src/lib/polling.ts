// The database has no live updates enabled, so open chats ask for new messages.

/** The part of React Native's AppState that polling needs. */
export type AppStateLike = {
  currentState: string;
  addEventListener(type: 'change', listener: (state: string) => void): { remove(): void };
};

/**
 * Calls `refresh` now and every `intervalMs` while the app is in the
 * foreground. Returns a function that stops it.
 */
export function startPolling(refresh: () => void, appState: AppStateLike, intervalMs = 3000): () => void {
  let timer: ReturnType<typeof setInterval> | undefined;

  const pause = () => {
    clearInterval(timer);
    timer = undefined;
  };
  const resume = () => {
    if (timer !== undefined) return;
    refresh();
    timer = setInterval(refresh, intervalMs);
  };

  const subscription = appState.addEventListener('change', (state) =>
    state === 'active' ? resume() : pause(),
  );
  if (appState.currentState !== 'background') resume();

  return () => {
    pause();
    subscription.remove();
  };
}
