// The tattoos of a character: black and grey with a touch of faded red, in fine lines and shading, with the skin showing
// through everything. character-skin.ts puts them on, under the clothes.

import { fill, line, lightness } from './character-cloth';

export const put = (x: number, y: number, size: number, markup: string, turn = 0): string =>
  `<g transform="translate(${x.toFixed(1)} ${y.toFixed(1)})${turn ? ` rotate(${turn.toFixed(0)})` : ''}${size === 1 ? '' : ` scale(${size})`}">${markup}</g>`;

export const INK = '#17202b';
const RED = '#a52f3c';
export const STAR = 'M0-5L1.5-1.6L5-1.3L2.3 1L3.2 4.6L0 2.6L-3.2 4.6L-2.3 1L-5-1.3L-1.5-1.6Z';

// Black would be lost on the darkest skin.
export const inked = (skin: string, markup: string): string => {
  const isPale = lightness(skin) < 65;
  return markup && `<g opacity="${isPale ? 0.62 : 0.84}">${isPale ? markup.replaceAll(INK, '#e6c3a3').replaceAll(RED, '#d9786f') : markup}</g>`;
};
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

const SKULL = 'M0-6.2C3.1-6.2 4.1-3.8 4-1.7C4 .1 3.1.8 2.7 1.4L2.4 3.4Q0 4.4-2.4 3.4L-2.7 1.4C-3.1.8-4 .1-4-1.7C-4.1-3.8-3.1-6.2 0-6.2Z';
// A sugar skull, with a rose on the forehead.
const skull = leaf(-2.4, 4.4, 0.7, -110) + leaf(2.4, 4.4, 0.7, 110) + shade(SKULL, 0.16) + shade('M1.4-6C3.4-5.2 4.1-3.6 4-1.7C4 .1 3.1.8 2.7 1.4L2.4 3.4L1 3.8C2.6.4 3-3.4 1.4-6Z', 0.24) + line(SKULL, INK, 0.5)
  + mirrored(`<circle cx="1.7" cy="-1.2" r="1.25" fill="${INK}" />${line('M3.4-1.2A1.7 1.7 0 1 1 3.4-1.25', INK, 0.4, 'stroke-dasharray=".1 .8"')}${line('M2.6 2.2q.6-.4.8-1M.5 2.5V3.7M1.4 2.4V3.6', INK, 0.4)}`)
  + fill('M0 .3L-.7 1.6H.7Z', INK) + line('M-2.2 2.4Q0 3 2.2 2.4', INK, 0.4) + put(0, -4.1, 0.38, bloom) + line('M-.9 5.2Q0 5.8.9 5.2', INK, 0.4);
// In flight, head to the right.
const swallow = fill('M-4.2-4C-1.7-4 .3-2.8 1.1-1.1C2.3-1.8 3.5-1.5 4.3-.6C3.4-.4 2.9 0 2.7.7C2.4 2.1 1 2.8-.5 2.6C-1.1 4.1-2.6 5.7-4.3 6.3C-3.2 4.9-2.7 3.9-2.7 2.8C-3.3 3.5-4.2 3.9-5 3.9C-3.4 2.7-2.3 1.3-1.5.2C-1.6-1.6-2.5-3-4.2-4Z', INK)
  + fill('M.2-2C.4-4.4 2.1-6.1 4.3-6.7C3.9-4.5 3-2.6 1.5-1.3Z', INK) + `<circle cx="2.5" cy="-.3" r=".85" fill="${RED}" />`;
const FLAMES = 'M-5 5C-5.5 1.4-3.6.4-3.9-2.8C-2.2-1.6-1.6 0-1.6 1.5C-.8-.9-1.7-4 .2-7C.4-3.6 2.3-2.4 1.8.7C2.6 0 2.9-1.2 2.8-2.6C4.5-.8 5.3 2 5 5Q0 6.2-5 5Z';

// Around 0,0 and 8.4 wide, the width of an arm, along which they stretch. The bands curve round it.
export const MOTIF: Record<string, string> = {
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
  ancla: line('M0-4.6V6.4M-2.7-3H2.7', INK, 1) + `<circle cy="-6" r="1.3" fill="none" stroke="${INK}" stroke-width=".8" />`
    + line('M-3.7 2.6Q-3 6.2 0 6.8Q3 6.2 3.7 2.6', INK, 1) + mirrored(fill('M4.4 1.2L4.6 4.2L2.3 3.2Z', INK)) + line('M1.1-6.8C4.4-6.2 3-2.8.2-1.8S-3 1.4.2 2.4S2.8 5 1.2 8', RED, 0.6) + `<circle cx="-2.7" cy="-3" r=".6" fill="${INK}" /><circle cx="2.7" cy="-3" r=".6" fill="${INK}" />`,
  calavera: skull,
  // Winding down, its scales in the light.
  serpiente: line('M.2-6.6C-4.4-6-4.4-2.8 0-1.8S4 2.4 0 3.4S-3.4 7-.6 9', INK, 2.2, 'opacity=".45"') + line('M.2-6.6C-4.4-6-4.4-2.8 0-1.8S4 2.4 0 3.4S-3.4 7-.6 9', INK, 1.3, 'stroke-dasharray=".1 1.5"')
    + fill('M-.4-7.8C1.2-9 2.9-8.7 3.4-7.3C3-5.9 1.4-5.2-.3-5.6Z', INK) + line('M3.4-7.4L4.4-7.9M3.4-7.2L4.4-6.8', RED, 0.45),
  golondrina: put(0.4, 0, 0.84, swallow),
  mancuerna: `<g transform="scale(.7) rotate(-36)">${line('M-3 0H3', INK, 1)}${mirrored(`<rect x="2.1" y="-3.1" width="1.4" height="6.2" rx=".6" fill="${INK}" /><rect x="3.8" y="-2.2" width="1.2" height="4.4" rx=".5" fill="${INK}" />`)}</g>`
    + leaf(-1.4, 5.6, 0.72, -70) + leaf(-2.6, 4.2, 0.6, -36) + leaf(1.4, 5.6, 0.72, 70) + leaf(3, 4.8, 0.6, 36) + line('M-1.8 5.9Q0 6.9 1.8 5.9M-2.6-4l-.8-1.2M-.6-4.8l-.2-1.5M2.8 4l0 0', INK, 0.45),
  geometrico: fill('M-5-5.2Q0-4 5-5.2V-3.8Q0-2.6-5-3.8Z', INK) + line('M-5-2.6Q0-1.4 5-2.6M-5 2.9Q0 4.1 5 2.9', INK, 0.45) + fill('M-4.4 1.9L-3-1L-1.6 2.3ZM-1.4 2.3L0-.5L1.4 2.3ZM1.6 2.3L3-1L4.4 1.9Z', INK) + fill('M-5 4Q0 5.2 5 4V5.1Q0 6.3-5 5.1Z', INK),
  llamas: shade(FLAMES, 0.42) + put(0.1, 2.4, 0.54, shade(FLAMES, 0.75, RED)) + line(FLAMES, INK, 0.5),
  // On its stem.
  rosa: line('M.2 1.4C.9 3.6.6 6 -.6 8.6M.7 4.2l.8-.5M.4 6.2l-.8-.4', INK, 0.5) + leaf(0.8, 5, 0.72, 58) + leaf(0.4, 6.4, 0.66, -62) + put(0, -2, 0.94, bloom),
  rayo: shade('M1.8-7L.4-1.4H2.9L-1.4 7L-.2.9H-2Z', 0.5) + line('M1.8-7L-2.8.9H-.2L-1.4 7L2.9-1.4H.4Z', INK, 0.5) + line('M-3-3.4l-.9-.6M-2.2-5l-.5-1M3 2.6l.9.6M2.2 4.4l.5 1', INK, 0.4),
};

// From the shoulder to the wrist, over a grey background that leaves no gaps.
export const SLEEVE: readonly (readonly [share: number, markup: string])[] = [
  [0.13, leaf(-2, 2, 1, -150) + leaf(2.4, 2.4, 1, 140) + leaf(-2.6, -2.6, 0.9, -30) + put(0.2, 0, 1.08, bloom)],
  [0.38, put(0, 0, 0.82, butterfly) + line('M-4.2-4.2C-2.4-5.4-1-4.2 0-5.2S2.8-5.6 4.2-4.4', INK, 0.4)],
  [0.57, put(-1.5, -0.6, 1, nautical(0.44)) + put(2.1, 1.6, 1, nautical(0.32)) + shade('M-4.2 3C-2 1.6 0 4.4 4.2 3.4V5C1 6-2 3.4-4.2 5Z', 0.4)],
  [0.76, leaf(2.2, -1.8, 0.95, 35) + leaf(-2.2, 2, 0.95, -145) + leaf(2.4, 2.2, 0.8, 130) + put(-0.3, 0, 0.98, bloom)],
  [0.94, fill('M-4.2-1.8Q0-.6 4.2-1.8V-.2Q0 1-4.2-.2Z', INK) + line('M-4.2 1.2Q0 2.4 4.2 1.2', INK, 0.5)],
];

// The ones on the belly.
export const BELLY = ['sol', 'enredadera', 'cadera', 'loto'];
const WING = 'M1.6.6C2.8-2.8 6-4.8 10.8-4.8C10.5-3.6 9.8-2.9 8.9-2.5C9.2-1.9 8.6-1.2 7.6-1C7.7-.3 6.9.3 5.9.3C5.8 1 4.9 1.5 3.9 1.4C3.1 1.9 2.1 1.7 1.6.6Z';
const SPRIG = line('M0 0C3.4-.4 6-2.4 7.4-6.4', INK, 0.45) + leaf(1.6, -0.2, 0.56, 20) + leaf(2.8, -0.6, 0.56, 120) + leaf(4.2, -1.6, 0.54, -8) + leaf(5.2, -2.6, 0.52, 100) + leaf(6.2, -3.8, 0.46, -30) + leaf(6.9, -5, 0.42, 72) + leaf(7.4, -6.2, 0.4, 18);
export const BODY_INK: Record<string, string> = {
  // Wide, under the collarbones: the straps cover the tips.
  alas: put(100, 147.6, 1, mirrored(shade(WING, 0.2) + shade('M1.6.6C2.8-2.8 6-4.8 10.8-4.8C7.4-3.6 4.4-2 3 1.3Z', 0.3) + line(WING, INK, 0.42)
    + line('M3-.8C4.8-2.4 7-3 8.9-2.5M2.9.1C4.4-1.1 6-1.5 7.6-1M2.9.8C3.8.1 4.9 0 5.9.3M3.6-2C5.6-3.6 7.6-4.2 9.6-4.2', INK, 0.34)) + put(0, 0.2, 0.66, heart)),
  pecho: put(100, 146.9, 0.98, butterfly),
  rosas: put(100, 146, 1, mirrored(leaf(7.6, -1.4, 0.8, 70) + leaf(6.8, 1.8, 0.7, 125) + leaf(2, 2.6, 0.7, 190) + put(4.4, 0, 0.86, bloom))) + put(100, 149.2, 0.84, bloom),
  // One towards the other, over the collarbones.
  golondrinas: put(100, 146.8, 1, mirrored(put(-5.4, -0.4, 0.82, swallow)) + put(0, 1.8, 0.4, heart)),
  // The moon, from thin to full and back.
  lunas: put(100, 146.4, 1, shade('M0-2.4A2.4 2.4 0 1 1 0 2.4A2.4 2.4 0 1 1 0-2.4Z', 0.3) + `<circle r="2.4" fill="none" stroke="${INK}" stroke-width=".5" /><circle cx="-.7" cy="-.7" r=".55" fill="${INK}" opacity=".5" /><circle cx=".9" cy=".5" r=".4" fill="${INK}" opacity=".5" />`
    + mirrored(put(4.5, -0.5, 1, `<circle r="1.7" fill="none" stroke="${INK}" stroke-width=".4" />${fill('M0-1.7A1.7 1.7 0 0 1 0 1.7Z', INK)}`) + put(7.7, -1.6, 1, fill('M-.4-1.5A1.5 1.5 0 0 1-.4 1.5A2 2 0 0 0-.4-1.5Z', INK)) + `<circle cx="2.9" cy="3" r=".3" fill="${INK}" /><circle cx="6.6" cy="2.2" r=".25" fill="${INK}" />`) + `<circle cy="4" r=".35" fill="${INK}" />`),
  latido: put(100, 146.6, 0.86, line('M-11.4 0H-6.6L-5.4-1.6L-4 1.6L-2.3-4.8L-.2 4.2L1.2-1.4L2.2 0H3.8M9.4 0H11.4', INK, 0.7) + put(6.6, 0, 0.72, heart)),
  // Round the navel.
  sol: put(100, 186.2, 1, [...Array(8).keys()].map((i) => `<g transform="rotate(${i * 45})">${shade('M0-6.2L.8-3.5H0Z', 0.8)}${line('M-.8-3.5L0-6.2L.8-3.5', INK, 0.34)}</g><g transform="rotate(${i * 45 + 22.5})">${line('M0-3.6q.7-.6 0-1.2', INK, 0.34)}</g>`).join('')
    + `<circle r="3.2" fill="none" stroke="${INK}" stroke-width=".45" /><circle r="2.5" fill="none" stroke="${INK}" stroke-width=".4" stroke-dasharray=".1 .88" stroke-linecap="round" />`),
  loto: put(100, 182.6, 1, mirrored([64, 32].map((turn, i) => `<g transform="rotate(${turn})">${shade('M0-5.6C1.7-3.6 1.6-1.2 0 0C-1.6-1.2-1.7-3.6 0-5.6Z', 0.18 + i * 0.1)}${line('M0-5.6C1.7-3.6 1.6-1.2 0 0C-1.6-1.2-1.7-3.6 0-5.6Z', INK, 0.42)}</g>`).join(''))
    + shade('M0-6.4C2-4.2 1.9-1.2 0 0C-1.9-1.2-2-4.2 0-6.4Z', 0.5, RED) + line('M0-6.4C2-4.2 1.9-1.2 0 0C-1.9-1.2-2-4.2 0-6.4Z', INK, 0.45) + line('M-5.6.9Q0 2.4 5.6.9', INK, 0.4)),
  enredadera: put(100, 189.6, 1, mirrored(put(5.4, 0, 1.12, SPRIG))),
  cadera: put(113, 186.6, 1, nautical(0.62)) + put(109.2, 183.4, 1, nautical(0.4)) + put(113.4, 180.6, 1, nautical(0.3)) + put(107, 187, 1, nautical(0.22)),
};
