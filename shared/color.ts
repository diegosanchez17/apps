// Text colour and gradient stops that keep text on a coloured surface readable (WCAG AA, 4.5:1).
const DARK = '#0a0a0a';
const WHITE = '#ffffff';
const MIN_CONTRAST = 4.5;

export interface Paint {
  on: string;    // Text and icon colour on the surface.
  from: string;  // Gradient start, where the text usually sits.
  to: string;    // Gradient end.
}

function toRgb(hex: string): number[] {
  return [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
}

function toHex(rgb: number[]): string {
  return `#${rgb.map((v) => Math.round(v).toString(16).padStart(2, '0')).join('')}`;
}

// Mixes `amount` (0-1) of `color` with the rest of `other`, like CSS color-mix().
export function mix(color: string, other: string, amount: number): string {
  const a = toRgb(color);
  const b = toRgb(other);
  return toHex(a.map((v, i) => v * amount + b[i] * (1 - amount)));
}

function luminance(hex: string): number {
  const [r, g, b] = toRgb(hex).map((v) => {
    const c = v / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

export function contrast(a: string, b: string): number {
  const [light, dark] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (light + 0.05) / (dark + 0.05);
}

// Deep colours (red) keep white text on a slightly darkened start; bright ones (lime, yellow, emerald)
// switch to dark text and a gradient that never gets too dark for it.
export function paintFor(color: string): Paint {
  const whiteFrom = mix(color, DARK, 0.85);
  if (contrast(WHITE, whiteFrom) >= MIN_CONTRAST) {
    return { on: WHITE, from: whiteFrom, to: mix(color, DARK, 0.58) };
  }
  return { on: DARK, from: color, to: mix(color, DARK, 0.8) };
}

// Inline custom properties for an element painted with `color`: --c, --c-on, --c-from, --c-to.
export function paintStyle(color: string): string {
  const paint = paintFor(color);
  return `--c:${color};--c-on:${paint.on};--c-from:${paint.from};--c-to:${paint.to}`;
}
