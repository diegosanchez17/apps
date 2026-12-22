import { describe, expect, it } from 'vitest';
import { contrast, mix, spineColors, type Pixels, type Rgb } from './spine-colors';

const paint = (width: number, height: number, at: (x: number, y: number) => Rgb): Pixels => {
  const data: number[] = [];
  for (let y = 0; y < height; y += 1) for (let x = 0; x < width; x += 1) data.push(...at(x, y), 255);
  return { data, width, height };
};
const GREY: Rgb = [205, 210, 208];
const RED: Rgb = [170, 25, 20];
const NAVY: Rgb = [18, 28, 70];

describe('the spine of a real cover', () => {
  it('takes the colour of the edge and a colour of the cover for the title', () => {
    const { base, title, veil } = spineColors(paint(6, 40, () => GREY), paint(40, 60, (x, y) => (y === 20 && x > 5 ? RED : y > 50 ? [90, 95, 95] : GREY)));
    expect(base).toEqual(GREY);
    expect(title).toEqual(RED);
    expect(veil).toBe(0.15);
  });

  it('uses light letters on a dark cover without other colours', () => {
    const { title, author } = spineColors(paint(6, 40, () => NAVY), paint(40, 60, () => NAVY));
    expect(contrast(title, NAVY)).toBeGreaterThan(7);
    expect(title).toEqual(author);
  });

  it('covers a busy edge until the letters read well', () => {
    const edge = paint(6, 40, (_, y) => (y % 3 ? NAVY : [240, 235, 210]));
    const { base, title, author, veil } = spineColors(edge, edge);
    expect(veil).toBeGreaterThan(0.5);
    for (const color of [NAVY, [240, 235, 210] as Rgb]) for (const letters of [title, author]) expect(contrast(letters, mix(color, base, veil))).toBeGreaterThanOrEqual(4.4);
  });

  it('always finds readable letters, whatever the colour', () => {
    for (let r = 0; r < 256; r += 51) for (let g = 0; g < 256; g += 51) for (let b = 0; b < 256; b += 51) {
      const one = paint(4, 4, () => [r, g, b]);
      const { title, base } = spineColors(one, one);
      expect(contrast(title, base)).toBeGreaterThan(4.3);
    }
  });
});
