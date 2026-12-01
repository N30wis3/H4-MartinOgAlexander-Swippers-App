import { ActionSheetIOS, Alert, Platform } from 'react-native';

import { choosePhotoSource } from '../photoSourceMenu';

const sheet = jest.spyOn(ActionSheetIOS, 'showActionSheetWithOptions').mockImplementation(() => {});
const alert = jest.spyOn(Alert, 'alert').mockImplementation(() => {});
const os = Platform.OS;
afterEach(() => {
  Platform.OS = os;
  jest.clearAllMocks();
});

test('iPhone shows an action sheet with camera, gallery and cancel', () => {
  Platform.OS = 'ios';
  const choose = jest.fn();
  choosePhotoSource(choose);

  const [options, pressed] = sheet.mock.calls[0];
  expect(options.options).toEqual(['Camera', 'Gallery', 'Cancel']);
  pressed(1);
  expect(choose).toHaveBeenCalledWith('library');
  choose.mockClear();
  pressed(2);
  expect(choose).not.toHaveBeenCalled();
});

test('Android shows a dialog with the same choices', () => {
  Platform.OS = 'android';
  const choose = jest.fn();
  choosePhotoSource(choose);

  const buttons = alert.mock.calls[0][2]!;
  expect(buttons.map((b) => b.text)).toEqual(['Cancel', 'Gallery', 'Camera']);
  buttons[2].onPress!();
  expect(choose).toHaveBeenCalledWith('camera');
});
