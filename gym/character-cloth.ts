// What every garment is made of: its shades, its folds and the marks that several share. Same scene as character-art.ts.
// The light comes from the left, as on the objects (character-items.ts), and nothing here uses an id: the clothes are
// drawn many times on one page.

import { mix } from '../shared/color';
import { both, darker } from './character-hair';

export { both, darker };

export const BLACK_HOODIE = '#202227';
export const CREAM = '#f3ecdc';
export const STITCH = '#e0a95a';
export const METAL = '#cfd4dc';
export const GOLD = '#f5c542';

const rgb = (hex: string): number[] => [1, 3, 5].map((at) => parseInt(hex.slice(at, at + 2), 16));
export const lightness = (hex: string): number => { const [r, g, b] = rgb(hex); return r * 0.3 + g * 0.59 + b * 0.11; };
export const isLight = (hex: string): boolean => lightness(hex) > 190;
export const isDark = (hex: string): boolean => lightness(hex) < 50;
// With enough red in it for a red detail to be lost.
export const isWarm = (hex: string): boolean => rgb(hex)[0] > 110;

export const lighter = (color: string, amount: number): string => mix(color, '#ffffff', 1 - amount);

// The second colour of a garment: cream on most, dark red on white and cream, navy on the pale colours.
export const contrast = (color: string): string => {
  if (!isLight(color)) return CREAM;
  const parts = rgb(color);
  return Math.max(...parts) - Math.min(...parts) < 40 ? '#b3323f' : '#2c3a63';
};
// Seams and folds: a shade under the cloth, or over it on the darkest, where a shadow would be lost.
export const edge = (color: string): string => (isDark(color) ? lighter(color, 0.13) : darker(color, isLight(color) ? 0.13 : 0.2));
export const laces = (color: string): string => (isLight(color) ? darker(color, 0.34) : '#fff');

export const line = (d: string, color: string, width: number, extra = ''): string =>
  `<path d="${d}" fill="none" stroke="${color}" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round" ${extra}/>`;
export const fill = (d: string, color: string, extra = ''): string => `<path d="${d}" fill="${color}" ${extra}/>`;
export const dot = (x: number, y: number, r: number, color: string): string => `<circle cx="${x}" cy="${y}" r="${r}" fill="${color}" />`;
export const dashes = (d: string, color = STITCH, width = 0.8): string => line(d, color, width, 'stroke-dasharray="1.8 1.3"');

export const shade = (color: string, d: string): string => fill(d, '#000', `opacity="${isDark(color) ? 0.16 : isLight(color) ? 0.08 : 0.13}"`);
export const gleam = (color: string, d: string, width = 1.7): string => (isLight(color) ? '' : line(d, '#fff', width, `opacity="${isDark(color) ? 0.12 : 0.19}"`));

export const star = (x: number, y: number, size: number, color: string): string =>
  `<path transform="translate(${x} ${y}) scale(${size})" d="M0-5L1.5-1.6L5-1.3L2.3 1L3.2 4.6L0 2.6L-3.2 4.6L-2.3 1L-5-1.3L-1.5-1.6Z" fill="${color}" />`;

export const neck = (skin: string): string => `<rect x="95" y="130" width="10" height="13" rx="3" fill="${skin}" />`;

// A ribbon tied around 0,0, about 14 wide.
export const bow = (x: number, y: number, size: number, color: string): string =>
  `<g transform="translate(${x} ${y}) scale(${size})">${line('M-.8.8L-3.2 7M.8.8L3.2 6.4', darker(color, 0.1), 1.9)}${fill('M0 0Q-3-4-6.6-3.4Q-7.8 0-6.6 3.4Q-3 3.8 0 0ZM0 0Q3-4 6.6-3.4Q7.8 0 6.6 3.4Q3 3.8 0 0Z', color)}${line('M-1.8-.2L-4.8-.8M1.8-.2L4.8-.8', edge(color), 0.9)}<rect x="-1.5" y="-1.8" width="3" height="3.6" rx="1.2" fill="${darker(color, 0.18)}" /></g>`;

// Two colours of flowers and one of leaves, for the prints.
export const tropical = (color: string): [string, string, string] =>
  (isLight(color) ? ['#ee6a7c', '#f0a04b', '#58a58a'] : ['#fff6e6', '#ffb3a7', isDark(color) ? '#3f9a6e' : darker(color, 0.32)]);

// A flower of a printed shirt, with two leaves behind.
export const bloom = (x: number, y: number, size: number, petals: string, leaves: string): string =>
  `<g transform="translate(${x} ${y}) scale(${size})">${fill('M1 1Q5.6.4 7.2 4.4Q2.6 5.6 1 1ZM-1-1Q-5.6-.4-7.2-4.4Q-2.6-5.6-1-1Z', leaves)}<g fill="${petals}">${[0, 72, 144, 216, 288]
    .map((turn) => `<ellipse cx="0" cy="-2.5" rx="1.75" ry="2.3" transform="rotate(${turn})" />`).join('')}</g><circle r="1.15" fill="${GOLD}" /></g>`;
