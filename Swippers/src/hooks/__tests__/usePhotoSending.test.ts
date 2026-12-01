import { act, renderHook } from '@testing-library/react-native';
import { Alert, Linking } from 'react-native';

import { AppError } from '../../lib/errors';
import { usePhotoSending } from '../usePhotoSending';

const mockPick = jest.fn();
const mockUpload = jest.fn();
jest.mock('../../services/photoPickerService', () => ({ pickPhoto: (s: string) => mockPick(s) }));
jest.mock('../../repositories/photoRepository', () => ({
  photoRepository: { upload: (...args: unknown[]) => mockUpload(...args) },
}));
const mockChoose = jest.fn();
jest.mock('../../components/photoSourceMenu', () => ({
  choosePhotoSource: (choose: (s: string) => void) => mockChoose(choose),
}));

const alert = jest.spyOn(Alert, 'alert').mockImplementation(() => {});
const openSettings = jest.spyOn(Linking, 'openSettings').mockResolvedValue(undefined);
const photo = { base64: 'aGk=', mimeType: 'image/jpeg' };

beforeEach(() => {
  jest.clearAllMocks();
  mockChoose.mockImplementation((choose) => choose('library'));
});

async function addPhoto(send = jest.fn(async () => {})) {
  const hook = await renderHook(() => usePhotoSending('u1', send));
  await act(async () => hook.result.current.addPhoto());
  return { hook, send };
}

test('a picked photo is uploaded and sent', async () => {
  mockPick.mockResolvedValue(photo);
  mockUpload.mockResolvedValue('u1/chat/a.jpg');

  const { send, hook } = await addPhoto();

  expect(mockUpload).toHaveBeenCalledWith('u1', photo);
  expect(send).toHaveBeenCalledWith({ kind: 'photo', path: 'u1/chat/a.jpg' });
  expect(hook.result.current.busy).toBe(false);
});

test('closing the picker sends nothing', async () => {
  mockPick.mockResolvedValue(null);
  const { send } = await addPhoto();
  expect(send).not.toHaveBeenCalled();
  expect(alert).not.toHaveBeenCalled();
});

test('a refused permission offers the settings', async () => {
  mockPick.mockRejectedValue(new AppError('permission', 'Allow camera access to take a photo.'));

  await addPhoto();

  const [, message, buttons] = alert.mock.calls[0];
  expect(message).toBe('Allow camera access to take a photo.');
  buttons!.find((b) => b.text === 'Open settings')!.onPress!();
  expect(openSettings).toHaveBeenCalled();
});

test('a failed send offers a retry that does not upload again', async () => {
  mockPick.mockResolvedValue(photo);
  mockUpload.mockResolvedValue('u1/chat/a.jpg');
  const send = jest.fn(async () => {}).mockRejectedValueOnce(new Error('Could not send the message.'));

  await addPhoto(send);
  const [title, , buttons] = alert.mock.calls[0];
  expect(title).toBe('Photo not sent');
  await act(async () => buttons!.find((b) => b.text === 'Retry')!.onPress!());

  expect(send).toHaveBeenCalledTimes(2);
  expect(mockUpload).toHaveBeenCalledTimes(1);
});
