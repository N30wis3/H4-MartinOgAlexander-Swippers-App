import { fireEvent, render, screen } from '@testing-library/react-native';
import { Alert } from 'react-native';

import { Composer } from '../Composer';

jest.mock('expo-symbols', () => ({ SymbolView: () => null }));
const alert = jest.spyOn(Alert, 'alert').mockImplementation(() => {});
beforeEach(() => jest.clearAllMocks());

async function setup(onSendText = jest.fn(async () => {})) {
  await render(<Composer onSendText={onSendText} busy={false} />);
  const input = screen.getByPlaceholderText('Message');
  const type = (text: string) => fireEvent.changeText(input, text);
  const send = () => fireEvent.press(screen.getByRole('button', { name: 'Send' }));
  return { onSendText, input, type, send };
}

test('Send sends the trimmed text and empties the field', async () => {
  const { onSendText, input, type, send } = await setup();
  await type(' hi ');
  await send();
  expect(onSendText).toHaveBeenCalledWith('hi');
  expect(input.props.value).toBe('');
});

test('the keyboard send key sends too', async () => {
  const { onSendText, input, type } = await setup();
  await type('hi');
  await fireEvent(input, 'submitEditing');
  expect(onSendText).toHaveBeenCalledWith('hi');
});

test('blank text is not sent', async () => {
  const { onSendText, type, send } = await setup();
  await type('   ');
  await send();
  expect(onSendText).not.toHaveBeenCalled();
});

test('a failed send keeps the text and says so', async () => {
  const { input, type, send } = await setup(
    jest.fn(async () => Promise.reject(new Error('Could not send the message.'))),
  );
  await type('hi');
  await send();
  expect(input.props.value).toBe('hi');
  expect(alert).toHaveBeenCalledWith('Message not sent', 'Could not send the message.');
});

test('the camera button only shows when photos can be picked', async () => {
  await setup();
  expect(screen.queryByRole('button', { name: 'Add photo' })).toBeNull();
});
