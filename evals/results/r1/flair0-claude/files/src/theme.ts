// The design tokens, each defined once. Colors with `light` and `dark` values
// switch with the color scheme; every other token is the same in both.
const tokens = {
  color: {
    surface: { light: '#ffffff', dark: '#111318' },
    text: { light: '#1c1c1f', dark: '#ececf1' },
    muted: { light: '#5f6672', dark: '#a3a9b5' },
    brand: '#5b5bd6',
    onBrand: '#ffffff',
    saleBrand: '#d13438',
  },
  space: { sm: '8px', md: '16px', lg: '24px' },
  radius: { md: '8px' },
  font: { family: 'system-ui', size: '16px' },
} as const;

export type Scheme = 'light' | 'dark';

/**
 * The hover mix of a color. `brand-hover` is the hover mix of whichever brand
 * is in effect, so it is derived from the brand, never stored on its own.
 */
export function hoverMix(color: string): string {
  return `color-mix(in oklch, ${color}, black 15%)`;
}

/**
 * Resolves the tokens for one color scheme and one brand. Root provides the
 * system scheme; `ThemeScope` (in root.tsx) derives themes for subtrees.
 */
export function createTheme(
  scheme: Scheme = 'light',
  brand: string = tokens.color.brand,
) {
  const { surface, text, muted, onBrand, saleBrand } = tokens.color;
  return {
    scheme,
    colors: {
      surface: surface[scheme] as string,
      text: text[scheme] as string,
      muted: muted[scheme] as string,
      brand,
      brandHover: hoverMix(brand),
      onBrand: onBrand as string,
      saleBrand: saleBrand as string,
    },
    space: tokens.space,
    radius: tokens.radius,
    font: tokens.font,
    hoverMix,
  };
}

export type Theme = ReturnType<typeof createTheme>;

const theme: Theme = createTheme('light');

export default theme;
