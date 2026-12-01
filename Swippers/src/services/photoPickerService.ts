import * as ImagePicker from 'expo-image-picker';

import { AppError } from '../lib/errors';

/** A photo chosen by the user, ready to upload. */
export type PickedPhoto = { base64: string; mimeType: string };

/** Where a photo comes from. */
export type PhotoSource = 'camera' | 'library';

const OPTIONS: ImagePicker.ImagePickerOptions = {
  mediaTypes: ['images'],
  quality: 0.6,
  base64: true,
};

/** Opens the camera or the gallery. Returns null if the user closes it. */
export async function pickPhoto(source: PhotoSource): Promise<PickedPhoto | null> {
  // The system gallery picker needs no permission; the camera does.
  if (source === 'camera') {
    const permission = await ImagePicker.requestCameraPermissionsAsync();
    if (!permission.granted) {
      throw new AppError('permission', 'Allow camera access to take a photo.');
    }
  }

  const result =
    source === 'camera'
      ? await ImagePicker.launchCameraAsync(OPTIONS)
      : await ImagePicker.launchImageLibraryAsync(OPTIONS);
  if (result.canceled) return null;

  const base64 = result.assets[0]?.base64;
  if (!base64) throw new AppError('database', 'Could not read the photo.');
  // Below full quality the picker returns JPEG data, whatever the original was.
  return { base64, mimeType: 'image/jpeg' };
}
