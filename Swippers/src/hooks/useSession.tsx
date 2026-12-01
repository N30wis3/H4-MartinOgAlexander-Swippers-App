import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { Alert, AppState } from 'react-native';

import { toAppError } from '../lib/errors';
import { startPolling } from '../lib/polling';
import { releaseDevice, syncDevice } from '../lib/roomChoice';
import { resolveSession, type SessionState } from '../lib/session';
import { singleFlight } from '../lib/singleFlight';
import { supabase } from '../lib/supabase';
import { choiceRepository } from '../repositories/choiceRepository';
import { profileRepository } from '../repositories/profileRepository';
import { serverRepository } from '../repositories/serverRepository';
import { authService, type Provider } from '../services/authService';
import { notificationService } from '../services/notificationService';

const RETRY_INTERVAL_MS = 10_000;

type Session = {
  state: SessionState | { status: 'loading' };
  signIn(provider: Provider): Promise<void>;
  signOut(): Promise<void>;
  retry(): void;
};

const SessionContext = createContext<Session | null>(null);

/** Keeps track of the login for the whole app. */
export function SessionProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<Session['state']>({ status: 'loading' });
  // Only the newest check may change the state.
  const latest = useRef(0);

  const refresh = useCallback(async () => {
    const check = ++latest.current;
    const next = await resolveSession({
      getUser: authService.getUser,
      ensureProfile: profileRepository.ensureProfile,
    });
    if (check !== latest.current) return;

    if (next.status === 'banned') {
      Alert.alert('Account blocked', 'This account is banned.');
      await authService.signOut().catch(() => {});
      setState({ status: 'signed-out' });
      return;
    }
    setState(next);
  }, []);

  useEffect(() => {
    // The state is only set after the saved login has been read, not during the effect.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    refresh();
    const { data } = supabase.auth.onAuthStateChange((event) => {
      if (event === 'SIGNED_OUT') {
        latest.current += 1;
        setState({ status: 'signed-out' });
      }
    });
    // Supabase only needs to renew the login while the app is open.
    const appState = AppState.addEventListener('change', (next) => {
      if (next === 'active') supabase.auth.startAutoRefresh();
      else supabase.auth.stopAutoRefresh();
    });
    return () => {
      data.subscription.unsubscribe();
      appState.remove();
    };
  }, [refresh]);

  // After a failed check, for example offline, keep trying until it works.
  const failed = state.status === 'error';
  useEffect(() => {
    if (!failed) return;
    const check = singleFlight(refresh);
    return startPolling(() => void check(), AppState, RETRY_INTERVAL_MS);
  }, [failed, refresh]);

  // Ties this phone's notifications to whoever is signed in.
  const userId = state.status === 'signed-in' ? state.profile.id : null;
  useEffect(() => {
    if (!userId) return;
    const sync = () =>
      void syncDevice({
        lastDevice: choiceRepository.lastDevice,
        currentDevice: notificationService.currentDevice,
        saveDevice: choiceRepository.saveDevice,
        setDevice: serverRepository.setDevice,
      });
    sync();
    const appState = AppState.addEventListener('change', (next) => {
      if (next === 'active') sync();
    });
    return () => appState.remove();
  }, [userId]);

  const session = useMemo<Session>(
    () => ({
      state,
      async signIn(provider) {
        if ((await authService.signIn(provider)) === 'signed-in') await refresh();
      },
      async signOut() {
        await releaseDevice({
          lastDevice: choiceRepository.lastDevice,
          removeDevice: serverRepository.removeDevice,
        });
        try {
          await authService.signOut();
        } catch (error) {
          Alert.alert('Could not sign out', toAppError(error, 'Try again.').message);
        }
      },
      retry() {
        setState({ status: 'loading' });
        refresh();
      },
    }),
    [state, refresh],
  );

  return <SessionContext.Provider value={session}>{children}</SessionContext.Provider>;
}

/** The current login and the actions on it. */
export function useSession(): Session {
  const session = useContext(SessionContext);
  if (!session) throw new Error('useSession needs a SessionProvider.');
  return session;
}
