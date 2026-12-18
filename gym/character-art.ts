// Draws a character as SVG, one string per layer, on the 200×280 scene of the opening screen (index.html).
// The opening screen has a slot per layer and its own animations; the side menu and the editor stack the calm ones.
// Everything comes from option ids (character.ts), so nothing stored or imported ever reaches the markup.

import { mix } from '../shared/color';
import { colorOf, DEFAULT_CHARACTER, dressForSeason, type Character } from './character';
import { BLACK_HOODIE, bodyArt, lowerArt, sleeveOf, topArt } from './character-clothes';
import { isHolding, isTasty, itemArt, landedArt } from './character-items';
import { moodOf, opensEyes, opensMouth } from './character-mood';
import { coversHair, earringArt, glassesArt, headwear, isDarkGlasses, topOf } from './character-extras';
import { armTattoo, bodySkin, faceMarks, legSkin, limbMarks, neckTattoo, type Limb } from './character-skin';
import { both, darker, hairArt, underCap } from './character-hair';

export const LAYERS = [
  'back', 'legs', 'torso', 'armCalm', 'armsUp', 'head', 'faceCalm', 'faceLook', 'faceScared', 'sipArm', 'item', 'sipHand', 'thumbSleeve', 'thumbHand', 'alarm', 'itemTop',
] as const;
export type Layer = (typeof LAYERS)[number];
export type Pieces = Record<Layer, string>;

const LINE = '#1b1d22';

// ---------- Face ----------

// Short hairs of a three-day beard: along the jaw, the chin and over the lip, sparser towards the cheeks. Scattered
// with a fixed recipe, so every drawing is the same.
const STUBBLE = (() => {
  const hairs: string[] = [];
  for (let row = 0; row < 13; row++) {
    for (let col = 0; col < 29; col++) {
      const noise = (seed: number): number => { const n = Math.sin((row * 37 + col + 1) * seed) * 1000; return n - Math.floor(n); };
      const dx = (col - 14) * 1.1 + (row % 2) * 0.55 + (noise(12.9) - 0.5) * 1;
      const y = 121.4 + row * 0.95 + (noise(78.2) - 0.5) * 0.9;
      const side = Math.abs(dx);
      const top = side > 12.5 ? 120.4 : side > 6 ? 123.6 + (12.5 - side) * 0.22 : 121.9;
      const isMouth = (dx / 5) ** 2 + ((y - 126.3) / 1.9) ** 2 < 1;
      if (dx ** 2 + (y - 117.6) ** 2 > 15.1 ** 2 || y < top || isMouth || (y < top + 1.4 && side > 6 && noise(4.7) < 0.5)) continue;
      hairs.push(`M${(100 + dx).toFixed(1)} ${y.toFixed(1)}l${(dx * 0.02 + (noise(3.3) - 0.5) * 0.3).toFixed(2)} .5`);
    }
  }
  return hairs.join('');
})();

// The mouth is drawn over the face, so these beards keep clear of it: the bare patch of a full beard is as
// big as the mouth, and the goatee starts under it. The moustache is apart (moustacheArt): it goes over the mouth.
// `wide`: the mood opens the mouth down to about y 131 (see opensMouth).
function beardArt(style: string, H: string, skin: string, wide: boolean): string {
  const full = (bottom: string): string =>
    `M84.4 119Q85.6 122.4 88.4 123.4Q92 125 94.4 123.4Q100 121 105.6 123.4Q108 125 111.6 123.4Q114.4 122.4 115.6 119Q117.4 130 ${bottom}Q82.6 130 84.4 119Z`;
  const lips = wide
    ? `<ellipse cx="100" cy="127.7" rx="6.6" ry="4.6" fill="${skin}" />`
    : `<ellipse cx="100" cy="126.6" rx="5.8" ry="2.8" fill="${skin}" />`;
  switch (style) {
    case 'tres-dias': {
      // Three soft shadows, darker towards the jaw, and the hairs on top.
      const shade = (d: string, opacity: number): string => `<path d="${d}" fill="${H}" opacity="${opacity}" />`;
      return `${shade('M84.3 119.4Q86.6 123.6 91 124.2Q94 124.4 95.6 122.8Q100 121 104.4 122.8Q106 124.4 109 124.2Q113.4 123.6 115.7 119.4A15.8 15.8 0 0 1 84.3 119.4Z', 0.12)}
      ${shade('M84.9 122.4Q88 127 93.4 127.8Q100 130.6 106.6 127.8Q112 127 115.1 122.4A15.8 15.8 0 0 1 84.9 122.4Z', 0.12)}
      ${shade('M87 127Q93 130.6 100 130.8Q107 130.6 113 127A15.8 15.8 0 0 1 87 127Z', 0.1)}
      <path d="${STUBBLE}" fill="none" stroke="${H}" stroke-width=".36" stroke-linecap="round" opacity=".5" />`;
    }
    case 'perilla': return wide
      ? `<path d="M96 132.8Q100 131.8 104 132.8Q104 137.8 100 139Q96 137.8 96 132.8Z" fill="${H}" />`
      : `<path d="M95.6 130.4Q100 129 104.4 130.4Q104.4 137 100 138.4Q95.6 137 95.6 130.4Z" fill="${H}" />`;
    case 'corta': return `<path d="${full('109.6 134Q100 138.4 90.4 134')}" fill="${H}" />${lips}`;
    case 'larga': return `<path d="${full('112 139Q106 150 100 151.4Q94 150 88 139')}" fill="${H}" />${lips}
      <path d="M95 135q.6 6 3.4 10.6M105 135q-.6 6-3.4 10.6" fill="none" stroke="${mix(H, '#ffffff', 0.8)}" stroke-width="1" stroke-linecap="round" />`;
    default: return '';
  }
}

// Drawn after the mouth of every face, so it covers the upper lip as a real one does.
const moustacheArt = (style: string, H: string): string =>
  (style === 'bigote' ? `<path d="M100 122.4Q95.6 121 92 124.8Q96.4 126 100 124Q103.6 126 108 124.8Q104.4 121 100 122.4Z" fill="${H}" />` : '');

// Open eyes of the calm pose, centred on 93.5 and 106.5. With a wink, only the first.
function eyesArt(style: string, iris: string, isWink = false): string {
  const look = (r: number, y = 0): string => `<circle cy="${y}" r="${r}" fill="${iris}" /><circle cy="${y}" r="${(r * 0.52).toFixed(2)}" fill="${LINE}" /><circle cx=".7" cy="${(y - 0.8).toFixed(1)}" r=".6" fill="#fff" />`;
  const lid = (d: string, width = 1.1): string => `<path d="${d}" fill="none" stroke="${LINE}" stroke-width="${width}" stroke-linecap="round" />`;
  // Drawn as the right eye; the left one is its mirror.
  const eye = {
    almendrados: `<path d="M-3.8.8Q-1-3.2 3.8-1Q1.6 2.8-3.8.8Z" fill="#fff" />${look(1.75, -0.3)}${lid('M-3.8.8Q-1-3.2 3.9-1.1')}`,
    rasgados: `<path d="M-3.8.5Q0-2 3.9-.6Q.6 2-3.8.5Z" fill="#fff" />${look(1.35)}${lid('M-3.9.5Q0-2.2 4-.8', 1.3)}`,
    grandes: `<ellipse rx="3.7" ry="4.3" fill="#fff" />${look(2.6, 0.2)}${lid('M-3.5-1.8Q0-5.8 3.5-1.8')}`,
    pestanas: `<ellipse rx="3.1" ry="3.4" fill="#fff" />${look(2.1, 0.1)}${lid('M-3-1.2Q0-4.8 3.2-1.4M3-1.6l1.9-1.5M1.8-2.8l1.1-1.9', 1.2)}`,
  }[style] ?? `<ellipse rx="3.3" ry="2.7" fill="#fff" />${look(2.1)}${lid('M-3.3-.7Q0-3.9 3.3-.7')}`;
  return `<g transform="translate(93.5 118) scale(-1 1)">${eye}</g>${isWink ? '' : `<g transform="translate(106.5 118)">${eye}</g>`}`;
}

const LASHES = `<path d="M90.8 114.6l-1.9-1.5M92 113.6l-1.1-1.9M109.2 114.6l1.9-1.5M108 113.6l1.1-1.9" fill="none" stroke="${LINE}" stroke-width="1.1" stroke-linecap="round" />`;

// ---------- Body ----------

// Wider or narrower around the middle; arms change thickness and move out a little.
const BUILD: Record<string, { scale: number; arm: number; out: number }> = {
  delgada: { scale: 0.91, arm: 9.4, out: -1.4 }, media: { scale: 1, arm: 11, out: 0 }, ancha: { scale: 1.13, arm: 13.4, out: 2.4 },
};
const widen = (markup: string, scale: number): string =>
  (scale === 1 ? markup : `<g transform="matrix(${scale} 0 0 1 ${(100 * (1 - scale)).toFixed(2)} 0)">${markup}</g>`);

// ---------- Everything together ----------

const FRECKLES = [[88.6, 121.6], [91, 122.6], [89.6, 124.4], [92.6, 124.2], [107.4, 124.2], [109, 122.6], [111.4, 121.6], [110.4, 124.4]];

// How far the height moves everything over the hips; the legs make up for it.
export const liftOf = (c: Character): number => ({ alta: -10, baja: 10 }[c.height] ?? 0);

// The layers over the hips are drawn at the average height: whoever stacks them moves them by `lift`.
// Only the layers the opening screen stores; the flexing pose of the sign-in screen is drawn apart (flexSvg).
export function pieces(c: Character, lift = liftOf(c)): Pieces {
  const { armsFlex: _arms, faceFlex: _face, bodyBare: _body, ...stored } = parts(c, lift);
  return stored;
}

function parts(c: Character, lift: number): Pieces & { armsFlex: string; faceFlex: string; bodyBare: string } {
  const skin = colorOf(c, 'skin');
  const isDeep = c.skin === 'moreno' || c.skin === 'ebano';
  // On deep skin the original brown of the mouth would not be seen.
  const mouth = isDeep ? '#d08a7c' : c.skin === 'castano' ? '#3d1a12' : '#7a3e2a';
  const crease = c.skin === DEFAULT_CHARACTER.skin ? '#c98d63' : darker(skin, 0.18);
  const H = colorOf(c, 'hairColor');
  const L = c.hairColor === DEFAULT_CHARACTER.hairColor ? '#6b4630' : c.hairColor === 'blanco' ? '#b9bac2' : mix(H, '#ffffff', 0.74);
  const iris = colorOf(c, 'eyeColor');
  const topColor = c.top === 'estampada' ? BLACK_HOODIE : colorOf(c, 'topColor');
  const { scale, arm, out } = BUILD[c.build] ?? BUILD.media;

  // Head: a scarf covers hair, ears and earrings; a cap or a hat, everything above its edge.
  const hair = hairArt(c.hair, H, L, skin);
  const sit = hair.sit ?? hair.rise ?? 0;
  const isCovered = c.head === 'panuelo';
  const isCapped = coversHair(c.head);
  const shown = (markup = ''): string => (isCovered ? '' : isCapped ? underCap(markup) : markup);
  const earring = isCovered ? '' : earringArt(c.earrings);
  const freckles = c.freckles !== 'si' ? '' : `<g fill="${isDeep ? darker(skin, 0.45) : mix('#8a4a28', skin, 0.6)}">${FRECKLES.map(([x, y]) => `<circle cx="${x}" cy="${y}" r=".45" />`).join('')}</g>`;

  // Faces
  // Each kind has its own arch, not only its width. A fringe hides part of them, as in life: they share its colour.
  const kind = { finas: { width: 1.1, d: 'M103.2 112.8q3.4-3.4 7.2-.6' }, normales: { width: 2, d: 'M103.2 112.4q3.6-2 7 .4' }, gruesas: { width: 3, d: 'M103.4 112.4q3.6-1.2 6.8.6' } }[c.brows];
  const browColor = kind ? H : LINE;
  const brow = (d: string, color = browColor): string => `<path d="${d}" fill="none" stroke="${color}" stroke-width="${kind?.width ?? 1.6}" stroke-linecap="round" />`;
  const restBrows = kind ? both(brow(kind.d)) : '';
  const mood = moodOf(c.mood, mouth, darker(skin, 0.13), LINE);
  const moustache = moustacheArt(c.beard, H);
  const glasses = glassesArt(c.glasses);
  const shut = `<path d="M90.5 118.5q3-3.2 6 0M103.5 118.5q3-3.2 6 0" fill="none" stroke="${LINE}" stroke-width="1.7" stroke-linecap="round" />`;
  // Open eyes close for the sip: they share the classes, and so the timing, of the smile and the pursed lips.
  const tasty = isTasty(c.item);
  const isShut = c.eyes === 'felices' && !opensEyes(c.mood);
  const openEyes = mood?.eyes ?? `${eyesArt(c.eyes, iris, mood?.isWink)}${mood?.isWink ? `<path d="M103 118.8q3.4-3.4 7 0" fill="none" stroke="${LINE}" stroke-width="1.7" stroke-linecap="round" />` : ''}${mood?.lids ?? ''}`;
  const seenEyes = mood?.isWide ? `<g transform="matrix(1.06 0 0 1.28 -6 -33)">${openEyes}</g>` : openEyes;
  const calmEyes = isShut && !mood?.eyes ? shut : !tasty ? seenEyes : `<g class="sip-smile">${seenEyes}</g><g class="sip-lips">${shut}</g>`;
  const lashes = c.eyes === 'pestanas' ? LASHES : '';

  // Arms: the sleeve follows the garment in every pose.
  const sleeve = sleeveOf(c.top, topColor);
  const isLong = sleeve.length === 'larga' || !!sleeve.under;
  const longColor = sleeve.under ?? sleeve.color;
  const cuff = sleeve.under ? darker(sleeve.under, 0.2) : sleeve.cuff ?? darker(sleeve.color, 0.22);
  const stroke = (d: string, color: string, width: number, extra = ''): string =>
    `<path d="${d}" fill="none" stroke="${color}" stroke-width="${width.toFixed(1)}" stroke-linecap="round" stroke-linejoin="round"${extra} />`;
  // `whole` is the arm; the others, where a sleeve to the elbow and a short one end, and the edge of the short one.
  const limb = (whole: string, elbow: string, short: string, edge: string, onSkin = ''): string => {
    const rings = sleeve.rings ? `<path d="${whole}" fill="none" stroke="${sleeve.rings}" stroke-width="${arm.toFixed(1)}" stroke-linejoin="round" stroke-dasharray="4.5 5.5" stroke-dashoffset="-5" />` : '';
    const stripes = sleeve.stripes ? stroke(whole, sleeve.stripes, 4.6) + stroke(whole, sleeve.color, 1.8) : '';
    const base = isLong ? stroke(whole, longColor, arm) + rings + stripes : stroke(whole, skin, arm - 2.6) + onSkin;
    if (sleeve.length === 'codo') return base + stroke(elbow, sleeve.color, arm + 2);
    if (sleeve.length === 'corta') return base + (sleeve.trim ? stroke(edge, sleeve.trim, arm + 0.4) : '') + stroke(short, sleeve.color, arm + 0.4);
    return base;
  };
  const left = 80 - out;
  const right = 120 + out;

  const cheek = tasty ? ' class="sip-cheek"' : '';
  const isEmpty = !isHolding(c.item);
  // Marks are on both arms; the tattoo, only on the left one.
  const bare = arm - 2.6;
  const marked = (way: Limb): string => limbMarks(c, way, skin, bare);
  const down: Limb = [[left, 151], [left - 4, 174], [left - 4, 187]];
  const up: Limb = [[left, 151], [left - 14, 131], [left - 17, 113]];
  const upRight: Limb = up.map(([x, y]) => [200 - x, y] as const);
  const hanging = (tattoo: string): string => `${limb(`M${left} 151l-4 23 0 13`, `M${left} 151l-3.2 18`, `M${left} 151l-2 10`, `M${left} 151l-2.4 12.2`, marked(down) + tattoo)}
      ${isLong ? `<rect x="${left - 9}" y="185" width="10" height="5" rx="2.5" fill="${cuff}" />` : ''}
      <circle cx="${left - 4}" cy="193" r="4.5" fill="${skin}" />`;

  // Double biceps: upper arms out and up on a slant, forearms bent back in so the fists end by the ears, and a bump
  // on top of each upper arm. Slanted, not square, so from afar it still reads as arms and not a frame round the
  // head. Drawn a little too proud for such small arms, which is the joke.
  const elbowL: readonly [number, number] = [left - 23, 138];
  const fistL: readonly [number, number] = [left - 13, 117.5];
  const flexL: Limb = [[left, 151], elbowL, fistL];
  const flexR: Limb = flexL.map(([x, y]) => [200 - x, y] as const);
  const bump = isLong || sleeve.length === 'codo' ? (isLong ? longColor : sleeve.color) : skin;
  const bx = left - 11.5 + 0.49 * (arm / 2);
  const by = 144.5 - 0.87 * (arm / 2);
  const br = (arm / 2 + 1.4).toFixed(1);
  const fist = (x: number): string => `<circle class="fist" cx="${x.toFixed(1)}" cy="${fistL[1]}" r="5.2" fill="${skin}" />`;
  const cuffAt = (x: number, way: number): string => `M${(x - 3.6 * way).toFixed(1)} 119.6l${(7.2 * way).toFixed(1)} 3.6`;
  const spark = (x: number, way: number): string => `M${(x - 4 * way).toFixed(1)} ${(by - 7).toFixed(1)}l${(-1.6 * way).toFixed(1)}-3M${x.toFixed(1)} ${(by - 8.4).toFixed(1)}v-3.4M${(x + 4 * way).toFixed(1)} ${(by - 7).toFixed(1)}l${(1.6 * way).toFixed(1)}-3`;
  const armsFlex = `${limb(`M${left} 151l-23-13 10-20.5M${right} 151l23-13-10-20.5`, `M${left} 151l-20-11.3M${right} 151l20-11.3`, `M${left} 151l-9-5.1M${right} 151l9-5.1`, `M${left} 151l-10.6-6M${right} 151l10.6-6`, marked(flexL) + marked(flexR) + armTattoo(c, flexL, bare))}
      <circle cx="${bx.toFixed(1)}" cy="${by.toFixed(1)}" r="${br}" fill="${bump}" /><circle cx="${(200 - bx).toFixed(1)}" cy="${by.toFixed(1)}" r="${br}" fill="${bump}" />
      ${isLong ? `<path d="${cuffAt(left - 14.6, 1)}${cuffAt(200 - left + 14.6, -1)}" stroke="${cuff}" stroke-width="4.5" stroke-linecap="round" />` : ''}
      <g class="shine" stroke="#ffd84d" stroke-width="1.4" stroke-linecap="round"><path d="${spark(bx, 1)}${spark(200 - bx, -1)}" /></g>
      ${fist(fistL[0])}${fist(200 - fistL[0])}`;
  // Brows down, a cocky grin with the teeth showing, and a drop of sweat: trying hard.
  const tough = kind ? kind.width : 1.6;
  const faceFlex = `<path d="M89.4 111.8l7 2.2M103.6 114l7-2.2" fill="none" stroke="${browColor}" stroke-width="${tough}" stroke-linecap="round" />
      ${calmEyes}
      <path d="M94.6 123.8q5.4 5.6 10.8 0Z" fill="#5b1d16" /><path d="M95.6 124.4h8.8" stroke="#fff" stroke-width="1.6" stroke-linecap="round" />
      ${moustache}${glasses}
      <path class="sweat" d="M115.4 108.6q-2.6 4.2 0 6q2.6-1.8 0-6Z" fill="#7dd3fc" />`;

  return {
    back: isCapped && hair.capBack ? hair.capBack : shown(hair.back),
    legs: lowerArt({ top: c.top, bottom: c.bottom, bottomColor: colorOf(c, 'bottomColor'), shoes: c.shoes, shoesColor: colorOf(c, 'shoesColor') }, skin, scale, (markup) => widen(markup, scale), { body: bodySkin(c, skin), leg: legSkin(c, skin) }, lift),
    torso: widen(topArt(c.top, topColor, skin) + neckTattoo(c), scale),
    armCalm: hanging(armTattoo(c, down, bare)) + (isEmpty ? `<g transform="matrix(-1 0 0 1 200 0)">${hanging('')}</g>` : ''),
    armsUp: `${limb(`M${left} 151l-14-20-3-18M${right} 151l14-20 3-18`, `M${left} 151l-11.6-16.6M${right} 151l11.6-16.6`, `M${left} 151l-7-10M${right} 151l7-10`, `M${left} 151l-8.3-11.9M${right} 151l8.3-11.9`, marked(up) + marked(upRight) + armTattoo(c, up, bare))}
      ${isLong ? `<path d="M${left - 19.5} 112.5l7.5-1.5M${right + 12} 111l7.5 1.5" stroke="${cuff}" stroke-width="5" stroke-linecap="round" />` : ''}
      <circle cx="${left - 17}" cy="106" r="5" fill="${skin}" /><circle cx="${right + 17}" cy="106" r="5" fill="${skin}" />`,
    head: `<circle cx="84" cy="119" r="3" fill="${skin}" /><circle cx="116" cy="119" r="3" fill="${skin}" />
      ${hair.ears ? '' : earring}
      <circle cx="100" cy="118" r="16" fill="${skin}" />
      ${faceMarks(c, skin)}${beardArt(c.beard, H, skin, opensMouth(c.mood))}
      ${isCapped && hair.capFront ? hair.capFront : shown(hair.front)}
      ${hair.ears ? earring : ''}
      ${headwear(c.head, colorOf(c, 'headColor'), c.hair === 'calvo' ? skin : H, sit, hair.ears)}
      <circle${cheek} cx="89.5" cy="123" r="2.6" fill="#ef4444" opacity="0.22" /><circle${cheek} cx="110.5" cy="123" r="2.6" fill="#ef4444" opacity="0.22" />
      ${freckles}`,
    faceCalm: `${mood?.brows ? '' : restBrows}${calmEyes}${mood?.brows ? brow(mood.brows, H) : ''}
      ${mood ? `<g${tasty ? ' class="sip-smile"' : ''}>${mood.mouth}${mood.extra}</g>` : `<path${tasty ? ' class="sip-smile"' : ''} d="M96 125.5q4 3 8 0" fill="none" stroke="${mouth}" stroke-width="1.5" stroke-linecap="round" />`}
      ${tasty ? `<ellipse class="sip-lips" cx="100.6" cy="125.6" rx="2" ry="1.7" fill="${mouth}" />` : ''}${moustache}${glasses}`,
    faceLook: `${restBrows}<ellipse cx="94" cy="117.5" rx="3.1" ry="3.7" fill="#fff" /><ellipse cx="106" cy="117.5" rx="3.1" ry="3.7" fill="#fff" />
      <circle cx="94" cy="115.2" r="1.7" fill="${iris}" /><circle cx="106" cy="115.2" r="1.7" fill="${iris}" />${lashes}
      <path d="M97 126.5h6" stroke="${mouth}" stroke-width="1.5" stroke-linecap="round" />${moustache}${glasses}`,
    faceScared: `<circle cx="93.5" cy="117.5" r="4.7" fill="#fff" /><circle cx="106.5" cy="117.5" r="4.7" fill="#fff" />
      <circle cx="93.5" cy="115" r="1.5" fill="${iris}" /><circle cx="106.5" cy="115" r="1.5" fill="${iris}" />${lashes && `<g transform="translate(0 -.8)">${lashes}</g>`}
      ${brow('M89 111.6l7-2.4M104 109.2l7 2.4')}
      <ellipse cx="100" cy="127" rx="3.2" ry="4.2" fill="#5b1d16" />${moustache}
      <path d="M113.6 112.4q-2.6 4.2 0 6q2.6-1.8 0-6Z" fill="#7dd3fc" />${isDarkGlasses(c.glasses) ? `<g transform="translate(0 -12)">${glasses}</g>` : glasses}`,
    sipArm: isEmpty ? '' : limb('M120 151l8 23-15-23', 'M120 151l6 17.2', 'M120 151l3.6 10.4', 'M120 151l4.3 12.4', marked([[120, 151], [128, 174], [113, 151]])),
    item: itemArt(c.item),
    sipHand: isEmpty ? '' : `${isLong ? `<path d="M115.5 147.5l3 6" stroke="${cuff}" stroke-width="6" stroke-linecap="round" />` : ''}
      <circle cx="114" cy="145" r="4.5" fill="${skin}" />`,
    itemTop: landedArt(c.item),
    thumbSleeve: `<rect x="124" y="240" width="34" height="10" rx="5" fill="${isLong ? longColor : skin}" />${isLong ? `<rect x="152" y="240" width="7" height="10" rx="3" fill="${cuff}" />` : ''}`,
    thumbHand: `<rect x="156.5" y="231" width="21" height="19" rx="8.5" fill="${skin}" />
      <rect x="162.5" y="216" width="9" height="19" rx="4.5" fill="${skin}" />
      <path d="M160 238.5h13M160 243.5h13" stroke="${crease}" stroke-width="1.3" stroke-linecap="round" />`,
    alarm: `<g transform="translate(0 ${-topOf(c.head, hair.rise ?? 0, sit)})">
      <rect x="96.8" y="66" width="6.4" height="15" rx="3.2" fill="#fff" />
      <circle cx="100" cy="87" r="3.3" fill="#fff" /></g>`,
    armsFlex,
    faceFlex,
    // The skin of the body alone (only under tops without sleeves), for poses that squash the legs layer it lives in.
    bodyBare: widen(bodyArt(c.top, skin, bodySkin(c, skin)), scale),
  };
}

// The calm pose, whole. `view` is the viewBox; `shake: false` takes away what they hold and hangs both arms, so nothing covers the face; `print: false` skips the bitmap of the hoodie where it would not be seen; `stature` is how much of the height shows, none by default: a close-up frames everyone alike.
// `season: false` (the editor) draws exactly what was chosen, without the hat of the season.
export function characterSvg(character: Character, options: { view?: string; className?: string; print?: boolean; shake?: boolean; stature?: number; season?: boolean } = {}): string {
  const { view = '40 82 120 174', className = '', print = true, shake = true, stature = 0, season = true } = options;
  const dressed = season ? dressForSeason(character) : character;
  const look = shake ? dressed : { ...dressed, item: 'nada' };
  const lift = liftOf(look) * stature;
  const p = pieces(print || look.top !== 'estampada' ? look : { ...look, top: 'sudadera', topColor: 'negro' }, lift);
  const raise = (markup: string): string => (lift ? `<g transform="translate(0 ${lift})">${markup}</g>` : markup);
  const head = (markup: string): string => `<g transform="translate(0 4)">${markup}</g>`;
  return `
  <svg class="chr ${className}" viewBox="${view}" aria-hidden="true">
    ${raise(head(p.back))}${p.legs}${raise(`${p.torso}${p.armCalm}${head(p.head + p.faceCalm)}
    ${shake ? `<g class="sip">${p.sipArm}
      <g transform="translate(0 4)">
        ${p.item}
        ${p.sipHand}
      </g>
    </g>` : ''}`)}
  </svg>`;
}

// ---------- Poses around the screen (buddy.ts) ----------

export type Pose = 'sit' | 'peek' | 'hang' | 'lie';

let clips = 0;

// The figure in a pose, empty-handed. Seat, shoulders or hands at the anchor buddy.ts puts on a card's edge.
export function poseSvg(character: Character, pose: Pose, view: string): string {
  const look = { ...dressForSeason(character), item: 'nada' };
  const p = parts(look.top !== 'estampada' ? look : { ...look, top: 'sudadera', topColor: 'negro' }, 0);
  const head = (markup: string): string => `<g transform="translate(0 4)">${markup}</g>`;
  const top = head(p.head + p.faceCalm);
  let body: string;
  if (pose === 'sit') {
    // Thighs towards us, so they look short; the shins hang from the knee over the edge, full length, swinging.
    const id = `sit${++clips}`;
    const hip = 184;
    const knee = 212;
    const squash = 0.45;
    const rise = (knee - hip) * (1 - squash);
    const clip = (name: string, x: number, y: number, w: number, h: number): string =>
      `<clipPath id="${id}${name}"><rect x="${x}" y="${y}" width="${w}" height="${h}" /></clipPath>`;
    const shin = (side: string): string => `<g class="shin shin-${side}"><g transform="translate(0 ${-rise})"><g clip-path="url(#${id}${side})">${p.legs}</g></g></g>`;
    // The chest and shoulders keep their height: only what is under the hip sits down.
    body = `<defs>${clip('h', 0, 0, 200, hip)}${clip('u', 0, 0, 200, knee)}${clip('l', 0, knee - 0.5, 100, 99)}${clip('r', 100, knee - 0.5, 100, 99)}</defs>
      ${head(p.back)}<g clip-path="url(#${id}h)">${p.bodyBare}</g>${shin('l')}${shin('r')}
      <g transform="translate(0 ${hip}) scale(1 ${squash}) translate(0 ${-hip})"><g clip-path="url(#${id}u)">${p.legs}</g></g>
      ${p.torso}${p.armCalm}${top}`;
  } else if (pose === 'peek') {
    // Only the top half shows, so the legs layer (which carries the skin of the body) is left out: the body goes alone.
    body = `${head(p.back)}${p.bodyBare}${p.torso}${p.armsUp}${top}`;
  } else if (pose === 'hang') {
    body = `<g class="swing">${head(p.back)}${p.legs}${p.torso}${p.armsUp}${top}</g>`;
  } else {
    // Lying on its side for a nap, head to the left.
    body = `<g transform="rotate(-90 100 167)">${head(p.back)}${p.legs}${p.torso}${p.armCalm}${top}</g>
      <g class="zz" fill="currentColor" font-weight="800"><text x="22" y="126" font-size="11">z</text><text x="32" y="116" font-size="14">z</text><text x="44" y="104" font-size="17">Z</text></g>`;
  }
  return `<svg class="chr pose-${pose}" viewBox="${view}" aria-hidden="true">${body}</svg>`;
}

// Showing off the biceps, for the sign-in screen: empty-handed, in the season's clothes, same scene and view as
// characterSvg. The arms sit in their own group (.flex-arms) so the screen can pump them.
export function flexSvg(character: Character, view = '40 82 120 174'): string {
  const look = { ...dressForSeason(character), item: 'nada' };
  const p = parts(look.top !== 'estampada' ? look : { ...look, top: 'sudadera', topColor: 'negro' }, 0);
  const head = (markup: string): string => `<g transform="translate(0 4)">${markup}</g>`;
  return `<svg class="chr pose-flex" viewBox="${view}" aria-hidden="true">
    ${head(p.back)}${p.legs}${p.torso}<g class="flex-arms">${p.armsFlex}</g>${head(p.head + p.faceFlex)}
  </svg>`;
}
