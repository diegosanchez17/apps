// The clothes hanging in each room, in its colours: at one's own home, a touch on them opens the wardrobe (profile.ts).
// Where there already were some (the locker room, the armour of the castle), only the place to touch.

import { disc, gleam, line, oval, p, r, shade, solid } from './home-bits';
import type { HomeId } from './homes';

// ---------- Clothes ----------

// They sway from the top now and then (home.css), one after another.
let turn = 0;
const sway = (art: string): string => `<g class="hm-sway" style="animation-delay:${2400 + (turn++ % 4) * 160}ms">${art}</g>`;
const at = (x: number, y: number, art: string): string => `<g transform="translate(${x} ${y})">${art}</g>`;
const HANGER = line('M0-7v3M-7 0 0-4 7 0', '#c9ced6', 1.5);

const teeBody = (fill: string, h: number): string =>
  p(`M-6-1 6-1 15 5 11.5 13 8.5 11.5V${h}H-8.5V11.5L-11.5 13-15 5Z`, fill) + shade(`M8.5 11.5V${h}H4V0L6-1 15 5 11.5 13Z`, 0.16) + gleam('M-6-1-15 5-11.5 13-9 11.5V6Z', 0.18);
const tee = (x: number, y: number, fill: string, h = 34): string => at(x, y, sway(HANGER + teeBody(fill, h) + p('M-5-1Q0 5 5-1Z', '#0b1020', 'opacity=".28"')));
const hood = (x: number, y: number, fill: string, h = 38, trim = ''): string => at(x, y, sway(HANGER + teeBody(fill, h)
  + p('M-7 1Q-8-6 0-6 8-6 7 1 4 7 0 7-4 7-7 1Z', fill) + p('M-4.5 1Q-4-3 0-3 4-3 4.5 1 2 5 0 5-2 5-4.5 1Z', '#0b1020', 'opacity=".35"') + p(`M-6 ${h - 13}H6L8 ${h - 5}H-8Z`, '#0b1020', 'opacity=".18"')
  + (trim && line('M-2.5 7v7M2.5 7v7', trim, 1.3))));
const pants = (x: number, y: number, fill: string, h = 36): string => at(x, y, sway(HANGER + p(`M-8 0H8L9 ${h}H1.5L0 12-1.5 ${h}H-9Z`, fill) + shade(`M4 0H8L9 ${h}H5Z`, 0.16)));
const coat = (x: number, y: number, fill: string, dark: string, h = 48): string => at(x, y, sway(p(`M-5 0 5 0 13 5 14 32H9.5L9 16 11 ${h}H-11L-9 16-9.5 32H-14L-13 5Z`, fill)
  + shade(`M5 0 13 5 14 32H9.5L9 16 11 ${h}H5Z`, 0.16) + line(`M0 4V${h - 1}`, dark, 1.4) + line(`M-7 ${h - 16}h4M3 ${h - 16}h4`, dark, 1.6) + [14, 23, 32].map((y1) => disc(2.6, y1, 1.1, dark)).join('')));
const peg = (x: number, y: number): string => r(x - 1.2, y - 3, 2.4, 6, '#d9a55c', 1);
const hook = (x: number, y: number, fill: string): string => solid(x - 9, y - 6, 18, 6, fill, 2) + line(`M${x} ${y}v3`, '#c9ced6', 2);

// ---------- Rooms ----------

// `box`: where a touch counts, in the pixels of the drawing; wider than the clothes, which are small.
interface Clothes { art: string; box: [x: number, y: number, w: number, h: number] }
export const HOME_CLOTHES: Record<HomeId, Clothes> = {
  // Under the shelf.
  habitacion: { box: [494, 78, 88, 62], art: line('M504 78v6M570 78v6', '#8a5a35', 2) + line('M500 84H574', '#d9b48a', 3) + tee(514, 92, '#e8795a') + hood(536, 92, '#f0c66b') + pants(558, 92, '#3f6f86') },
  // Left on the bar.
  garaje: { box: [504, 78, 66, 62], art: tee(536, 94, '#d64545', 38) },
  // Folded on the bench, beside the cat.
  patio: { box: [476, 112, 62, 58], art: solid(485, 156, 31, 7, '#d95f3f', 2.5) + solid(487, 149.5, 28, 7, '#f6ead2', 2.5) + line('M489 153h24', '#4f86b8', 1.4) + solid(486, 143, 29, 7, '#3f7f9e', 2.5)
    + oval(500, 142.5, 17, 3.6, '#dfb25c') + p('M491 142q0-12 9-12t9 12Z', '#efc877') + p('M491 141.5q9 3 18 0v-3.4q-9 3-18 0Z', '#b5402f') },
  vestuario: { box: [488, 84, 98, 102], art: '' },
  // On its hook, by the skis.
  cabana: { box: [548, 28, 40, 74], art: hook(571, 38, '#5a3421') + coat(571, 42, '#c0453a', '#5e1f1b') + at(571, 42, p('M-6 1Q0 6 6 1L7 5Q3 9 2 9L4 25H-2L-3 9Q-6 7-7 5Z', '#f0dfc0') + line('M-1.5 21h5', '#a63a35', 1.6)) },
  // Drying between the palm tree and the post.
  playa: { box: [456, 56, 112, 56], art: line('M447 66Q512 80 573 62', '#fff3df', 1.8)
    + at(478, 74, sway(p('M-6 0 6 0 15 6 11.5 14 8.5 12.5V30H-8.5V12.5L-11.5 14-15 6Z', '#ff7f6a') + shade('M8.5 12.5V30H4V0H6L15 6 11.5 14Z', 0.14) + disc(0, 17, 4, '#fff3df'))) + peg(472, 74) + peg(484, 75)
    + at(512, 76, sway(p('M-9 0H9L11 20H1.5L0 9-1.5 20H-11Z', '#2f8fb0') + line('M-8 3H8', '#fff', 1.4))) + peg(505, 76) + peg(519, 76)
    + at(544, 71, sway(r(-8, 0, 16, 30, '#f7d257', 1) + r(-8, 20, 16, 3, '#fff') + r(-8, 25, 16, 2, '#fff'))) + peg(538, 72) + peg(550, 70) },
  // On a pipe, under the neon.
  loft: { box: [490, 78, 84, 58], art: line('M500 76v8M566 76v8', '#3a3532', 2.4) + line('M494 84H572', '#3a3532', 3.4) + tee(508, 92, '#efe6da') + hood(532, 92, '#3d5a6c') + tee(555, 92, '#d9a441') },
  // A kimono on its pole, over the swords.
  dojo: { box: [500, 8, 78, 60], art: line('M506 18H572', '#4a2f22', 3.4) + at(539, 19, sway(p('M-28 0H28V24H13V40H-13V24H-28Z', '#35507a') + p('M-28 19H-13V24H-28ZM13 19H28V24H13Z', '#c8473c') + shade('M9 0H28V24H13V40H7Z', 0.16)
    + p('M-5 0 1 17-2 40H2L4 17 5 0H2L0 8-2 0Z', '#fff3df') + r(-13, 19, 26, 6, '#c8473c') + [[-19, 9], [19, 9], [-8, 33], [9, 33]].map(([x, y]) => disc(x, y, 2.6, '#f4c9d0')).join(''))) },
  // Under the light panels. With the words of a friend over it, out.
  gamer: { box: [222, 84, 64, 66], art: `<g class="hm-side">${solid(236, 88, 36, 4, '#141d38', 2)}${r(236, 92, 36, 1.6, '#8a5cf0', 1)}${hood(254, 102, '#6a3fd0', 42, '#39d5e0')}</g>` },
  castillo: { box: [222, 62, 62, 84], art: `<g class="hm-blink">${p('M262 92l1.6 4.4 4.4 1.6-4.4 1.6-1.6 4.4-1.6-4.4-4.4-1.6 4.4-1.6Z', '#fff')}</g>` },
  // Hanging from the ceiling.
  atico: { box: [488, 78, 84, 58], art: line('M494 0V84M566 0V84', '#1c2647', 2) + line('M490 84H570', '#39456e', 3.4) + tee(506, 92, '#d9563f', 32) + hood(530, 92, '#8f9ad8', 34) + pants(553, 92, '#efe6da', 32) },
  // An oilskin, by the porthole.
  submarino: { box: [270, 78, 50, 70], art: hook(297, 88, '#a8502f') + coat(297, 92, '#f2c14b', '#8a6420', 50) },
  // The suit, in its capsule.
  nave: { box: [500, 14, 78, 150], art: `${r(512, 28, 54, 134, '#1f5475', 26)}<g class="hm-glow">${r(512, 28, 54, 134, '#5fd3e8', 26, 'opacity=".3"')}</g>${line('M539 30v9', '#c9ced6', 2.4)}${at(539, 40, p('M-10 20H10Q18 22 19 32L20 62H12L11 40V66L12 108H2L0 76-2 108H-12L-11 66V40L-12 62H-20L-19 32Q-18 22-10 20Z', '#f3f5fc')
    + shade('M6 20H10Q18 22 19 32L20 62H12L11 40V66L12 108H6Z', 0.13) + r(-7, 36, 14, 12, '#5d6690', 2) + disc(-3, 40, 1.6, '#ff6f91') + disc(3, 40, 1.6, '#7de8f5') + r(-4.5, 43.5, 9, 2, '#ffd34d', 1) + line('M-11 62H11', '#ff8f4a', 3) + line('M-19.5 53h7M12.5 53h7M-11.6 96h9M2.6 96h9', '#ff8f4a', 2.6)
    + disc(0, 9, 13.5, '#f3f5fc') + r(-9.5, 1.5, 19, 14, '#1b2547', 6.5) + gleam('M-7 4h6l-4 9h-2Z', 0.35))}${gleam('M516 62q2-22 19-29l7 1q-19 12-21 40Z', 0.45)}` },
};
