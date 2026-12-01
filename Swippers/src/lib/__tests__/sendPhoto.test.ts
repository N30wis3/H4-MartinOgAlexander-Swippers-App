import { createPhotoSender } from '../sendPhoto';

const photo = { base64: 'aGk=', mimeType: 'image/jpeg' };

test('a photo is uploaded and then sent as a message', async () => {
  const upload = jest.fn(async () => 'u1/chat/a.jpg');
  const send = jest.fn(async () => {});

  await createPhotoSender({ upload, send })(photo);

  expect(upload).toHaveBeenCalledWith(photo);
  expect(send).toHaveBeenCalledWith({ kind: 'photo', path: 'u1/chat/a.jpg' });
});

test('retrying after a failed send does not upload again', async () => {
  const upload = jest.fn(async () => 'u1/chat/a.jpg');
  const send = jest.fn(async () => {}).mockRejectedValueOnce(new Error('offline'));
  const sendPhoto = createPhotoSender({ upload, send });

  await expect(sendPhoto(photo)).rejects.toThrow('offline');
  await sendPhoto(photo);

  expect(upload).toHaveBeenCalledTimes(1);
  expect(send).toHaveBeenCalledTimes(2);
});

test('retrying after a failed upload uploads again', async () => {
  const upload = jest.fn(async () => 'u1/chat/a.jpg').mockRejectedValueOnce(new Error('offline'));
  const send = jest.fn(async () => {});
  const sendPhoto = createPhotoSender({ upload, send });

  await expect(sendPhoto(photo)).rejects.toThrow('offline');
  await sendPhoto(photo);

  expect(upload).toHaveBeenCalledTimes(2);
  expect(send).toHaveBeenCalledTimes(1);
});
