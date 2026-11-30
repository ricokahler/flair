import { mix } from 'flair';

// Surface in each scheme, so a color mixed with it is worked out per scheme.
const surface = { light: '#ffffff', dark: '#111318' };

const theme = {
  colors: {
    surface: `light-dark(${surface.light}, ${surface.dark})`,
    text: 'light-dark(#1c1c1f, #ececf1)',
    muted: 'light-dark(#5f6672, #a3a9b5)',
    brand: '#5b5bd6',
    onBrand: '#ffffff',
    saleBrand: '#d13438',
    greenAccent: '#37b24d',
    noticeSurface: 'light-dark(#fff4ce, #3a2f00)',
    noticeText: '#7a5600',
  },
  space: { sm: '8px', md: '16px', lg: '24px' },
  radius: { md: '8px' },
  /** The hover mix of a color. */
  hover: (color: string) => `color-mix(in oklch, ${color}, black 15%)`,
  /** A color mixed 88% of the way to surface, in light and in dark. */
  soft: (color: string) =>
    `light-dark(${mix(color, surface.light, 0.88)}, ${mix(color, surface.dark, 0.88)})`,
};

export default theme;
