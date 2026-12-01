import type { SupabaseClient } from '@supabase/supabase-js';
import { decode } from 'base64-arraybuffer';

import { toAppError } from '../lib/errors';
import { supabase } from '../lib/supabase';
import type { PickedPhoto } from '../services/photoPickerService';

const BUCKET = 'pictures';

/** Chat photos in Storage. */
export function createPhotoRepository(client: SupabaseClient) {
  return {
    /** Uploads into the user's own chat folder and returns the path. */
    async upload(userId: string, photo: PickedPhoto): Promise<string> {
      const subtype = photo.mimeType.split('/')[1]?.split('+')[0] ?? 'jpeg';
      const extension = subtype === 'jpeg' ? 'jpg' : subtype;
      const random = Math.random().toString(36).slice(2, 8);
      const path = `${userId}/chat/${Date.now()}-${random}.${extension}`;

      const { error } = await client.storage
        .from(BUCKET)
        .upload(path, decode(photo.base64), { contentType: photo.mimeType });
      if (error) throw toAppError(error, 'Could not upload the photo.');
      return path;
    },

    /** The address a stored photo can be shown from. */
    url(path: string): string {
      return client.storage.from(BUCKET).getPublicUrl(path).data.publicUrl;
    },
  };
}

/** The photo repository of the app. */
export const photoRepository = createPhotoRepository(supabase);
