import { useState } from 'react';
import { ActivityIndicator, Alert, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { LoginButton } from '@/components/LoginButton';
import { Spacing } from '@/constants/theme';
import { useColors } from '@/hooks/useColors';
import { toAppError } from '@/lib/errors';
import { useSession } from '@/hooks/useSession';
import type { Provider } from '@/services/authService';

/** Sign in with Google or Facebook. */
export default function LoginScreen() {
  const { signIn } = useSession();
  const colors = useColors();
  const [busy, setBusy] = useState(false);

  async function handlePress(provider: Provider) {
    setBusy(true);
    try {
      await signIn(provider);
    } catch (error) {
      const message = error instanceof Error ? error.message : toAppError(error, 'Try again.').message;
      Alert.alert('Login failed', message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <SafeAreaView style={[styles.screen, { backgroundColor: colors.background }]}>
      <View style={styles.heading}>
        <Text style={[styles.title, { color: colors.primary }]}>Swippers</Text>
        <Text style={[styles.subtitle, { color: colors.textSecondary }]}>Sign in to start chatting</Text>
      </View>

      <View style={styles.buttons}>
        <ActivityIndicator animating={busy} color={colors.primary} />
        <LoginButton provider="google" disabled={busy} onPress={() => handlePress('google')} />
        <LoginButton provider="facebook" disabled={busy} onPress={() => handlePress('facebook')} />
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, justifyContent: 'space-between', padding: Spacing.four },
  heading: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: Spacing.two },
  title: { fontSize: 40, fontWeight: '800' },
  subtitle: { fontSize: 16 },
  buttons: { gap: Spacing.three, paddingBottom: Spacing.four },
});
