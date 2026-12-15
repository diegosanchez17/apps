// What is on the skin of a character: tattoos and marks. Everything is drawn under the clothes, on the same scene as
// character-art.ts, so a sleeve or a pair of trousers covers it without further ado.

import { mix } from '../shared/color';
import type { Character } from './character';
import { isCropped, sleeveOf } from './character-clothes';

const line = (d: string, color: string, width: number, extra = ''): string =>
  `<path d="${d}" fill="none" stroke="${color}" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round" ${extra}/>`;
const fill = (d: string, color: string, extra = ''): string => `<path d="${d}" fill="${color}" ${extra}/>`;
const put = (x: number, y: number, size: number, markup: string, turn = 0): string =>
  `<g transform="translate(${x.toFixed(1)} ${y.toFixed(1)})${turn ? ` rotate(${turn.toFixed(0)})` : ''}${size === 1 ? '' : ` scale(${size})`}">${markup}</g>`;

// ---------- Tattoos ----------

// Black and grey with a touch of faded red: fine lines, shading, and the skin showing through everything.
const INK = '#17202b';
const RED = '#a52f3c';
const STAR = 'M0-5L1.5-1.6L5-1.3L2.3 1L3.2 4.6L0 2.6L-3.2 4.6L-2.3 1L-5-1.3L-1.5-1.6Z';

const inked = (c: Character, markup: string): string =>
  // Black would be lost on the darkest skin.
  (markup && `<g opacity="${c.skin === 'ebano' ? 0.62 : 0.84}">${c.skin === 'ebano' ? markup.replaceAll(INK, '#e6c3a3').replaceAll(RED, '#d9786f') : markup}</g>`);
const shade = (d: string, amount = 0.22, color = INK): string => fill(d, color, `opacity="${amount}"`);
const mirrored = (markup: string): string => `${markup}<g transform="scale(-1 1)">${markup}</g>`;

// A nautical star: each point, half in shadow.
const nautical = (size: number): string => {
  const at = (radius: number, step: number): string => {
    const angle = (step * Math.PI) / 5 - Math.PI / 2;
    return `${(Math.cos(angle) * radius * size).toFixed(2)} ${(Math.sin(angle) * radius * size).toFixed(2)}`;
  };
  const steps = [0, 2, 4, 6, 8];
  return fill(steps.map((i) => `M0 0L${at(5, i)}L${at(2.1, i + 1)}Z`).join(''), INK)
    + line(`M${steps.map((i) => `${at(5, i)}L${at(2.1, i + 1)}`).join('L')}Z`, INK, 0.35);
};
// A leaf from 0,0 upwards, with its rib and one side in shadow.
const leaf = (x: number, y: number, size: number, turn: number): string => put(x, y, size,
  shade('M0 0C1.7-1.2 1.6-3.2 0-5Z', 0.5) + line('M0 0C1.7-1.2 1.6-3.2 0-5C-1.6-3.2-1.7-1.2 0 0V-4', INK, 0.4), turn);

const BLOOM = 'M-3.8.2C-4.6-1.6-3-3.4-1.4-3.2C-.6-4.4 1.8-4.2 2.4-2.8C4-2.6 4.6-.4 3.6.8C3.8 2.6 2 3.8.6 3.4C-1 4.4-3 3.4-3 1.8C-3.6 1.6-3.9.9-3.8.2Z';
const bloom = shade(BLOOM, 0.42, RED)
  + shade('M-2-1C-1.4-2.6 1.2-2.8 2-1.2C2.6.4 1 1.8-.4 1.4C-1.8 1.2-2.4 0-2-1Z', 0.42)
  + shade('M-3 1.8C-1.6 2.6 1.4 2.6 3.6.8C3.8 2.6 2 3.8.6 3.4C-1 4.4-3 3.4-3 1.8Z', 0.34)
  + line(BLOOM, INK, 0.45)
  + line('M-2-1C-1.4-2.6 1.2-2.8 2-1.2C2.6.4 1 1.8-.4 1.4C-1.6 1.2-1.8-.2-.8-.9C0-1.4 1.1-.9.9 0C.7.7-.1.6-.2.1M-3.4.9C-2.2.9-1.7 1.5-1.2 2.6M3.5.6C2.4.4 1.6 1.6.5 2.8M2.3-2.6C1.6-2.6 1-2.4.6-2.2M-1.4-3C-1.6-2.2-2-1.6-2.1-.9', INK, 0.4);

const butterfly = mirrored(
  shade('M0-.6C.8-3.2 3-5.4 5.4-5C5.8-2.8 4.4-.4 1.6.2ZM.3.2C2.4.2 4.2 1.6 3.8 3.4C3.6 4.8 2.6 5.4 2 4.2C1 3.2.3 1.8.3.2Z', 0.2)
  // The dark rim of the wings, thicker at the tip.
  + fill('M1.2-3C2.6-4.8 4-5.4 5.4-5C5.8-2.8 4.4-.4 1.6.2C3.4-1 4.2-2.2 4.1-3.6C3.2-3.9 2.2-3.6 1.2-3ZM3.5 1.6C4.1 2.6 4 3.2 3.8 3.6C3.6 4.8 2.6 5.4 2 4.2C2.9 3.8 3.4 2.8 3.5 1.6Z', INK)
  + line('M0-.6C.8-3.2 3-5.4 5.4-5M.3.2C2.4.2 4.2 1.6 3.8 3.4M1.6.2C1.2 0 .6-.2 0-.4M.3.2C.3 1.8 1 3.2 2 4.2M.4-.8L3.9-3.4M.6-.6L3.8-2M.5.5L3 2.4M.4.8L2.2 3.6', INK, 0.34)
  + line('M0-2C.4-3.2.9-4 1.7-4.5', INK, 0.28)) + `<ellipse cy="-.1" rx=".42" ry="2.3" fill="${INK}" />`;

const HEART = 'M0 4C-1.7 2.6-3.7 1-3.7-1.2C-3.7-2.6-2.8-3.4-1.8-3.4C-.9-3.4-.3-2.9 0-2.1C.3-2.9.9-3.4 1.8-3.4C2.8-3.4 3.7-2.6 3.7-1.2C3.7 1 1.7 2.6 0 4Z';
const heart = shade(HEART, 0.5, RED) + shade('M0 4C1.7 2.6 3.7 1 3.7-1.2C3.7-2.2 3.3-2.8 2.7-3.1C3 .2 1.6 2.2-.9 3.2Z', 0.5) + line(HEART, INK, 0.5) + line('M-2.7-1.2C-2.7-1.9-2.3-2.3-1.8-2.4', INK, 0.35);

// Around 0,0 and 8.4 wide, the width of an arm, along which they stretch. The bands curve round it.
const MOTIF: Record<string, string> = {
  alambre: line('M-5-.9C-3.4.9-2 1.3-.6.5S2.4-.4 5-.9M-5-.1C-3.6-.6-2.4-.3-1 .8S2.6 1.2 5-.1', INK, 0.5)
    + line('M-3.6-1.6L-2.6 2M-2.2-1.3L-4 1.5M-.5-.9L.5 2.5M.9-.9L-.8 2.4M2.6-1.6L3.4 1.9M4-1.8L2.2 1.6', INK, 0.42),
  tribal: fill('M.2-8.4C2.8-5.6 3-3 .8-.8C2.6-1.1 3.6-2.6 3.8-4.4C4.6-1 3.4 1.3 1 1.8C2.6 3.4 2.2 6 .2 8.8C.6 5.8.2 3.9-.9 2.5C-1.5 3.9-2.6 4.8-3.9 4.9C-2.8 3.6-2.6 1.9-2.5.3C-3.4.2-3.9-.7-4.1-1.9C-3-.9-1.9-1-1.1-2C-.1-3.6-.7-5.8.2-8.4Z', INK)
    + fill('M-1.6-6.8C-3.4-5.4-3.7-3.8-2.7-2.4C-2.8-4-2.4-5.4-1.6-6.8ZM2.3 7C3.6 5.8 3.8 4.2 3 3C3.1 4.4 2.9 5.6 2.3 7Z', INK),
  // A heart with a dagger through it.
  corazon: shade('M0 8.4L-.9 3H.9Z', 0.3) + line('M-.9 3.2L0 8.4L.9 3.2M0 3.6V7', INK, 0.4) + put(0, -0.2, 0.96, heart)
    + fill('M-.5-7.4H.5L.4-4.4H-.4Z', INK) + line('M-1.9-4C-1.2-4.6 1.2-4.6 1.9-4', INK, 0.7) + `<circle cy="-7.8" r=".7" fill="${INK}" />` + line('M-.6-3.8L-.7-2.4M.6-3.8L.7-2.4', INK, 0.35),
  estrellas: put(-0.7, -5.4, 1, nautical(0.52)) + put(1.3, 0.3, 1, nautical(0.42)) + put(-1.2, 4.6, 1, nautical(0.32)) + put(1.2, 7.4, 1, nautical(0.2))
    + [[2.4, -3.2], [-2.4, -0.8], [-1.6, 1], [1.6, 4.2], [-0.6, 7.2]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r=".26" fill="${INK}" />`).join(''),
  estrella: nautical(0.92),
  mariposa: butterfly,
  // On its stem.
  rosa: line('M.2 1.4C.9 3.6.6 6 -.6 8.6M.7 4.2l.8-.5M.4 6.2l-.8-.4', INK, 0.5) + leaf(0.8, 5, 0.72, 58) + leaf(0.4, 6.4, 0.66, -62) + put(0, -2, 0.94, bloom),
  rayo: shade('M1.8-7L.4-1.4H2.9L-1.4 7L-.2.9H-2Z', 0.5) + line('M1.8-7L-2.8.9H-.2L-1.4 7L2.9-1.4H.4Z', INK, 0.5) + line('M-3-3.4l-.9-.6M-2.2-5l-.5-1M3 2.6l.9.6M2.2 4.4l.5 1', INK, 0.4),
};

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

// From the shoulder to the wrist, over a grey background that leaves no gaps.
const SLEEVE: readonly (readonly [share: number, markup: string])[] = [
  [0.13, leaf(-2, 2, 1, -150) + leaf(2.4, 2.4, 1, 140) + leaf(-2.6, -2.6, 0.9, -30) + put(0.2, 0, 1.08, bloom)],
  [0.38, put(0, 0, 0.82, butterfly) + line('M-4.2-4.2C-2.4-5.4-1-4.2 0-5.2S2.8-5.6 4.2-4.4', INK, 0.4)],
  [0.57, put(-1.5, -0.6, 1, nautical(0.44)) + put(2.1, 1.6, 1, nautical(0.32)) + shade('M-4.2 3C-2 1.6 0 4.4 4.2 3.4V5C1 6-2 3.4-4.2 5Z', 0.4)],
  [0.76, leaf(2.2, -1.8, 0.95, 35) + leaf(-2.2, 2, 0.95, -145) + leaf(2.4, 2.2, 0.8, 130) + put(-0.3, 0, 0.98, bloom)],
  [0.94, fill('M-4.2-1.8Q0-.6 4.2-1.8V-.2Q0 1-4.2-.2Z', INK) + line('M-4.2 1.2Q0 2.4 4.2 1.2', INK, 0.5)],
];

// On the arm that hangs. `width` is that of the bare arm.
export function armTattoo(c: Character, limb: Limb, width: number): string {
  const size = Number((width / 8.4).toFixed(2));
  if (c.armInk === 'manga') {
    // Round at both ends, so it stops short of the hand.
    const end = along(limb, 0.91);
    const way = `M${[...limb.slice(0, -1), [end.x, end.y]].map(([x, y]) => `${x} ${y}`).join('L')}`;
    return inked(c, `<path d="${way}" fill="none" stroke="${INK}" stroke-width="${width.toFixed(1)}" stroke-linecap="round" stroke-linejoin="round" opacity=".2" />`
      + SLEEVE.map(([share, markup]) => wrapped(limb, share, size, markup)).join(''));
  }
  const motif = MOTIF[c.armInk];
  // On the forearm, which short sleeves leave in sight; the bands, round the upper arm when it is bare.
  const isBand = c.armInk === 'alambre' || c.armInk === 'tribal';
  return motif ? inked(c, wrapped(limb, isBand && isBare(c) ? 0.36 : sleeveOf(c.top, '#000000').length === 'codo' ? 0.85 : 0.78, size, put(0, 0, c.armInk === 'mariposa' ? 0.72 : 0.9, motif))) : '';
}

const BELLY = ['sol', 'enredadera', 'cadera'];
const WING = 'M1.6.6C2.8-2.8 6-4.8 10.8-4.8C10.5-3.6 9.8-2.9 8.9-2.5C9.2-1.9 8.6-1.2 7.6-1C7.7-.3 6.9.3 5.9.3C5.8 1 4.9 1.5 3.9 1.4C3.1 1.9 2.1 1.7 1.6.6Z';
const SPRIG = line('M0 0C3.4-.4 6-2.4 7.4-6.4', INK, 0.45) + leaf(1.6, -0.2, 0.56, 20) + leaf(2.8, -0.6, 0.56, 120) + leaf(4.2, -1.6, 0.54, -8) + leaf(5.2, -2.6, 0.52, 100) + leaf(6.2, -3.8, 0.46, -30) + leaf(6.9, -5, 0.42, 72) + leaf(7.4, -6.2, 0.4, 18);
const BODY_INK: Record<string, string> = {
  // Wide, under the collarbones: the straps cover the tips.
  alas: put(100, 147.6, 1, mirrored(shade(WING, 0.2) + shade('M1.6.6C2.8-2.8 6-4.8 10.8-4.8C7.4-3.6 4.4-2 3 1.3Z', 0.3) + line(WING, INK, 0.42)
    + line('M3-.8C4.8-2.4 7-3 8.9-2.5M2.9.1C4.4-1.1 6-1.5 7.6-1M2.9.8C3.8.1 4.9 0 5.9.3M3.6-2C5.6-3.6 7.6-4.2 9.6-4.2', INK, 0.34)) + put(0, 0.2, 0.66, heart)),
  pecho: put(100, 146.9, 0.98, butterfly),
  rosas: put(100, 146, 1, mirrored(leaf(7.6, -1.4, 0.8, 70) + leaf(6.8, 1.8, 0.7, 125) + leaf(2, 2.6, 0.7, 190) + put(4.4, 0, 0.86, bloom))) + put(100, 149.2, 0.84, bloom),
  // Round the navel.
  sol: put(100, 186.2, 1, [...Array(8).keys()].map((i) => `<g transform="rotate(${i * 45})">${shade('M0-6.2L.8-3.5H0Z', 0.8)}${line('M-.8-3.5L0-6.2L.8-3.5', INK, 0.34)}</g><g transform="rotate(${i * 45 + 22.5})">${line('M0-3.6q.7-.6 0-1.2', INK, 0.34)}</g>`).join('')
    + `<circle r="3.2" fill="none" stroke="${INK}" stroke-width=".45" /><circle r="2.5" fill="none" stroke="${INK}" stroke-width=".4" stroke-dasharray=".1 .88" stroke-linecap="round" />`),
  enredadera: put(100, 189.6, 1, mirrored(put(5.4, 0, 1.12, SPRIG))),
  cadera: put(113, 186.6, 1, nautical(0.62)) + put(109.2, 183.4, 1, nautical(0.4)) + put(113.4, 180.6, 1, nautical(0.3)) + put(107, 187, 1, nautical(0.22)),
};

// ---------- Marks ----------

const isDark = (c: Character): boolean => ['castano', 'moreno', 'ebano', 'canela'].includes(c.skin);
// Paler patches, darker moles; scars and stretch marks, rosy on fair skin and paler on dark skin.
const toneOf = (c: Character, skin: string): string => ({
  vitiligo: mix(skin, isDark(c) ? '#f0c6a4' : '#fff3ea', isDark(c) ? 0.28 : 0.3), lunares: isDark(c) ? mix(skin, '#000000', 0.4) : '#6b3f2a',
}[c.marks] ?? (isDark(c) ? mix(skin, '#ffe2d0', 0.62) : mix(skin, '#b04a45', 0.58)));
const dots = (points: readonly (readonly [number, number, number])[], color: string): string =>
  points.map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${color}" />`).join('');

export function faceMarks(c: Character, skin: string): string {
  const tone = toneOf(c, skin);
  switch (c.marks) {
    case 'vitiligo': return fill('M102.4 113.6Q104 110.6 108 111.4Q112.6 111.4 113 116Q114.4 119.4 111.4 121.6Q108.6 124 105.4 121.8Q101.8 121.6 102.6 118Q101.4 116 102.4 113.6Z', tone)
      + fill('M92.6 127.4Q95.4 125.2 98 128Q101.4 128.4 100.8 131.4Q99.4 133.6 96 133Q91.8 131.6 92.6 127.4Z', tone) + fill('M86 113.4Q88 111.6 89.4 113.6Q89.4 116 87 116.2Q85 115.6 86 113.4Z', tone);
    case 'lunares': return dots([[106.2, 123.6, 0.75], [91, 127.2, 0.6], [110.8, 127, 0.55], [100.8, 112.6, 0.5]], tone);
    case 'cicatriz': return line('M108.4 120.8L112.6 126.4', tone, 1.2) + line('M108.4 123l2-1.4M110 125l2-1.4', tone, 0.7);
    default: return '';
  }
}

export function limbMarks(c: Character, limb: Limb, skin: string, width: number): string {
  const tone = toneOf(c, skin);
  const size = Number((width / 8.4).toFixed(2));
  switch (c.marks) {
    case 'vitiligo': return onLimb(limb, 0.3, size, fill('M-4.2-4Q-.6-5.4.8-2.2Q2.6.6 0 2.6Q-2.4 5-4.2 3.4Z', tone)) + onLimb(limb, 0.74, size, fill('M4.2-4.2Q.6-4.4.2-1.2Q-2.2 1.6.8 3.2Q2.8 4.6 4.2 3Z', tone));
    case 'lunares': return onLimb(limb, 0.24, size, dots([[1.4, 0, 0.7]], tone)) + onLimb(limb, 0.62, size, dots([[-1.6, 0, 0.65], [1.8, 3, 0.5]], tone));
    case 'cicatriz': return onLimb(limb, 0.7, size, line('M-2-3.4L1.8 3.2', tone, 1.1) + line('M-2.2-.8l2.2-1.4M-.8 1.8l2.2-1.4', tone, 0.7));
    case 'estrias': return onLimb(limb, 0.16, size, line('M-3.2-3.4q1 2.4.2 5M-1.2-4q1 2.8.2 6M1-3.6q1 2.4.2 5', tone, 0.75));
    default: return '';
  }
}

const bodyMarks = (c: Character, skin: string): string => {
  const tone = toneOf(c, skin);
  switch (c.marks) {
    case 'vitiligo': return fill('M92.6 143.6Q97 143 97.4 147Q99.8 150 96 151.6Q92 151.6 92.4 148Q91 145.4 92.6 143.6Z', tone) + fill('M106 179.6Q111 177.6 113 181.6Q117.4 183.6 114.6 187.6Q110.6 190 107.6 186.6Q103.6 183.6 106 179.6Z', tone) + fill('M84.4 184Q88 183 88.6 186.4Q88.4 190 84.6 190Z', tone);
    case 'lunares': return dots([[96, 147.6, 0.7], [104.6, 150, 0.55], [108.6, 182, 0.7], [92, 187.4, 0.6]], tone);
    case 'cicatriz': return line('M107.6 187.6L112.6 184.6', tone, 1.2) + line('M109 188.2l-.8-2M111 187l-.8-2', tone, 0.7);
    case 'estrias': return line('M83.4 181q2 3 1.4 7.4M86.2 182q1.6 2.6 1 6M116.6 181q-2 3-1.4 7.4M113.8 182q-1.6 2.6-1 6', tone, 0.8);
    default: return '';
  }
};

// Over the top, whose neckline carries the skin of the neck; a hood or a collar leaves no room for it.
const OPEN_NECKS = ['camiseta', 'tirantes', 'top', 'oversize', 'asimetrico', 'baby', 'bandana', 'baloncesto', 'vaquera'];
export const neckTattoo = (c: Character): string => (c.bodyInk === 'cuello' && OPEN_NECKS.includes(c.top)
  ? inked(c, put(96.9, 139.9, 0.24, fill(STAR, INK)) + put(98.3, 142.3, 0.3, fill(STAR, INK)) + put(100.9, 144.1, 0.36, fill(STAR, INK)) + put(103.7, 144, 0.22, fill(STAR, INK))) : '');

// Under the top: the chest and the belly.
export const bodySkin = (c: Character, skin: string): string => bodyMarks(c, skin) + inked(c, BODY_INK[c.bodyInk] ?? '');

const LEG_SIZE: Record<string, number> = { alambre: 1.04, estrella: 0.86, mariposa: 0.84 };

// On the left leg, `y` being the middle of what is seen of it; marks go on both.
export function legSkin(c: Character, skin: string): string {
  const y = c.bottom === 'ciclista' ? 224.4 : c.shoes === 'peludas' ? 218.6 : 221.4;
  const tone = toneOf(c, skin);
  const marks = {
    vitiligo: fill(`M84.6 ${y - 4}Q88.6 ${y - 5.4} 89.6 ${y - 1.6}Q91.4 ${y + 1.4} 88.4 ${y + 3}Q86 ${y + 3.4} 85.2 ${y + 1}Z`, tone),
    lunares: dots([[91.4, y - 2, 0.65]], tone),
    cicatriz: line(`M87 ${y - 3}L92 ${y - 1}`, tone, 1.1),
    estrias: line(`M85.4 ${y - 5}q1.4 2 1 4.4M87.8 ${y - 5}q1.2 2 .8 4`, tone, 0.75),
  }[c.marks] ?? '';
  const motif = MOTIF[c.legInk];
  return (marks && `${marks}<g transform="translate(21.4 0)">${c.marks === 'lunares' || c.marks === 'cicatriz' ? '' : marks}</g>`)
    + (motif ? inked(c, put(89.5, y, LEG_SIZE[c.legInk] ?? 0.7, motif)) : '');
}

// ---------- What the clothes leave in sight ----------

const isBare = (c: Character): boolean => sleeveOf(c.top, '#000000').length === 'nada';
const isArmSeen = (c: Character): boolean => { const { length, under } = sleeveOf(c.top, '#000000'); return length !== 'larga' && !under; };
const isLegSeen = (c: Character): boolean => ['corto', 'vaquera', 'plisada', 'ciclista'].includes(c.bottom);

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
  return trait === 'legInk' ? { ...c, bottom: 'corto' } : { ...c, top: trait === 'bodyInk' ? 'top' : 'tirantes' };
};
