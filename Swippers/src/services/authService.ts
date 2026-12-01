// Google and Facebook login through Supabase, in the phone's secure browser.
import type { SupabaseClient } from '@supabase/supabase-js';
import * as Linking from 'expo-linking';
import * as WebBrowser from 'expo-web-browser';

import { AppError, toAppError } from '../lib/errors';
import { supabase } from '../lib/supabase';
import type { AuthUser } from '../models/profile';

/** The supported login providers. */
export type Provider = 'google' | 'facebook';

type AuthDeps = {
  client: SupabaseClient;
  openBrowser(url: string, redirectUrl: string): Promise<{ type: string; url?: string }>;
  redirectUrl(): string;
};

// Parameters may come back after "?" or "#".
function readParams(url: string): URLSearchParams {
  return new URLSearchParams(url.slice(url.search(/[?#]|$/) + 1).replace(/#/g, '&'));
}

/** Creates the login service. */
export function createAuthService({ client, openBrowser, redirectUrl }: AuthDeps) {
  return {
    /** Runs the whole login. Closing the browser is "cancelled", not an error. */
    async signIn(provider: Provider): Promise<'signed-in' | 'cancelled'> {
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
});
