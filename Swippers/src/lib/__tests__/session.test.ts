import { resolveSession } from '../session';

const user = { id: 'u1' };
const profile = { id: 'u1', name: 'Ada', isBanned: false };

test('no saved login means signed out', async () => {
  const state = await resolveSession({ getUser: async () => null, ensureProfile: jest.fn() });
  expect(state).toEqual({ status: 'signed-out' });
});

test('a saved login with a profile is signed in', async () => {
  const state = await resolveSession({ getUser: async () => user, ensureProfile: async () => profile });
  expect(state).toEqual({ status: 'signed-in', profile });
});

test('a banned profile is reported as banned', async () => {
  const state = await resolveSession({
    getUser: async () => user,
    ensureProfile: async () => ({ ...profile, isBanned: true }),
  });
  expect(state).toEqual({ status: 'banned' });
});

test.each(['getUser', 'ensureProfile'])('starting offline (%s fails) offers a retry', async (failing) => {
  const fail = async (): Promise<never> => {
    throw new TypeError('Network request failed');
  };
  const state = await resolveSession({
    getUser: failing === 'getUser' ? fail : async () => user,
    ensureProfile: failing === 'ensureProfile' ? fail : async () => profile,
  });
  expect(state).toEqual({ status: 'error', message: expect.stringContaining('connection') });
});
