// Draws a character as SVG, one string per layer, on the 200×280 scene of the opening screen (index.html).
// The opening screen has a slot per layer and its own animations; the side menu and the editor stack the calm ones.
// Everything comes from option ids (character.ts), so nothing stored or imported ever reaches the markup.

import { mix } from '../shared/color';
import { colorOf, DEFAULT_CHARACTER, dressForSeason, isKept, ODD_EYE, type Character } from './character';
import { BLACK_HOODIE, bodyArt, easeOf, edge, lowerParts, sleeveOf, topArt } from './character-clothes';
import { armsOf, fitTo } from './character-figure';
import { isHolding, isTasty, itemArt, landedArt } from './character-items';
import { beardArt, browColor, browsArt, browWidth, earsArt, eyesArt, frecklesArt, headArt, isDeep, lashesArt, LINE, moustacheArt, shutEyes, shutLine } from './character-face';
import { moodOf, opensEyes, opensMouth } from './character-mood';
import { coversHair, earringArt, glassesArt, headwear, isDarkGlasses, topOf } from './character-extras';
import { armTattoo, bodySkin, faceMarks, legSkin, limbMarks, neckTattoo, type Limb } from './character-skin';
import { both, darker, hairArt, underCap } from './character-hair';

export const LAYERS = [
  'back', 'legs', 'torso', 'armCalm', 'armsUp', 'head', 'faceCalm', 'faceLook', 'faceScared', 'sipArm', 'item', 'sipHand', 'thumbSleeve', 'thumbHand', 'alarm', 'itemTop',
] as const;
export type Layer = (typeof LAYERS)[number];
export type Pieces = Record<Layer, string>;

// ---------- Body ----------

// Wider or narrower around the middle; arms change thickness and move out a little.
const BUILD: Record<string, { scale: number; arm: number; out: number }> = {
  delgada: { scale: 0.91, arm: 9.4, out: -1.4 }, media: { scale: 1, arm: 11, out: 0 }, ancha: { scale: 1.13, arm: 13.4, out: 2.4 },
  grande: { scale: 1.23, arm: 14.8, out: 4.4 }, musculosa: { scale: 1.04, arm: 16, out: 3 },
};
const widen = (markup: string, scale: number): string =>
  (scale === 1 ? markup : `<g transform="matrix(${scale} 0 0 1 ${(100 * (1 - scale)).toFixed(2)} 0)">${markup}</g>`);

// Of the arm that holds something, from the elbow to the hand.
const FOREARM = 'M134.6 169.5L114.5 149.5';

// ---------- Everything together ----------

// How far the height moves everything over the hips; the legs make up for it.
export const liftOf = (c: Character): number => ({ alta: -10, baja: 10 }[c.height] ?? 0);

// The layers over the hips are drawn at the average height: whoever stacks them moves them by `lift`.
// Only the layers the opening screen stores.
export function pieces(c: Character, lift = liftOf(c)): Pieces {
  const { bodyBare: _body, limbs: _limbs, skirt: _skirt, arm: _arm, raised: _raised, ...stored } = parts(c, lift);
  return stored;
}

// An arm hanging, in what bends on its own (rigSvg): `x` is the shoulder, and the elbow, at `bend`, is 23 lower.
interface ArmParts { x: number; bend: number; tattooed: string; plain: string; cuff: string; hand: string; joint: string }
// The left arm of `armsUp`, by its points and its drawings.
interface RaisedArm { points: Limb; tattooed: string; plain: string; hand: string; joint: string }

function parts(c: Character, lift: number): Pieces & { bodyBare: string; limbs: string; skirt: string; arm: ArmParts; raised: RaisedArm } {
  const skin = colorOf(c, 'skin');
  // On deep skin the original brown of the mouth would not be seen.
  const mouth = isDeep(skin) ? '#d08a7c' : c.skin === 'castano' ? '#3d1a12' : '#7a3e2a';
  const crease = c.skin === DEFAULT_CHARACTER.skin ? '#c98d63' : darker(skin, 0.18);
  const H = colorOf(c, 'hairColor');
  const L = c.hairColor === DEFAULT_CHARACTER.hairColor ? '#6b4630' : c.hairColor === 'blanco' ? '#b9bac2' : mix(H, '#ffffff', 0.74);
  const iris = colorOf(c, 'eyeColor');
  const irises = [iris, c.eyeColor === 'dispares' ? ODD_EYE : iris] as const;
  const topColor = c.top === 'estampada' ? BLACK_HOODIE : colorOf(c, 'topColor');
  const build = BUILD[c.build] ?? BUILD.media;
  const { scale } = build;
  // The figure thickens or thins the arms of the build, and brings the shoulders out or in.
  const shape = armsOf(c.figure);
  const arm = Math.min(16, build.arm * shape.arm);
  const out = build.out + shape.out;
  const fit = (markup: string, ease = 0): string => fitTo(c.figure, markup, ease);

  // Head: a scarf covers hair, ears and earrings; a cap or a hat, everything above its edge.
  const hair = hairArt(c.hair, H, L, skin);
  const sit = hair.sit ?? hair.rise ?? 0;
  const isCovered = c.head === 'panuelo';
  const isCapped = coversHair(c.head);
  const shown = (markup = ''): string => (isCovered ? '' : isCapped ? underCap(markup) : markup);
  const earring = isCovered ? '' : earringArt(c.earrings);

  // Faces
  const browTone = browColor(H, L, skin);
  const brow = (d: string, color: string): string => `<path d="${d}" fill="none" stroke="${color}" stroke-width="${browWidth(c.brows)}" stroke-linecap="round" />`;
  const restBrows = browsArt(c.brows, browTone, skin);
  const eyelid = darker(skin, 0.13);
  const mood = moodOf(c.mood, mouth, eyelid, LINE, shutLine(skin));
  const moustache = moustacheArt(c.beard, H, L);
  const glasses = glassesArt(c.glasses);
  const shut = shutEyes(skin);
  // Open eyes close for the sip: they share the classes, and so the timing, of the smile and the pursed lips.
  const tasty = isTasty(c.item);
  const isShut = c.eyes === 'felices' && !opensEyes(c.mood);
  const openEyes = mood?.eyes ?? `${eyesArt(c.eyes, irises, eyelid, mood?.isWink)}${mood?.isWink ? `<path d="M103 118.8q3.4-3.4 7 0" fill="none" stroke="${LINE}" stroke-width="1.7" stroke-linecap="round" />` : ''}${mood?.lids ?? ''}`;
  const seenEyes = mood?.isWide ? `<g transform="matrix(1.06 0 0 1.28 -6 -33)">${openEyes}</g>` : openEyes;
  const calmEyes = isShut && !mood?.eyes ? shut : !tasty ? seenEyes : `<g class="sip-smile">${seenEyes}</g><g class="sip-lips">${shut}</g>`;
  const lashes = lashesArt(c.eyes);

  // Arms: the sleeve follows the garment in every pose.
  const sleeve = sleeveOf(c.top, topColor);
  const isLong = sleeve.length === 'larga' || !!sleeve.under;
  const longColor = sleeve.under ?? sleeve.color;
  const cuff = sleeve.under ? darker(sleeve.under, 0.2) : sleeve.cuff ?? darker(sleeve.color, 0.22);
  const stroke = (d: string, color: string, width: number, extra = ''): string =>
    `<path d="${d}" fill="none" stroke="${color}" stroke-width="${width.toFixed(1)}" stroke-linecap="round" stroke-linejoin="round"${extra} />`;
  // A sleeve, darker along the side away from the light: it tells the arm from the body of the same colour behind it.
  const cloth = (d: string, color: string, width: number, extra = ''): string => `${stroke(d, edge(color), width, extra)}<g transform="translate(-.7 -.7)">${stroke(d, color, width - 1.4, extra)}</g>`;
  // An arm, or a stretch of it, down to the wrist: in its long sleeve, or bare.
  const stretch = (d: string, onSkin = ''): string => {
    const rings = sleeve.rings ? `<path d="${d}" fill="none" stroke="${sleeve.rings}" stroke-width="${arm.toFixed(1)}" stroke-linejoin="round" stroke-dasharray="${sleeve.ringDash ?? '4.5 5.5'}" stroke-dashoffset="-5" />` : '';
    const stripes = sleeve.stripes ? stroke(d, sleeve.stripes, 4.6) + stroke(d, sleeve.color, 1.8) : '';
    return isLong ? cloth(d, longColor, arm) + rings + stripes : stroke(d, skin, arm - 2.6) + onSkin;
  };
  // `whole` is the arm; the others, where a sleeve to the elbow and a short one end, and the edge of the short one.
  const limb = (whole: string, elbow: string, short: string, trim: string, onSkin = '', prints: number[][] = []): string => {
    const base = stretch(whole, onSkin);
    // One round dash, a little under the shoulder.
    if (sleeve.frill) return base + cloth(short, sleeve.frill, arm + 3.4, ' stroke-dasharray=".1 99" stroke-dashoffset="92.1"');
    if (sleeve.length === 'codo') return base + cloth(elbow, sleeve.color, arm + 2);
    if (sleeve.length === 'corta') return base + (sleeve.trim ? stroke(trim, sleeve.trim, arm + 0.4) : '') + cloth(short, sleeve.color, arm + (sleeve.puff ?? 0.4)) + prints.map(([x, y]) => (sleeve.motif ? `<g transform="translate(${x.toFixed(1)} ${y})">${sleeve.motif}</g>` : '')).join('');
    return base;
  };
  const left = 80 - out;
  const right = 120 + out;
  // Where the elbow hangs, and the hand under it; and part of the way there.
  const bend = left - shape.elbow;
  const go = (share: number): string => String(Number((-shape.elbow * share).toFixed(2)));
  // The shoulder of the arm that holds something: whatever the build, it moves only with the figure.
  const holds = 120 + shape.out;

  const cheek = tasty ? ' class="sip-cheek"' : '';
  const isEmpty = !isHolding(c.item);
  // Marks are on both arms; the tattoo, only on the left one.
  const bare = arm - 2.6;
  const marked = (way: Limb): string => limbMarks(c, way, skin, bare);
  const down: Limb = [[left, 151], [bend, 174], [bend, 187]];
  const up: Limb = [[left, 151], [left - 14, 131], [left - 17, 113]];
  const upRight: Limb = up.map(([x, y]) => [200 - x, y] as const);
  const sleeved = (tattoo: string): string => limb(`M${left} 151l${go(1)} 23 0 13`, `M${left} 151l${go(0.8)} 18`, `M${left} 151l${go(0.5)} 10`, `M${left} 151l${go(0.6)} 12.2`, marked(down) + tattoo, [[left - 1.2, 156.4]]);
  const downCuff = isLong ? `<rect x="${(bend - (arm - 1) / 2).toFixed(1)}" y="185" width="${(arm - 1).toFixed(1)}" height="5" rx="2.5" fill="${cuff}" />` : '';
  const downHand = `<circle cx="${bend}" cy="193" r="4.5" fill="${skin}" />`;
  const hanging = (tattoo: string): string => `${sleeved(tattoo)}
      ${downCuff}
      ${downHand}`;

  const lower = lowerParts({ top: c.top, topColor, bottom: c.bottom, bottomColor: colorOf(c, 'bottomColor'), shoes: c.shoes, shoesColor: colorOf(c, 'shoesColor') }, skin, scale, fit, (markup) => widen(markup, scale), { body: bodySkin(c, skin), leg: legSkin(c, skin) }, lift);
  const legs = lower.under + lower.garment + lower.over;
  const elbow = (x: number, y: number): string => `<circle cx="${x}" cy="${y}" r="${((isLong ? arm : bare) / 2).toFixed(2)}" fill="${isLong ? longColor : skin}" />`;
  const raised = (tattoo: string): string => limb(`M${left} 151l-14-20-3-18`, `M${left} 151l-11.6-16.6`, `M${left} 151l-7-10`, `M${left} 151l-8.3-11.9`, marked(up) + tattoo, [[left - 3.6, 145.4]]);

  return {
    back: isCapped && hair.capBack ? hair.capBack : shown(hair.back),
    legs,
    torso: widen(fit(topArt(c.top, topColor, skin) + neckTattoo(c), easeOf(c.top)), scale),
    armCalm: hanging(armTattoo(c, down, bare)) + (isEmpty ? `<g transform="matrix(-1 0 0 1 200 0)">${hanging('')}</g>` : ''),
    armsUp: `${limb(`M${left} 151l-14-20-3-18M${right} 151l14-20 3-18`, `M${left} 151l-11.6-16.6M${right} 151l11.6-16.6`, `M${left} 151l-7-10M${right} 151l7-10`, `M${left} 151l-8.3-11.9M${right} 151l8.3-11.9`, marked(up) + marked(upRight) + armTattoo(c, up, bare), [[left - 3.6, 145.4], [right + 3.6, 145.4]])}
      ${isLong ? `<path d="M${left - 19.5} 112.5l7.5-1.5M${right + 12} 111l7.5 1.5" stroke="${cuff}" stroke-width="5" stroke-linecap="round" />` : ''}
      <circle cx="${left - 17}" cy="106" r="5" fill="${skin}" /><circle cx="${right + 17}" cy="106" r="5" fill="${skin}" />`,
    head: `${earsArt(skin)}
      ${hair.ears ? '' : earring}
      ${headArt(skin)}
      ${faceMarks(c, skin)}${beardArt(c.beard, H, L, opensMouth(c.mood))}
      ${isCapped && hair.capFront ? hair.capFront : shown(hair.front)}
      ${hair.ears ? earring : ''}
      ${headwear(c.head, colorOf(c, 'headColor'), c.hair === 'calvo' ? skin : H, sit, hair.ears)}
      <circle${cheek} cx="89.5" cy="123" r="2.6" fill="#ef4444" opacity="0.22" /><circle${cheek} cx="110.5" cy="123" r="2.6" fill="#ef4444" opacity="0.22" />
      ${frecklesArt(c.freckles, skin)}`,
    faceCalm: `${mood?.brows ? '' : restBrows}${calmEyes}${mood?.brows ? brow(mood.brows, browTone) : ''}
      ${mood ? `<g${tasty ? ' class="sip-smile"' : ''}>${mood.mouth}${mood.extra}</g>` : `<path${tasty ? ' class="sip-smile"' : ''} d="M96 125.5q4 3 8 0" fill="none" stroke="${mouth}" stroke-width="1.5" stroke-linecap="round" />`}
      ${tasty ? `<ellipse class="sip-lips" cx="100.6" cy="125.6" rx="2" ry="1.7" fill="${mouth}" />` : ''}${moustache}${glasses}`,
    faceLook: `${restBrows}<ellipse cx="94" cy="117.5" rx="3.1" ry="3.7" fill="#fff" /><ellipse cx="106" cy="117.5" rx="3.1" ry="3.7" fill="#fff" />
      <circle class="pupil" cx="94" cy="115.2" r="1.7" fill="${iris}" /><circle class="pupil" cx="106" cy="115.2" r="1.7" fill="${irises[1]}" />${lashes}
      <path d="M97 126.5h6" stroke="${mouth}" stroke-width="1.5" stroke-linecap="round" />${moustache}${glasses}`,
    faceScared: `<circle cx="93.5" cy="117.5" r="4.7" fill="#fff" /><circle cx="106.5" cy="117.5" r="4.7" fill="#fff" />
      <circle class="pupil" cx="93.5" cy="115" r="1.5" fill="${iris}" /><circle class="pupil" cx="106.5" cy="115" r="1.5" fill="${irises[1]}" />${lashes && `<g transform="translate(0 -.8)">${lashes}</g>`}
      ${brow('M89 111.6l7-2.4M104 109.2l7 2.4', c.brows === 'sin' ? LINE : browTone)}
      <ellipse cx="100" cy="127" rx="3.2" ry="4.2" fill="#5b1d16" />${moustache}
      <path d="M113.6 112.4q-2.6 4.2 0 6q2.6-1.8 0-6Z" fill="#7dd3fc" />${isDarkGlasses(c.glasses) ? `<g transform="translate(0 -12)">${glasses}</g>` : glasses}`,
    // Bent all the way: the elbow out, and the forearm in front of the upper arm and its sleeve, never behind them.
    sipArm: isEmpty ? '' : `${limb(`M${holds} 151L134.6 169.5`, `M${holds} 151l10.4 13.2`, `M${holds} 151l6.4 8.1`, `M${holds} 151l7.6 9.6`, '', [[holds + 3.2, 155.4]])}
      ${isLong ? '' : `<g transform="translate(1.1 .3)">${stroke(FOREARM, darker(skin, 0.14), bare)}</g>`}${stretch(FOREARM, marked([[134.6, 169.5], [124.5, 159.5], [114.5, 149.5]]))}${isLong ? `<path d="M121.6 150.7l-4.6 5.4" stroke="${cuff}" stroke-width="5" stroke-linecap="round" />` : ''}`,
    item: itemArt(c.item),
    sipHand: isEmpty ? '' : `<circle cx="114" cy="145" r="4.5" fill="${skin}" />`,
    itemTop: landedArt(c.item),
    thumbSleeve: `<rect x="124" y="240" width="34" height="10" rx="5" fill="${isLong ? longColor : skin}" />${isLong ? `<rect x="152" y="240" width="7" height="10" rx="3" fill="${cuff}" />` : ''}`,
    thumbHand: `<rect x="156.5" y="231" width="21" height="19" rx="8.5" fill="${skin}" />
      <rect x="162.5" y="216" width="9" height="19" rx="4.5" fill="${skin}" />
      <path d="M160 238.5h13M160 243.5h13" stroke="${crease}" stroke-width="1.3" stroke-linecap="round" />`,
    alarm: `<g transform="translate(0 ${-topOf(c.head, hair.rise ?? 0, sit)})">
      <rect x="96.8" y="66" width="6.4" height="15" rx="3.2" fill="#fff" />
      <circle cx="100" cy="87" r="3.3" fill="#fff" /></g>`,
    // The skin of the body alone (only under tops without sleeves), for poses that squash the legs layer it lives in.
    bodyBare: widen(fit(bodyArt(c.top, skin, bodySkin(c, skin))), scale),
    // What moves with each leg when walking, and the skirt that does not (none: the garment moves with the legs).
    limbs: lower.isSkirt ? lower.under + lower.over : legs,
    skirt: lower.isSkirt ? lower.garment : '',
    arm: {
      x: left, bend, tattooed: sleeved(armTattoo(c, down, bare)), plain: sleeved(''), cuff: downCuff, hand: downHand, joint: elbow(bend, 174),
    },
    raised: {
      points: up, tattooed: raised(armTattoo(c, up, bare)), plain: raised(''), joint: elbow(left - 14, 131),
      hand: `${isLong ? `<path d="M${left - 19.5} 112.5l7.5-1.5" stroke="${cuff}" stroke-width="5" stroke-linecap="round" />` : ''}<circle cx="${left - 17}" cy="106" r="5" fill="${skin}" />`,
    },
  };
}

// The hoodie without its bitmap, too heavy for where it would not be seen.
const unprinted = (torso: string): string => torso.replace(/<image [^>]*>/, '');

// The calm pose, whole. `view` is the viewBox; `shake: false` takes away what they hold and hangs both arms, so nothing covers the face; `print: false` skips the bitmap of the hoodie where it would not be seen; `stature` is how much of the height shows, none by default: a close-up frames everyone alike.
// `season: false` (the editor) draws exactly what was chosen, without the hat of the season; `'hat'`, with it but without
// the grapes of New Year's Eve, where what it holds matters.
export function characterSvg(character: Character, options: { view?: string; className?: string; print?: boolean; shake?: boolean; stature?: number; season?: boolean | 'hat' } = {}): string {
  const { view = '40 82 120 174', className = '', print = true, shake = true, stature = 0, season = true } = options;
  const seasonal = season ? dressForSeason(character) : character;
  const dressed = season === 'hat' ? { ...seasonal, item: character.item } : seasonal;
  const look = shake ? dressed : { ...dressed, item: 'nada' };
  const lift = liftOf(look) * stature;
  const p = pieces(look, lift);
  const raise = (markup: string): string => (lift ? `<g transform="translate(0 ${lift})">${markup}</g>` : markup);
  const head = (markup: string): string => `<g transform="translate(0 4)">${markup}</g>`;
  return `
  <svg class="chr ${className}" viewBox="${view}" aria-hidden="true">
    ${raise(head(p.back))}${p.legs}${raise(`${print ? p.torso : unprinted(p.torso)}${p.armCalm}${head(p.head + p.faceCalm)}
    ${shake ? `<g class="sip">${p.sipArm}
      <g transform="translate(0 4)">
        ${p.item}
        ${p.sipHand}
      </g>
    </g>` : ''}`)}
  </svg>`;
}

// ---------- Poses ----------

export type Pose = 'sit' | 'hang';

let clips = 0;

// Whatever is inside turns and stretches around the point.
const joint = (x: number, y: number, name: string, markup: string): string => {
  const [left, top] = [x, y].map((value) => Number(value.toFixed(2)));
  return `<g transform="translate(${left} ${top})"><g class="${name}"><g transform="translate(${-left} ${-top})">${markup}</g></g></g>`;
};

// The figure sitting on an edge (buddy.ts, plaza.ts) or hanging from the bar of the plaza, empty-handed.
// `print`: with the bitmap of the hoodie.
export function poseSvg(character: Character, pose: Pose, view: string, options: { print?: boolean } = {}): string {
  const look = { ...dressForSeason(character), item: 'nada' };
  const whole = parts(look, 0);
  const p = options.print ? whole : { ...whole, torso: unprinted(whole.torso) };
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
    // The chest and shoulders keep their height: only what is under the hip sits down, and squashed shoulders would stick
    // out beside a narrow waist.
    body = `<defs>${clip('h', 0, 0, 200, hip)}${clip('u', 0, hip - 4, 200, knee - hip + 4)}${clip('l', 0, knee - 0.5, 100, 99)}${clip('r', 100, knee - 0.5, 100, 99)}</defs>
      ${head(p.back)}<g clip-path="url(#${id}h)">${p.bodyBare}</g>${shin('l')}${shin('r')}
      <g transform="translate(0 ${hip}) scale(1 ${squash}) translate(0 ${-hip})"><g clip-path="url(#${id}u)">${p.legs}</g></g>
      ${p.torso}${p.armCalm}${top}`;
  } else {
    body = `<g class="swing">${head(p.back)}${p.legs}${p.torso}${p.armsUp}${top}</g>`;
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

// ---------- Pulling up (plaza.ts) ----------

// Hanging from the bar as in `poseSvg`, in three drawings one over another: the body, the arms and the head. The first and
// the last go up as whole layers; each arm turns on the hand, which never leaves the bar, and bends at the elbow (plaza.css).
export function pullerSvg(character: Character, view: string): string {
  const p = parts({ ...dressForSeason(character), item: 'nada' }, 0);
  const id = `pull${++clips}`;
  const head = (markup: string): string => `<g transform="translate(0 4)">${markup}</g>`;
  const layer = (className: string, markup: string): string => `<svg class="chr ${className}" viewBox="${view}" aria-hidden="true">${markup}</svg>`;
  const { points: [shoulder, elbow, wrist], joint: cap, hand } = p.raised;
  const [ex, ey] = elbow;
  // Cut square at the elbow, whichever way each half goes, so that the round cap closes the gap at any bend.
  const half = (name: string, [x, y]: readonly [number, number], markup: string): string =>
    `<clipPath id="${id}${name}"><rect x="${ex - 60}" y="${ey}" width="120" height="70" transform="rotate(${(Math.atan2(y - ey, x - ex) * 180 / Math.PI - 90).toFixed(2)} ${ex} ${ey})" /></clipPath><g clip-path="url(#${id}${name})">${markup}</g>`;
  const arm = (side: string, whole: string): string =>
    joint(wrist[0], 106, 'pull-fore', `${cap}${joint(ex, ey, 'pull-upper', half(`${side}u`, shoulder, whole))}${half(`${side}f`, wrist, whole)}${hand}`);
  return layer('pull-body', `${head(p.back)}${p.legs}${p.torso}`)
    + layer('pull-arms', `${arm('l', p.raised.tattooed)}<g transform="matrix(-1 0 0 1 200 0)">${arm('r', p.raised.plain)}</g>`)
    + layer('pull-body', head(p.head + p.faceCalm));
}

// ---------- At home, up and about (home-life.ts) ----------

const BELL = '<path d="M-7 0H7" stroke="#c9ced8" stroke-width="3" /><path d="M-8.5-5V5M8.5-5V5" stroke="#cd3b3b" stroke-width="4.4" stroke-linecap="round" />';
const BAR = `<path d="M34 147H166" stroke="#c9ced8" stroke-width="3.2" stroke-linecap="round" />${both('<path d="M150 131V163" stroke="#cd3b3b" stroke-width="6.5" stroke-linecap="round" /><path d="M158 137V157" stroke="#2b303c" stroke-width="5.5" stroke-linecap="round" />')}`;
const NOTE = '<path d="M0 0V-13L9-15.5V-3" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linejoin="round" /><ellipse cx="-2.6" cy="0" rx="3.4" ry="2.6" fill="currentColor" /><ellipse cx="6.4" cy="-3" rx="3.4" ry="2.6" fill="currentColor" />';

// The figure as a puppet: hips, knees, shoulders, elbows and neck each turn on their own point, and home.css moves them
// for whatever it is doing (`data-act`). Standing still it is the figure of the walk. What it uses comes along unseen.
// `stature` is how much of the height shows, as in the calm pose. `held`: something of its own for the hand on the right,
// drawn upright around where it is gripped; `rg-held` keeps it so, turned as much as the arm but the other way.
export function rigSvg(character: Character, className = '', stature = 0, held = ''): string {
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
  const limbs = `<use href="#${id}" />`;
  const leg = (side: 'l' | 'r', x: number, at: number): string => joint(at, 190 + lift, `rg-leg rg-leg-${side}`,
    cut(x, knee - 0.4, 290, limbs) + joint(at, knee, 'rg-thigh', cut(x, 194 + lift, knee, limbs)));
  const { x, bend, cuff, hand, joint: elbow } = p.arm;
  const arm = (whole: string, inHand = ''): string => joint(x, 151, 'rg-arm', `${elbow}${cut(0, 0, 174, whole)}${joint(bend, 174, 'rg-elbow',
    `${joint(bend, 174, 'rg-fore', cut(0, 174, 290, whole) + cuff)}<g class="rg-hand"><g class="rg-bell" transform="translate(${bend} 193)">${BELL}</g>${inHand && joint(bend, 193, 'rg-held', `<g transform="translate(${bend} 193)">${inHand}</g>`)}${hand}</g>`)}`);
  const head = (markup: string): string => joint(100, 138, 'rg-head', `<g transform="translate(0 4)">${markup}</g>`);
  const raise = (markup: string): string => (lift ? `<g transform="translate(0 ${lift})">${markup}</g>` : markup);
  const rope = (side: string): string => joint(100, 180, `rg-rope rg-rope-${side}`, '<path d="M51 180C38 283 162 283 149 180" fill="none" stroke="#f5c542" stroke-width="2.4" stroke-linecap="round" vector-effect="non-scaling-stroke" />');
  return `<svg class="chr rig ${className}" viewBox="${WALK_VIEW.join(' ')}" data-act="idle" aria-hidden="true"><defs><g id="${id}">${p.limbs}</g></defs>
    <ellipse class="rg-shade" cx="100" cy="253" rx="40" ry="6" fill="#000" opacity=".26" />
    ${joint(100, 254, 'rg-all', `${rope('back')}${leg('l', 0, 89)}${leg('r', 100, 111)}
      ${joint(100, hip, 'rg-body', `${raise(`<g class="rg-bar">${BAR}</g>${head(p.back)}`)}${cut(0, 0, hip, limbs, 200)}${p.skirt}
        ${raise(`${p.torso}<g class="rg-l">${arm(p.arm.tattooed)}</g><g transform="matrix(-1 0 0 1 200 0)"><g class="rg-r">${arm(p.arm.plain, held)}</g></g>${head(p.head + p.faceCalm)}`)}`)}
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
  const p = parts({ ...dressForSeason(isKept(character.head) ? character : { ...character, head: 'nada' }), mood: 'dormida', item: 'nada', glasses: 'ninguna' }, 0);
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
