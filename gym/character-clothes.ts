// The wardrobe of the characters, put together on the same scene as character-art.ts: tops (character-tops.ts), bottoms
// (character-bottoms.ts) and shoes (character-shoes.ts).
// The body goes under the bottoms and the tops over them, so skin never covers a waistband.

import { BOTTOMS, waistband, type Bottom } from './character-bottoms';
import { BLACK_HOODIE, both, darker, edge, fill, line } from './character-cloth';
import { SHOES, SOCK } from './character-shoes';
import { easeOf, isCropped, sleeveOf, topArt, topOf } from './character-tops';

export { BLACK_HOODIE, easeOf, edge, isCropped, sleeveOf, topArt };

// The bare body, for the tops that leave some of it in sight.
export const bodyArt = (top: string, skin: string, onSkin = ''): string => (topOf(top).sleeve(skin).length !== 'nada' && !isCropped(top) ? ''
  : `${fill('M78.5 156Q78.5 142.4 92 141H108Q121.5 142.4 121.5 156L118.4 180L119.6 200H80.4L81.6 180Z', skin)}${onSkin}${line('M100 185v2.6', darker(skin, 0.25), 1.3)}`);

// A dress brings its own skirt.
export const isDress = (top: string): boolean => !!topOf(top).skirt;
const belowOf = (top: string, bottom: string): Bottom => topOf(top).skirt ?? BOTTOMS[bottom] ?? BOTTOMS.bolsillos;

export const coversShoes = (top: string, bottom: string): boolean => !!(topOf(top).skirt ?? BOTTOMS[bottom])?.isLong;
// The calves, socks apart. Turn-ups and the like cover what is drawn on them.
export const showsLegs = (top: string, bottom: string): boolean => belowOf(top, bottom).legs === 'todo' && (isDress(top) || bottom !== 'piratas');

// Left leg, centred like the sock and the shoe on x 89.5.
const LEG = { bajo: 'M86 220H93V231H86Z', todo: 'M82.6 203H98.8Q98.4 217 94.2 225Q93.4 228 93.4 231H85.6Q85.6 228 84.8 225Q82.8 217 82.6 203Z' };

export interface Outfit { top: string; topColor: string; bottom: string; bottomColor: string; shoes: string; shoesColor: string }

// What is on the skin (character-skin.ts) goes under the clothes.
export interface OnSkin { body: string; leg: string }

// `fit` bends a drawing to the figure and `widen`, to the build. Shoes keep their size, but move with the legs. `lift` is what the height adds over
// the hips (negative is up): the legs stretch from the floor to meet it.
// In parts, from back to front: `garment` is what is worn, between the skin with its shoes and the boots that go over it.
export function lowerParts(o: Outfit, skin: string, scale: number, fit: (markup: string) => string, widen: (markup: string) => string, onSkin: OnSkin, lift: number): { under: string; garment: string; over: string; isSkirt: boolean } {
  const bottom = belowOf(o.top, o.bottom);
  const color = isDress(o.top) ? o.topColor : o.bottomColor;
  const shoe = SHOES[o.shoes] ?? SHOES.clasicas;
  const shift = (-10.5 * (scale - 1)).toFixed(2);
  const one = fit(bottom.isLong && shoe.foot ? shoe.foot(o.shoesColor) : shoe.art(o.shoesColor, skin));
  const pair = scale === 1 ? one : `<g transform="translate(${shift} 0)">${one}</g>`;
  const shoes = both(pair);
  const legs = fit(`${both(`${bottom.legs ? fill(LEG[bottom.legs], skin) : ''}${shoe.isBoot || shoe.isBare ? '' : SOCK}`)}${onSkin.leg}`);
  const isUnder = !shoe.isBoot || bottom.isLong || bottom.isMidi;
  // These garments start at the hip and need the rest up to the waist.
  const needsWaist = !isDress(o.top) && (['bolsillos', 'corto', 'mallas', 'banador'].includes(o.bottom) || !BOTTOMS[o.bottom]);
  const waist = needsWaist ? `${fill('M80.2 191H119.8L121 199H79Z', color)}${waistband(darker(color, 0.2))}` : '';
  // Tucked under a long top, so no height or low waist leaves a gap at its hem.
  const tuck = isCropped(o.top) ? '' : fill('M81.6 184H118.4L119.8 191V197H80.2V191Z', color);
  const body = fit(bodyArt(o.top, skin, onSkin.body));
  const stretch = (markup: string): string => (lift ? `<g transform="matrix(1 0 0 ${1 - lift / 50} 0 ${lift * 5})">${markup}</g>` : markup);
  const raised = lift && body ? `<g transform="translate(0 ${lift})">${body}</g>` : body;
  return {
    under: `${widen(raised + stretch(legs))}${isUnder ? shoes : ''}`,
    garment: stretch(widen(fit(tuck + waist + bottom.art(color, skin)))),
    over: isUnder ? '' : shoes,
    isSkirt: !!bottom.isSkirt,
  };
}
