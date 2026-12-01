import { ROOM_IDS } from '../../config/rooms';
import { AppError } from '../errors';
import { loadRooms } from '../loadRooms';

const unreachable = new AppError('server-unreachable', 'Start the local server on your Mac, then try again.');

function setup(joined: string[], join: () => Promise<void> = async () => {}) {
  let member = [...joined];
  const deps = {
    fetchJoinedRoomIds: jest.fn(async () => member),
    join: jest.fn(async () => {
      await join();
      member = [...ROOM_IDS];
    }),
    fetchNewestPerRoom: jest.fn(async () => ({
      [ROOM_IDS[2]]: {
        id: 'm',
        roomId: ROOM_IDS[2],
        senderId: 'u',
        sentAt: '2026-12-01T09:00:00+00:00',
        content: { kind: 'text' as const, text: 'x' },
      },
    })),
  };
  return deps;
}
const names = (rooms: { room: { name: string } }[]) => rooms.map((r) => r.room.name);

test('a member of every room does not need the server', async () => {
  const deps = setup([...ROOM_IDS]);
  await loadRooms('u1', deps);
  expect(deps.join).not.toHaveBeenCalled();
});

test('a new user joins once and sees the rooms sorted by newest message', async () => {
  const deps = setup([]);
  const rooms = await loadRooms('u1', deps);
  expect(deps.join).toHaveBeenCalledTimes(1);
  expect(names(rooms)).toEqual(['Memes', 'General', 'Training', 'Help']);
});

test('a new user without the server gets the explanation, not an empty list', async () => {
  const deps = setup([], async () => {
    throw unreachable;
  });
  await expect(loadRooms('u1', deps)).rejects.toBe(unreachable);
});

test('rooms already joined are listed when the server is off', async () => {
  const deps = setup([ROOM_IDS[0], ROOM_IDS[1]], async () => {
    throw unreachable;
  });
  await expect(loadRooms('u1', deps).then(names)).resolves.toEqual(['General', 'Training']);
});

test('joining that gives no membership is reported', async () => {
  const deps = { ...setup([]), join: jest.fn(async () => {}) };
  await expect(loadRooms('u1', deps)).rejects.toMatchObject({ code: 'database' });
});
