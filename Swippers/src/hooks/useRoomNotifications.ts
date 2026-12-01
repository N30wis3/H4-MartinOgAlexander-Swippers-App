import { useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Alert, Linking } from 'react-native';

import { toAppError } from '../lib/errors';
import { applyChoice } from '../lib/roomChoice';
import type { Room } from '../models/room';
import { choiceRepository } from '../repositories/choiceRepository';
import { serverRepository } from '../repositories/serverRepository';
import { notificationService, setOpenRoom } from '../services/notificationService';

/** The notification choice of one room: asking, saving and switching it. */
export function useRoomNotifications(userId: string, room: Room) {
  const [enabled, setEnabled] = useState<boolean>();
  const asking = useRef(false);

  useEffect(() => {
    choiceRepository.get(userId, room.id).then(setEnabled, () => {});
  }, [userId, room.id]);

  useFocusEffect(
    useCallback(() => {
      setOpenRoom(room.id);
      return () => setOpenRoom(null);
    }, [room.id]),
  );

  const choose = useCallback(
    async (wanted: boolean) => {
      try {
        const result = await applyChoice(userId, room.id, wanted, {
          registerDevice: notificationService.registerDevice,
          saveOnServer: serverRepository.setChoice,
          saveDevice: choiceRepository.saveDevice,
          saveChoice: choiceRepository.set,
        });
        if (result === 'saved') setEnabled(wanted);
        if (result === 'denied') {
          Alert.alert('Notifications are off', 'Allow notifications for Swippers in Settings.', [
            { text: 'Cancel', style: 'cancel' },
            { text: 'Open settings', onPress: () => void Linking.openSettings() },
          ]);
        }
        if (result === 'unsupported') {
          Alert.alert('Not available', 'Notifications work on the iPhone Simulator and Android.');
        }
      } catch (error) {
        Alert.alert(
          'Notifications not saved',
          toAppError(error, 'Could not save your choice.').message,
        );
      }
    },
    [userId, room.id],
  );

  /** Asks once per room, after the user has sent a message there. */
  const askAfterSend = useCallback(async () => {
    if (asking.current || !notificationService.isSupported()) return;
    asking.current = true;
    const saved = await choiceRepository.get(userId, room.id).catch(() => undefined);
    if (saved !== undefined) {
      asking.current = false;
      return;
    }
    const answer = (wanted: boolean) => () => {
      choose(wanted).finally(() => {
        asking.current = false;
      });
    };
    Alert.alert(`Get notifications from ${room.name}?`, undefined, [
      { text: 'No', style: 'cancel', onPress: answer(false) },
      { text: 'Yes', onPress: answer(true) },
    ]);
  }, [userId, room.id, room.name, choose]);

  return { enabled: enabled === true, toggle: () => choose(enabled !== true), askAfterSend };
}
