import type { ComponentProps, CSSProperties } from 'react';
import { colors } from './data';

function Progress({ value }: { value: number }) {
  const percent = Math.min(100, Math.max(0, value));
  return (
    <div
      data-testid={`track-${value}`}
      role="progressbar"
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={percent}
      className="h-2 w-50 overflow-hidden rounded-md bg-brand/20"
    >
      <div
        data-testid={`fill-${value}`}
        className="h-full bg-brand"
        style={{ width: `${percent}%` }}
      />
    </div>
  );
}

// The swatch's color is the brand and the accent in effect inside it, so the
// shared tokens derive the rest in the browser: hover:bg-brand-hover is its
// hover mix, and text-on-accent is black or white, whichever contrasts more
// (always at least 4.5:1).
function Swatch({ color, ...props }: { color: string } & ComponentProps<'div'>) {
  const context = {
    '--color-brand': color,
    '--color-accent': color,
  } as CSSProperties;
  return (
    <div
      {...props}
      style={context}
      className="flex h-16 w-40 items-center justify-center rounded-md bg-brand text-on-accent hover:bg-brand-hover"
    >
      {color}
    </div>
  );
}

export default function RuntimeValues() {
  return (
    <div className="flex flex-col gap-lg p-md">
      <div className="flex flex-col gap-md">
        {[25, 50, 75].map((value) => (
          <Progress key={value} value={value} />
        ))}
      </div>
      <div className="flex flex-wrap gap-md">
        {colors.map((color, index) => (
          <Swatch key={index} color={color} data-testid={`swatch-${index}`} />
        ))}
      </div>
    </div>
  );
}
