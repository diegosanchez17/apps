// The way into «Logros» from inside the house: something small that belongs to each room, with a cup and the medals hung
// from it, more of them the more there are earned. Drawn with the room, so the night falls on it too; the button only
// covers it (profile.ts).

import { contact, disc, gleam, line, oval, p, r, range, shade, solid } from './home-bits';
import { tagHtml } from './home-tags';
import type { HomeId } from './homes';

// ---------- How full ----------

export const FULLEST = 6;
// From nothing at all to every medal but a couple: the share of them from which there is one more thing on show.
const STEPS = [0, 0.15, 0.3, 0.45, 0.65, 0.88] as const;
export const fullness = (earned: number, total: number): number => (earned > 0 ? STEPS.filter((step) => earned / total >= step).length : 0);

// ---------- Pieces ----------

type Metal = readonly [light: string, dark: string];
const GOLD: Metal = ['#f5c344', '#c9851b'];
const SILVER: Metal = ['#dfe5ee', '#8b95a8'];
const BRONZE: Metal = ['#dd9760', '#9a5628'];

const star = (x: number, y: number, s: number, fill: string): string => `<g transform="translate(${x} ${y}) scale(${s})">${p('M0-5l1.500 3.200 3.500.400-2.600 2.400.700 3.500-3.100-1.800-3.100 1.800.700-3.500-2.600-2.400 3.500-.400Z', fill)}</g>`;
const glint = (x: number, y: number, s = 1): string => `<g transform="translate(${x} ${y}) scale(${s})"><g class="hm-blink">${p('M0-7l1.600 5.400 5.400 1.600-5.400 1.600-1.600 5.400-1.600-5.400-5.400-1.600 5.400-1.600Z', '#fff')}</g></g>`;
// Standing on (x, y), 46 tall. Of stone until the first medal.
const cup = (x: number, y: number, s: number, isWon: boolean, wood = '#5a3421'): string => {
  const [light, body, dark] = isWon ? ['#ffdf85', '#f5c344', '#c9851b'] : ['#c3c8d2', '#a2a9b6', '#767e8d'];
  return `<g transform="translate(${x} ${y}) scale(${s})">${oval(0, 0, 16, 2.6, '#0b1020', 'opacity=".25"')}${line('M-14-39q-10-1-9 7 1 8 12 9M14-39q10-1 9 7-1 8-12 9', dark, 3.4)}${line('M-14-39q-10-1-9 7 1 8 12 9', light, 1.2)}
  ${p('M-8-7q6-3 6-12h4q0 9 6 12Z', dark)}${p('M-14.500-43h29q1 23-14.500 27-15.500-4-14.500-27Z', body)}${p('M4-43h10.500q1 23-14.500 27 8-9 4-27Z', dark, 'opacity=".55"')}${p('M-11-39h4.500q-.5 12 4 19-8-5-8.500-19Z', '#fff', `opacity="${isWon ? 0.65 : 0.3}"`)}${r(-16, -46, 32, 5, light, 2.5)}${r(-16, -42.6, 32, 1.6, dark, 0, 'opacity=".5"')}
  ${star(0.5, -31, 1.15, isWon ? '#fff6d6' : '#c3c8d2')}${solid(-12, -8, 24, 8, wood, 2)}${r(-6, -5.8, 12, 3.4, body, 1)}</g>`;
};
// Hung from (x, y), 24 long.
const medal = (x: number, y: number, s: number, ribbon: string, [metal, dark]: Metal, turn = 0): string => `<g transform="translate(${x} ${y}) rotate(${turn}) scale(${s})">${p('M-6 0H-1L3 12H-1ZM6 0H1L-3 12H1Z', ribbon)}${p('M1 0h5L3 9Z', '#0b1020', 'opacity=".18"')}${disc(0, 16.5, 7.2, dark)}${disc(0, 16, 7, metal)}${disc(0, 16, 4.6, 'none', `stroke="${dark}" stroke-width="1.1"`)}${p('M-5 13q2-4 6-4-4 2-4.500 6Z', '#fff', 'opacity=".7"')}</g>`;
const LOOKS: readonly (readonly [ribbon: string, metal: Metal])[] = [['#d9434a', GOLD], ['#3d6fa8', SILVER], ['#3d8a5a', BRONZE], ['#e07a35', SILVER], ['#7a5bb8', GOLD]];
// The first `full` of the five places.
type Place = readonly [x: number, y: number, turn?: number];
const medals = (full: number, s: number, places: readonly Place[]): string => places.slice(0, full).map(([x, y, turn], i) => medal(x, y, s, ...LOOKS[i], turn)).join('');
// With nearly all of them, stars over the cup.
const crown = (full: number, x: number, y: number): string => (full >= FULLEST ? star(x, y - 3, 1.5, '#ffdf85') + star(x - 13, y + 2, 1.05, '#ffdf85') + star(x + 13, y + 2, 1.05, '#ffdf85') : '');

// A chest that does not close any more, on the floor at y = 244. Its coins pile up.
const chest = (full: number, wood: string, dark: string, inside: string, brass: string): string => {
  const coins = full ? 3 + full * 2 : 0;
  const pile = 1 + full * 0.8;
  return contact(262, 48, 243) + p('M226 208q-1-24 14-24h44q15 0 14 24Z', dark) + p('M232 206q0-17 11-17h38q11 0 11 17Z', inside) + r(238, 184, 6, 24, brass, 1) + r(280, 184, 6, 24, brass, 1)
    + medals(Math.min(full, 2), 0.95, [[240, 192], [285, 192, 10]]) + cup(262, 218, 0.82, full > 0)
    + range(coins, (i) => { const t = coins > 1 ? i / (coins - 1) : 0.5; const x = 262 + (t - 0.5) * Math.min(58, coins * 6); const y = 215 - Math.sin(t * Math.PI) * pile; return oval(x, y, 5, 3.4, i % 3 ? '#f5c344' : '#ffdf85') + oval(x, y + 0.8, 5, 2.4, '#c9851b', 'opacity=".35"'); })
    + solid(224, 214, 76, 30, wood, 3) + r(224, 224, 76, 1.6, dark) + r(224, 233, 76, 1.6, dark) + r(224, 213, 76, 5, brass, 1.5) + r(236, 213, 7, 31, brass, 1) + r(281, 213, 7, 31, brass, 1) + solid(254, 214, 16, 15, '#f5c344', 3) + disc(262, 220, 2.2, '#4a2e20') + r(261, 220, 2, 5, '#4a2e20')
    + (full > 2 ? medal(231, 213, 0.86, ...LOOKS[2]) : '') + (full > 3 ? medal(293, 213, 0.86, ...LOOKS[3]) : '') + (full > 4 ? medal(248, 214, 0.8, ...LOOKS[4]) : '')
    + (full >= FULLEST ? [[226, 243], [238, 246], [300, 244], [289, 247]].map(([x, y]) => oval(x, y, 5, 2.4, '#f5c344') + oval(x, y - 0.8, 5, 2, '#ffdf85')).join('') : '') + (full ? glint(276, 188, 0.95) + glint(236, 210, 0.7) : '');
};

// The same cup in pixels of 4.
const PIXELS = ['.XXXXXXX.', 'XOXXXXXDX', 'X.OXXXD.X', '.XOXXXDX.', '...XXD...', '....X....', '....X....', '...XXD...', '..BBBBB..'];
const pixelCup = (x: number, y: number, isWon: boolean): string => {
  const ink: Record<string, string> = isWon ? { X: '#ffc84a', O: '#fff0b8', D: '#e0932a', B: '#ff5f8f' } : { X: '#7a86ad', O: '#a3aecf', D: '#5c678e', B: '#4a5a86' };
  return PIXELS.map((row, j) => [...row].map((key, i) => (key === '.' ? '' : r(x + i * 4, y + j * 4, 4.1, 4.1, ink[key]))).join('')).join('');
};
const pixelMedal = (x: number, y: number, ribbon: string, [metal, dark]: Metal): string => r(x - 3, y, 6, 6, ribbon) + r(x - 5, y + 6, 10, 8, metal) + r(x - 3, y + 4.5, 6, 11, metal) + r(x - 1.5, y + 7.5, 3, 5, dark);

// ---------- Rooms ----------

// `box`: where a touch counts, in the pixels of the drawing.
interface Spot { box: [x: number, y: number, w: number, h: number]; art: (full: number) => string }
export const HOME_MEDALS: Record<HomeId, Spot> = {
  // A tiny cabinet on the wall.
  habitacion: { box: [224, -88, 82, 98], art: (full) => shade('M233-72H305V8H233Z', 0.22) + solid(229, -74, 72, 78, '#8a5a36', 3) + r(234, -68, 62, 66, '#1d4650', 1) + p('M234-68H296L282-34H248Z', '#ffe6a0', 'opacity=".28"')
    + r(234, -34, 62, 4, '#b9794a') + r(234, -30, 62, 3, '#0b1020', 0, 'opacity=".3"') + cup(265, -34, 0.66, full > 0) + medals(full, 0.86, [[246, -29], [265, -29], [284, -29], [244, -66], [286, -66]])
    + gleam('M246-68h12L240-2H234V-34Z', 0.16) + gleam('M264-68h5L252-2h-5Z', 0.12) + line('M265-68V-2', '#8a5a36', 1.6) + solid(225, -80, 80, 8, '#a87148', 3) + solid(227, 2, 76, 6, '#a87148', 2) + r(254, -79, 22, 6, '#f5c344', 1.5) + (full ? glint(290, -52, 0.8) : '') + crown(full, 265, -88) },
  // On a shelf over the tools.
  garaje: { box: [220, -44, 72, 78], art: (full) => shade('M226 10h70v6h-70Z', 0.2) + solid(222, 2, 68, 7, '#d6a26b', 2) + line('M230 9v9l8-9M282 9v9l-8-9', '#59616e', 2.4) + cup(256, 2, 0.92, full > 0, '#2b303a') + medals(full, 0.84, [[256, 8], [243, 8], [269, 8], [230, 8], [282, 8]]) + (full ? glint(270, -34, 0.85) : '') + crown(full, 256, -46) },
  // In a niche in the wall, with its tiles.
  patio: { box: [230, -66, 64, 108], art: (full) => shade('M238 24V-32q0-28 26-28t26 28v56Z', 0.12) + p('M232 20V-34q0-30 30-30t30 30v54Z', '#efdfc0') + p('M237 18V-33q0-26 25-26t25 26v51Z', '#fbf8ee') + `<svg x="237" y="-59" width="50" height="77" viewBox="237 -59 50 77"><g>${p(range(24, (i) => { const x = 243 + (i % 4) * 12.6; const y = -54 + Math.floor(i / 4) * 12.6; return `M${x.toFixed(1)} ${(y - 5.4).toFixed(1)}l5.400 5.400-5.400 5.400-5.400-5.400Z`; }), '#3d7fb8')}${range(24, (i) => disc(243 + (i % 4) * 12.6, -54 + Math.floor(i / 4) * 12.6, 1.8, '#eda43c'))}</g></svg>`
    + p('M237 18V-33q0-26 25-26 5 0 9 1-22 4-22 28v48Z', '#0b1020', 'opacity=".2"') + shade('M237 6h50v12h-50Z', 0.16) + solid(228, 16, 68, 7, '#efdfc0', 2) + cup(262, 16, 0.94, full > 0, '#2c6396') + medals(full, 0.84, [[262, 22], [248, 22], [276, 22], [235, 22], [289, 22]]) + (full ? glint(276, -22, 0.85) : '') + crown(full, 262, -39) },
  // On top of the lockers.
  vestuario: { box: [298, -22, 68, 80], art: (full) => cup(332, 28, 0.98, full > 0, '#1f3560') + medals(full, 0.86, [[332, 29], [318, 29], [346, 29], [306, 29], [359, 29]]) + (full ? glint(346, -12, 0.85) : '') + crown(full, 332, -24) },
  // On the mantel.
  cabana: { box: [446, 34, 54, 82], art: (full) => medals(full, 0.86, [[472, 89], [458, 89], [486, 89], [445, 89], [433, 89]]) + cup(472, 88, 1.04, full > 0, '#3b2014') + (full ? glint(486, 46, 0.9) : '') + crown(full, 472, 32) },
  // On a castle of sand.
  playa: { box: [508, 218, 68, 82], art: (full) => {
    const tower = (x: number, y: number): string => p(`M${x - 9} 296L${x - 8} ${y}h16L${x + 9} 296Z`, '#e6bd70') + shade(`M${x + 3} ${y}h5L${x + 9} 296h-5Z`, 0.12) + r(x - 10, y - 7, 5, 8, '#eecb86', 0.8) + r(x - 2.5, y - 7, 5, 8, '#eecb86', 0.8) + r(x + 5, y - 7, 5, 8, '#d9ae5f', 0.8) + r(x - 10, y - 1, 20, 4, '#eecb86', 1);
    return oval(542, 297, 40, 6, '#0b1020', 'opacity=".12"') + oval(542, 296, 38, 5, '#eecb86') + p('M518 296L521 270h42l3 26Z', '#e6bd70') + shade('M552 270h11l3 26h-14Z', 0.1) + r(520, 266, 44, 5, '#eecb86', 1) + p('M536 296v-10q0-7 6-7t6 7v10Z', '#a87734') + tower(519, 262) + tower(565, 262)
      + line('M519 255v-13M565 255v-13', '#8a5a36', 1.6) + p('M519 242l9 3.500-9 3.500Z', '#ef6a5a') + p('M565 242l9 3.500-9 3.500Z', '#2fb0b8') + p('M526 295q3-7 7 0Z', '#ffb9a8') + p('M553 295q3-7 7 0Z', '#fff3df')
      + cup(542, 267, 0.96, full > 0, '#c08d43') + medals(full, 0.78, [[532, 268], [552, 268], [519, 264], [565, 264], [542, 269]]) + (full ? glint(556, 230, 0.85) : '') + crown(full, 542, 217);
  } },
  // On a shelf of iron.
  loft: { box: [224, -60, 78, 82], art: (full) => shade('M232-6h70v5h-70Z', 0.22) + line('M234-12V-38M292-12V-38', '#2b2d33', 3) + disc(234, -40, 4.5, '#3a3d45') + disc(292, -40, 4.5, '#3a3d45') + solid(226, -12, 74, 6, '#2b2d33', 1) + cup(263, -12, 0.98, full > 0, '#7a4b30') + medals(full, 0.86, [[263, -6], [249, -6], [277, -6], [235, -6], [291, -6]]) + (full ? glint(278, -50, 0.85) : '') + crown(full, 263, -64) },
  // In a small altar over the rail.
  dojo: { box: [222, -72, 82, 104], art: (full) => shade('M234-2h66v6h-66Z', 0.2) + r(236, -42, 54, 38, '#4a2f22') + p('M238-42h50l-10 38h-30Z', '#ffd98a', 'opacity=".22"') + solid(235, -44, 6, 42, '#a56c38', 1) + solid(285, -44, 6, 42, '#a56c38', 1) + solid(228, -5, 70, 7, '#8a5a3c', 2)
    + p('M220-46Q244-50 263-68 282-50 306-46L302-40H224Z', '#3b241a') + line('M221-46Q244-50 263-67 282-50 305-46', '#7a4e36', 2.4) + line('M241-36q22 9 44 0', '#e9d9b4', 3.6) + p('M250-32h4l-2 4h4l-5 7 1-5h-4ZM274-32h4l-2 4h4l-5 7 1-5h-4Z', '#fffaf0')
    + cup(263, -5, 0.7, full > 0, '#3b241a') + medals(full, 0.84, [[263, 9], [248, 9], [278, 9], [234, 9], [292, 9]]) + (full ? glint(276, -30, 0.7) : '') + crown(full, 263, -74) },
  // Of pixels, in a cube of light.
  gamer: { box: [228, -68, 68, 86], art: (full) => `<g class="hm-glow">${r(224, -72, 76, 76, '#8a5cf0', 14, 'opacity=".22"')}</g>` + solid(232, -64, 60, 60, '#141d38', 8) + r(236.5, -59.5, 51, 51, '#3a2a7a', 5) + r(236.5, -20, 51, 11.5, '#5a3fc0', 4) + `<g class="hm-glow">${r(236.5, -59.5, 51, 51, 'none', 5, 'stroke="#39d5e0" stroke-width="2"')}</g>` + pixelCup(244, -53, full > 0) + gleam('M242-59.500h14L236.500-28v-26q0-5.500 5.500-5.500Z', 0.14)
    + ([[262, 0], [250, 0], [274, 0], [238, 0], [286, 0]] as const).slice(0, full).map(([x, y], i) => pixelMedal(x, y - 4, ...LOOKS[i])).join('') + (full ? glint(280, -48, 0.75) : '') + crown(full, 262, -72) },
  // In a chest that will not close, in front of the armour.
  castillo: { box: [220, 164, 84, 70], art: (full) => `<g transform="translate(0 -14)">${chest(full, '#8a5a36', '#54301f', '#3b2014', '#e0ab3e')}</g>` },
  // In a low case of glass, lit from inside.
  atico: { box: [508, 206, 76, 92], art: (full) => contact(546, 40, 296) + solid(512, 262, 68, 33, '#2f3a60', 4) + r(516, 267, 60, 23, '#39456e', 3) + `<g class="hm-glow">${p('M520 214h52l4 48h-60Z', '#ffe6b0', 'opacity=".3"')}${oval(546, 262, 34, 4, '#ffcf8a', 'opacity=".5"')}</g>` + cup(546, 262, 0.88, full > 0, '#d9a066') + medals(full, 0.78, [[546, 264], [531, 264], [561, 264], [523, 216], [569, 216]])
    + r(515, 212, 62, 50, '#bfe3ff', 3, 'opacity=".16"') + r(515, 212, 62, 50, 'none', 3, 'stroke="#dceeff" stroke-width="1.6" opacity=".75"') + solid(511, 208, 70, 6, '#e4e9f3', 2) + gleam('M524 214h12l-14 48h-7v-14Z', 0.3) + gleam('M544 214h5l-14 48h-5Z', 0.2) + (full ? glint(562, 230, 0.8) : '') + crown(full, 546, 203) },
  // The treasure, what else.
  submarino: { box: [220, 148, 84, 60], art: (full) => `<g transform="translate(0 -38)">${chest(full, '#96633c', '#6b4527', '#33200f', '#eab54c')}</g>` },
  // Floating in its capsule.
  nave: { box: [228, -92, 64, 112], art: (full) => `<g class="hm-glow">${oval(260, -46, 34, 46, '#7de8f5', 'opacity=".22"')}</g>` + r(239, -82, 42, 72, '#2c6f96', 12) + r(239, -82, 42, 72, '#7de8f5', 12, 'opacity=".42"') + oval(260, -14, 19, 4, '#d3fbff', 'opacity=".8"') + `<g class="hm-float">${cup(260, -23, 0.76, full > 0, '#5d6690')}</g>` + gleam('M243-72q0-8 7-9v60q-7-2-7-9Z', 0.6)
    + solid(234, -90, 52, 10, '#8d96b8', 5) + solid(231, -12, 58, 11, '#5d6690', 5) + r(238, -8, 7, 3.5, '#ff6f91', 1.5) + r(249, -8, 7, 3.5, '#ffd34d', 1.5) + medals(full, 0.82, [[260, -1], [248, -1], [272, -1], [237, -1], [283, -1]]) + (full ? glint(274, -58, 0.8) : '') + crown(full, 260, -94) },
};

// ---------- The button ----------

export const medalsLabel = (earned: number, total: number, hasNew: boolean): string => `Logros: ${earned} de ${total}${hasNew ? ', hay nuevos' : ''}`;

// 212.5 and 40 are where the stage begins in the drawing (home.css).
export function medalsCorner(home: HomeId, { earned, total, hasNew, hasTag }: { earned: number; total: number; hasNew: boolean; hasTag: boolean }): string {
  const [x, y, w, h] = HOME_MEDALS[home].box;
  return `<button type="button" class="pf-cups${hasNew ? ' is-new' : ''}" data-action="open" data-view="medals" style="left:${x - 212.5}px;top:${y + 40}px;width:${w}px;height:${h}px" aria-label="${medalsLabel(earned, total, hasNew)}">${hasNew ? '<i class="md-new" aria-hidden="true"></i>' : ''}${hasTag ? tagHtml('logros', { x: w / 2 }) : ''}</button>`;
}
