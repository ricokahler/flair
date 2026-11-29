import type { CSSProperties } from 'react';
import { colors } from './data';

function Progress({ value }: { value: number }) {
  return (
    <div
      data-testid={`track-${value}`}
      className="mb-2 h-2 w-50 overflow-hidden rounded-md bg-muted"
    >
      <div
        data-testid={`fill-${value}`}
        className="h-full bg-brand"
        style={{ width: `${value}%` }}
      />
    </div>
  );
}

// The swatch's color is its brand, so the theme's hover mix applies to it.
function Swatch({ color, index }: { color: string; index: number }) {
  return (
    <div
      data-testid={`swatch-${index}`}
      className="bg-brand p-4 text-[contrast-color(var(--color-brand))] hover:bg-brand-hover"
      style={{ '--color-brand': color } as CSSProperties}
    >
      {color}
    </div>
  );
}

export default function RunTimeValues() {
  return (
    <>
      {[25, 50, 75].map((value) => (
        <Progress key={value} value={value} />
      ))}
      {colors.map((color, index) => (
        <Swatch key={index} color={color} index={index} />
      ))}
    </>
  );
}
