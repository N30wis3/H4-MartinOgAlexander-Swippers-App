import 'react-native-url-polyfill/auto';
import './cryptoPolyfill';

import AsyncStorage from '@react-native-async-storage/async-storage';
import { createClient } from '@supabase/supabase-js';

import { supabaseSettings } from '../config/env';

const { url, anonKey } = supabaseSettings();

/** The shared Supabase client. The session is kept on the device between runs. */
export const supabase = createClient(url, anonKey, {
  auth: {
    storage: AsyncStorage,
    autoRefreshToken: true,
    persistSession: true,
    detectSessionInUrl: false,
    flowType: 'pkce',
  },
});
