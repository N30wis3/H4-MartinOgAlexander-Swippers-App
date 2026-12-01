import { Stack } from 'expo-router';

import { Colors } from '@/constants/theme';

// The welcome screen (index.tsx) is the first thing a signed-out user sees. It
// must be this group's `index` route: expo-router 58 sends signed-out users to
// the bare group path, which only resolves when an index route exists. The
// anchor keeps it underneath /login and /signup so Back always returns to it.
export const unstable_settings = { anchor: 'index' };

export default function AuthLayout() {
  return <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: Colors.bg } }} />;
}
