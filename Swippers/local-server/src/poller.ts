// The database has no live updates enabled, so the server asks for new messages.
const OVERLAP_MS = 10_000;
const EPOCH = new Date(0).toISOString();

/** A message as the server reads it. */
export type ServerMessage = {
  id: string;
  roomId: string;
  senderId: string;
  sentAt: string;
  text: string;
};

type PollerDeps = {
  fetchNewestTime(): Promise<string | null>;
  fetchSince(sinceIso: string): Promise<ServerMessage[]>;
  onMessage(message: ServerMessage): Promise<void>;
};

const lookBack = (iso: string) => new Date(Date.parse(iso) - OVERLAP_MS).toISOString();

/** Finds messages that arrived after the server started, each exactly once. */
export function createPoller({ fetchNewestTime, fetchSince, onMessage }: PollerDeps) {
  let primed = false;
  let running = false;
  let newest: string | null = null;
  // Recently handled message ids with their times, to skip them in the overlap.
  const seen = new Map<string, number>();

  function remember(message: ServerMessage) {
    seen.set(message.id, Date.parse(message.sentAt));
    if (!newest || Date.parse(message.sentAt) > Date.parse(newest)) newest = message.sentAt;
  }

  // The first check only notes what already exists, so nothing old is sent.
  async function prime() {
    const latest = await fetchNewestTime();
    if (latest) {
      (await fetchSince(lookBack(latest))).forEach(remember);
      newest = latest;
    }
    primed = true;
  }

  async function check() {
    const since = newest ? lookBack(newest) : EPOCH;
    for (const message of await fetchSince(since)) {
      if (seen.has(message.id)) continue;
      remember(message);
      try {
        await onMessage(message);
      } catch (error) {
        console.error(`Could not notify about message ${message.id}:`, error);
      }
    }
    const limit = newest ? Date.parse(lookBack(newest)) : 0;
    for (const [id, time] of seen) {
      if (time < limit) seen.delete(id);
    }
  }

  return {
    /** One check. Does nothing while another check is still running. */
    async tick(): Promise<void> {
      if (running) return;
      running = true;
      try {
        await (primed ? check() : prime());
      } finally {
        running = false;
      }
    },
  };
}
