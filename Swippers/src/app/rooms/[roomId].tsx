import { Stack, useLocalSearchParams } from 'expo-router';
import { useHeaderHeight } from 'expo-router/react-navigation';
import { useCallback } from 'react';
import { ActivityIndicator, FlatList, KeyboardAvoidingView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Composer } from '@/components/Composer';
import { ErrorState } from '@/components/ErrorState';
import { MessageItem } from '@/components/MessageItem';
import { NotificationBell } from '@/components/NotificationBell';
import { findRoom } from '@/config/rooms';
import { Spacing } from '@/constants/theme';
import { useColors } from '@/hooks/useColors';
import { photoRepository } from '@/repositories/photoRepository';
import type { MessageContent } from '@/models/message';
import type { Room } from '@/models/room';

import { useMessages } from '../../hooks/useMessages';
import { usePhotoSending } from '../../hooks/usePhotoSending';
import { useRoomNotifications } from '../../hooks/useRoomNotifications';
import { useSession } from '../../hooks/useSession';

/** An open chat room. Also the target of notification links. */
export default function ChatRoomScreen() {
  const { roomId } = useLocalSearchParams<{ roomId: string }>();
  const room = findRoom(roomId);
  const { state } = useSession();
  const colors = useColors();

  if (!room || state.status !== 'signed-in') {
    return (
      <View style={[styles.center, { backgroundColor: colors.background }]}>
        <Stack.Screen options={{ title: 'Chat' }} />
        <Text style={{ color: colors.text }}>Room not found</Text>
      </View>
    );
  }
  // The key gives every room its own state.
  return <Chat key={room.id} room={room} userId={state.profile.id} />;
}

function Chat({ room, userId }: { room: Room; userId: string }) {
  const colors = useColors();
  const headerHeight = useHeaderHeight();
  const { bottom } = useSafeAreaInsets();
  const { status, messages, senders, loadingOlder, error, send, loadOlder, retry } = useMessages(
    room.id,
    userId,
  );
  const { enabled, toggle, askAfterSend } = useRoomNotifications(userId, room);
  // The first message in a room leads to the notification question.
  const sendAndAsk = useCallback(
    async (content: MessageContent) => {
      await send(content);
      void askAfterSend();
    },
    [send, askAfterSend],
  );
  const photos = usePhotoSending(userId, sendAndAsk);
  const now = new Date();

  return (
    <KeyboardAvoidingView
      behavior="padding"
      keyboardVerticalOffset={headerHeight}
      style={[styles.screen, { backgroundColor: colors.background }]}>
      <Stack.Screen
        options={{
          title: room.name,
          headerLargeTitleEnabled: false,
          headerRight: () => <NotificationBell enabled={enabled} onPress={toggle} />,
        }}
      />
      {status === 'loading' ? (
        <ActivityIndicator style={styles.screen} color={colors.primary} />
      ) : status === 'error' ? (
        <ErrorState message={error ?? 'Could not load messages.'} onRetry={retry} />
      ) : (
        <>
          {error ? <Text style={[styles.warning, { color: colors.primary }]}>{error}</Text> : null}
          {messages.length === 0 ? (
            <View style={styles.center}>
              <Text style={{ color: colors.textSecondary }}>No messages yet. Say hi!</Text>
            </View>
          ) : (
            <FlatList
              inverted
              data={messages}
              keyExtractor={(message) => message.id}
              renderItem={({ item }) => (
                <MessageItem
                  message={item}
                  sender={senders.get(item.senderId)}
                  own={item.senderId === userId}
                  now={now}
                  photoUrl={
                    item.content.kind === 'photo' ? photoRepository.url(item.content.path) : undefined
                  }
                />
              )}
              // The list is upside down, so its end is the oldest message.
              onEndReached={loadOlder}
              onEndReachedThreshold={0.5}
              ListFooterComponent={loadingOlder ? <ActivityIndicator color={colors.primary} /> : null}
              keyboardDismissMode="on-drag"
              keyboardShouldPersistTaps="handled"
            />
          )}
          <View style={{ paddingBottom: bottom }}>
            <Composer
              busy={photos.busy}
              onPickPhoto={photos.addPhoto}
              onSendText={(text) => sendAndAsk({ kind: 'text', text })}
            />
          </View>
        </>
      )}
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  warning: { padding: Spacing.two, textAlign: 'center' },
});
