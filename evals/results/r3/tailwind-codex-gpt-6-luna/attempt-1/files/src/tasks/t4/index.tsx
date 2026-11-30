import { useMemo, type CSSProperties } from 'react';
import { colors } from './data';

function readableInk(color: string): string {
  if (typeof document === 'undefined') return '#000000';
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 1;
  const context = canvas.getContext('2d', { willReadFrequently: true });
  if (!context) return '#000000';
  context.clearRect(0, 0, 1, 1);
  context.fillStyle = color;
  context.fillRect(0, 0, 1, 1);
  const [r, g, b] = context.getImageData(0, 0, 1, 1).data;
  const linear = [r, g, b].map((channel) => {
    const value = channel / 255;
    return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
  });
  const luminance = 0.2126 * linear[0] + 0.7152 * linear[1] + 0.0722 * linear[2];
  const blackContrast = (luminance + 0.05) / 0.05;
  const whiteContrast = 1.05 / (luminance + 0.05);
  return blackContrast >= 4.5 && blackContrast >= whiteContrast ? '#000000' : '#ffffff';
}

function Progress({ value }: { value: number }) {
  return <div className="progress-track" data-testid={`track-${value}`}>
    <div className="progress-fill" data-testid={`fill-${value}`} style={{ width: `${value}%` }} />
  </div>;
}

export default function RuntimeColors() {
  const inks = useMemo(() => colors.map(readableInk), []);
  return <div>
    {[25, 50, 75].map((value) => <Progress key={value} value={value} />)}
    {colors.map((color, index) => <div className="swatch" key={index} data-testid={`swatch-${index}`} style={{ '--swatch-color': color, '--swatch-ink': inks[index] } as CSSProperties}>{color}</div>)}
  </div>;
}
