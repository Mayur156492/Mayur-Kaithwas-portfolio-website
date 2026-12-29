import type { CSSProperties } from 'react';

export const palette = {
  black: '#101010',
  charcoal: '#292722',
  ink: '#24211d',
  stone: '#ded7c9',
  inset: '#cbc0ad',
  mutedInk: '#5b5144',
  metal: '#a69b88',
  brass: '#c49a5d',
  darkBrass: '#74501d',
};

export const paletteStyle = {
  '--black': palette.black,
  '--charcoal': palette.charcoal,
  '--ink': palette.ink,
  '--stone': palette.stone,
  '--stone-inset': palette.inset,
  '--muted-ink': palette.mutedInk,
  '--metal': palette.metal,
  '--brass': palette.brass,
  '--dark-brass': palette.darkBrass,
} as CSSProperties;
