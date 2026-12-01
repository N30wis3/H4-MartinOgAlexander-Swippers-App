import { findRoom, ROOM_IDS, ROOMS } from '../rooms';

test('there are four rooms with unique fixed ids', () => {
  expect(ROOMS.map((r) => r.name)).toEqual(['General', 'Training', 'Memes', 'Help']);
  expect(new Set(ROOM_IDS).size).toBe(4);
  expect(findRoom('6b1f0c2e-7d34-4a8e-9c11-2f5a1e7b9d01')?.name).toBe('General');
  expect(findRoom('nope')).toBeUndefined();
});
