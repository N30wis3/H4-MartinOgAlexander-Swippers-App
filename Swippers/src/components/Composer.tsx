import { SymbolView } from 'expo-symbols';
import { useState } from 'react';
import { ActivityIndicator, Alert, Pressable, StyleSheet, TextInput, View } from 'react-native';

import { Spacing } from '@/constants/theme';
import { useColors } from '@/hooks/useColors';

type Props = {
  onSendText: (text: string) => Promise<void>;
  /** Leave out to hide the camera button. */
  onPickPhoto?: () => void;
  /** True while a photo is being sent. */
  busy: boolean;
};

/** The input field with the camera and send buttons. */
export function Composer({ onSendText, onPickPhoto, busy }: Props) {
  const colors = useColors();
  const [text, setText] = useState('');
  const [sending, setSending] = useState(false);

  async function send() {
    const message = text.trim();
    if (!message || sending) return;

    setSending(true);
    try {
      await onSendText(message);
      // Anything typed while sending is kept.
      setText((current) => (current === text ? '' : current));
    } catch (error) {
      Alert.alert('Message not sent', error instanceof Error ? error.message : 'Try again.');
    } finally {
      setSending(false);
    }
  }

  return (
    <View style={styles.bar}>
      {onPickPhoto ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Add photo"
          disabled={busy}
          onPress={onPickPhoto}
          style={styles.button}>
          {busy ? (
            <ActivityIndicator color={colors.primary} />
          ) : (
            <SymbolView name={{ ios: 'camera.fill', android: 'photo_camera' }} tintColor={colors.primary} />
          )}
        </Pressable>
      ) : null}
      <TextInput
        style={[styles.input, { backgroundColor: colors.backgroundElement, color: colors.text }]}
        placeholder="Message"
        placeholderTextColor={colors.textSecondary}
        value={text}
        onChangeText={setText}
        returnKeyType="send"
        submitBehavior="submit"
        onSubmitEditing={send}
      />
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Send"
        disabled={sending || !text.trim()}
        onPress={send}
        style={[styles.button, (sending || !text.trim()) && styles.dimmed]}>
        <SymbolView name={{ ios: 'paperplane.fill', android: 'send' }} tintColor={colors.primary} />
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  bar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.one,
    paddingHorizontal: Spacing.two,
    paddingVertical: Spacing.two,
  },
  button: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  input: { flex: 1, minHeight: 40, borderRadius: 20, paddingHorizontal: Spacing.three, fontSize: 16 },
  dimmed: { opacity: 0.4 },
});
