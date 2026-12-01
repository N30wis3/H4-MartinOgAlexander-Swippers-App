import { useCallback, useEffect, useState } from 'react';

import { toAppError } from '@/lib/errors';
import { loadRooms } from '@/lib/loadRooms';
import type { RoomSummary } from '@/lib/roomSort';
import { messageRepository } from '@/repositories/messageRepository';
import { roomRepository } from '@/repositories/roomRepository';
import { serverRepository } from '@/repositories/serverRepository';

type RoomsState = {
  status: 'loading' | 'ready' | 'error';
  rooms: RoomSummary[];
  error: string | null;
  refreshing: boolean;
};

const load = (userId: string) =>
  loadRooms(userId, {
    fetchJoinedRoomIds: roomRepository.fetchJoinedRoomIds,
    join: serverRepository.join,
    fetchNewestPerRoom: messageRepository.fetchNewestPerRoom,
  });

/** The room overview. It is ordered when loaded or refreshed, not while shown. */
export function useRooms(userId: string) {
  const [state, setState] = useState<RoomsState>({
    status: 'loading',
    rooms: [],
    error: null,
    refreshing: false,
  });

  const run = useCallback(
    () =>
      load(userId).then(
        (rooms) => setState({ status: 'ready', rooms, error: null, refreshing: false }),
        (error) => {
          const { message } = toAppError(error, 'Could not load the rooms.');
          // A failed refresh keeps the list that is already shown.
          setState((previous) => ({
            ...previous,
            status: previous.rooms.length > 0 ? 'ready' : 'error',
            error: message,
            refreshing: false,
          }));
        },
      ),
    [userId],
  );

  useEffect(() => {
    run();
  }, [run]);

  const refresh = useCallback(() => {
    setState((previous) => ({
      ...previous,
      status: previous.rooms.length > 0 ? 'ready' : 'loading',
      refreshing: previous.rooms.length > 0,
    }));
    run();
  }, [run]);

  return { ...state, refresh };
}
