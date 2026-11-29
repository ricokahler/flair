import type { CSSProperties } from 'react';
import { colors } from './data';

function Progress({ value }: { value: number }) {
  return <div data-testid={`track-${value}`} className="h-[8px] w-[200px] bg-gray-200">
    <div data-testid={`fill-${value}`} className="h-full bg-brand" style={{ width: `${value}%` }} />
  </div>;
}

function readableText(color: string) {
  const canvas = document.createElement('canvas');
  const context = canvas.getContext('2d');
  if (!context) return '#000000';
  context.fillStyle = '#000000';
  context.fillStyle = color;
  const normalized = context.fillStyle;
  context.fillStyle = normalized;
  const match = context.fillStyle.match(/^#([\da-f]{6})$/i);
  const rgbMatch = context.fillStyle.match(/^rgba?\(([\d.]+),\s*([\d.]+),\s*([\d.]+)/i);
  const channels = match
    ? match[1].match(/[\da-f]{2}/gi)!.map(part => parseInt(part, 16) / 255)
    : rgbMatch ? rgbMatch.slice(1, 4).map(part => Number(part) / 255) : null;
  if (!channels) return '#000000';
  const luminance = channels.map(v => v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4).reduce((sum, v, i) => sum + v * [0.2126, 0.7152, 0.0722][i], 0);
  return (1.05 / (luminance + 0.05) >= (luminance + 0.05) / 0.05) ? '#ffffff' : '#000000';
}

function Swatch({ color, index }: { color: string; index: number }) {
  return <div data-testid={`swatch-${index}`} className="rounded-md p-md hover:[background-color:color-mix(in_oklch,var(--swatch-color),black_15%)]" style={{ '--swatch-color': color, backgroundColor: 'var(--swatch-color)', color: readableText(color) } as CSSProperties}>{color}</div>;
}

export default function RuntimeColors() {
  return <div className="flex flex-col gap-md">
    {[25, 50, 75].map(value => <Progress key={value} value={value} />)}
    {colors.map((color, index) => <Swatch key={index} color={color} index={index} />)}
  </div>;
}
