import { act, render, screen } from '@testing-library/react-native';
import { Text } from 'react-native';

import { SessionProvider, useSession } from '../hooks/useSession';

const mockGetUser = jest.fn();
jest.mock('../services/authService', () => ({
  authService: { getUser: () => mockGetUser(), signIn: jest.fn(), signOut: jest.fn() },
}));
jest.mock('../repositories/profileRepository', () => ({
  profileRepository: { ensureProfile: async () => ({ id: 'u1', name: 'Ada', isBanned: false }) },
}));
jest.mock('../repositories/serverRepository', () => ({ serverRepository: {} }));
jest.mock('../services/notificationService', () => ({
  notificationService: { currentDevice: async () => null },
}));
jest.mock('../lib/supabase', () => ({
  supabase: {
    auth: {
      onAuthStateChange: () => ({ data: { subscription: { unsubscribe: () => {} } } }),
      startAutoRefresh: () => {},
      stopAutoRefresh: () => {},
    },
  },
}));

beforeEach(() => jest.useFakeTimers());
afterEach(() => jest.useRealTimers());

function Status() {
  return <Text>{useSession().state.status}</Text>;
}

test('after an offline start the login is retried until it works', async () => {
  const offline = new TypeError('Network request failed');
  mockGetUser.mockRejectedValue(offline);
  await render(
    <SessionProvider>
      <Status />
    </SessionProvider>,
  );
  await act(() => jest.advanceTimersByTimeAsync(0));
  expect(screen.getByText('error')).toBeTruthy();

  mockGetUser.mockResolvedValue({ id: 'u1' });
  await act(() => jest.advanceTimersByTimeAsync(10_000));

  expect(screen.getByText('signed-in')).toBeTruthy();
  const checks = mockGetUser.mock.calls.length;
  await act(() => jest.advanceTimersByTimeAsync(30_000));
  expect(mockGetUser).toHaveBeenCalledTimes(checks);
});
