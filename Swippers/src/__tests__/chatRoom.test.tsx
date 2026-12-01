import { fireEvent, render, screen } from '@testing-library/react-native';

import ChatRoomScreen from '../app/rooms/[roomId]';
import { ROOMS } from '../config/rooms';

let mockRoomId = '';
const mockOptions = jest.fn();
jest.mock('expo-router', () => ({
  useLocalSearchParams: () => ({ roomId: mockRoomId }),
  Stack: {
    Screen: (props: { options: unknown }) => {
      mockOptions(props.options);
      return null;
    },
  },
}));
jest.mock('expo-router/react-navigation', () => ({ useHeaderHeight: () => 0 }));
jest.mock('expo-symbols', () => ({ SymbolView: () => null }));
jest.mock('expo-image', () => ({ Image: () => null }));
jest.mock('react-native-safe-area-context', () => ({ useSafeAreaInsets: () => ({ bottom: 0 }) }));
jest.mock('../hooks/useSession', () => ({
  useSession: () => ({
    state: { status: 'signed-in', profile: { id: 'u1', name: 'Ada', isBanned: false } },
  }),
}));
const mockFeed = jest.fn();
jest.mock('../hooks/useMessages', () => ({ useMessages: () => mockFeed() }));
jest.mock('../hooks/usePhotoSending', () => ({ usePhotoSending: () => ({ busy: false, addPhoto: jest.fn() }) }));
const mockAsk = jest.fn();
jest.mock('../hooks/useRoomNotifications', () => ({
  useRoomNotifications: () => ({ enabled: false, toggle: jest.fn(), askAfterSend: mockAsk }),
}));
jest.mock('../repositories/photoRepository', () => ({ photoRepository: { url: (p: string) => p } }));

const ready = {
  status: 'ready',
  messages: [],
  senders: new Map(),
  hasOlder: false,
  loadingOlder: false,
  error: null,
  send: jest.fn(),
  loadOlder: jest.fn(),
  retry: jest.fn(),
};

test('an unknown room is not opened', async () => {
  mockRoomId = 'something-else';
  await render(<ChatRoomScreen />);
  expect(screen.getByText('Room not found')).toBeTruthy();
});

test('a room shows its name, its messages and the input field', async () => {
  mockRoomId = ROOMS[0].id;
  mockFeed.mockReturnValue({
    ...ready,
    messages: [
      {
        id: 'm',
        roomId: ROOMS[0].id,
        senderId: 'u2',
        sentAt: '2026-12-01T09:12:00+00:00',
        content: { kind: 'text', text: 'Hi all' },
      },
    ],
  });
  await render(<ChatRoomScreen />);

  expect(mockOptions).toHaveBeenCalledWith(expect.objectContaining({ title: 'General' }));
  expect(screen.getByText('Hi all')).toBeTruthy();
  expect(screen.getByPlaceholderText('Message')).toBeTruthy();
  expect(screen.getByRole('button', { name: 'Add photo' })).toBeTruthy();
});

test('a failed load can be retried', async () => {
  mockRoomId = ROOMS[0].id;
  const retry = jest.fn();
  mockFeed.mockReturnValue({ ...ready, status: 'error', error: 'No connection.', retry });
  await render(<ChatRoomScreen />);

  await fireEvent.press(screen.getByText('Try again'));
  expect(retry).toHaveBeenCalled();
});

test('sending a message leads to the notification question', async () => {
  mockRoomId = ROOMS[0].id;
  const send = jest.fn(async () => {});
  mockFeed.mockReturnValue({ ...ready, send });
  await render(<ChatRoomScreen />);

  await fireEvent.changeText(screen.getByPlaceholderText('Message'), 'hi');
  await fireEvent.press(screen.getByRole('button', { name: 'Send' }));

  expect(send).toHaveBeenCalledWith({ kind: 'text', text: 'hi' });
  expect(mockAsk).toHaveBeenCalled();
});
