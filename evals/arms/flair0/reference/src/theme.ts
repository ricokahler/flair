const theme = {
  colors: {
    surface: 'light-dark(#ffffff, #111318)',
    text: 'light-dark(#1c1c1f, #ececf1)',
    muted: 'light-dark(#5f6672, #a3a9b5)',
    brand: '#5b5bd6',
    onBrand: '#ffffff',
    saleBrand: '#d13438',
    noticeSurface: 'light-dark(#fff4ce, #3a2f00)',
    noticeText: '#7a5600',
  },
  space: { sm: '8px', md: '16px', lg: '24px' },
  radius: { md: '8px' },
  /** The hover mix of a color. */
  hover: (color: string) => `color-mix(in oklch, ${color}, black 15%)`,
};

export default theme;
