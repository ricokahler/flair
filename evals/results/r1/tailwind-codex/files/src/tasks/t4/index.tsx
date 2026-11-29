import { useLayoutEffect, useRef, useState, type CSSProperties } from 'react';
import { colors } from './data';

function Progress({ value }: { value: number }) {
  return (
    <div
      role="progressbar"
      aria-label="Progress"
      aria-valuenow={value}
      aria-valuemin={0}
      aria-valuemax={100}
      data-testid={`track-${value}`}
      className="h-sm w-[200px] overflow-hidden rounded-md bg-muted/20"
    >
      <div
        data-testid={`fill-${value}`}
        className="h-full bg-brand"
        style={{ width: `${value}%` }}
      />
    </div>
  );
}

function linearize(channel: number) {
  const value = channel / 255;
  return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
}

function Swatch({ color, index }: { color: string; index: number }) {
  const sampleRef = useRef<HTMLDivElement>(null);
  const [appearance, setAppearance] = useState({ background: color, foreground: 'black' });

  useLayoutEffect(() => {
    const sample = sampleRef.current;
    const surface = sample?.parentElement;
    if (!sample || !surface) return;

    const canvas = document.createElement('canvas');
    canvas.width = 1;
    canvas.height = 1;
    const context = canvas.getContext('2d');
    if (!context) return;

    function updateContrast() {
      const background = getComputedStyle(sample!).color;

      // Composite translucent colors against the same surface as the swatches.
      context!.fillStyle = getComputedStyle(surface!).backgroundColor;
      context!.fillRect(0, 0, 1, 1);
      context!.fillStyle = background;
      context!.fillRect(0, 0, 1, 1);

      const [red, green, blue] = context!.getImageData(0, 0, 1, 1).data;
      const luminance = 0.2126 * linearize(red) + 0.7152 * linearize(green) + 0.0722 * linearize(blue);
      const blackContrast = (luminance + 0.05) / 0.05;
      const whiteContrast = 1.05 / (luminance + 0.05);

      setAppearance({ background, foreground: blackContrast >= whiteContrast ? 'black' : 'white' });
    }

    updateContrast();
    const scheme = window.matchMedia('(prefers-color-scheme: dark)');
    scheme.addEventListener('change', updateContrast);
    return () => scheme.removeEventListener('change', updateContrast);
  }, [color]);

  return (
    <div ref={sampleRef} style={{ color }}>
      <div
        data-testid={`swatch-${index}`}
        style={{ '--swatch-color': appearance.background, color: appearance.foreground } as CSSProperties}
        className="rounded-md bg-[color:var(--swatch-color)] px-md py-sm hover:bg-[color-mix(in_oklch,var(--swatch-color),black_15%)]"
      >
        {color}
      </div>
    </div>
  );
}

export default function RuntimeValues() {
  return (
    <div className="space-y-md">
      <div className="space-y-sm">
        {[25, 50, 75].map((value) => <Progress key={value} value={value} />)}
      </div>
      <div className="flex flex-wrap gap-sm bg-surface text-text">
        {colors.map((color, index) => <Swatch key={index} color={color} index={index} />)}
      </div>
    </div>
  );
}
