import { renderHook } from '@testing-library/react-native';

import { ROOM_IDS } from '../../config/rooms';
import { useNotificationNavigation } from '../useNotificationNavigation';

const mockNavigate = jest.fn();
const mockClear = jest.fn();
let mockResponse: unknown = null;
jest.mock('expo-router', () => ({ router: { navigate: (href: string) => mockNavigate(href) } }));
jest.mock('expo-notifications', () => ({
  useLastNotificationResponse: () => mockResponse,
  clearLastNotificationResponse: () => mockClear(),
}));

const tapped = (id: string) => ({
  notification: { request: { identifier: 'n1', content: { data: { roomId: id } } } },
});
beforeEach(() => jest.clearAllMocks());

test('a tapped notification opens its room once', async () => {
  mockResponse = tapped(ROOM_IDS[1]);
  const hook = await renderHook(() => useNotificationNavigation(true));
  await hook.rerender(undefined);

  expect(mockNavigate).toHaveBeenCalledTimes(1);
  expect(mockNavigate).toHaveBeenCalledWith(`/rooms/${ROOM_IDS[1]}`);
  expect(mockClear).toHaveBeenCalled();
});

test('it waits until the user is signed in', async () => {
  mockResponse = tapped(ROOM_IDS[0]);
  const hook = await renderHook((ready: boolean) => useNotificationNavigation(ready), {
    initialProps: false,
  });
  expect(mockNavigate).not.toHaveBeenCalled();

  await hook.rerender(true);
  expect(mockNavigate).toHaveBeenCalledTimes(1);
});

test('unknown rooms are ignored', async () => {
  mockResponse = tapped('unknown');
  await renderHook(() => useNotificationNavigation(true));
  expect(mockNavigate).not.toHaveBeenCalled();
});
