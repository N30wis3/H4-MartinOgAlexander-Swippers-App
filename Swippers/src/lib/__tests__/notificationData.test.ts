import { ROOM_IDS } from '../../config/rooms';
import { roomIdFromNotification, roomIdOf } from '../notificationData';

const room = ROOM_IDS[0];
const response = (request: object) => ({ notification: { request } });

test('reads the room from the notification data', () => {
  expect(roomIdFromNotification(response({ content: { data: { roomId: room } } }))).toBe(room);
});

test('falls back to the raw Firebase data', () => {
  const trigger = { remoteMessage: { data: { body: JSON.stringify({ roomId: room }) } } };
  expect(roomIdFromNotification(response({ content: { data: {} }, trigger }))).toBe(room);
});

test.each([
  null,
  {},
  response({ content: { data: { roomId: 'unknown' } } }),
  response({ content: { data: { roomId: '../login' } } }),
  response({ content: {}, trigger: { remoteMessage: { data: { body: '{broken' } } } }),
])('ignores %o', (value) => {
  expect(roomIdFromNotification(value)).toBeNull();
});

test('a single notification can be read too', () => {
  expect(roomIdOf({ request: { content: { data: { roomId: room } } } })).toBe(room);
});
