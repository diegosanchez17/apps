// What is on the skin of a character: tattoos and marks. Everything is drawn under the clothes, on the same scene as
// character-art.ts, so a sleeve or a pair of trousers covers it without further ado.

import { mix } from '../shared/color';
import { colorOf, type Character } from './character';
import { fill, line, lightness } from './character-cloth';
import { isCropped, isDress, showsLegs, sleeveOf } from './character-clothes';
import { BELLY, BODY_INK, INK, inked, MOTIF, put, SLEEVE, STAR } from './character-ink';

// ---------- Tattoos ----------

// The way down an arm, from the shoulder to the wrist, whatever the pose.
export type Limb = readonly (readonly [number, number])[];
function along(limb: Limb, share: number): { x: number; y: number; turn: number } {
  const lengths = limb.slice(1).map(([x, y], i) => Math.hypot(x - limb[i][0], y - limb[i][1]));
  let left = share * lengths.reduce((sum, length) => sum + length, 0);
  let i = 0;
  while (i < lengths.length - 1 && left > lengths[i]) left -= lengths[i++];
  const [[ax, ay], [bx, by]] = [limb[i], limb[i + 1]];
  const at = left / lengths[i];
  return { x: ax + (bx - ax) * at, y: ay + (by - ay) * at, turn: (Math.atan2(by - ay, bx - ax) * 180) / Math.PI - 90 };
}
const onLimb = (limb: Limb, share: number, size: number, markup: string): string => {
  const { x, y, turn } = along(limb, share);
  return put(x, y, size, markup, turn);
};
// Cut at the edges of the arm, as what goes round it.
const wrapped = (limb: Limb, share: number, size: number, markup: string): string =>
  onLimb(limb, share, size, `<svg x="-4.2" y="-10" width="8.4" height="20" viewBox="-4.2 -10 8.4 20">${markup}</svg>`);

// On the arm that hangs. `width` is that of the bare arm.
export function armTattoo(c: Character, limb: Limb, width: number): string {
  const size = Number((width / 8.4).toFixed(2));
  if (c.armInk === 'manga') {
    // Round at both ends, so it stops short of the hand.
    const end = along(limb, 0.91);
    const way = `M${[...limb.slice(0, -1), [end.x, end.y]].map(([x, y]) => `${x} ${y}`).join('L')}`;
    return inked(colorOf(c, 'skin'), `<path d="${way}" fill="none" stroke="${INK}" stroke-width="${width.toFixed(1)}" stroke-linecap="round" stroke-linejoin="round" opacity=".2" />`
      + SLEEVE.map(([share, markup]) => wrapped(limb, share, size, markup)).join(''));
  }
  const motif = MOTIF[c.armInk];
  // On the forearm, which short sleeves leave in sight; the bands, round the upper arm when it is bare.
  const isBand = ['alambre', 'tribal', 'geometrico'].includes(c.armInk);
  return motif ? inked(colorOf(c, 'skin'), wrapped(limb, isBand && isBare(c) ? 0.36 : sleeveOf(c.top, '#000000').length === 'codo' ? 0.85 : 0.78, size, put(0, 0, c.armInk === 'mariposa' ? 0.72 : 0.9, motif))) : '';
}

// ---------- Marks ----------

const isDark = (c: Character): boolean => lightness(colorOf(c, 'skin')) < 130;
// Paler patches, darker moles; stretch marks, rosy on fair skin and paler on dark skin.
// Only the one that is worn is worked out: this runs for every limb of every picture.
const TONES: Record<string, (skin: string, dark: boolean) => string> = {
  nada: () => '',
  vitiligo: (skin, dark) => mix(skin, dark ? '#f0c6a4' : '#fff3ea', dark ? 0.28 : 0.3),
  lunares: (skin, dark) => (dark ? mix(skin, '#000000', 0.4) : '#6b3f2a'),
  nacimiento: (skin, dark) => (dark ? mix(skin, '#2a100a', 0.62) : mix(skin, '#a8504a', 0.66)),
  acne: (skin, dark) => (dark ? mix(skin, '#c4524a', 0.6) : mix(skin, '#cf3f3c', 0.5)),
  hoyuelos: (skin) => mix(skin, '#000000', 0.66),
  estrias: (skin, dark) => (dark ? mix(skin, '#ffe2d0', 0.62) : mix(skin, '#b04a45', 0.58)),
};
const toneOf = (c: Character, skin: string): string => TONES[c.marks](skin, isDark(c));
const dots = (points: readonly (readonly [number, number, number])[], color: string): string =>
  points.map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${color}" />`).join('');

// A patch whose edge fades into the skin.
const patch = (d: string, tone: string, skin: string): string => fill(d, tone, `stroke="${mix(tone, skin, 0.5)}" stroke-width=".9" stroke-linejoin="round" `);
const pimples = (points: readonly (readonly [number, number, number])[], tone: string): string => dots(points, tone) + dots(points.map(([x, y, r]) => [Number((x - r * 0.25).toFixed(2)), Number((y - r * 0.3).toFixed(2)), Number((r * 0.36).toFixed(2))] as const), mix(tone, '#ffffff', 0.55));

export function faceMarks(c: Character, skin: string): string {
  const tone = toneOf(c, skin);
  switch (c.marks) {
    // Round the eye and the mouth, where it is most often seen, with small islands beside.
    case 'vitiligo': return patch('M102.6 114.4Q103.4 111 106.8 111.4Q109.4 109.8 111.6 112.2Q114.2 114.2 113 117.2Q113.6 120.4 110.8 121.4Q108.6 123.8 106 122Q102.6 122.6 102.8 119.2Q101.2 116.8 102.6 114.4Z', tone, skin)
      + patch('M92.2 126.8Q93.6 124.2 96 125.4Q97.4 128 100.2 128.4Q102.4 130.4 100.4 132Q97.8 134 95.2 132.4Q91.4 130.6 92.2 126.8Z', tone, skin) + patch('M86.2 113.2Q87.6 111.4 89.2 112.8Q90.4 114.8 88.6 116Q86.4 117 85.8 115.2Q85.4 114 86.2 113.2Z', tone, skin)
      + dots([[91, 114, 0.6], [104.2, 129.6, 0.7], [113.4, 122.6, 0.6], [90.2, 129.4, 0.5]], tone);
    case 'nacimiento': return patch('M85.8 121.4Q87.6 119.2 90 120.4Q92.8 119.8 93.6 122.2Q95.4 124 93.6 126.2Q94 128.8 91.4 129Q89.4 130.4 87.8 128Q85 125.4 85.8 121.4Z', tone, skin) + dots([[94.8, 128, 0.5]], tone);
    case 'acne': return pimples([[88, 125.8, 0.8], [91.4, 127.4, 0.6], [87.2, 121, 0.55], [110.4, 126.4, 0.8], [112.4, 123.4, 0.55], [108, 128.8, 0.6], [98.4, 111, 0.6], [103.2, 109.8, 0.55], [98, 131.6, 0.6]], tone);
    case 'hoyuelos': return line('M93 124Q91.7 125.7 92.9 127.4M107 124Q108.3 125.7 107.1 127.4', tone, 0.95) + line('M99.2 131.2Q100 131.9 100.8 131.2', tone, 0.8);
    case 'lunares': return dots([[106.2, 123.6, 0.75], [91, 127.2, 0.6], [110.8, 127, 0.55], [100.8, 112.6, 0.5]], tone);
    default: return '';
  }
}

export function limbMarks(c: Character, limb: Limb, skin: string, width: number): string {
  const tone = toneOf(c, skin);
  const size = Number((width / 8.4).toFixed(2));
  switch (c.marks) {
    case 'vitiligo': return onLimb(limb, 0.3, size, fill('M-4.2-4Q-.6-5.4.8-2.2Q2.6.6 0 2.6Q-2.4 5-4.2 3.4Z', tone)) + onLimb(limb, 0.74, size, fill('M4.2-4.2Q.6-4.4.2-1.2Q-2.2 1.6.8 3.2Q2.8 4.6 4.2 3Z', tone));
    case 'lunares': return onLimb(limb, 0.24, size, dots([[1.4, 0, 0.7]], tone)) + onLimb(limb, 0.62, size, dots([[-1.6, 0, 0.65], [1.8, 3, 0.5]], tone));
    case 'nacimiento': return onLimb(limb, 0.5, size, patch('M-4.2-3.4Q-1.6-4.6.2-2.4Q2.4-1 1.2 1Q1 3.4-1.4 3.2Q-3 4.2-4.2 3Z', tone, skin));
    case 'acne': return onLimb(limb, 0.18, size, pimples([[-1.6, -1, 0.6], [1, 1, 0.7], [-0.4, 3.4, 0.55]], tone));
    case 'estrias': return onLimb(limb, 0.16, size, line('M-3.2-3.4q1 2.4.2 5M-1.2-4q1 2.8.2 6M1-3.6q1 2.4.2 5', tone, 0.75));
    default: return '';
  }
}

const bodyMarks = (c: Character, skin: string): string => {
  const tone = toneOf(c, skin);
  switch (c.marks) {
    case 'vitiligo': return fill('M92.6 143.6Q97 143 97.4 147Q99.8 150 96 151.6Q92 151.6 92.4 148Q91 145.4 92.6 143.6Z', tone) + fill('M106 179.6Q111 177.6 113 181.6Q117.4 183.6 114.6 187.6Q110.6 190 107.6 186.6Q103.6 183.6 106 179.6Z', tone) + fill('M84.4 184Q88 183 88.6 186.4Q88.4 190 84.6 190Z', tone);
    case 'lunares': return dots([[96, 147.6, 0.7], [104.6, 150, 0.55], [108.6, 182, 0.7], [92, 187.4, 0.6]], tone);
    case 'nacimiento': return patch('M84.6 178.6Q88.4 177 90.4 179.6Q93.2 181.4 91.4 184Q91.2 187 88 186.6Q84.6 187.4 84 184Q83 181 84.6 178.6Z', tone, skin);
    case 'estrias': return line('M83.4 181q2 3 1.4 7.4M86.2 182q1.6 2.6 1 6M116.6 181q-2 3-1.4 7.4M113.8 182q-1.6 2.6-1 6', tone, 0.8);
    default: return '';
  }
};

// Over the top, whose neckline carries the skin of the neck; a hood or a collar leaves no room for it.
const OPEN_NECKS = ['camiseta', 'tirantes', 'top', 'oversize', 'asimetrico', 'baby', 'bandana', 'baloncesto', 'vaquera', 'culturista', 'futbol', 'tiedye', 'hawaiana', 'cuadros', 'karategi',
  'vestido-flores', 'vestido-padel', 'vestido-fiesta', 'vestido-largo', 'pichi', 'cruzado', 'camisola', 'corse', 'volantes', 'nudo', 'blusa', 'rebeca', 'pelito'];
export const neckTattoo = (c: Character): string => (c.bodyInk === 'cuello' && OPEN_NECKS.includes(c.top)
  ? inked(colorOf(c, 'skin'), put(96.9, 139.9, 0.24, fill(STAR, INK)) + put(98.3, 142.3, 0.3, fill(STAR, INK)) + put(100.9, 144.1, 0.36, fill(STAR, INK)) + put(103.7, 144, 0.22, fill(STAR, INK))) : '');

// Under the top: the chest and the belly.
export const bodySkin = (c: Character, skin: string): string => bodyMarks(c, skin) + inked(colorOf(c, 'skin'), BODY_INK[c.bodyInk] ?? '');

const LEG_SIZE: Record<string, number> = { alambre: 1.04, geometrico: 0.98, llamas: 0.86, estrella: 0.86, mariposa: 0.84, serpiente: 0.74 };
// Marks of one leg only.
const ONE_LEG = ['lunares', 'nacimiento'];

// On the left leg, `y` being the middle of what is seen of it; marks go on both.
export function legSkin(c: Character, skin: string): string {
  const y = c.bottom === 'ciclista' && !isDress(c.top) ? 224.4 : c.shoes === 'peludas' ? 218.6 : 221.4;
  const tone = toneOf(c, skin);
  const marks = {
    vitiligo: fill(`M84.6 ${y - 4}Q88.6 ${y - 5.4} 89.6 ${y - 1.6}Q91.4 ${y + 1.4} 88.4 ${y + 3}Q86 ${y + 3.4} 85.2 ${y + 1}Z`, tone),
    lunares: dots([[91.4, y - 2, 0.65]], tone),
    nacimiento: patch(`M91.4 ${y - 4.4}Q94.2 ${y - 4.6} 94 ${y - 1.4}Q94.4 ${y + 1} 92 ${y + 0.8}Q89.6 ${y + 0.4} 90 ${y - 2}Q90 ${y - 4} 91.4 ${y - 4.4}Z`, tone, skin),
    estrias: line(`M85.4 ${y - 5}q1.4 2 1 4.4M87.8 ${y - 5}q1.2 2 .8 4`, tone, 0.75),
  }[c.marks] ?? '';
  const motif = MOTIF[c.legInk];
  return (marks && `${marks}<g transform="translate(21.4 0)">${ONE_LEG.includes(c.marks) ? '' : marks}</g>`)
    + (motif ? inked(colorOf(c, 'skin'), put(89.5, y, LEG_SIZE[c.legInk] ?? 0.7, motif)) : '');
}

// ---------- What the clothes leave in sight ----------

const isBare = (c: Character): boolean => sleeveOf(c.top, '#000000').length === 'nada';
const isArmSeen = (c: Character): boolean => { const { length, under } = sleeveOf(c.top, '#000000'); return length !== 'larga' && !under; };
const isLegSeen = (c: Character): boolean => showsLegs(c.top, c.bottom);

export function isSkinHidden(trait: string, c: Character): boolean {
  if (trait === 'armInk') return c.armInk !== 'nada' && !isArmSeen(c);
  if (trait === 'legInk') return c.legInk !== 'nada' && !isLegSeen(c);
  if (trait === 'bodyInk') return c.bodyInk !== 'nada' && !(c.bodyInk === 'cuello' ? OPEN_NECKS.includes(c.top) : BELLY.includes(c.bodyInk) ? isCropped(c.top) : isBare(c));
  // The other marks are on the face too.
  return trait === 'marks' && c.marks === 'estrias' && !isBare(c) && !isCropped(c.top) && !isLegSeen(c);
}

// The same character, dressed so that it is seen: for the options of the editor. «Without» dresses like the rest.
export const undressed = (trait: string, c: Character): Character => {
  const some = { armInk: 'rosa', legInk: 'rosa', bodyInk: 'pecho' }[trait];
  if (!isSkinHidden(trait, some && c[trait as 'armInk'] === 'nada' ? { ...c, [trait]: some } : c)) return c;
  return trait === 'legInk' ? { ...c, bottom: 'corto', ...(isDress(c.top) && { top: 'tirantes' }) } : { ...c, top: trait === 'bodyInk' ? 'top' : 'tirantes' };
};
