// The message list of one open room: first page, older pages and new messages.
import type { Message } from '../models/message';
import { toAppError } from './errors';
import { mergeMessages, PAGE_SIZE } from './messageList';
import { parseTimestamp } from './parseTimestamp';

// A message can become visible slightly after a newer one, so look back a bit.
const OVERLAP_MS = 10_000;

/** What the feed needs from the message repository. */
export type FeedRepository = {
  fetchLatest(roomId: string): Promise<Message[]>;
  fetchOlder(roomId: string, before: Message): Promise<Message[]>;
  fetchSince(roomId: string, sinceIso: string): Promise<Message[]>;
};

/** What a chat screen shows. `messages` are newest first. */
export type FeedState = {
  status: 'loading' | 'ready' | 'error';
  messages: Message[];
  hasOlder: boolean;
  loadingOlder: boolean;
  error: string | null;
};

/** Creates the feed of one room. */
export function createChatFeed(repo: FeedRepository, roomId: string) {
  let state: FeedState = {
    status: 'loading',
    messages: [],
    hasOlder: false,
    loadingOlder: false,
    error: null,
  };
  // The newest message that came from a fetch. Messages added by sending do
  // not count: others may have written in between.
  let syncedUpTo: string | null = null;
  let refreshing = false;
  const listeners = new Set<() => void>();

  function update(changes: Partial<FeedState>) {
    state = { ...state, ...changes };
    listeners.forEach((listener) => listener());
  }

  function receive(fetched: Message[]) {
    for (const { sentAt } of fetched) {
      if (!syncedUpTo || sentAt > syncedUpTo) syncedUpTo = sentAt;
    }
    return mergeMessages(state.messages, fetched);
  }

  const describe = (error: unknown) => toAppError(error, 'Could not load messages.').message;

  return {
    getState: () => state,

    subscribe(listener: () => void) {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },

    /** Loads the newest page. Also used to retry. */
    async load(): Promise<void> {
      update({ status: 'loading', error: null });
      try {
        const page = await repo.fetchLatest(roomId);
        update({ status: 'ready', messages: receive(page), hasOlder: page.length === PAGE_SIZE });
      } catch (error) {
        update({ status: 'error', error: describe(error) });
      }
    },

    /** Adds the page before the oldest message shown. */
    async loadOlder(): Promise<void> {
      const oldest = state.messages[state.messages.length - 1];
      if (state.status !== 'ready' || !state.hasOlder || state.loadingOlder || !oldest) return;

      update({ loadingOlder: true });
      try {
        const page = await repo.fetchOlder(roomId, oldest);
        update({
          messages: mergeMessages(state.messages, page),
          hasOlder: page.length === PAGE_SIZE,
          loadingOlder: false,
          error: null,
        });
      } catch (error) {
        update({ loadingOlder: false, error: describe(error) });
      }
    },

    /** Fetches what arrived since the last fetch. */
    async refreshNew(): Promise<void> {
      if (state.status !== 'ready' || refreshing) return;

      refreshing = true;
      try {
        if (syncedUpTo) {
          const since = new Date(parseTimestamp(syncedUpTo).getTime() - OVERLAP_MS);
          const fresh = await repo.fetchSince(roomId, since.toISOString());
          update({ messages: receive(fresh), error: null });
        } else {
          const page = await repo.fetchLatest(roomId);
          update({
            messages: receive(page),
            hasOlder: page.length === PAGE_SIZE,
            error: null,
          });
        }
      } catch (error) {
        update({ error: describe(error) });
      } finally {
        refreshing = false;
      }
    },

    /** Shows a message the user just sent. */
    add(message: Message): void {
      update({ messages: mergeMessages(state.messages, [message]) });
    },
  };
}

/** The feed of one room. */
export type ChatFeed = ReturnType<typeof createChatFeed>;
