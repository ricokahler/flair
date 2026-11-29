import { useMemo, type CSSProperties } from 'react';
import { colors } from './data';
import { readableInk } from './ink';

function Progress({ value }: { value: number }) {
  const percent = Math.min(100, Math.max(0, value));
  return (
    <div
      data-testid={`track-${value}`}
      role="progressbar"
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={percent}
      className="h-2 w-50 overflow-hidden rounded-full bg-muted/25"
    >
      <div
        data-testid={`fill-${value}`}
        className="h-full bg-brand"
        style={{ width: `${percent}%` }}
      />
    </div>
  );
}

const ink = { black: 'text-black', white: 'text-white' };

// The swatch is a brand scope: its color is the brand inside it, so
// brand-hover is the hover mix of that color, from the one shared formula.
function Swatch({ color, testId }: { color: string; testId: string }) {
  const text = useMemo(() => ink[readableInk(color)], [color]);
  return (
    <div
      data-testid={testId}
      className={`rounded-md bg-brand px-md py-sm hover:bg-brand-hover ${text}`}
      style={{ '--color-brand': color } as CSSProperties}
    >
      {color}
    </div>
  );
}

export default function RuntimeValues() {
  return (
    <div className="flex flex-col items-start gap-md p-lg">
      {[25, 50, 75].map((value) => (
        <Progress key={value} value={value} />
      ))}
      <div className="flex flex-wrap gap-sm">
        {colors.map((color, index) => (
          <Swatch key={index} color={color} testId={`swatch-${index}`} />
        ))}
      </div>
    </div>
  );
}
