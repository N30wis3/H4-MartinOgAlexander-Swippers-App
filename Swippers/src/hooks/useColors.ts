import { useColorScheme } from 'react-native';

import { Colors, type Palette } from '@/constants/theme';

/** The colours matching the phone's light or dark setting. */
export function useColors(): Palette {
  return Colors[useColorScheme() === 'dark' ? 'dark' : 'light'];
}
