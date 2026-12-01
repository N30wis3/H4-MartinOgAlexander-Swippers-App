import { render, screen } from '@testing-library/react-native';

import type { Message } from '../../models/message';
import { MessageItem } from '../MessageItem';

jest.mock('expo-image', () => ({ Image: () => null }));

const message: Message = {
  id: 'm',
  roomId: 'r',
  senderId: 'u2',
  sentAt: new Date(2026, 11, 1, 9, 12).toISOString(),
  content: { kind: 'text', text: 'Hi all' },
};
const now = new Date(2026, 11, 1, 12, 0);

test('a message shows initials, name, text and time', async () => {
  await render(
    <MessageItem message={message} sender={{ id: 'u2', name: 'Maria Hansen', avatarUrl: null }} own={false} now={now} />,
  );
  for (const text of ['MH', 'Maria Hansen', 'Hi all', 'Today 09:12']) {
    expect(screen.getByText(text)).toBeTruthy();
  }
});

test('an unknown sender still shows a name', async () => {
  await render(<MessageItem message={message} own now={now} />);
  expect(screen.getByText('User')).toBeTruthy();
});
