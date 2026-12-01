import { SymbolView } from 'expo-symbols';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Spacing } from '@/constants/theme';
import { useColors } from '@/hooks/useColors';
import type { Room } from '@/models/room';

/** One room in the overview. The chevron shows it can be opened. */
export function RoomRow({ room, onPress }: { room: Room; onPress: () => void }) {
  const colors = useColors();

  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      android_ripple={{ color: colors.backgroundElement }}
      style={({ pressed }) => [styles.row, pressed && { backgroundColor: colors.backgroundElement }]}>
      <View style={styles.text}>
        <Text style={[styles.name, { color: colors.text }]}>{room.name}</Text>
        <Text style={[styles.description, { color: colors.textSecondary }]} numberOfLines={1}>
          {room.description}
        </Text>
      </View>
      <SymbolView
        name={{ ios: 'chevron.right', android: 'chevron_right' }}
        size={18}
        tintColor={colors.textSecondary}
      />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.three,
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.three,
  },
  text: { flex: 1, gap: Spacing.half },
  name: { fontSize: 17, fontWeight: '600' },
  description: { fontSize: 14 },
});
