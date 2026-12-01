import { act, renderHook } from '@testing-library/react-native';
import { Alert, Linking } from 'react-native';

import { ROOMS } from '../../config/rooms';
import { AppError } from '../../lib/errors';
import { useRoomNotifications } from '../useRoomNotifications';

const mockChoices = new Map<string, boolean>();
const mockRegister = jest.fn();
const mockSupported = jest.fn();
const mockSetChoice = jest.fn();
jest.mock('expo-router', () => ({ useFocusEffect: () => {} }));
jest.mock('../../repositories/choiceRepository', () => ({
  choiceRepository: {
    get: async (_u: string, room: string) => mockChoices.get(room),
    set: async (_u: string, room: string, value: boolean) => void mockChoices.set(room, value),
    saveDevice: async () => {},
  },
}));
jest.mock('../../repositories/serverRepository', () => ({
  serverRepository: { setChoice: (...args: unknown[]) => mockSetChoice(...args) },
}));
jest.mock('../../services/notificationService', () => ({
  notificationService: { registerDevice: () => mockRegister(), isSupported: () => mockSupported() },
  setOpenRoom: () => {},
}));

const alert = jest.spyOn(Alert, 'alert').mockImplementation(() => {});
const openSettings = jest.spyOn(Linking, 'openSettings').mockResolvedValue(undefined);
const room = ROOMS[0];

beforeEach(() => {
  jest.clearAllMocks();
  mockChoices.clear();
  mockSupported.mockReturnValue(true);
  mockRegister.mockResolvedValue({ platform: 'ios-simulator' });
  mockSetChoice.mockResolvedValue(undefined);
});

const open = () => renderHook(() => useRoomNotifications('u1', room));
const press = (call: number, label: string) =>
  act(async () => alert.mock.calls[call][2]!.find((b) => b.text === label)!.onPress!());

test('after the first message the user is asked, and Yes saves the choice', async () => {
  const hook = await open();
  await act(() => hook.result.current.askAfterSend());

  expect(alert.mock.calls[0][0]).toBe('Get notifications from General?');
  await press(0, 'Yes');

  expect(mockSetChoice).toHaveBeenCalledWith(room.id, true, { platform: 'ios-simulator' });
  expect(hook.result.current.enabled).toBe(true);
});

test('an answered room is not asked again', async () => {
  const hook = await open();
  await act(() => hook.result.current.askAfterSend());
  await press(0, 'No');
  alert.mockClear();

  await act(() => hook.result.current.askAfterSend());

  expect(alert).not.toHaveBeenCalled();
});

test('two quick sends ask only once', async () => {
  const hook = await open();
  await act(async () => {
    await Promise.all([hook.result.current.askAfterSend(), hook.result.current.askAfterSend()]);
  });
  expect(alert).toHaveBeenCalledTimes(1);
});

test('nobody is asked where notifications cannot work', async () => {
  mockSupported.mockReturnValue(false);
  const hook = await open();
  await act(() => hook.result.current.askAfterSend());
  expect(alert).not.toHaveBeenCalled();
});

test('the bell turns notifications on and off', async () => {
  const hook = await open();
  await act(async () => hook.result.current.toggle());
  expect(hook.result.current.enabled).toBe(true);
  await act(async () => hook.result.current.toggle());
  expect(hook.result.current.enabled).toBe(false);
});

test('a server that is off is explained and nothing is saved', async () => {
  mockSetChoice.mockRejectedValue(
    new AppError('server-unreachable', 'Start the local server on your Mac, then try again.'),
  );
  const hook = await open();
  await act(async () => hook.result.current.toggle());

  expect(alert).toHaveBeenCalledWith(
    'Notifications not saved',
    'Start the local server on your Mac, then try again.',
  );
  expect(mockChoices.size).toBe(0);
});

test('refused permission offers the settings', async () => {
  mockRegister.mockResolvedValue('denied');
  const hook = await open();
  await act(async () => hook.result.current.toggle());

  expect(alert.mock.calls[0][0]).toBe('Notifications are off');
  await press(0, 'Open settings');
  expect(openSettings).toHaveBeenCalled();
});
