import { fireEvent, render, screen } from '@testing-library/react-native';

import RoomsScreen from '../app/index';
import { ROOMS } from '../config/rooms';

const mockPush = jest.fn();
jest.mock('expo-router', () => ({
  router: { push: (href: string) => mockPush(href) },
  Stack: { Screen: () => null },
}));
jest.mock('expo-symbols', () => ({ SymbolView: () => null }));
jest.mock('../hooks/useSession', () => ({
  useSession: () => ({
    state: { status: 'signed-in', profile: { id: 'u1', name: 'Ada', isBanned: false } },
    signOut: jest.fn(),
  }),
}));
const mockRooms = jest.fn();
jest.mock('../hooks/useRooms', () => ({ useRooms: () => mockRooms() }));

const ready = { status: 'ready', error: null, refreshing: false, refresh: jest.fn() };

test('each room shows its name and description and opens when pressed', async () => {
  mockRooms.mockReturnValue({ ...ready, rooms: ROOMS.map((room) => ({ room })) });
  await render(<RoomsScreen />);

  for (const room of ROOMS) {
    expect(screen.getByText(room.name)).toBeTruthy();
    expect(screen.getByText(room.description)).toBeTruthy();
  }
  await fireEvent.press(screen.getByText('Training'));
  expect(mockPush).toHaveBeenCalledWith(`/rooms/${ROOMS[1].id}`);
});

test('a failed load explains why and can be retried', async () => {
  const refresh = jest.fn();
  mockRooms.mockReturnValue({
    ...ready,
    status: 'error',
    rooms: [],
    error: 'Start the local server on your Mac, then try again.',
    refresh,
  });
  await render(<RoomsScreen />);

  expect(screen.getByText('Start the local server on your Mac, then try again.')).toBeTruthy();
  await fireEvent.press(screen.getByText('Try again'));
  expect(refresh).toHaveBeenCalled();
});
