import { router, Stack } from 'expo-router';
import { ActivityIndicator, Alert, Button, FlatList, Platform, RefreshControl, StyleSheet, Text, View } from 'react-native';

import { ErrorState } from '@/components/ErrorState';
import { RoomRow } from '@/components/RoomRow';
import { Spacing } from '@/constants/theme';
import { useColors } from '@/hooks/useColors';

import { useRooms } from '../hooks/useRooms';
import { useSession } from '../hooks/useSession';

/** The room overview. */
export default function RoomsScreen() {
  const { state, signOut } = useSession();
  const userId = state.status === 'signed-in' ? state.profile.id : '';
  const { status, rooms, error, refreshing, refresh } = useRooms(userId);
  const colors = useColors();

  function confirmSignOut() {
    Alert.alert('Sign out?', undefined, [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Sign out', style: 'destructive', onPress: () => void signOut() },
    ]);
  }

  return (
    <>
      <Stack.Screen
        options={{
          title: 'Rooms',
          headerLargeTitleEnabled: Platform.OS === 'ios',
          headerRight: () => <Button title="Sign out" color={colors.primary} onPress={confirmSignOut} />,
        }}
      />
      {status === 'loading' ? (
        <ActivityIndicator style={styles.loading} color={colors.primary} />
      ) : status === 'error' ? (
        <ErrorState message={error ?? 'Could not load the rooms.'} onRetry={refresh} />
      ) : (
        <FlatList
          data={rooms}
          keyExtractor={(item) => item.room.id}
          style={{ backgroundColor: colors.background }}
          contentInsetAdjustmentBehavior="automatic"
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={refresh} tintColor={colors.primary} colors={[colors.primary]} />
          }
          ListHeaderComponent={error ? <Text style={[styles.warning, { color: colors.primary }]}>{error}</Text> : null}
          ItemSeparatorComponent={() => (
            <View style={[styles.separator, { backgroundColor: colors.backgroundElement }]} />
          )}
          renderItem={({ item }) => (
            <RoomRow room={item.room} onPress={() => router.push(`/rooms/${item.room.id}`)} />
          )}
        />
      )}
    </>
  );
}

const styles = StyleSheet.create({
  loading: { flex: 1 },
  warning: { padding: Spacing.three, textAlign: 'center' },
  separator: { height: StyleSheet.hairlineWidth, marginLeft: Spacing.three },
});
