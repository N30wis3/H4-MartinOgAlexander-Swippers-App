import type { AuthUser, Profile } from '../models/profile';
import { toAppError } from './errors';

/** Who is using the app. `error` keeps the saved login so it can be retried. */
export type SessionState =
  | { status: 'signed-out' }
  | { status: 'signed-in'; profile: Profile }
  | { status: 'banned' }
  | { status: 'error'; message: string };

/** What is needed to work out the session. */
export type SessionDeps = {
  getUser(): Promise<AuthUser | null>;
  ensureProfile(user: AuthUser): Promise<Profile>;
};

/** Reads the saved login and makes sure the user has a profile. */
export async function resolveSession({ getUser, ensureProfile }: SessionDeps): Promise<SessionState> {
  try {
    const user = await getUser();
    if (!user) return { status: 'signed-out' };

    const profile = await ensureProfile(user);
    return profile.isBanned ? { status: 'banned' } : { status: 'signed-in', profile };
  } catch (error) {
    return { status: 'error', message: toAppError(error, 'Could not load your profile.').message };
  }
}
