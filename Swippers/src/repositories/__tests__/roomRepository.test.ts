import { ROOM_IDS } from '../../config/rooms';
import { createRoomRepository } from '../roomRepository';
import { fakeClient, step } from './fakeClient';

test('joined rooms are limited to the chat app rooms of this user', async () => {
  const { client, calls } = fakeClient(() => ({ data: [{ chatroom_id: ROOM_IDS[0] }] }));

  const ids = await createRoomRepository(client).fetchJoinedRoomIds('u1');

  expect(ids).toEqual([ROOM_IDS[0]]);
  expect(step(calls[0], 'eq')).toEqual(['user_id', 'u1']);
  expect(step(calls[0], 'in')).toEqual(['chatroom_id', [...ROOM_IDS]]);
});
