import { DarkTheme, DefaultTheme, Stack, ThemeProvider } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { useEffect } from 'react';
import { ActivityIndicator, StyleSheet, useColorScheme } from 'react-native';

import { ErrorState } from '@/components/ErrorState';
import { Colors } from '@/constants/theme';
import { useNotificationNavigation } from '@/hooks/useNotificationNavigation';
import { SessionProvider, useSession } from '@/hooks/useSession';
import { configureForegroundNotifications } from '@/services/notificationService';

SplashScreen.preventAutoHideAsync();
configureForegroundNotifications();

/** Shows the splash screen until the login is known, then the matching screens. */
function Navigation() {
  const { state, retry } = useSession();
  const loading = state.status === 'loading';
  useNotificationNavigation(state.status === 'signed-in');

  useEffect(() => {
    if (!loading) SplashScreen.hideAsync();
  }, [loading]);

  // At start the splash screen covers this; during a retry it is what shows.
  if (loading) return <ActivityIndicator accessibilityLabel="Loading" style={styles.loading} />;
  if (state.status === 'error') {
    return <ErrorState message={`${state.message} Retrying automatically.`} onRetry={retry} />;
  }

  const signedIn = state.status === 'signed-in';
  return (
    <Stack>
      <Stack.Protected guard={signedIn}>
        <Stack.Screen name="index" options={{ title: 'Rooms' }} />
        <Stack.Screen name="rooms/[roomId]" options={{ title: 'Chat' }} />
      </Stack.Protected>
      <Stack.Protected guard={!signedIn}>
        <Stack.Screen name="login" options={{ headerShown: false }} />
        <Stack.Screen name="auth-callback" options={{ headerShown: false }} />
      </Stack.Protected>
    </Stack>
  );
}

/** Root of the app. */
export default function RootLayout() {
  const dark = useColorScheme() === 'dark';
  const base = dark ? DarkTheme : DefaultTheme;
  const colors = Colors[dark ? 'dark' : 'light'];
  const theme = { ...base, colors: { ...base.colors, primary: colors.primary } };

  return (
    <ThemeProvider value={theme}>
      <SessionProvider>
        <Navigation />
      </SessionProvider>
    </ThemeProvider>
  );
}

const styles = StyleSheet.create({
  loading: { flex: 1 },
});
