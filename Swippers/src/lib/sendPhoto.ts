import type { MessageContent } from '../models/message';
import type { PickedPhoto } from '../services/photoPickerService';

type SendPhotoDeps = {
  upload(photo: PickedPhoto): Promise<string>;
  send(content: MessageContent): Promise<void>;
};

/** Sends photos. Retrying the same photo reuses an upload that already worked. */
export function createPhotoSender({ upload, send }: SendPhotoDeps) {
  const uploaded = new WeakMap<PickedPhoto, string>();

  return async function sendPhoto(photo: PickedPhoto): Promise<void> {
    const path = uploaded.get(photo) ?? (await upload(photo));
    uploaded.set(photo, path);
    await send({ kind: 'photo', path });
  };
}
