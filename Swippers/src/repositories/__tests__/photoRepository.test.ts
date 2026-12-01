import type { SupabaseClient } from '@supabase/supabase-js';

import { parseContent, serializeContent } from '../../lib/messageContent';
import { createPhotoRepository } from '../photoRepository';

function setup(error: unknown = null) {
  const upload = jest.fn(async () => ({ error }));
  const from = jest.fn(() => ({
    upload,
    getPublicUrl: (path: string) => ({ data: { publicUrl: `url/${path}` } }),
  }));
  const repo = createPhotoRepository({ storage: { from } } as unknown as SupabaseClient);
  return { repo, upload, from };
}

test('a photo goes into the sender own chat folder in the pictures bucket', async () => {
  const { repo, upload, from } = setup();

  const path = await repo.upload('u1', { base64: 'aGk=', mimeType: 'image/jpeg' });

  expect(path).toMatch(/^u1\/chat\/[\w.-]+\.jpg$/);
  expect(parseContent(serializeContent({ kind: 'photo', path }), 'u1')).toEqual({ kind: 'photo', path });
  expect(from).toHaveBeenCalledWith('pictures');
  const [uploaded, bytes, options] = upload.mock.calls[0] as unknown as [string, ArrayBuffer, object];
  expect(uploaded).toBe(path);
  expect(new TextDecoder().decode(bytes)).toBe('hi');
  expect(options).toEqual({ contentType: 'image/jpeg' });
});

test.each([
  ['image/png', 'png'],
  ['image/heic', 'heic'],
  ['image/svg+xml', 'svg'],
])('%s is stored as .%s', async (mimeType, extension) => {
  const path = await setup().repo.upload('u1', { base64: 'aGk=', mimeType });
  expect(path.endsWith(`.${extension}`)).toBe(true);
});

test('a failed upload is reported', async () => {
  const { repo } = setup({ message: 'nope' });
  await expect(repo.upload('u1', { base64: 'aGk=', mimeType: 'image/jpeg' })).rejects.toMatchObject({
    message: 'Could not upload the photo.',
  });
});

test('the photo address is the public one', () => {
  expect(setup().repo.url('u1/chat/a.jpg')).toBe('url/u1/chat/a.jpg');
});
