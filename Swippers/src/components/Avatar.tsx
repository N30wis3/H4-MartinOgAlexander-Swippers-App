import { Image } from 'expo-image';
import { StyleSheet, Text, View } from 'react-native';

import { useColors } from '@/hooks/useColors';

const SIZE = 36;

const initials = (name: string) =>
  name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0].toUpperCase())
    .join('');

/** A round profile picture, or the initials when there is none. */
export function Avatar({ name, url }: { name: string; url?: string | null }) {
  const colors = useColors();

  return (
    <View style={[styles.circle, { backgroundColor: colors.backgroundElement }]}>
      <Text style={[styles.initials, { color: colors.text }]}>{initials(name)}</Text>
      {url ? <Image source={{ uri: url }} style={StyleSheet.absoluteFill} accessibilityLabel={name} /> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  circle: {
    width: SIZE,
    height: SIZE,
    borderRadius: SIZE / 2,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  initials: { fontSize: 13, fontWeight: '600' },
});
