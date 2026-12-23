// Draws a character as SVG, one string per layer, on the 200×280 scene of the opening screen (index.html).
// The opening screen has a slot per layer and its own animations; the side menu and the editor stack the calm ones.
// Everything comes from option ids (character.ts), so nothing stored or imported ever reaches the markup.

import { mix } from '../shared/color';
import { colorOf, DEFAULT_CHARACTER, dressForSeason, type Character } from './character';
import { BLACK_HOODIE, bodyArt, lowerParts, sleeveOf, topArt } from './character-clothes';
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
// Only the layers the opening screen stores.
export function pieces(c: Character, lift = liftOf(c)): Pieces {
  const { bodyBare: _body, limbs: _limbs, skirt: _skirt, arm: _arm, ...stored } = parts(c, lift);
  return stored;
}

// An arm hanging, in what bends on its own (rigSvg): `x` is the shoulder, and the elbow is 4 further out and 23 lower.
interface ArmParts { x: number; tattooed: string; plain: string; cuff: string; hand: string; joint: string }

function parts(c: Character, lift: number): Pieces & { bodyBare: string; limbs: string; skirt: string; arm: ArmParts } {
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
  const sleeved = (tattoo: string): string => limb(`M${left} 151l-4 23 0 13`, `M${left} 151l-3.2 18`, `M${left} 151l-2 10`, `M${left} 151l-2.4 12.2`, marked(down) + tattoo);
  const downCuff = isLong ? `<rect x="${left - 9}" y="185" width="10" height="5" rx="2.5" fill="${cuff}" />` : '';
  const downHand = `<circle cx="${left - 4}" cy="193" r="4.5" fill="${skin}" />`;
  const hanging = (tattoo: string): string => `${sleeved(tattoo)}
      ${downCuff}
      ${downHand}`;

  const lower = lowerParts({ top: c.top, bottom: c.bottom, bottomColor: colorOf(c, 'bottomColor'), shoes: c.shoes, shoesColor: colorOf(c, 'shoesColor') }, skin, scale, (markup) => widen(markup, scale), { body: bodySkin(c, skin), leg: legSkin(c, skin) }, lift);
  const legs = lower.under + lower.garment + lower.over;

  return {
    back: isCapped && hair.capBack ? hair.capBack : shown(hair.back),
    legs,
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
      <circle class="pupil" cx="94" cy="115.2" r="1.7" fill="${iris}" /><circle class="pupil" cx="106" cy="115.2" r="1.7" fill="${iris}" />${lashes}
      <path d="M97 126.5h6" stroke="${mouth}" stroke-width="1.5" stroke-linecap="round" />${moustache}${glasses}`,
    faceScared: `<circle cx="93.5" cy="117.5" r="4.7" fill="#fff" /><circle cx="106.5" cy="117.5" r="4.7" fill="#fff" />
      <circle class="pupil" cx="93.5" cy="115" r="1.5" fill="${iris}" /><circle class="pupil" cx="106.5" cy="115" r="1.5" fill="${iris}" />${lashes && `<g transform="translate(0 -.8)">${lashes}</g>`}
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
    // The skin of the body alone (only under tops without sleeves), for poses that squash the legs layer it lives in.
    bodyBare: widen(bodyArt(c.top, skin, bodySkin(c, skin)), scale),
    // What moves with each leg when walking, and the skirt that does not (none: the garment moves with the legs).
    limbs: lower.isSkirt ? lower.under + lower.over : legs,
    skirt: lower.isSkirt ? lower.garment : '',
    arm: {
      x: left, tattooed: sleeved(armTattoo(c, down, bare)), plain: sleeved(''), cuff: downCuff, hand: downHand,
      joint: `<circle cx="${left - 4}" cy="174" r="${((isLong ? arm : bare) / 2).toFixed(2)}" fill="${isLong ? longColor : skin}" />`,
    },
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
// `print`: with the bitmap of the hoodie. Lying down it snores.
export function poseSvg(character: Character, pose: Pose, view: string, options: { print?: boolean } = {}): string {
  const look = { ...dressForSeason(character), item: 'nada' };
  const p = parts(options.print || look.top !== 'estampada' ? look : { ...look, top: 'sudadera', topColor: 'negro' }, 0);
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

// ---------- Walking (plaza.ts) ----------

export const WALK_VIEW = [50, 66, 100, 190] as const;

// The figure on its feet, in three drawings of the same size, one over another: each leg and the body. Each moves as a
// whole layer (plaza.css), so nothing is painted again at every step. Empty-handed, at the average height.
// `sad`: head down, with a little rain cloud over it in a layer of its own.
export function walkerSvg(character: Character, options: { armsUp?: boolean; sad?: boolean } = {}): string {
  const p = parts({ ...dressForSeason(character), item: 'nada' }, 0);
  const id = `walk${++clips}`;
  const head = (markup: string): string => `<g transform="translate(0 ${options.sad ? '8) rotate(5 100 134' : '4'})">${markup}</g>`;
  const cut = (name: string, x: number, y: number, w: number, h: number, markup: string): string =>
    `<clipPath id="${id}${name}"><rect x="${x}" y="${y}" width="${w}" height="${h}" /></clipPath><g clip-path="url(#${id}${name})">${markup}</g>`;
  const layer = (className: string, markup: string): string => `<svg class="chr ${className}" viewBox="${WALK_VIEW.join(' ')}" aria-hidden="true"><g>${markup}</g></svg>`;
  // The legs start a little over the end of the hips, so no gap opens between them when they swing.
  return layer('walk-leg walk-leg-l', cut('l', 0, 194, 100, 90, p.limbs))
    + layer('walk-leg walk-leg-r', cut('r', 100, 194, 100, 90, p.limbs))
    + layer('walk-body', `${head(p.back)}${cut('h', 0, 0, 200, 203, p.limbs)}${p.skirt && `<g class="walk-skirt">${p.skirt}</g>`}${p.torso}${options.armsUp ? p.armsUp : p.armCalm}${head(p.head + p.faceCalm)}`)
    + (options.sad ? layer('walk-gloom', GLOOM) : '');
}

const DROPS = [[84, 0], [95, 0.55], [106, 0.25], [117, 0.8]];
const GLOOM = `<g class="gloom"><g class="gloom-rain" stroke="#7cc4f2" stroke-width="2" stroke-linecap="round">${DROPS.map(([x, wait]) => `<path d="M${x} 74l-1.4 5" style="animation-delay:${-wait * 1.1}s" />`).join('')}</g>
  <path d="M82 72a9 9 0 0 1-1-17.9 13 13 0 0 1 24-5.5 11 11 0 0 1 15 7.4 8.2 8.2 0 0 1-1 16Z" fill="#7b869c" /><path d="M81 54.1a13 13 0 0 1 24-5.5 11 11 0 0 1 15 7.4q-7-2-11 1.5-9-6-17-.5-5-4-11-2.9Z" fill="#98a3b8" /></g>`;

// ---------- At home, up and about (home-life.ts) ----------

const BELL = '<path d="M-7 0H7" stroke="#c9ced8" stroke-width="3" /><path d="M-8.5-5V5M8.5-5V5" stroke="#cd3b3b" stroke-width="4.4" stroke-linecap="round" />';
const BAR = `<path d="M34 147H166" stroke="#c9ced8" stroke-width="3.2" stroke-linecap="round" />${both('<path d="M150 131V163" stroke="#cd3b3b" stroke-width="6.5" stroke-linecap="round" /><path d="M158 137V157" stroke="#2b303c" stroke-width="5.5" stroke-linecap="round" />')}`;
const NOTE = '<path d="M0 0V-13L9-15.5V-3" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linejoin="round" /><ellipse cx="-2.6" cy="0" rx="3.4" ry="2.6" fill="currentColor" /><ellipse cx="6.4" cy="-3" rx="3.4" ry="2.6" fill="currentColor" />';

// The figure as a puppet: hips, knees, shoulders, elbows and neck each turn on their own point, and home.css moves them
// for whatever it is doing (`data-act`). Standing still it is the figure of the walk. What it uses comes along unseen.
// `stature` is how much of the height shows, as in the calm pose.
export function rigSvg(character: Character, className = '', stature = 0): string {
  const look = { ...dressForSeason(character), item: 'nada' };
  const lift = liftOf(look) * stature;
  const p = parts(look, lift);
  const id = `rig${++clips}`;
  const hip = 203 + lift;
  const knee = 212 + lift * 0.76;
  let cuts = 0;
  const cut = (x: number, from: number, to: number, markup: string, w = 100): string => {
    const name = `${id}c${++cuts}`;
    return `<clipPath id="${name}"><rect x="${x}" y="${from.toFixed(2)}" width="${w}" height="${(to - from).toFixed(2)}" /></clipPath><g clip-path="url(#${name})">${markup}</g>`;
  };
  // Whatever is inside turns and stretches around the point.
  const joint = (x: number, y: number, name: string, markup: string): string =>
    `<g transform="translate(${x} ${y.toFixed(2)})"><g class="${name}"><g transform="translate(${-x} ${(-y).toFixed(2)})">${markup}</g></g></g>`;
  const limbs = `<use href="#${id}" />`;
  const leg = (side: 'l' | 'r', x: number, at: number): string => joint(at, 190 + lift, `rg-leg rg-leg-${side}`,
    cut(x, knee - 0.4, 290, limbs) + joint(at, knee, 'rg-thigh', cut(x, 194 + lift, knee, limbs)));
  const { x, cuff, hand, joint: elbow } = p.arm;
  const arm = (whole: string): string => joint(x, 151, 'rg-arm', `${elbow}${cut(0, 0, 174, whole)}${joint(x - 4, 174, 'rg-elbow',
    `${joint(x - 4, 174, 'rg-fore', cut(0, 174, 290, whole) + cuff)}<g class="rg-hand"><g class="rg-bell" transform="translate(${x - 4} 193)">${BELL}</g>${hand}</g>`)}`);
  const head = (markup: string): string => joint(100, 138, 'rg-head', `<g transform="translate(0 4)">${markup}</g>`);
  const raise = (markup: string): string => (lift ? `<g transform="translate(0 ${lift})">${markup}</g>` : markup);
  const rope = (side: string): string => joint(100, 180, `rg-rope rg-rope-${side}`, '<path d="M51 180C38 283 162 283 149 180" fill="none" stroke="#f5c542" stroke-width="2.4" stroke-linecap="round" vector-effect="non-scaling-stroke" />');
  return `<svg class="chr rig ${className}" viewBox="${WALK_VIEW.join(' ')}" data-act="idle" aria-hidden="true"><defs><g id="${id}">${p.limbs}</g></defs>
    <ellipse class="rg-shade" cx="100" cy="253" rx="40" ry="6" fill="#000" opacity=".26" />
    ${joint(100, 254, 'rg-all', `${rope('back')}${leg('l', 0, 89)}${leg('r', 100, 111)}
      ${joint(100, hip, 'rg-body', `${raise(`<g class="rg-bar">${BAR}</g>${head(p.back)}`)}${cut(0, 0, hip, limbs, 200)}${p.skirt}
        ${raise(`${p.torso}<g class="rg-l">${arm(p.arm.tattooed)}</g><g transform="matrix(-1 0 0 1 200 0)"><g class="rg-r">${arm(p.arm.plain)}</g></g>${head(p.head + p.faceCalm)}`)}`)}
      ${rope('front')}`)}
    <g class="rg-notes"><g transform="translate(58 98)"><g class="rg-note">${NOTE}</g></g><g transform="translate(142 88)"><g class="rg-note">${NOTE}</g></g></g>
  </svg>`;
}

// ---------- Asleep ----------

export interface Bedding { cloth: string; trim: string; wood: string }

// Fast asleep in a bed seen from the side, which stands on y = 122 of a drawing of its own, at the scale of the calm pose:
// on its side, facing us, with the head on the pillow at the left. In whatever they sleep: no hat (but the one of the
// season, a fine nightcap; a scarf stays, it covers the hair on purpose), no glasses and empty hands.
// The mattress goes over the hair, so that a long one ends on the pillow.
// `onTop`: whoever sleeps on the blanket (pet-art.ts), which rises and falls with it.
export function bedSvg(character: Character, { cloth, trim, wood }: Bedding, className = '', onTop = ''): string {
  const p = parts({ ...dressForSeason(character.head === 'panuelo' ? character : { ...character, head: 'nada' }), mood: 'dormida', item: 'nada', glasses: 'ninguna' }, 0);
  const skin = colorOf(character, 'skin');
  const wash = darker(cloth, 0.16);
  const light = mix(cloth, '#ffffff', 0.8);
  const grain = darker(wood, 0.18);
  const lying = (markup: string): string => `<g transform="translate(50 55) rotate(-82) translate(-100 -118)">${markup}</g>`;
  const weight = (x: number, y: number, turn: number): string =>
    `<path transform="translate(${x} ${y}) rotate(${turn})" d="M-4 0H4M-4.5-2.8V2.8M4.5-2.8V2.8M-7-1.6V1.6M7-1.6V1.6" fill="none" stroke="${light}" stroke-width="2" stroke-linecap="round" />`;
  // Each end of the bed, seen edge on.
  const end = (x: number, top: number): string =>
    `<rect x="${x}" y="${top}" width="11" height="${122 - top}" rx="4" fill="${wood}" /><path d="M${x + 8.5} ${top + 5}V118" stroke="${grain}" stroke-width="3" stroke-linecap="round" /><circle cx="${x + 5.5}" cy="${top - 1}" r="6.5" fill="${wood}" /><circle cx="${x + 3.6}" cy="${top - 3}" r="1.9" fill="#fff" opacity=".35" />`;
  return `<svg class="chr in-bed ${className}" viewBox="0 -8 190 134" aria-hidden="true">
    <ellipse cx="95" cy="121.5" rx="92" ry="4.5" fill="#0b1030" opacity=".34" />
    ${end(6, 26)}
    <rect x="14" y="92" width="162" height="17" rx="3" fill="${wood}" /><path d="M17 106H173" stroke="${grain}" stroke-width="4" />
    <path d="M18 74Q15 58 24 53 34 47 48 52 62 54 72 60 80 66 77 77 50 82 22 79 18 78 18 74Z" fill="#fffaf0" /><path d="M18 74Q46 80 78 72 79 75 77 77 50 82 22 79 18 78 18 74Z" fill="#d9deee" />
    ${lying(`${p.back}<g transform="translate(18 -4.5) scale(.82 1)">${p.torso}</g>${p.head + p.faceCalm}`)}
    <rect x="16" y="75" width="158" height="20" rx="7" fill="#fbf6ea" /><path d="M20 91H170" stroke="#d9dcea" stroke-width="4" stroke-linecap="round" />
    <path d="M20 73Q32 67.5 48 71.5 62 74 77 72 79 75 77 77 50 82 22 79 18 77 20 73Z" fill="#fffaf0" /><path d="M23 78Q50 80.5 76 75.5L77 77Q50 82 22 79Z" fill="#d9deee" />
    <g class="bed-breath"><path d="M73 103Q69 80 70 62 71 38 84 35 100 32 116 44 134 54 150 56 158 50 167 53 175 57 175 70V101Q167 105 158 101.5 149 98.5 140 102 131 105 122 102 113 98.5 104 102 95 105 87 102.5 80 100.5 73 103Z" fill="${cloth}" />
      <path d="M71 79Q120 84 175 76V101Q167 105 158 101.5 149 98.5 140 102 131 105 122 102 113 98.5 104 102 95 105 87 102.5 80 100.5 73 103 71 92 71 79Z" fill="${wash}" opacity=".6" />
      <path d="M95 41Q104 48 107 60M128 55Q126 64 129 72M150 57Q146 64 148 71" fill="none" stroke="${wash}" stroke-width="1.9" stroke-linecap="round" opacity=".85" />
      ${weight(96, 62, -16)}${weight(119, 66, 14)}${weight(139, 66, -10)}${weight(162, 65, 12)}${weight(98, 91, 8)}${weight(124, 92, -10)}${weight(150, 90, 10)}
      <path d="M73 103Q69 80 70 62 71 38 84 35 88 34 92 35 80 42 79.5 62 79.5 82 83 101.5 78 101.5 73 103Z" fill="${trim}" /><path d="M89 35.5Q80 42 79.5 62 79.5 82 83 101.5" fill="none" stroke="#0b1030" stroke-opacity=".16" stroke-width="2.2" />
      <path d="M70 66q0-4.5 5.5-4.5 6.5 0 6.5 4.7t-6.5 4.7q-5.5 0-5.5-4.9Z" fill="${skin}" /><path d="M77.5 64.5h3M77.5 67.5h3" stroke="${darker(skin, 0.18)}" stroke-width=".9" stroke-linecap="round" />${onTop}</g>
    ${end(173, 60)}
    <g class="zz" fill="currentColor" font-weight="800"><text x="68" y="25" font-size="11">z</text><text x="78" y="14" font-size="14">z</text><text x="90" y="4" font-size="18">Z</text></g>
  </svg>`;
}
