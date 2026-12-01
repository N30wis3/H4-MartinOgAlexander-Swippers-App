import * as ImagePicker from 'expo-image-picker';

import { pickPhoto } from '../photoPickerService';

jest.mock('expo-image-picker', () => ({
  requestCameraPermissionsAsync: jest.fn(),
  launchCameraAsync: jest.fn(),
  launchImageLibraryAsync: jest.fn(),
}));
const picker = jest.mocked(ImagePicker);
beforeEach(() => jest.clearAllMocks());

const picked = { canceled: false, assets: [{ base64: 'aGk=', mimeType: 'image/png', uri: 'file://a' }] };

test('the gallery opens without asking for permission and returns JPEG data', async () => {
  picker.launchImageLibraryAsync.mockResolvedValue(picked as never);

  await expect(pickPhoto('library')).resolves.toEqual({ base64: 'aGk=', mimeType: 'image/jpeg' });

  expect(picker.requestCameraPermissionsAsync).not.toHaveBeenCalled();
  expect(picker.launchImageLibraryAsync).toHaveBeenCalledWith({
    mediaTypes: ['images'],
    quality: 0.6,
    base64: true,
  });
});

test('the camera is used after permission is given', async () => {
  picker.requestCameraPermissionsAsync.mockResolvedValue({ granted: true } as never);
  picker.launchCameraAsync.mockResolvedValue(picked as never);

  await expect(pickPhoto('camera')).resolves.toMatchObject({ base64: 'aGk=' });
});

test('refused camera permission is a permission error', async () => {
  picker.requestCameraPermissionsAsync.mockResolvedValue({ granted: false } as never);

  await expect(pickPhoto('camera')).rejects.toMatchObject({ code: 'permission' });
  expect(picker.launchCameraAsync).not.toHaveBeenCalled();
});

test('closing the picker gives nothing', async () => {
  picker.launchImageLibraryAsync.mockResolvedValue({ canceled: true, assets: null });
  await expect(pickPhoto('library')).resolves.toBeNull();
});
