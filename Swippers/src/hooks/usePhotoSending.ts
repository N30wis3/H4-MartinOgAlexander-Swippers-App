import { useMemo, useState } from 'react';
import { Alert, Linking } from 'react-native';

import { choosePhotoSource } from '../components/photoSourceMenu';
import { toAppError } from '../lib/errors';
import { createPhotoSender } from '../lib/sendPhoto';
import type { MessageContent } from '../models/message';
import { photoRepository } from '../repositories/photoRepository';
import { pickPhoto, type PhotoSource, type PickedPhoto } from '../services/photoPickerService';

/** Picking and sending a photo, with dialogs for refused access and failures. */
export function usePhotoSending(userId: string, send: (content: MessageContent) => Promise<void>) {
  const [busy, setBusy] = useState(false);
  const sendPhoto = useMemo(
    () =>
      createPhotoSender({
        upload: (photo) => photoRepository.upload(userId, photo),
        send,
      }),
    [userId, send],
  );

  async function deliver(photo: PickedPhoto) {
    setBusy(true);
    try {
      await sendPhoto(photo);
    } catch (error) {
      Alert.alert('Photo not sent', toAppError(error, 'Could not send the photo.').message, [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Retry', onPress: () => void deliver(photo) },
      ]);
    } finally {
      setBusy(false);
    }
  }

  async function pickAndDeliver(source: PhotoSource) {
    try {
      const photo = await pickPhoto(source);
      if (photo) await deliver(photo);
    } catch (error) {
      const failure = toAppError(error, 'Could not open the photo.');
      Alert.alert(
        'Photo not added',
        failure.message,
        failure.code === 'permission'
          ? [
              { text: 'Cancel', style: 'cancel' },
              { text: 'Open settings', onPress: () => void Linking.openSettings() },
            ]
          : undefined,
      );
    }
  }

  return {
    busy,
    addPhoto: () => choosePhotoSource((source) => void pickAndDeliver(source)),
  };
}
