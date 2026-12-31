// What the rooms gain in «Minimi», where the house fills the screen: over the drawing of 290 (home-art.ts), more wall and a
// ceiling, and under it the floor coming closer. The level stands over the ceiling, so what dresses the wall goes from
// -160 to -40; a phone shows, as in the rest of the room, from 221 to 579.

import { boardsOn, disc, dumbbell, far, gleam, leaf, line, n, oval, p, r, range, rowsOn, seamsOn, shade, slabsOn, solid } from './home-bits';
import { eaves, pot, tubes } from './home-free';
import type { HomeId } from './homes';

export const HIGH = -560;
export const LOW = 620;
// Where the wall ends and the ceiling begins.
const TOP = -196;

export type Lamp = (x: number, y: number, size: number) => string;
// `back` goes behind the room and `front` over it, for what crosses the line where the drawing of 290 begins (-40).
interface Tall { back: (uid: string) => string; front?: () => string; night?: (lamp: Lamp) => string }

// ---------- Ceilings ----------

const up = (x: number, y: number): number => n(400 + (x - 400) * (1 + 0.0076 * (TOP - y)));
// Boards running away from the viewer.
const ceiling = (base: string, other: string, seam: string, step = 40): string => {
  const count = Math.ceil(640 / step) + 1;
  return r(-300, HIGH, 1300, TOP - HIGH, base)
    + range(count, (i) => (i % 2 ? '' : p(`M${i * step} ${TOP}h${step}L${up((i + 1) * step, HIGH)} ${HIGH}H${up(i * step, HIGH)}Z`, other)))
    + line(range(count, (i) => `M${i * step} ${TOP}L${up(i * step, HIGH)} ${HIGH}`), seam, 1.6);
};
const across = (color: string, w = 1.6): string => line([-212, -236, -272, -326, -410].map((y) => `M-300 ${y}H1000`).join(''), color, w);
const wall = (fill: string): string => r(0, TOP, 640, 160, fill);
// What stands on something of the wall, not on the floor.
const contactOn = (x: number, rx: number, y: number): string => oval(x, y, rx, 2, '#0b1020', 'opacity=".2"');
const flame = (x: number, y: number, size: number, isQuick = false): string =>
  `<g transform="translate(${x} ${y}) scale(${size})"><g class="hm-flame${isQuick ? ' is-quick' : ''}">${p('M0 0c-14 0-15-14-8-23 1 4 3 5 4 5-1-10 2-18 8-23 0 10 10 15 10 28 0 8-6 13-14 13Z', '#ffb03a')}${p('M1-1c-7 0-8-8-3-14 3-3 4-6 4-9 5 5 6 9 6 14 0 6-3 9-7 9Z', '#fff0a8')}</g></g>`;
const stars = (count: number, y: number, h: number): string => `<g fill="#fff">${range(count, (i) => `<circle cx="${(i * 97 + 13) % 640}" cy="${y + ((i * 53) % h)}" r="${i % 4 ? 0.9 : 1.6}" opacity="${i % 3 ? 0.55 : 0.95}"/>`)}</g>`;
const cloud = (x: number, y: number, s = 1): string => oval(x, y, 20 * s, 6 * s, '#fff') + oval(x - 8 * s, y - 5 * s, 10 * s, 7 * s, '#fff') + oval(x + 5 * s, y - 4 * s, 8 * s, 6 * s, '#fff');
// From side to side, with `count` things hung from it.
const garland = (from: number, to: number, y: number, drop: number, count: number, thing: (x: number, y: number, tilt: number, i: number) => string): string =>
  range(count, (i) => { const t = (i + 0.5) / count; return thing(n(from + (to - from) * t), n(y + 4 * drop * t * (1 - t)), n((t - 0.5) * 24), i); });

// ---------- Rooms ----------

export const TALL: Record<HomeId, Tall> = {
  // Pennants, a lamp over the bed and a fanlight on the window.
  habitacion: {
    back: () => wall('#4f909b') + range(16, (i) => r(i * 40, TOP, 20, 160, '#5a9da8')) + boardsOn('#bd8253', '#b2764a', '#a2693f') + line(`M400 249V${LOW}`, '#bd8253', 4, 'opacity=".5"')
      + ceiling('#e9e2d3', '#e2d9c7', '#d3c8b2') + shade('M0-186H640V-160H0Z', 0.1) + solid(0, -198, 640, 12, '#fffaf0', 0) + r(0, -186, 640, 2.5, '#cfc4ae')
      + line('M196-166Q400-122 604-166', '#fff3df', 2) + garland(196, 604, -166, 22, 11, (x, y, tilt, i) => `<g transform="translate(${x} ${y}) rotate(${-tilt})">${p('M-10 0H10L0 21Z', ['#e8795a', '#f5c96b', '#fff3df', '#2f5c66'][i % 4])}${p('M2 0h8L0 21Z', '#0b1020', 'opacity=".12"')}</g>`),
    front: () => p('M324-10V-22Q324-94 400-94T476-22V-10Z', '#2f626d', 'opacity=".35"') + p('M326-8V-22Q328-90 400-90T474-22V-8Z', '#f7f0e4') + p('M334-24Q338-82 400-82T466-24Z', '#9fd9f0') + p('M334-24q8-40 40-52l-22 52Z', '#fff', 'opacity=".25"')
      + line('M400-82V-24M400-24L356-68M400-24L444-68', '#f7f0e4', 5) + solid(318, -26, 164, 9, '#fffaf0', 2)
      + `<g class="hm-glow">${p('M508-74h50l46 130H462Z', '#ffe6a0', 'opacity=".15"')}</g>` + line('M533-186V-104', '#3a2a22', 2.4) + p('M508-76q0-28 25-30 25 2 25 30Z', '#e8795a') + p('M540-105q18 4 18 29h-14q2-18-4-29Z', '#0b1020', 'opacity=".16"') + gleam('M512-78q1-18 13-24-6 10-6 24Z', 0.4) + oval(533, -76, 25, 4.5, '#ffe9b4') + disc(533, -74, 5, '#fff7dc'),
    night: (lamp) => lamp(533, -66, 90),
  },
  // A tin roof on its girder, the drum of the door, a hoop and a round sign.
  garaje: {
    back: () => wall('#64809a') + line(range(9, (i) => `M${i * 80 + 18} -58h40M${i * 80 - 34} -100h36M${i * 80 - 4} -142h42`), '#5a748d', 2.5) + slabsOn('#9ca2aa', '#8a9098', 80) + line('M236 296l12 9-5 9 14 11', '#838992', 2)
      + ceiling('#4b6480', '#57718e', '#3f5670', 24) + shade('M0-182H640V-158H0Z', 0.14) + r(0, -204, 640, 7, '#2b3a4d') + r(0, -197, 640, 11, '#3d5269') + r(0, -186, 640, 6, '#2b3a4d') + range(16, (i) => disc(i * 40 + 20, -191.5, 2, '#6f87a1'))
      + line('M400-180V-36', '#2b3442', 2.5)
      + disc(257, -101, 27, '#0b1020', 'opacity=".2"') + disc(254, -104, 27, '#f4ece0') + disc(254, -104, 23.5, '#d9434a') + disc(254, -104, 18, 'none', 'stroke="#f4ece0" stroke-width="1.6"') + dumbbell(254, -104, 0.6, '#f4ece0', '#f4ece0') + gleam('M234-116a24 24 0 0 1 22-11q-14 3-19 14Z', 0.4)
      + shade('M509-132h66v50h-66Z', 0.2) + solid(505, -136, 66, 48, '#fbf8f0', 3) + line('M526-96v-22h24v22Z', '#e8793a', 3) + solid(532, -90, 12, 12, '#59616e', 1) + line('M523-73l5 24M530.5-71l3 23M538-70v23M545.5-71l-3 23M553-73l-5 24M524-66q14 6 28 0M526-58q12 5 24 0', '#fbf8f0', 1.3) + oval(538, -75, 16.5, 4.5, 'none', 'stroke="#e8793a" stroke-width="3.6"'),
    front: () => solid(312, -44, 176, 25, '#3d5269', 4) + r(318, -36, 164, 2, '#2b3a4d', 1) + r(318, -28, 164, 2, '#2b3a4d', 1),
  },
  // The wall goes up to its tiles, with a balcony over the door, plates on it and the sky above.
  patio: {
    back: () => r(0, HIGH, 640, 420, '#8fd8f2') + r(0, -190, 640, 50, '#b9e8f6') + `<g class="hm-sun">${disc(548, -178, 19, '#fff3b8', 'opacity=".5"')}${disc(548, -178, 12, '#ffeb9a')}</g>` + cloud(300, -172, 0.9) + cloud(430, -262, 1.4) + cloud(250, -330, 1.2) + line('M452-176q5-6 9 0 4-6 9 0M478-186q4-5 7 0 3-5 7 0', '#3f6f86', 1.8)
      + r(0, -140, 640, 162, '#fbf3e4') + line('M306-14h16M480-6h18M226-108h18M582-20h16M320-96h14', '#ecdcbd', 3) + eaves(-156)
      // The balcony.
      + shade('M356-22v-60q0-34 48-34t48 34v60Z', 0.1) + p('M354-20V-84q0-34 46-34t46 34v64Z', '#efdfc0') + p('M362-20V-82q0-28 38-28t38 28v62Z', '#2c4a5a') + p('M362-20V-82q0-26 34-28v90Z', '#2f74ad') + p('M404-20V-110q34 2 34 28v62Z', '#3a84c0') + r(368, -80, 22, 30, '#a9dcec', 2) + r(410, -80, 22, 30, '#a9dcec', 2) + gleam('M368-80h12l-12 24ZM410-80h12l-12 24Z', 0.4)
      + shade('M338-10h132v8h-132Z', 0.14) + solid(334, -20, 132, 9, '#efdfc0', 2) + p('M344-11h14l-14 14ZM456-11h-14l14 14Z', '#dcc69c') + line(range(15, (i) => `M${338 + i * 8.86} -54V-20`), '#20262e', 1.9) + line('M334-55H466', '#20262e', 3.2) + line(range(7, (i) => `M${347 + i * 17.7} -38a4 4 0 1 0 0 .1`), '#20262e', 1.5)
      + pot(352, -76, '#e5484d', '#ff9a94') + pot(400, -76, '#f27fae', '#ffc4da') + pot(448, -76, '#e5484d', '#ff9a94')
      // Painted plates.
      + ([[522, -92, 15, '#3d7fb8'], [556, -108, 11, '#2f9e8f'], [554, -76, 13, '#eda43c'], [526, -56, 10, '#3d7fb8']] as const).map(([x, y, s, ink]) => disc(x + 2, y + 2.5, s, '#0b1020', 'opacity=".14"') + disc(x, y, s, '#fffdf6') + disc(x, y, s * 0.78, 'none', `stroke="${ink}" stroke-width="${n(s * 0.16)}"`) + range(6, (i) => disc(x + Math.cos(i * 1.047) * s * 0.4, y + Math.sin(i * 1.047) * s * 0.4, s * 0.15, ink)) + disc(x, y, s * 0.16, ink === '#eda43c' ? '#3d7fb8' : '#eda43c')).join('')
      + slabsOn('#d68f64', '#bd774c', 48) + `<g fill="#3d7fb8">${range(9, (i) => oval(far(i * 96 - 64, 290), 290, 7, 3, '#3d7fb8') + oval(far(i * 96 - 16, 342), 342, 9, 4, '#3d7fb8'))}</g>`,
    front: () => range(34, (i) => { const x = 574 + ((i * 37) % 60); return disc(x, -118 + ((i * 29) % 132) + (x < 590 ? 14 : 0), 8 + (i % 4), ['#3f8a4a', '#4c9a55', '#57a862'][i % 3]); }) + range(30, (i) => disc(577 + ((i * 41) % 58), -116 + ((i * 31) % 130), 5 + (i % 3), ['#e0408f', '#f070b0', '#c92f7c'][i % 3]) + (i % 3 ? '' : disc(577 + ((i * 41) % 58), -117 + ((i * 31) % 130), 1.8, '#fff3c4'))),
    night: (lamp) => disc(318, -176, 20, '#f6efcf', 'opacity=".14"') + disc(318, -176, 9, '#f6efcf') + stars(26, -330, 160) + r(368, -80, 22, 30, '#ffc76a', 2, 'opacity=".55"') + r(410, -80, 22, 30, '#ffc76a', 2, 'opacity=".55"') + lamp(400, -66, 90),
  },
  // Glass bricks up high, two stripes round the wall and the light over them.
  vestuario: {
    back: () => wall('#f6eedd') + slabsOn('#cfdcdc', '#b3c4c5', 48) + ceiling('#eef1ea', '#e7ebe3', '#cdd5cc', 64) + across('#cdd5cc') + shade('M0-186H640V-162H0Z', 0.09) + solid(0, -198, 640, 12, '#f39355', 0)
      + [226, 506].map((x) => solid(x - 4, -154, 76, 56, '#e3d8c1', 3) + range(8, (i) => { const at = x + 1 + (i % 4) * 17; const y = i < 4 ? -149 : -125; return r(at, y, 15, 22, '#bfe5ee', 2) + r(at + 2, y + 2, 11, 18, '#dff4f8', 2) + gleam(`M${at + 2} ${y + 2}h7l-7 12Z`, 0.7); })).join('')
      + r(0, -76, 640, 11, '#f39355') + r(0, -61, 640, 5, '#55bdaf')
      + line('M356-186V-146M444-186V-146', '#8b8577', 2) + `<g transform="translate(0 -110)">${tubes}</g>`,
    // On the lockers: a ball, towels and a box.
    front: () => contactOn(440, 30, 28) + solid(406, 12, 34, 8, '#fffdf6', 3) + solid(404, 20, 38, 8, '#f2c14b', 3) + disc(470, 13, 15, '#f39355') + shade('M475-1a15 15 0 0 1 0 28q8-13 0-28Z', 0.16) + line('M455 13h30M470-2v30M460 2q8 11 0 22M480 2q-8 11 0 22', '#a9502f', 1.6),
    night: (lamp) => r(337, -99, 126, 6, '#fff3cf', 3) + lamp(400, -96, 150) + lamp(400, 14, 120),
  },
  // The chimney goes on up to the roof, in two slopes, with two lanterns and a wreath.
  cabana: {
    back: () => range(12, (i) => { const y = -63 - i * 25; return r(0, y, 640, 22, i % 2 ? '#a06a45' : '#96603d', 8) + r(0, y + 2, 640, 4, '#bd855c', 2) + r(0, y + 15, 640, 7, '#7d4b2e', 4) + r(0, y + 22, 640, 3, '#54301f'); }) + r(0, -41, 640, 4, '#54301f')
      + boardsOn('#80502f', '#754828', '#5f3820')
      + shade('M454-300h9v262h-9Z', 0.25) + r(346, -330, 108, 294, '#7f7974') + range(12, (row) => { const y = -44 - row * 24; const cut = [58, 40, 34, 60][row % 4]; return [[350, cut], [354 + cut, 96 - cut]].map(([x, w], i) => r(x, y - 18, w, 20, ['#aba49e', '#bdb5ad', '#9f9791'][(row + i) % 3], 5) + r(x + 4, y - 16.5, w - 8, 2.2, '#fff', 1, 'opacity=".25"')).join(''); }) + shade('M436-330h18v292h-18Z', 0.12)
      + p(`M100 ${HIGH}H700V-70L400-250 100-70Z`, '#4a2a19') + range(7, (i) => line(`M${100 + i * 50} ${-72 - i * 30}V${HIGH}M${700 - i * 50} ${-72 - i * 30}V${HIGH}`, '#3b2014', 2)) + p('M100-70L400-250 700-70V-88L400-270 100-88Z', '#8a5636') + line('M100-87L400-269 700-87', '#bd855c', 3) + p('M100-70L400-250 700-70V-64L400-244 100-64Z', '#0b1020', 'opacity=".22"')
      + [272, 528].map((x) => `<g class="hm-glow">${disc(x, -92, 40, '#ffc56a', 'opacity=".18"')}</g>` + line(`M${x}-172V-116`, '#2b1a10', 2.4) + p(`M${x - 12}-110L${x}-120 ${x + 12}-110Z`, '#2b2d33') + r(x - 10, -110, 20, 28, '#ffd98a', 2) + flame(x, -84, 0.4) + line(`M${x - 10}-110V-82M${x + 10}-110V-82`, '#2b2d33', 2.4) + r(x - 13, -83, 26, 5, '#2b2d33', 2)).join('')
      + disc(400, -92, 30, 'none', 'stroke="#2f6b48" stroke-width="15"') + disc(400, -92, 30, 'none', 'stroke="#58a372" stroke-width="7" stroke-dasharray="3 7"') + [[0, -30], [26, -14], [27, 14], [-26, -14], [-27, 14]].map(([x, y]) => disc(400 + x, -92 + y, 4, '#ef5b49')).join('') + p('M400-62q-16-14-20-2t20 2q4 10 20-2t-20 2l-8 20 7-3 1-12 1 12 7 3Z', '#d9434a'),
    night: (lamp) => lamp(272, -94, 70) + lamp(528, -94, 70),
  },
  // More sea breeze under a higher roof of thatch: a kite, a string of lights and a life ring.
  playa: {
    back: () => r(0, HIGH, 640, 524, '#7fd6f0') + cloud(346, -66) + cloud(522, -58, 1.1) + line('M366-104q4-5 8 0 4-5 8 0M494-96q3-4 6 0 3-4 6 0', '#5f8fa3', 1.8)
      + `<g transform="translate(436 -98) rotate(18)">${p('M0-24L17 0 0 26-17 0Z', '#ef6a5a')}${p('M0-24L17 0H0Z', '#ffe07a')}${p('M0 26L-17 0H0Z', '#2fb0b8')}${line('M0-24V26M-17 0H17', '#fff8ea', 1.3)}</g>` + line('M428-73q-12 8-4 16t-8 14', '#fff8ea', 1.5) + [[422, -64], [423, -51]].map(([x, y]) => p(`M${x} ${y}l-6-4v8ZM${x} ${y}l6-4v8Z`, '#ffe07a')).join('')
      + r(0, -210, 294, 176, '#f7eed9') + range(5, (i) => r(0, -38 - i * 34, 294, 2.5, '#ddcfae') + r(0, -35.5 - i * 34, 294, 2, '#fff', 0, 'opacity=".6"'))
      + [296, 578, 634].map((x) => solid(x - 6, -210, 12, 174, '#e0b066', 0) + r(x - 4, -210, 3, 174, '#f6d79c') + line([-60, -106, -152].map((y) => `M${x - 6} ${y}h12`).join(''), '#a87734', 2.5)).join('')
      + disc(257, -77, 25, 'none', 'stroke="#0b1020" stroke-opacity=".16" stroke-width="13"') + disc(254, -80, 25, 'none', 'stroke="#fffdf6" stroke-width="13"') + disc(254, -80, 25, 'none', 'stroke="#ef6a5a" stroke-width="13" stroke-dasharray="19.63 19.64" stroke-dashoffset="10"') + disc(254, -80, 31, 'none', 'stroke="#d9b06b" stroke-width="1.6"')
      + boardsOn('#e6bf89', '#dcb37c', '#c69a61') + p(`M452 ${LOW}Q470 300 520 282T660 250V${LOW}Z`, '#f0d496') + p(`M462 ${LOW}Q482 306 526 288T660 256V${LOW}Z`, '#f9e4b4') + line('M500 330h12M560 316h14M486 356h12M574 344h12', '#dfbd78', 2.5)
      + r(0, HIGH, 640, -HIGH - 180, '#c79a4e') + range(8, (row) => range(54, (i) => { const y = HIGH + 100 + row * 38; return p(`M${i * 12 - 4 - (row % 2) * 6} ${y}h13l-3 ${46 + ((i * 7 + row * 5) % 13)}-4 3-4-4Z`, ['#e0b86c', '#cda055', '#eecb8c'][(i + row) % 3]); }))
      + line('M302-142Q440-104 572-142', '#8a5a36', 1.6) + garland(302, 572, -142, 19, 7, (x, y, _, i) => `<g class="hm-blink" style="animation-delay:${-i * 500}ms">${disc(x, y + 5, 8, '#ffe08a', 'opacity=".4"')}${disc(x, y + 5, 4, ['#ffcf45', '#ff8f7a', '#7fe0d8'][i % 3])}</g>`),
    front: () => [296, 578, 634].map((x) => r(x - 6, -44, 12, 9, '#e0b066') + r(x - 4, -44, 3, 9, '#f6d79c') + r(x + 3.8, -44, 2.2, 9, '#0b1020', 0, 'opacity=".13"')).join(''),
    night: () => stars(22, -140, 120),
  },
  // Taller bricks and a second row of panes, with the pipes under the girders and a plant hanging.
  loft: {
    back: () => r(0, TOP - 10, 640, 170, '#a5583f') + range(12, (a) => { const row = a - 12; const isOdd = Math.abs(row) % 2; return range(12, (i) => { const k = (((row * 5 + i * 7) % 9) + 9) % 9; const x = i * 58 - (isOdd ? 29 : 0); const y = -36 + row * 14; return r(x, y, 55, 11, ['#c4704f', '#b9654a', '#cd7b5a', '#bf6b4e', '#b9654a', '#c4704f', '#b35f44', '#c87553', '#bf6b4e'][k], 2) + (k % 3 === 0 ? r(x + 3, y + 1.5, 34, 1.8, '#fff', 1, 'opacity=".18"') : ''); }); })
      + boardsOn('#d9b184', '#cfa577', '#b98c60') + line(`M402 249V${LOW}`, '#d9b184', 4, 'opacity=".6"')
      + ceiling('#6b6870', '#73707a', '#5a5760', 64) + range(4, (i) => { const x = 208 + i * 128; return p(`M${x - 7} ${TOP}h14L${up(x + 7, HIGH)} ${HIGH}H${up(x - 7, HIGH)}Z`, '#2b2d33'); }) + r(0, -204, 640, 6, '#1f2126') + r(0, -198, 640, 9, '#3a3d45') + r(0, -189, 640, 5, '#1f2126')
      + shade('M0-162H640V-150H0Z', 0.2) + solid(0, -176, 640, 15, '#c3c9d2', 0) + [236, 356, 476, 566].map((x) => solid(x, -180, 9, 23, '#8f97a5', 2)).join(''),
    front: () => shade('M316-108h180v86h-180Z', 0.2) + solid(312, -118, 176, 98, '#2b2d33', 2) + r(319, -111, 162, 84, '#a9dff3') + cloud(352, -58, 0.9) + cloud(452, -84, 0.7) + line('M396-88q4-5 8 0 4-5 8 0', '#5f8fa3', 1.6) + gleam('M330-111h16l-22 52v-38ZM388-111h14l-26 60v-32ZM446-111h12l-18 46v-30Z', 0.3) + r(371, -118, 5, 98, '#2b2d33') + r(424, -118, 5, 98, '#2b2d33') + solid(306, -24, 188, 10, '#f3ebdf', 2)
      + line('M306-162V-38M554-162V1', '#2b2d33', 1.8)
      + line('M528-162L514-104M528-162L542-104', '#e9dcc0', 1.6) + [[-70, 0.8, '#3f8f5b'], [-36, 1, '#4fa869'], [0, 1.1, '#57b171'], [36, 1, '#4fa869'], [70, 0.8, '#3f8f5b']].map(([turn, size, fill]) => leaf(528, -102, turn as number, size as number, fill as string)).join('') + p('M510-106h36q-2 22-18 22t-18-22Z', '#f3ebdf') + shade('M534-106h12q-2 22-18 22 8-8 6-22Z') + line('M513-102q-12 16-4 34M543-102q12 14 5 38M521-92q-6 18 2 36', '#4fa869', 3) + [[506, -84], [510, -68], [551, -82], [549, -62], [519, -72], [523, -56]].map(([x, y]) => oval(x, y, 4.4, 2.8, '#67be7d')).join(''),
  },
  // Dark coffers, a latticed frieze, a framed brushstroke and a paper umbrella.
  dojo: {
    back: () => wall('#fbf5e6') + r(-700, 249, 2200, LOW - 249, '#d5cf97') + range(16, (i) => { const x = i * 80 - 320; return p(`M${far(x, 249)} 249H${far(x + 40, 249)}L${far(x + 40, LOW)} ${LOW}H${far(x, LOW)}Z`, '#cac485'); }) + line(range(14, (i) => `M-10 ${255 + i * 9}H650`), '#b9b274', 0.8, 'opacity=".7"') + line('M-700 290H1500M-700 420H1500', '#4d6b45', 5) + seamsOn('#4d6b45', 160, 5)
      + ceiling('#5b3a29', '#64412e', '#3b241a', 48) + across('#3b241a', 3) + solid(0, -200, 640, 12, '#3b241a', 0)
      + r(0, -188, 640, 34, '#c9a06a') + line(range(46, (i) => `M${i * 14 + 4} -188v34`), '#7a4e36', 2) + line('M0-177H640M0-165H640', '#7a4e36', 2) + solid(0, -156, 640, 7, '#4a2f22', 0),
    front: () => [214, 316, 484, 580].map((x) => solid(x - 4, -149, 9, 152, '#4a2f22', 0)).join('') + line('M312-149V-8M488-149V-8', '#3b241a', 1.8)
      + shade('M342-128h124v54h-124Z', 0.18) + solid(338, -134, 124, 56, '#3b241a', 2) + r(344, -128, 112, 44, '#fffaf0') + line('M368-90a16 16 0 1 1 14-8', '#2b2d33', 4.5) + line('M402-118q12-4 26-2M414-122q0 18-12 28M412-108q10 10 20 14', '#2b2d33', 4.2) + r(440, -98, 9, 9, '#c8473c', 1)
      // The umbrella, open against the wall.
      + disc(536, -87, 35, '#0b1020', 'opacity=".16"') + disc(533, -90, 35, '#c8473c') + p(range(8, (i) => { const a = i * 0.7854; const b = a + 0.3927; return `M533-90L${n(533 + Math.cos(a) * 35)} ${n(-90 + Math.sin(a) * 35)}A35 35 0 0 1 ${n(533 + Math.cos(b) * 35)} ${n(-90 + Math.sin(b) * 35)}Z`; }), '#d85a4c') + disc(533, -90, 24, 'none', 'stroke="#fff3df" stroke-width="5"') + line(range(16, (i) => `M533-90L${n(533 + Math.cos(i * 0.3927) * 35)} ${n(-90 + Math.sin(i * 0.3927) * 35)}`), '#7d221f', 0.9) + disc(533, -90, 5, '#3b241a') + disc(531.6, -91.4, 1.6, '#d9a066'),
  },
  // Panels up to a dark ceiling with strips of light, and a pad in neon.
  gamer: {
    back: () => wall('#27345c') + range(8, (i) => r(i * 80 + 4, -180, 72, 138, '#2d3c69', 4) + r(i * 80 + 4, -180, 72, 2, '#3b4d80', 1))
      + r(-700, 249, 2200, LOW - 249, '#323f69') + seamsOn('#273259') + rowsOn('#273259') + `<g class="hm-glow">${p('M330 249H470L560 420H240Z', '#5ab7ee', 'opacity=".07"')}</g>`
      + ceiling('#1c2647', '#202b50', '#141d38', 64) + across('#141d38') + [[176, '#39d5e0'], [624, '#ff5f8f']].map(([x, ink]) => `<g class="hm-glow">${line(`M${x} ${TOP}L${up(x as number, HIGH)} ${HIGH}`, ink as string, 14, 'opacity=".2"')}</g>${line(`M${x} ${TOP}L${up(x as number, HIGH)} ${HIGH}`, ink as string, 4)}`).join('')
      + r(0, -202, 640, 10, '#141d38') + `<g class="hm-glow">${r(0, -192, 640, 20, '#ff5f8f', 0, 'opacity=".16"')}</g>` + r(0, -192, 640, 4, '#ff5f8f') + r(0, -191, 640, 1.3, '#ffd3e0'),
    front: () => { const pad = 'M364-120h72q22 2 26 30 2 20-12 20-9 0-18-14H368q-9 14-18 14-14 0-12-20 4-28 26-30Z';
      return `<g class="hm-glow">${oval(400, -94, 88, 44, '#39d5e0', 'opacity=".14"')}${line(pad, '#39d5e0', 9, 'opacity=".28"')}</g>${line(pad, '#39d5e0', 4)}${line(pad, '#d3fbff', 1.4)}` + line('M366-110v14M359-103h14', '#ff5f8f', 4.5) + line('M366-110v14M359-103h14', '#ffd3e0', 1.4) + disc(430, -108, 4, 'none', 'stroke="#ffc84a" stroke-width="3"') + disc(440, -98, 4, 'none', 'stroke="#ff5f8f" stroke-width="3"') + line('M392-104h4M404-104h4', '#8a5cf0', 3.4)
      + shade('M512-134h58v74h-58Z', 0.3) + solid(508, -138, 58, 74, '#141d38', 3) + r(512, -134, 50, 66, '#3a2a7a', 2) + p('M512-88h50v20h-50Z', '#ff5f8f', 'opacity=".55"') + p('M523-114h4v-4h4v4h12v-4h4v4h4v4h4v12h-4v-8h-4v8h-4v4h-5v-4h-2v4h-5v-4h-4v-8h-4v8h-4v-12h4v-4Z', '#7ee08a') + r(531, -108, 4, 4, '#141d38') + r(541, -108, 4, 4, '#141d38') + gleam('M512-134h20l-20 44Z', 0.14); },
    night: () => r(0, -192, 640, 4, '#ff5f8f') + oval(400, -94, 90, 46, '#39d5e0', 'opacity=".12"'),
  },
  // More stone, beams of dark wood, two shields and the chandelier lit.
  castillo: {
    back: () => r(0, -320, 640, 284, '#7f859a') + range(8, (a) => { const row = a - 8; const y = -40 + row * 21; return range(13, (i) => { const x = i * 54 + (Math.abs(row) % 2 ? -27 : 0); const k = (((row * 7 + i * 5) % 8) + 8) % 8; return r(x + 1, y + 1, 52, 19, ['#a3a9bc', '#969cb0', '#afb5c6', '#8e94a8', '#9aa0b4', '#a0a6b9', '#9399ad', '#a8aebf'][k], 3) + (k < 4 ? r(x + 4, y + 2.5, 46, 2, '#fff', 1, 'opacity=".22"') : ''); }); })
      + slabsOn('#7e8399', '#666b80', 64) + shade(`M311 249H491L652 ${LOW}H150Z`, 0.2) + p(`M319 249H481L640 ${LOW}H160Z`, '#f0bb45') + p(`M325 249H475L622 ${LOW}H178Z`, '#b5302f') + p(`M346 249H454L556 ${LOW}H244Z`, '#d5524a') + line('M338 262h124M328 290h144M314 326h172M296 372h208', '#b5302f', 2, 'opacity=".5"')
      + ceiling('#5b3a29', '#64412e', '#472c1e') + range(5, (i) => { const x = 208 + i * 96; return p(`M${x - 9} ${TOP}H${x + 9}L${up(x + 9, HIGH)} ${HIGH}H${up(x - 9, HIGH)}Z`, '#3f2618'); }) + shade('M0-188H640V-156H0Z', 0.16) + solid(0, -202, 640, 14, '#4a2e20', 0) + range(5, (i) => solid(198 + i * 96, -202, 20, 24, '#6b4530', 2))
      + [[254, '#3566ad', '#264a85'], [546, '#b5302f', '#8d2222']].map(([x, a, b]) => `<g transform="translate(${x} 2)">${shade('M-22-132h52v30q0 24-26 36-26-12-26-36Z', 0.22)}${p('M-26-138h52v30q0 26-26 38-26-12-26-38Z', '#f2c14b')}${p('M-22-134h44v26q0 23-22 33-22-10-22-33Z', a as string)}${p('M0-134h22v26q0 23-22 33Z', b as string)}${dumbbell(0, -108, 0.6, '#fff3df', '#f2c14b')}</g>`).join('')
      + `<g transform="translate(0 26)">${line('M400-214V-168', '#2b2d33', 3)}${line('M400-172L346-128M400-172L454-128M400-172V-128', '#3a3d4c', 2.2)}<g class="hm-glow">${oval(400, -138, 96, 52, '#ffc56a', 'opacity=".2"')}</g>${p('M336-130H464L456-118H344Z', '#3a3d4c')}${r(334, -133, 132, 5, '#5f6478', 2.5)}${[344, 372, 400, 428, 456].map((x, i) => solid(x - 4, -150, 8, 18, '#fbf1e0', 1.5) + flame(x, -150, 0.34, !!(i % 2))).join('')}</g>`,
    night: (lamp) => lamp(400, -120, 130),
  },
  // The glass goes on up to the stars, some of them drawing a dumbbell.
  atico: {
    back: (uid) => `<defs><linearGradient id="${uid}t" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0a1330"/><stop offset="1" stop-color="#16244d"/></linearGradient></defs>` + r(0, -210, 640, 174, `url(#${uid}t)`) + stars(56, -186, 146)
      + `<g class="hm-blink">${line('M354-92L446-116M340-104L352-72M356-110L368-78M430-132L442-100M446-138L458-106', '#cfe0ff', 1.2, 'opacity=".55"')}${[[354, -92], [446, -116], [340, -104], [352, -72], [356, -110], [368, -78], [430, -132], [442, -100], [446, -138], [458, -106]].map(([x, y], i) => disc(x, y, i < 2 ? 2 : 2.6, '#fff')).join('')}</g>`
      + line('M524-140l-34 20', '#fff', 2, 'opacity=".75"') + line('M524-140l-14 8', '#fff', 3.2) + `<g class="hm-blink">${disc(270, -118, 1.8, '#ff6f6f')}</g>` + line('M274-119l10-3', '#fff', 1.4, 'opacity=".5"') + oval(540, -66, 34, 4, '#fff', 'opacity=".1"') + oval(276, -78, 28, 3.6, '#fff', 'opacity=".1"')
      + [104, 214, 312, 488, 590].map((x) => solid(x - 3, -200, 6, 164, '#141b33', 0)).join('') + r(0, -56, 640, 3, '#141b33') + gleam('M284-196h38l-70 160h-34ZM560-196h22l-60 160h-14ZM506-196h10L456-36h-8Z', 0.06)
      + r(-700, 249, 2200, LOW - 249, '#5a4650') + seamsOn('#4a3943') + line(range(16, (i) => { const y = 262 + ((i * 53) % 170); return `M${far(i * 40, y)} ${y}H${far(i * 40 + 40, y)}`; }), '#4a3943', 1.8)
      + ceiling('#222b4a', '#263051', '#1a2140', 64) + across('#1a2140') + r(0, -204, 640, 10, '#141b33') + `<g class="hm-glow">${r(0, -194, 640, 3, '#ffcf8a', 0, 'opacity=".85"')}${r(0, -191, 640, 22, '#ffcf8a', 0, 'opacity=".1"')}</g>`,
    front: () => [104, 214, 312, 488, 590].map((x) => r(x - 3, -43, 6, 8, '#141b33')).join('') + line('M262-190V6M522-190V6', '#141b33', 2.5) + line('M494-190V2M566-190V2', '#1c2647', 2),
  },
  // Pipes under a ribbed roof, the periscope going up through it, an anchor and a small porthole.
  submarino: {
    back: () => [0, 160, 320, 480].map((x, i) => r(x, -204, 158, 170, i % 2 ? '#4798a9' : '#3c8696') + r(x + 158, -204, 2, 170, '#256272') + r(x, -204, 2, 170, '#fff', 0, 'opacity=".16"') + range(5, (k) => [x + 10, x + 150].map((at) => disc(at, -150 + k * 28, 2.4, '#256272') + disc(at - 0.6, -150.6 + k * 28, 1, '#7fc0cc')).join(''))).join('') + line('M0-66h640', '#2c6f80', 3) + line('M0-63.500h640', '#6fb5c3', 1)
      + r(-700, 249, 2200, LOW - 249, '#5a7480') + seamsOn('#4a616d', 20, 1.8) + rowsOn('#4a616d', 2.4)
      + ceiling('#2c6f80', '#31788a', '#256272', 80) + [-232, -276, -340, -430].map((y) => solid(0, y, 640, 14, '#256272', 0)).join('') + shade('M0-160H640V-146H0Z', 0.16)
      + solid(0, -194, 640, 15, '#eab54c', 0) + solid(0, -174, 640, 12, '#d0664a', 0) + [204, 312, 484, 566].map((x) => solid(x, -200, 12, 44, '#256272', 3)).join('')
      + shade('M256-160h24v124h-24Z', 0.14) + solid(251, -160, 19, 126, '#d8e1e8', 0) + solid(246, -118, 29, 9, '#93a1ad', 3)
      // The anchor on its plate.
      + disc(403, -89, 35, '#0b1020', 'opacity=".18"') + disc(400, -92, 35, '#9a6a1d') + disc(400, -92, 32, '#f7cd70') + disc(400, -92, 26, '#256272') + disc(400, -108, 4, 'none', 'stroke="#f7cd70" stroke-width="3"') + line('M400-104V-75M391-98h18M384-88q2 13 16 13t16-13', '#f7cd70', 3.8) + p('M380-84l2-9 7 6ZM420-84l-2-9-7 6Z', '#f7cd70') + gleam('M370-100a32 32 0 0 1 22-22q-14 8-17 22Z', 0.5)
      // A porthole with a fish going by.
      + disc(547, -89, 32, '#0b1020', 'opacity=".18"') + disc(544, -92, 32, '#dfa33a') + disc(543.4, -92.6, 28.5, '#f7cd70') + disc(544, -92, 24, '#1789c0') + p('M522-100q22-10 44 0a24 24 0 0 0-44 0Z', '#35add9') + range(8, (i) => disc(544 + 28 * Math.cos(i * 0.785 + 0.39), -92 + 28 * Math.sin(i * 0.785 + 0.39), 1.8, '#9a6a1d'))
      + p('M558-92l9-6v12Z', '#e0503f') + oval(548, -92, 12, 8, '#ff7a5c') + line('M551-99q3 7 0 14M545-100q3 8 0 16', '#fff3e4', 2.4) + disc(540, -94, 2, '#fff') + disc(539.6, -94, 1.1, '#1b1d22') + disc(530, -104, 2, '#d6f6fb', 'opacity=".8"') + disc(527, -110, 1.4, '#d6f6fb', 'opacity=".8"') + p('M524-100q4-12 16-15-8 7-11 18Z', '#fff', 'opacity=".45"'),
    front: () => r(251, -46, 19, 14, '#d8e1e8') + r(267.6, -46, 3.4, 14, '#0b1020', 0, 'opacity=".13"'),
    night: () => disc(544, -92, 24, '#7fe3f7', 'opacity=".12"'),
  },
  // A vaulted ceiling with its arch of light, a map of the stars and a round window.
  nave: {
    back: () => wall('#e2e7f4') + range(7, (i) => r(i * 100 - 40, -156, 92, 108, '#eef1fa', 8) + r(i * 100 - 40, -156, 92, 3, '#fff', 1.5))
      + r(-700, 249, 2200, LOW - 249, '#b9c1d8') + seamsOn('#a2abc7', 80, 2) + rowsOn('#a2abc7', 2) + `<g class="hm-glow">${line(`M152 250L-363 ${LOW}M648 250L1163 ${LOW}`, '#7de8f5', 12, 'opacity=".25"')}</g>${line(`M152 250L-363 ${LOW}M648 250L1163 ${LOW}`, '#7de8f5', 5)}`
      + ceiling('#8d96b8', '#959ebf', '#7a83a6', 80) + across('#7a83a6') + p('M0-216h640v20q-320 40-640 0Z', '#8d96b8') + `<g class="hm-glow">${line('M0-193q320 40 640 0', '#7de8f5', 13, 'opacity=".25"')}</g>${line('M0-194q320 40 640 0', '#7de8f5', 5)}`
      // The map.
      + `<g class="hm-glow">${oval(400, -90, 80, 46, '#7de8f5', 'opacity=".2"')}</g>` + solid(340, -130, 120, 78, '#5d6690', 12) + r(345, -125, 110, 68, '#1a1e4b', 9) + `<g fill="none" stroke="#7de8f5" stroke-width="1.3">${[[46, 24], [32, 16], [18, 8]].map(([a, b]) => `<ellipse cx="400" cy="-91" rx="${a}" ry="${b}" opacity=".7"/>`).join('')}</g>` + disc(400, -91, 5.5, '#ffd34d') + disc(418, -91, 3, '#ff6f91') + disc(377, -102, 3.6, '#8a6cf0') + disc(439, -78, 4.4, '#f39355') + line('M432-77q8 4 15-3', '#ffd98a', 1.3) + `<g class="hm-blink">${disc(361, -76, 2, '#fff')}${disc(428, -113, 1.6, '#fff')}</g>` + gleam('M352-125h22l-29 48v-41q0-7 7-7Z', 0.12)
      // The round window.
      + disc(544, -88, 36, '#0b1020', 'opacity=".12"') + disc(541, -91, 36, '#9aa3c4') + disc(541, -91, 31, '#5d6690') + disc(541, -91, 27, '#1a1e4b') + `<g transform="rotate(-24 541 -91)">${oval(541, -91, 21, 8, '#5a3fa8')}${oval(541, -91, 14, 5, '#b7a3ff')}${oval(541, -91, 6, 3.4, '#fff')}</g>` + `<g fill="#fff">${[[528, -108], [552, -106], [560, -84], [524, -76], [548, -72], [534, -99]].map(([x, y]) => disc(x, y, 1.1, '#fff')).join('')}</g>` + p('M518-100q4-14 18-17-9 8-12 21Z', '#fff', 'opacity=".25"'),
    night: () => line('M0-194q320 40 640 0', '#7ff0ff', 3) + oval(400, -90, 70, 42, '#7de8f5', 'opacity=".12"'),
  },
};
