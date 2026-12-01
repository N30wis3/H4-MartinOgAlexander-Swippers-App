// Google and Facebook login through Supabase, in the phone's secure browser.
import AsyncStorage from '@react-native-async-storage/async-storage';
import type { SupabaseClient } from '@supabase/supabase-js';
import * as Linking from 'expo-linking';
import * as WebBrowser from 'expo-web-browser';

import { supabaseSettings } from '../config/env';
import { AppError, toAppError } from '../lib/errors';
import { forgetFailedRefresh } from '../lib/forgetFailedRefresh';
import { createReachabilityCheck } from '../lib/reachability';
import { AUTH_STORAGE_KEY, supabase } from '../lib/supabase';
import type { AuthUser } from '../models/profile';

/** The supported login providers. */
export type Provider = 'google' | 'facebook';

type AuthDeps = {
  client: SupabaseClient;
  openBrowser(url: string, redirectUrl: string): Promise<{ type: string; url?: string }>;
  redirectUrl(): string;
  isReachable(): Promise<boolean>;
  hasSavedLogin(): Promise<boolean>;
  forgetFailedRefresh(): void;
};

const offline = () => new AppError('network', 'No connection. Check your internet and try again.');

// Parameters may come back after "?" or "#".
function readParams(url: string): URLSearchParams {
  return new URLSearchParams(url.slice(url.search(/[?#]|$/) + 1).replace(/#/g, '&'));
}

/** Creates the login service. */
export function createAuthService(deps: AuthDeps) {
  const { client, openBrowser, redirectUrl, isReachable } = deps;

  return {
    /** Runs the whole login. Closing the browser is "cancelled", not an error. */
    async signIn(provider: Provider): Promise<'signed-in' | 'cancelled'> {
      // Without this check the browser would just show an error page, and
      // closing it would look like a cancelled login.
      if (!(await isReachable())) throw offline();

      const redirectTo = redirectUrl();
      const { data, error } = await client.auth.signInWithOAuth({
        provider,
        options: { redirectTo, skipBrowserRedirect: true },
      });
      if (error || !data.url) throw toAppError(error, 'Could not start the login.');

      const result = await openBrowser(data.url, redirectTo);
      if (result.type !== 'success' || !result.url) return 'cancelled';

      const params = readParams(result.url);
      const failure = params.get('error');
      if (failure === 'access_denied') return 'cancelled';
      if (failure) throw new AppError('auth', params.get('error_description') ?? failure);

      const code = params.get('code');
      if (!code) throw new AppError('auth', 'The login did not return to the app correctly.');

      const exchange = await client.auth.exchangeCodeForSession(code);
      if (exchange.error) throw toAppError(exchange.error, 'Could not finish the login.');
      return 'signed-in';
    },

    /** Forgets the saved login. */
    async signOut(): Promise<void> {
      const { error } = await client.auth.signOut();
      if (error) throw toAppError(error, 'Could not sign out.');
    },

    /** The saved login, or null. Throws when it cannot be checked, e.g. offline. */
    async getUser(): Promise<AuthUser | null> {
      // A saved login may need renewing, which takes very long without a
      // connection, so that is checked first.
      if (await deps.hasSavedLogin()) {
        if (!(await isReachable())) throw offline();
        deps.forgetFailedRefresh();
      }
      const { data, error } = await client.auth.getSession();
      if (error) throw toAppError(error, 'Could not check your login.');
      const user = data.session?.user;
      if (!user) return null;

      const details = user.user_metadata ?? {};
      return {
        id: user.id,
        email: user.email,
        fullName: details.full_name ?? details.name,
        pictureUrl: details.avatar_url ?? details.picture,
      };
    },
  };
}

/** The login service of the app. */
export const authService = createAuthService({
  client: supabase,
  openBrowser: (url, redirect) => WebBrowser.openAuthSessionAsync(url, redirect),
  redirectUrl: () => Linking.createURL('auth-callback'),
  isReachable: createReachabilityCheck({
    ...supabaseSettings(),
    fetchImpl: (input, init) => fetch(input, init),
  }),
  hasSavedLogin: async () => (await AsyncStorage.getItem(AUTH_STORAGE_KEY)) !== null,
  forgetFailedRefresh: () => forgetFailedRefresh(supabase.auth),
});
