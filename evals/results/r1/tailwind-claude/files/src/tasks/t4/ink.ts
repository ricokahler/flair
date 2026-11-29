// Picks black or white text for a background color known only at run time.
// The browser parses the color (any CSS syntax it supports) by painting it on
// a 1x1 canvas; the pixel gives its sRGB channels.

let context: CanvasRenderingContext2D | null | undefined;

function canvas(): CanvasRenderingContext2D | null {
  if (context === undefined) {
    const element = document.createElement('canvas');
    element.width = 1;
    element.height = 1;
    context = element.getContext('2d', { willReadFrequently: true });
  }
  return context;
}

function paint(ctx: CanvasRenderingContext2D, color: string): number[] | null {
  // An invalid color leaves fillStyle unchanged, so two different starting
  // values only end up equal when the color parsed.
  ctx.fillStyle = '#000000';
  ctx.fillStyle = color;
  const first = ctx.fillStyle;
  ctx.fillStyle = '#ffffff';
  ctx.fillStyle = color;
  if (ctx.fillStyle !== first) return null;

  ctx.clearRect(0, 0, 1, 1);
  ctx.fillRect(0, 0, 1, 1);
  const [r, g, b] = ctx.getImageData(0, 0, 1, 1).data;
  return [r, g, b];
}

// The computed value of a color the canvas cannot parse directly.
function resolve(color: string): string {
  const probe = document.createElement('span');
  probe.style.color = color;
  document.body.append(probe);
  const resolved = getComputedStyle(probe).color;
  probe.remove();
  return resolved;
}

function srgb(color: string): number[] | null {
  const ctx = canvas();
  if (!ctx) return null;
  return paint(ctx, color) ?? paint(ctx, resolve(color));
}

function luminance([r, g, b]: number[]): number {
  const [lr, lg, lb] = [r, g, b].map((channel) => {
    const c = channel / 255;
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * lr + 0.7152 * lg + 0.0722 * lb;
}

/** Black or white, whichever contrasts more (always at least 4.5:1). */
export function readableInk(color: string): 'black' | 'white' {
  const channels = srgb(color);
  if (!channels) return 'black';
  const l = luminance(channels);
  const onBlack = (l + 0.05) / 0.05;
  const onWhite = 1.05 / (l + 0.05);
  return onBlack >= onWhite ? 'black' : 'white';
}
