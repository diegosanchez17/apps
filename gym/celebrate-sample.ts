// The picture of each celebration in «Tienda»: its own pieces, set as a still on a backdrop that suits them.

import { paintPiece, type Stamps } from './celebrate-art';
import { GEMS, GOLD, ICE, type CelebrationStyle } from './celebrate-shows';
import { createWorld, type Look, type Throw } from './celebrate-world';

// The card shows the middle of it and its sheet all of it: nothing that matters goes in the 13 px of each side.
const WIDTH = 142;
const HEIGHT = 96;
const RATIO = 3;
const [PINK, BLUE, YELLOW, GREEN, ORANGE] = ['#e8559a', '#3d7dca', '#f5b700', '#22a06b', '#f97316'];

type Spot = readonly [look: Look, color: string, x: number, y: number, size: number, rot?: number, more?: Partial<Throw>];
interface Still { sky: readonly [top: string, bottom: string]; spots: readonly Spot[] }
// Fireworks come with the app, so they have none.
export type ForSale = Exclude<CelebrationStyle, 'fireworks'>;

const STILLS: Record<ForSale, Still> = {
  confetti: {
    sky: ['#fff3dc', '#ffe2bd'],
    spots: [
      ['ribbon', PINK, 34, 34, 7, 0.35], ['ribbon', BLUE, 101, 42, 7.4, -0.4, { phase: 2 }], ['ribbon', GREEN, 68, 72, 6.4, 1.2, { phase: 4 }],
      ['paper', YELLOW, 54, 18, 6, 0.5], ['paper', GREEN, 76, 32, 6, -0.6, { turn: 0.7 }], ['paper', ORANGE, 50, 50, 6.4, -0.3], ['paper', BLUE, 26, 66, 5.6, 0.9, { turn: 2.6 }],
      ['paper', PINK, 88, 64, 6, 0.25, { turn: 0.4 }], ['paper', ORANGE, 114, 18, 5.6, 0.8, { turn: 0.8 }], ['paper', YELLOW, 112, 78, 6, -0.7], ['paper', PINK, 86, 12, 4.8, 1.1, { turn: 2.3 }],
      ['paper', BLUE, 46, 84, 5, 0.2, { turn: 0.5 }], ['paper', GREEN, 14, 16, 5.4, 0.4], ['paper', ORANGE, 130, 56, 5.4, -0.5],
    ],
  },
  stars: {
    sky: ['#1a1c4f', '#4a2f7d'],
    spots: [
      ['glow', YELLOW, 82, 42, 40], ['star', YELLOW, 82, 42, 20, 0.18, { vx: 260, vy: -110, tail: 0.24 }], ['star', PINK, 112, 72, 9.5, -0.35], ['star', '#5cc8ff', 40, 24, 8.5, 0.4],
      ['star', '#7ee0b0', 58, 80, 7, 0.1], ['twinkle', '#ffffff', 108, 20, 8], ['twinkle', '#ffd9ec', 24, 50, 5.5], ['twinkle', '#ffffff', 82, 80, 4.5], ['twinkle', '#fff1a8', 60, 14, 4.5],
      ['twinkle', '#ffffff', 130, 44, 5], ['twinkle', '#ffd9ec', 12, 82, 5],
    ],
  },
  gold: {
    sky: ['#4b1f3d', '#7a3345'],
    spots: [
      ['coin', GOLD, 48, 24, 12, 0.3, { turn: 0.5 }], ['coin', GOLD, 92, 18, 10, -0.4, { turn: 1 }], ['coin', GOLD, 74, 46, 13, 0.1], ['coin', GOLD, 112, 44, 10.5, 0.6, { turn: 2.6 }],
      ['coin', GOLD, 34, 80, 12, 0.2, { isDown: true }], ['coin', GOLD, 60, 84, 13, -0.2, { isDown: true }], ['coin', GOLD, 88, 81, 12, 0.5, { isDown: true }], ['coin', GOLD, 112, 85, 12.5, 0, { isDown: true }],
      ['gem', GEMS[0], 74, 73, 11, -0.12], ['gem', GEMS[2], 25, 48, 9, 0.35], ['gem', GEMS[1], 102, 69, 8.5, 0.3], ['coin', GOLD, 10, 84, 12, 0, { isDown: true }], ['coin', GOLD, 134, 80, 12, 0, { isDown: true }],
      ['twinkle', '#fff1a8', 62, 14, 6], ['twinkle', '#ffffff', 86, 62, 5],
    ],
  },
  hearts: {
    sky: ['#ffe3ec', '#ffc9d9'],
    spots: [
      ['heart', '#e5386d', 74, 50, 24, -0.12], ['heart', '#ff7aa8', 40, 32, 12, 0.25], ['heart', '#c2256b', 108, 30, 13.5, 0.2], ['heart', ORANGE, 106, 74, 9.5, -0.3], ['heart', '#c2256b', 36, 74, 10, -0.2],
      ['heart', '#ff7aa8', 82, 14, 6, 0.3], ['heart', '#e5386d', 60, 86, 5.5, 0.2], ['heart', '#e5386d', 14, 48, 8, 0.2], ['heart', '#ff7aa8', 130, 54, 7.5, -0.2],
    ],
  },
  bubbles: {
    sky: ['#d3f0fb', '#a6dcf2'],
    spots: [
      ['bubble', BLUE, 58, 54, 24], ['bubble', BLUE, 98, 34, 16.5], ['bubble', BLUE, 104, 72, 11], ['bubble', BLUE, 34, 24, 10], ['bubble', BLUE, 74, 16, 6.5], ['bubble', BLUE, 82, 82, 6], ['bubble', BLUE, 28, 82, 7],
      ['bubble', BLUE, 124, 52, 6], ['bubble', BLUE, 12, 52, 8],
    ],
  },
  snow: {
    sky: ['#24406e', '#5b86b8'],
    spots: [
      ['crystal', '#e8f4ff', 72, 46, 24, 0.12], ['crystal', '#c3defa', 110, 26, 12, 0.4], ['crystal', '#c3defa', 34, 72, 13, 0.2], ['crystal', '#e8f4ff', 36, 22, 8.5, 0.5], ['crystal', '#e8f4ff', 106, 76, 9, 0],
      ['fluff', '#ffffff', 56, 14, 4.5], ['fluff', '#ffffff', 90, 12, 3.4], ['fluff', '#ffffff', 72, 84, 4.6], ['fluff', '#ffffff', 22, 46, 3.6], ['fluff', '#ffffff', 118, 52, 4.4], ['fluff', '#ffffff', 88, 78, 3], ['fluff', '#ffffff', 50, 86, 3],
      ['fluff', '#ffffff', 132, 16, 4], ['fluff', '#ffffff', 8, 84, 4], ['fluff', ICE[2], 134, 78, 5],
    ],
  },
  balloons: {
    sky: ['#a9d3e0', '#d6ecf1'],
    spots: [
      ['balloon', YELLOW, 100, 34, 16, 0.14, { phase: 1.5 }], ['balloon', BLUE, 44, 36, 17, -0.14, { phase: 3 }], ['balloon', PINK, 72, 42, 22, 0.02], ['balloon', GREEN, 126, 62, 11, 0.1, { phase: 2 }], ['balloon', ORANGE, 17, 64, 11, -0.1, { phase: 4 }],
    ],
  },
  dumbbells: {
    sky: ['#d9cec5', '#d9cec5'],
    spots: [
      ['dumbbell', PINK, 52, 28, 19, -0.5], ['kettlebell', BLUE, 98, 34, 17, 0.25], ['plate', YELLOW, 38, 72, 15], ['dumbbell', GREEN, 88, 76, 22, 0.08], ['plate', ORANGE, 72, 50, 9], ['kettlebell', PINK, 126, 74, 11, -0.2], ['dumbbell', BLUE, 14, 40, 12, 0.6],
    ],
  },
};

const samples = new Map<ForSale, string>();
const stamps: Stamps = new Map();

export function sample(style: ForSale): string {
  const known = samples.get(style);
  if (known) return known;
  const canvas = document.createElement('canvas');
  canvas.width = WIDTH * RATIO;
  canvas.height = HEIGHT * RATIO;
  const ctx = canvas.getContext('2d');
  if (!ctx) return '';
  ctx.scale(RATIO, RATIO);
  const { sky: [top, bottom], spots } = STILLS[style];
  const sky = ctx.createLinearGradient(0, 0, 0, HEIGHT);
  sky.addColorStop(0, top);
  sky.addColorStop(1, bottom);
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, WIDTH, HEIGHT);

  const world = createWorld(WIDTH, HEIGHT);
  spots.forEach(([look, color, x, y, size, rot = 0, more]) => world.add({ look, color, x, y, size, rot, fadeOut: 0, ...more }));
  world.step(0);
  world.pieces.forEach((piece) => paintPiece(ctx, piece, stamps, RATIO));
  const url = canvas.toDataURL('image/png');
  samples.set(style, url);
  return url;
}
