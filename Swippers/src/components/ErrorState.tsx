import { Button, StyleSheet, Text, View } from 'react-native';

import { Spacing } from '@/constants/theme';
import { useColors } from '@/hooks/useColors';

type Props = { message: string; onRetry: () => void };

/** A failed load, with a way to try again. */
export function ErrorState({ message, onRetry }: Props) {
  const colors = useColors();

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <Text style={[styles.message, { color: colors.text }]}>{message}</Text>
      <Button title="Try again" color={colors.primary} onPress={onRetry} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: Spacing.five,
    gap: Spacing.three,
  },
  message: { fontSize: 16, textAlign: 'center' },
});
