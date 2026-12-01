import { SymbolView } from 'expo-symbols';
import { Pressable, StyleSheet } from 'react-native';

import { useColors } from '@/hooks/useColors';

/** The header bell that shows and switches a room's notifications. */
export function NotificationBell({ enabled, onPress }: { enabled: boolean; onPress: () => void }) {
  const colors = useColors();

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={enabled ? 'Turn notifications off' : 'Turn notifications on'}
      onPress={onPress}
      hitSlop={8}
      style={styles.button}>
      <SymbolView
        name={
          enabled
            ? { ios: 'bell.fill', android: 'notifications_active' }
            : { ios: 'bell.slash', android: 'notifications_off' }
        }
        tintColor={enabled ? colors.primary : colors.textSecondary}
      />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: { width: 40, height: 40, alignItems: 'center', justifyContent: 'center' },
});
