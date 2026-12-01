import { ActionSheetIOS, Alert, Platform } from 'react-native';

import type { PhotoSource } from '../services/photoPickerService';

/** Asks "camera or gallery?" with the platform's own menu. */
export function choosePhotoSource(choose: (source: PhotoSource) => void): void {
  if (Platform.OS === 'ios') {
    ActionSheetIOS.showActionSheetWithOptions(
      { options: ['Camera', 'Gallery', 'Cancel'], cancelButtonIndex: 2 },
      (index) => {
        if (index === 0) choose('camera');
        if (index === 1) choose('library');
      },
    );
    return;
  }
  // Android places the last button on the right, where the main action belongs.
  Alert.alert(
    'Add a photo',
    undefined,
    [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Gallery', onPress: () => choose('library') },
      { text: 'Camera', onPress: () => choose('camera') },
    ],
    { cancelable: true },
  );
}
