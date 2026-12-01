import { StyleSheet, Text, View } from 'react-native';

import { Spacing } from '@/constants/theme';
import { useColors } from '@/hooks/useColors';
import { formatTimestamp } from '@/lib/formatTime';
import type { Message } from '@/models/message';
import type { Sender } from '@/models/profile';

import { Avatar } from './Avatar';

type Props = { message: Message; sender?: Sender; own: boolean; now: Date };

/** One message: avatar, name, content and time. Own messages sit on the right. */
export function MessageItem({ message, sender, own, now }: Props) {
  const colors = useColors();
  const name = sender?.name ?? 'User';
  const textColor = own ? colors.onPrimary : colors.text;

  return (
    <View style={[styles.row, own && styles.ownRow]}>
      <Avatar name={name} url={sender?.avatarUrl} />
      <View style={[styles.column, own && styles.ownColumn]}>
        <Text style={[styles.meta, { color: colors.textSecondary }]}>{name}</Text>
        <View style={[styles.bubble, { backgroundColor: own ? colors.primary : colors.backgroundElement }]}>
          <Text selectable style={[styles.text, { color: textColor }]}>
            {message.content.kind === 'text' ? message.content.text : 'Photo'}
          </Text>
        </View>
        <Text style={[styles.meta, { color: colors.textSecondary }]}>
          {formatTimestamp(message.sentAt, now)}
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: Spacing.two,
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.one,
  },
  ownRow: { flexDirection: 'row-reverse' },
  column: { flexShrink: 1, maxWidth: '80%', alignItems: 'flex-start', gap: Spacing.half },
  ownColumn: { alignItems: 'flex-end' },
  bubble: { borderRadius: 18, paddingHorizontal: 12, paddingVertical: Spacing.two },
  text: { fontSize: 16 },
  meta: { fontSize: 12 },
});
