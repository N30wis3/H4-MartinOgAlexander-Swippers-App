import { fireEvent, render, screen } from '@testing-library/react-native';

import { NotificationBell } from '../NotificationBell';

jest.mock('expo-symbols', () => ({ SymbolView: () => null }));

test.each([
  [true, 'Turn notifications off'],
  [false, 'Turn notifications on'],
])('when enabled is %s the bell offers to %s', async (enabled, label) => {
  const onPress = jest.fn();
  await render(<NotificationBell enabled={enabled} onPress={onPress} />);
  await fireEvent.press(screen.getByRole('button', { name: label }));
  expect(onPress).toHaveBeenCalled();
});
