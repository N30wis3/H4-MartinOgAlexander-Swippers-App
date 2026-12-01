import AsyncStorage from '@react-native-async-storage/async-storage';

import { choiceRepository } from '../choiceRepository';

beforeEach(() => AsyncStorage.clear());

test('choices are remembered per user and room', async () => {
  await expect(choiceRepository.get('u1', 'a')).resolves.toBeUndefined();

  await choiceRepository.set('u1', 'a', true);
  await choiceRepository.set('u1', 'b', false);

  await expect(choiceRepository.get('u1', 'a')).resolves.toBe(true);
  await expect(choiceRepository.get('u1', 'b')).resolves.toBe(false);
  await expect(choiceRepository.get('u2', 'a')).resolves.toBeUndefined();
});

test('the registered device is remembered', async () => {
  await expect(choiceRepository.lastDevice()).resolves.toBeNull();
  await choiceRepository.saveDevice({ platform: 'android', token: 't' });
  await expect(choiceRepository.lastDevice()).resolves.toEqual({ platform: 'android', token: 't' });
});
