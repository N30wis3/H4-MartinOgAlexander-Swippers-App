import FontAwesome from '@expo/vector-icons/FontAwesome';
import { Pressable, StyleSheet, Text } from 'react-native';

import { Spacing } from '@/constants/theme';
import type { Provider } from '@/services/authService';

const BRANDS = {
  google: { label: 'Continue with Google', background: '#FFFFFF', color: '#1F1F1F', border: '#747775' },
  facebook: { label: 'Continue with Facebook', background: '#1877F2', color: '#FFFFFF', border: '#1877F2' },
} as const;

type Props = { provider: Provider; disabled: boolean; onPress: () => void };

/** A sign-in button with the provider's icon. */
export function LoginButton({ provider, disabled, onPress }: Props) {
  const brand = BRANDS[provider];

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={brand.label}
      disabled={disabled}
      onPress={onPress}
      android_ripple={{ color: '#00000022' }}
      style={({ pressed }) => [
        styles.button,
        { backgroundColor: brand.background, borderColor: brand.border },
        (pressed || disabled) && styles.dimmed,
      ]}>
      <FontAwesome name={provider} size={20} color={brand.color} />
      <Text style={[styles.label, { color: brand.color }]}>{brand.label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.three,
    minHeight: 50,
    borderRadius: 25,
    borderWidth: 1,
    overflow: 'hidden',
  },
  label: { fontSize: 16, fontWeight: '600' },
  dimmed: { opacity: 0.6 },
});
