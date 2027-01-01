export interface Palette {
  mode: 'light' | 'dark';
  bg: string;
  surface: string;
  surfaceAlt: string;
  ink: string;
  ink2: string;
  ink3: string;
  line: string;
  accent: string;
  accentInk: string;
  accentSoft: string;
  pre: string;
  preSoft: string;
  danger: string;
  dangerSoft: string;
  overlay: string;
}

export const light: Palette = {
  mode: 'light',
  bg: '#F4F2EC',
  surface: '#FFFFFF',
  surfaceAlt: '#ECE9E1',
  ink: '#171A18',
  ink2: '#58605B',
  ink3: '#8B918C',
  line: '#E1DED5',
  accent: '#1E6B4C',
  accentInk: '#FFFFFF',
  accentSoft: '#E1EDE6',
  pre: '#9A5F17',
  preSoft: '#F5E9D6',
  danger: '#B23A2B',
  dangerSoft: '#F7E3DF',
  overlay: 'rgba(18, 20, 18, 0.45)',
};

export const dark: Palette = {
  mode: 'dark',
  bg: '#0E110F',
  surface: '#171B18',
  surfaceAlt: '#212623',
  ink: '#ECEFEA',
  ink2: '#A2ABA4',
  ink3: '#727B74',
  line: '#29302B',
  accent: '#78C9A0',
  accentInk: '#0C120E',
  accentSoft: '#1B3127',
  pre: '#E2A85D',
  preSoft: '#33281A',
  danger: '#E4776A',
  dangerSoft: '#3A211D',
  overlay: 'rgba(0, 0, 0, 0.6)',
};

export const FONT = {
  regular: 'Inter_400Regular',
  medium: 'Inter_500Medium',
  semibold: 'Inter_600SemiBold',
  bold: 'Inter_700Bold',
} as const;

export type FontWeightName = keyof typeof FONT;

export interface Theme {
  mode: 'light' | 'dark';
  c: Palette;
  /** Font size in px, scaled by the text size setting (100 % or 150 %). */
  fs: (n: number) => number;
}

export function makeTheme(mode: 'light' | 'dark', scale: number): Theme {
  const c = mode === 'dark' ? dark : light;
  return { mode, c, fs: (n: number) => Math.round(n * scale) };
}

export const RADIUS = { card: 22, button: 16, chip: 12, small: 8 };
export const MIN_TAP = 48;
