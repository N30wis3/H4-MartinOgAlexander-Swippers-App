import type { SupabaseClient } from '@supabase/supabase-js';

import { createAuthService } from '../authService';

function setup(result: { type: string; url?: string }, world = { online: true, saved: false }) {
  const auth = {
    signInWithOAuth: jest.fn(async () => ({ data: { url: 'https://provider.test' }, error: null })),
    exchangeCodeForSession: jest.fn(async () => ({ error: null })),
    signOut: jest.fn(async () => ({ error: null })),
    getSession: jest.fn(),
  };
  const openBrowser = jest.fn(async () => result);
  const forgetFailedRefresh = jest.fn();
  const service = createAuthService({
    client: { auth } as unknown as SupabaseClient,
    openBrowser,
    redirectUrl: () => 'siwppers://auth-callback',
    isReachable: async () => world.online,
    hasSavedLogin: async () => world.saved,
    forgetFailedRefresh,
  });
  return { auth, openBrowser, service, forgetFailedRefresh };
}
const back = (query: string) => ({ type: 'success', url: `siwppers://auth-callback${query}` });

test('a returned code signs the user in', async () => {
  const { auth, openBrowser, service } = setup(back('?code=abc'));

  await expect(service.signIn('google')).resolves.toBe('signed-in');

  expect(auth.signInWithOAuth).toHaveBeenCalledWith({
    provider: 'google',
    options: { redirectTo: 'siwppers://auth-callback', skipBrowserRedirect: true },
  });
  expect(openBrowser).toHaveBeenCalledWith('https://provider.test', 'siwppers://auth-callback');
  expect(auth.exchangeCodeForSession).toHaveBeenCalledWith('abc');
});

test.each([
  [{ type: 'cancel' }],
  [{ type: 'dismiss' }],
  [back('?error=access_denied')],
])('closing or denying the login is a cancel, not a failure (%o)', async (result) => {
  const { auth, service } = setup(result);
  await expect(service.signIn('facebook')).resolves.toBe('cancelled');
  expect(auth.exchangeCodeForSession).not.toHaveBeenCalled();
});

test.each([
  back('?error=server_error&error_description=Provider+is+broken'),
  back('#error=server_error&error_description=Provider+is+broken'),
])('a provider error is thrown with its description', async (result) => {
  await expect(setup(result).service.signIn('google')).rejects.toMatchObject({
    code: 'auth',
    message: 'Provider is broken',
  });
});

test('returning without a code is a failure', async () => {
  await expect(setup(back('')).service.signIn('google')).rejects.toMatchObject({ code: 'auth' });
});

test('the saved user is read from the session', async () => {
  const { auth, service } = setup({ type: 'cancel' });
  auth.getSession.mockResolvedValue({
    data: {
      session: {
        user: { id: 'u1', email: 'a@x.test', user_metadata: { name: 'Ada', picture: 'https://p.test/a' } },
      },
    },
    error: null,
  });

  await expect(service.getUser()).resolves.toEqual({
    id: 'u1',
    email: 'a@x.test',
    fullName: 'Ada',
    pictureUrl: 'https://p.test/a',
  });
});

test('a session that cannot be refreshed offline is an error, not signed out', async () => {
  const { auth, service } = setup({ type: 'cancel' });
  auth.getSession.mockResolvedValue({
    data: { session: null },
    error: { name: 'AuthRetryableFetchError', message: 'x' },
  });

  await expect(service.getUser()).rejects.toMatchObject({ code: 'network' });
  expect(auth.signOut).not.toHaveBeenCalled();
});

test('logging in without a connection is a failure, and no browser opens', async () => {
  const { openBrowser, service } = setup({ type: 'cancel' }, { online: false, saved: false });

  await expect(service.signIn('google')).rejects.toMatchObject({
    code: 'network',
    message: 'No connection. Check your internet and try again.',
  });
  expect(openBrowser).not.toHaveBeenCalled();
});

test('starting offline with a saved login fails at once, without renewing it', async () => {
  const { auth, service } = setup({ type: 'cancel' }, { online: false, saved: true });

  await expect(service.getUser()).rejects.toMatchObject({ code: 'network' });
  expect(auth.getSession).not.toHaveBeenCalled();
});

test('offline without a saved login is simply signed out', async () => {
  const { auth, service } = setup({ type: 'cancel' }, { online: false, saved: false });
  auth.getSession.mockResolvedValue({ data: { session: null }, error: null });
  await expect(service.getUser()).resolves.toBeNull();
});

test('back online, an earlier failed renewal is forgotten before the login is read', async () => {
  const { auth, service, forgetFailedRefresh } = setup({ type: 'cancel' }, { online: true, saved: true });
  auth.getSession.mockResolvedValue({ data: { session: null }, error: null });

  await service.getUser();

  expect(forgetFailedRefresh.mock.invocationCallOrder[0]).toBeLessThan(
    auth.getSession.mock.invocationCallOrder[0],
  );
});
