/** Design tokens shared by every screen. */

/** Colours for light and dark mode. */
export const Colors = {
  light: {
    text: '#000000',
    textSecondary: '#60646C',
    background: '#FFFFFF',
    backgroundElement: '#EEEDED',
    primary: '#EA3A3A',
    onPrimary: '#FFFFFF',
  },
  dark: {
    text: '#FFFFFF',
    textSecondary: '#B0B4BA',
    background: '#000000',
    backgroundElement: '#222222',
    primary: '#EA3A3A',
    onPrimary: '#FFFFFF',
  },
} as const;

/** The colour set of one mode. */
export type Palette = (typeof Colors)['light' | 'dark'];

/** Spacing scale in points. */
export const Spacing = {
  half: 2,
  one: 4,
  two: 8,
  three: 16,
  four: 24,
  five: 32,
  six: 64,
} as const;
