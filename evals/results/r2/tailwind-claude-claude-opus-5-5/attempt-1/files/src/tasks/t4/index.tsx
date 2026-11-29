import { useMemo, type CSSProperties } from 'react';
import { colors } from './data';

// Paints one pixel to resolve any CSS color syntax the browser knows to sRGB.
function toSrgb(color: string): [number, number, number] {
  const canvas = document.createElement('canvas');
  canvas.width = 1;
  canvas.height = 1;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) return [0, 0, 0];
  ctx.fillStyle = color;
  ctx.fillRect(0, 0, 1, 1);
  const [r, g, b] = ctx.getImageData(0, 0, 1, 1).data;
  return [r, g, b];
}

function linear(channel: number) {
  const c = channel / 255;
  return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
}

// WCAG 2 contrast: the better of black and white is always at least 4.58:1.
function readableTextOn(color: string): 'black' | 'white' {
  const [r, g, b] = toSrgb(color).map(linear);
  const l = 0.2126 * r + 0.7152 * g + 0.0722 * b;
  const onBlack = (l + 0.05) / 0.05;
  const onWhite = 1.05 / (l + 0.05);
  return onBlack >= onWhite ? 'black' : 'white';
}

function Progress({ value }: { value: number }) {
  const percent = Math.min(100, Math.max(0, value));
  return (
    <div
      data-testid={`track-${value}`}
      role="progressbar"
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={percent}
      className="h-[8px] w-[200px] bg-muted/25"
    >
      <div
        data-testid={`fill-${value}`}
        className="h-full bg-brand"
        style={{ width: `${percent}%` }}
      />
    </div>
  );
}

function Swatch({
  color,
  'data-testid': testId,
}: {
  color: string;
  'data-testid'?: string;
}) {
  const text = useMemo(() => readableTextOn(color), [color]);
  // The color stands in as this element's brand: bg-brand paints it, and
  // hover:bg-brand-hover gives its hover mix from the one formula in the theme.
  const style = { '--color-brand': color } as CSSProperties;
  return (
    <div
      data-testid={testId}
      style={style}
      className={`rounded-md bg-brand px-md py-sm hover:bg-brand-hover ${
        text === 'white' ? 'text-white' : 'text-black'
      }`}
    >
      {color}
    </div>
  );
}

export default function RuntimeValues() {
  return (
    <div className="flex flex-col items-start gap-lg p-md">
      <div className="flex flex-col gap-sm">
        <Progress value={25} />
        <Progress value={50} />
        <Progress value={75} />
      </div>
      <div className="flex flex-wrap gap-sm">
        {colors.map((color, i) => (
          <Swatch key={i} data-testid={`swatch-${i}`} color={color} />
        ))}
      </div>
    </div>
  );
}
