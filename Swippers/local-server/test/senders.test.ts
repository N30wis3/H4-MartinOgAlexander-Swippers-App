import assert from 'node:assert/strict';
import { test } from 'node:test';

import { createAndroidSender } from '../src/senders/android';
import { createIosSimulatorSender } from '../src/senders/iosSimulator';

const notification = { title: 'General', body: 'Maria: Hi' };
const phone = { platform: 'android', token: 't' } as const;

test('Android gets a high priority data message that expo-notifications can show', async () => {
  const sent: unknown[] = [];
  const send = createAndroidSender(async (message) => void sent.push(message));

  assert.equal(await send(phone, notification, 'room'), 'sent');

  assert.deepEqual(sent, [
    {
      token: 't',
      android: { priority: 'high' },
      data: {
        title: 'General',
        message: 'Maria: Hi',
        channelId: 'messages',
        body: '{"roomId":"room"}',
      },
    },
  ]);
});

for (const code of [
  'messaging/registration-token-not-registered',
  'messaging/invalid-registration-token',
]) {
  test(`${code} marks the device as gone`, async () => {
    const send = createAndroidSender(async () => Promise.reject({ code }));
    assert.equal(await send(phone, notification, 'room'), 'invalid-device');
  });
}

test('other Firebase failures are reported', async () => {
  const send = createAndroidSender(async () => Promise.reject({ code: 'messaging/internal-error' }));
  await assert.rejects(send(phone, notification, 'room'));
});

test('the iPhone Simulator is pushed to with simctl', async () => {
  const runs: { file: string; args: string[]; input: string }[] = [];
  const send = createIosSimulatorSender(async (file, args, input) => void runs.push({ file, args, input }));

  assert.equal(await send({ platform: 'ios-simulator' }, notification, 'room'), 'sent');

  assert.equal(runs[0].file, 'xcrun');
  assert.deepEqual(runs[0].args, ['simctl', 'push', 'booted', 'com.lolgaming-1316.Siwppers', '-']);
  assert.deepEqual(JSON.parse(runs[0].input), {
    aps: { alert: notification, sound: 'default' },
    body: { roomId: 'room' },
  });
});
