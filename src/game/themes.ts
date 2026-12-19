import type { Palette } from './types';

export type ThemeId = 'classic' | 'green' | 'black';

export const THEME_OPTIONS: { id: ThemeId; label: string; swatchBg: string; swatchFg: string }[] = [
  { id: 'classic', label: 'Classic', swatchBg: '#FFDDC2', swatchFg: '#C95439' },
  { id: 'green', label: 'Green', swatchBg: '#CBE8BA', swatchFg: '#1F5C38' },
  { id: 'black', label: 'Black', swatchBg: '#121418', swatchFg: '#F2C94C' },
];

export const GREEN_PALETTE: Palette = {
  bg: '#CBE8BA',
  tile: '#1F5C38',
  tileDark: '#123A22',
  tileAccent: '#3D8C5C',
  saw: '#123A22',
  sawCore: '#CBE8BA',
  spike: '#123A22',
  player: '#0B1B10',
  doorFrame: '#123A22',
  doorFill: '#8BD19B',
  uiAccent: '#1F5C38',
  uiBg: 'rgba(232, 246, 224, 0.96)',
  uiText: '#0E2D1A',
  buttonStroke: '#2E7D4A',
};

export const BLACK_PALETTE: Palette = {
  bg: '#121418',
  tile: '#2D323D',
  tileDark: '#060709',
  tileAccent: '#F2C94C',
  saw: '#E04F44',
  sawCore: '#121418',
  spike: '#E5E7EB',
  player: '#FFFFFF',
  doorFrame: '#F2C94C',
  doorFill: '#242933',
  uiAccent: '#F2C94C',
  uiBg: 'rgba(24, 28, 36, 0.96)',
  uiText: '#F3F4F6',
  buttonStroke: '#F2C94C',
};

export function applyTheme(basePalette: Palette, theme: ThemeId): Palette {
  if (theme === 'green') return GREEN_PALETTE;
  if (theme === 'black') return BLACK_PALETTE;
  return basePalette;
}
