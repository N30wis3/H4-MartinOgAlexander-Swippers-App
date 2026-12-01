import { render, screen } from '@testing-library/react-native';

import RootLayout from '../app/_layout';

const mockState = jest.fn();
jest.mock('../hooks/useSession', () => ({
  SessionProvider: ({ children }: { children: React.ReactNode }) => children,
  useSession: () => ({ state: mockState(), retry: jest.fn() }),
}));
jest.mock('../hooks/useNotificationNavigation', () => ({ useNotificationNavigation: () => {} }));
jest.mock('../services/notificationService', () => ({ configureForegroundNotifications: () => {} }));
jest.mock('expo-router', () => ({
  DarkTheme: { colors: {} },
  DefaultTheme: { colors: {} },
  ThemeProvider: ({ children }: { children: React.ReactNode }) => children,
  Stack: () => null,
}));
jest.mock('expo-splash-screen', () => ({ preventAutoHideAsync: () => {}, hideAsync: () => {} }));

test('while the login is checked again, a spinner shows instead of a blank screen', async () => {
  mockState.mockReturnValue({ status: 'loading' });
  await render(<RootLayout />);
  expect(screen.getByLabelText('Loading')).toBeTruthy();
});

test('a failed check says that it retries by itself', async () => {
  mockState.mockReturnValue({ status: 'error', message: 'No connection.' });
  await render(<RootLayout />);
  expect(screen.getByText('No connection. Retrying automatically.')).toBeTruthy();
});
