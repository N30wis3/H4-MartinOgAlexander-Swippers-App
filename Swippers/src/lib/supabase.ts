import 'react-native-url-polyfill/auto';
import './cryptoPolyfill';

import AsyncStorage from '@react-native-async-storage/async-storage';
import { createClient } from '@supabase/supabase-js';

import { supabaseSettings } from '../config/env';

/** Where the login is saved on the phone. */
export const AUTH_STORAGE_KEY = 'swippers-auth';

const { url, anonKey } = supabaseSettings();

/** The shared Supabase client. The session is kept on the device between runs. */
export const supabase = createClient(url, anonKey, {
  auth: {
    storage: AsyncStorage,
    storageKey: AUTH_STORAGE_KEY,
    autoRefreshToken: true,
    persistSession: true,
    detectSessionInUrl: false,
    flowType: 'pkce',
  },
});
