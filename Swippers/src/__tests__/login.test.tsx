import { fireEvent, render, screen } from '@testing-library/react-native';
import { Alert } from 'react-native';

import LoginScreen from '../app/login';

const mockSignIn = jest.fn();
jest.mock('../hooks/useSession', () => ({ useSession: () => ({ signIn: mockSignIn }) }));

const alert = jest.spyOn(Alert, 'alert').mockImplementation(() => {});
beforeEach(() => jest.clearAllMocks());

test.each([
  ['Continue with Google', 'google'],
  ['Continue with Facebook', 'facebook'],
])('%s starts that login', async (label, provider) => {
  mockSignIn.mockResolvedValue(undefined);
  await render(<LoginScreen />);

  await fireEvent.press(screen.getByRole('button', { name: label }));

  expect(mockSignIn).toHaveBeenCalledWith(provider);
  expect(alert).not.toHaveBeenCalled();
});

test('a failed login shows a dialog', async () => {
  mockSignIn.mockRejectedValue(new Error('Provider is broken'));
  await render(<LoginScreen />);

  await fireEvent.press(screen.getByRole('button', { name: 'Continue with Google' }));

  expect(alert).toHaveBeenCalledWith('Login failed', 'Provider is broken');
});
