import type { SupabaseClient } from '@supabase/supabase-js';

import { createProfileRepository } from '../profileRepository';
import { fakeClient, step, type Call, type Result } from './fakeClient';

type World = {
  user?: { fornavn: string; efternavn: string; is_banned: boolean };
  hasPicture?: boolean;
  insert?: () => Result;
};

function setup(world: World, download = jest.fn(async () => ({
  ok: true,
  arrayBuffer: async () => new ArrayBuffer(8),
  headers: { get: () => 'image/png' },
}))) {
  const respond = (call: Call): Result => {
    const writing = step(call, 'insert') !== undefined;
    if (call.table === 'users') {
      if (writing) return world.insert?.() ?? {};
      return { data: world.user ?? null };
    }
    if (call.table === 'picture_types') return { data: { id: 1 } };
    if (call.table === 'pictures' && !writing) return { data: world.hasPicture ? [{ id: 'p' }] : [] };
    return {};
  };
  const { client, calls } = fakeClient(respond);
  const upload = jest.fn(async () => ({ error: null }));
  const bucket = {
    upload,
    getPublicUrl: (path: string) => ({ data: { publicUrl: `https://files.test/${path}` } }),
  };
  Object.assign(client, { storage: { from: () => bucket } });
  const repo = createProfileRepository(client as SupabaseClient, download);
  const writes = (table: string) =>
    calls.filter((c) => c.table === table && (step(c, 'insert') || step(c, 'update')));
  return { repo, calls, writes, upload, download };
}
const auth = { id: 'u1', email: 'ada@x.test', fullName: 'Ada Lovelace', pictureUrl: 'https://p.test/a' };

test('an existing profile is never changed', async () => {
  const { repo, writes } = setup({
    user: { fornavn: 'Old', efternavn: 'Name', is_banned: false },
    hasPicture: true,
  });

  await expect(repo.ensureProfile(auth)).resolves.toEqual({ id: 'u1', name: 'Old Name', isBanned: false });
  expect(writes('users')).toHaveLength(0);
  expect(writes('pictures')).toHaveLength(0);
});

test('a new user gets a profile and the provider picture', async () => {
  const { repo, writes, upload } = setup({});

  const profile = await repo.ensureProfile(auth);

  expect(profile).toEqual({ id: 'u1', name: 'Ada Lovelace', isBanned: false });
  expect(step(writes('users')[0], 'insert')).toEqual([
    { id: 'u1', fornavn: 'Ada', efternavn: 'Lovelace', username: expect.stringMatching(/^adalovelace_/) },
  ]);
  expect(upload).toHaveBeenCalledWith(
    expect.stringMatching(/^u1\/profile-\d+\.png$/),
    expect.any(ArrayBuffer),
    { contentType: 'image/png' },
  );
  expect(step(writes('pictures')[0], 'insert')).toEqual([
    { user_id: 'u1', picture_type_id: 1, storage_path: expect.stringMatching(/^u1\/profile-/) },
  ]);
});

test('a taken username is retried with another one', async () => {
  let attempts = 0;
  const { repo, writes } = setup({
    hasPicture: true,
    insert: () => (++attempts < 3 ? { error: { code: '23505', message: 'duplicate' } } : {}),
  });

  await repo.ensureProfile(auth);

  const names = writes('users').map((c) => (step(c, 'insert') as [{ username: string }])[0].username);
  expect(new Set(names).size).toBe(3);
});

test('a failed picture download does not stop the login', async () => {
  const { repo } = setup({}, jest.fn(async () => {
    throw new Error('offline');
  }));
  await expect(repo.ensureProfile(auth)).resolves.toMatchObject({ id: 'u1' });
});

test('a banned user is reported and gets nothing new', async () => {
  const { repo, upload } = setup({ user: { fornavn: 'A', efternavn: '', is_banned: true } });
  await expect(repo.ensureProfile(auth)).resolves.toMatchObject({ isBanned: true, name: 'A' });
  expect(upload).not.toHaveBeenCalled();
});

test('senders get their name and newest profile picture', async () => {
  const { client } = fakeClient((call) => {
    if (call.table === 'users') {
      return { data: [{ id: 'a', fornavn: 'Ada', efternavn: 'L' }, { id: 'b', fornavn: '', efternavn: '' }] };
    }
    if (call.table === 'picture_types') return { data: { id: 1 } };
    return { data: [{ user_id: 'a', storage_path: 'new.jpg' }, { user_id: 'a', storage_path: 'old.jpg' }] };
  });
  Object.assign(client, {
    storage: { from: () => ({ getPublicUrl: (p: string) => ({ data: { publicUrl: `url/${p}` } }) }) },
  });

  const senders = await createProfileRepository(client, jest.fn()).fetchSenders(['a', 'b']);

  expect(senders.get('a')).toEqual({ id: 'a', name: 'Ada L', avatarUrl: 'url/new.jpg' });
  expect(senders.get('b')).toEqual({ id: 'b', name: 'User', avatarUrl: null });
});
