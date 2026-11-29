import { useMemo, type CSSProperties } from 'react';
import { createStyles, type PropsFromStyles } from 'flair';
import { colors } from './data';

// ---- Progress ---------------------------------------------------------------

const useProgressStyles = createStyles(({ css, theme }) => ({
  root: css`
    width: 200px;
    height: 8px;
    overflow: hidden;
    border-radius: ${theme.radius.md};
    background-color: color-mix(in srgb, ${theme.colors.muted} 30%, transparent);
  `,
  fill: css`
    height: 100%;
    background-color: ${theme.colors.brand};
  `,
}));

interface ProgressProps extends PropsFromStyles<typeof useProgressStyles> {
  /** 0 to 100. */
  value: number;
}

function Progress(props: ProgressProps) {
  const { Root, styles, value, ...rest } = useProgressStyles(props, 'div');
  const percent = Math.min(100, Math.max(0, value));

  return (
    <Root
      role="progressbar"
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={percent}
      data-testid={`track-${value}`}
      {...rest}
    >
      {/* The width is a per-instance run-time value, so it goes inline. */}
      <div
        data-testid={`fill-${value}`}
        className={styles.fill}
        style={{ width: `${percent}%` }}
      />
    </Root>
  );
}

// ---- Swatch -----------------------------------------------------------------

type Rgb = [number, number, number];

/**
 * Resolves any color the browser understands (hex, rgb, hsl, oklch, lab,
 * color(), named...) to 8-bit sRGB by painting one canvas pixel.
 */
function toSrgb(color: string): Rgb {
  const canvas = document.createElement('canvas');
  canvas.width = 1;
  canvas.height = 1;
  const context = canvas.getContext('2d');
  if (!context) return [0, 0, 0];
  context.fillStyle = color;
  context.fillRect(0, 0, 1, 1);
  const [r, g, b] = context.getImageData(0, 0, 1, 1).data;
  return [r, g, b];
}

/** WCAG relative luminance. */
function luminance([r, g, b]: Rgb): number {
  const linear = (channel: number) => {
    const c = channel / 255;
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * linear(r) + 0.7152 * linear(g) + 0.0722 * linear(b);
}

function contrast(a: number, b: number): number {
  return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
}

/**
 * Black or white, whichever contrasts more with the color. The better of the
 * two is always at least 4.58:1, so it always clears 4.5:1.
 */
function readableText(color: string): 'black' | 'white' {
  const l = luminance(toSrgb(color));
  return contrast(l, 1) >= contrast(l, 0) ? 'white' : 'black';
}

// The color arrives at run time, so the class reads it from custom properties
// set on the element, and the hover mix is applied to that property.
const useSwatchStyles = createStyles(({ css, theme }) => ({
  root: css`
    padding: ${theme.space.md};
    border-radius: ${theme.radius.md};
    background-color: var(--swatch-color);
    color: var(--swatch-text);

    &:hover {
      background-color: ${theme.hoverMix('var(--swatch-color)')};
    }
  `,
}));

interface SwatchProps extends PropsFromStyles<typeof useSwatchStyles> {
  /** Any CSS color. */
  color: string;
}

// `color` is kept away from useStyles: flair would treat it as its own color
// prop and parse it, which fails on syntaxes its color library does not know.
function Swatch({ color, ...props }: SwatchProps) {
  const { Root, styles, ...rest } = useSwatchStyles(props, 'div');
  const text = useMemo(() => readableText(color), [color]);
  const vars = {
    '--swatch-color': color,
    '--swatch-text': text,
  } as CSSProperties;

  return (
    <Root {...rest} style={vars}>
      {color}
    </Root>
  );
}

// ---- Task -------------------------------------------------------------------

const useStyles = createStyles(({ css, theme }) => ({
  root: css`
    display: flex;
    flex-direction: column;
    align-items: flex-start;
    gap: ${theme.space.md};
  `,
}));

type Props = PropsFromStyles<typeof useStyles>;

export default function RunTimeValues(props: Props) {
  const { Root } = useStyles(props, 'div');

  return (
    <Root>
      {[25, 50, 75].map((value) => (
        <Progress key={value} value={value} />
      ))}
      {colors.map((color, index) => (
        <Swatch key={index} data-testid={`swatch-${index}`} color={color} />
      ))}
    </Root>
  );
}
