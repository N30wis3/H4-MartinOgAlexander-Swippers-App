import { useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react';
import { AppState } from 'react-native';

import { createChatFeed } from '@/lib/chatFeed';
import { startPolling } from '@/lib/polling';
import type { MessageContent } from '@/models/message';
import type { Sender } from '@/models/profile';
import { messageRepository } from '@/repositories/messageRepository';
import { profileRepository } from '@/repositories/profileRepository';

/** The messages of one room, kept up to date while the room is open. */
export function useMessages(roomId: string, userId: string) {
  const feed = useMemo(() => createChatFeed(messageRepository, roomId), [roomId]);
  const state = useSyncExternalStore(feed.subscribe, feed.getState);

  useEffect(() => {
    feed.load();
  }, [feed]);

  useFocusEffect(useCallback(() => startPolling(() => void feed.refreshNew(), AppState), [feed]));

  const [senders, setSenders] = useState<Map<string, Sender>>(new Map());
  const requested = useRef(new Set<string>());

  useEffect(() => {
    const unknown = [...new Set(state.messages.map((message) => message.senderId))].filter(
      (id) => !requested.current.has(id),
    );
    if (unknown.length === 0) return;

    unknown.forEach((id) => requested.current.add(id));
    profileRepository.fetchSenders(unknown).then(
      (found) => setSenders((previous) => new Map([...previous, ...found])),
      // Try again when the messages next change.
      () => unknown.forEach((id) => requested.current.delete(id)),
    );
  }, [state.messages]);

  const send = useCallback(
    async (content: MessageContent) => {
      feed.add(await messageRepository.send(roomId, userId, content));
    },
    [feed, roomId, userId],
  );

  return { ...state, senders, send, loadOlder: feed.loadOlder, retry: feed.load };
}
