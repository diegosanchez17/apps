// What each celebration of «Tienda» throws, wave after wave. Each one moves as what it is: rockets climb and burst, paper
// flutters, coins and weights bounce, bubbles and balloons pop.

import { mix } from '../shared/color';
import type { Piece, World } from './celebrate-world';

export type CelebrationStyle = 'fireworks' | 'confetti' | 'stars' | 'gold' | 'hearts' | 'bubbles' | 'snow' | 'balloons' | 'dumbbells';

// When each wave starts, in seconds, and around which part of the screen.
const WAVES = [
  { at: 0, x: 0.3, y: 0.3 }, { at: 0.26, x: 0.72, y: 0.22 }, { at: 0.56, x: 0.5, y: 0.42 },
  { at: 0.9, x: 0.2, y: 0.18 }, { at: 1.2, x: 0.8, y: 0.36 }, { at: 1.55, x: 0.42, y: 0.2 },
  { at: 1.9, x: 0.65, y: 0.45 }, { at: 2.25, x: 0.28, y: 0.4 }, { at: 2.6, x: 0.55, y: 0.26 },
];

export const GOLD = '#ffe08a';
export const GEMS = ['#e0344f', '#2f7de1', '#1fa971', '#8b4fd9'];
// Icy blues: plain white would vanish on a light background.
export const ICE = ['#7fb8f5', '#5fa3ee', '#a5d5f7', '#4fb3e8', '#9db9dd'];
const DROP = '#8cc6ff';
const DUST = '#9aa3af';

interface Shot { x: number; y: number; index: number; color: string; other: string; colors: readonly string[] }
type Show = (world: World, shot: Shot) => void;

const TURN = Math.PI * 2;
const between = (world: World, from: number, to: number): number => from + (to - from) * world.random();
const oneOf = <T>(world: World, list: readonly T[]): T => list[Math.floor(world.random() * list.length)];
// Around x, over that much of the width.
const around = (world: World, x: number, spread: number): number => x + (world.random() - 0.5) * spread * world.width;
// More of them on a wider screen, so a tablet does not look empty.
const crowd = (world: World, count: number): number => Math.round(count * Math.min(2, Math.max(0.8, world.width / 390)));
const times = (count: number, run: (i: number) => void): void => { for (let i = 0; i < count; i++) run(i); };

// ---------- Fireworks ----------

const AIR = 2.7;

function explode(world: World, x: number, y: number, reach: number, color: string, other: string, kind: number): void {
  world.add({ look: 'glow', color, x, y, z: -1, size: reach * 0.75, life: 0.5, fadeOut: 0.45, grow: 0.14 });
  const shell = (count: number, from: number, to: number, tint: string, extra: (i: number) => Partial<Piece> = () => ({})): void => times(count, (i) => {
    const angle = ((i + world.random() * 0.5) / count) * TURN;
    const speed = reach * AIR * between(world, from, to);
    world.add({
      look: 'spark', color: tint, x, y, vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed, size: between(world, 2, 3), tail: 0.1,
      drag: AIR, gravity: 62, life: between(world, 1.1, 1.6), fadeOut: 0.6, phase: world.random() * TURN, twinkles: i % 3 === 0, ...extra(i),
    });
  });
  if (kind === 0) {
    // A full ball, some of it crackling at the end.
    const crackle = (piece: Piece): void => world.add({ look: 'twinkle', color: other, x: piece.x, y: piece.y, size: 6, life: 0.34, fadeOut: 0.2, grow: 0.12 });
    shell(44, 0.62, 1, color, (i) => (i % 4 ? {} : { onEnd: crackle }));
    shell(16, 0.15, 0.5, other);
  } else if (kind === 1) {
    shell(34, 0.96, 1, color);
    shell(20, 0.52, 0.56, other);
  } else {
    // A willow: it hangs down in long threads.
    shell(38, 0.5, 0.92, mix(color, '#ffffff', 0.8), () => ({ size: 1.7, tail: 0.24, gravity: 120, life: between(world, 1.7, 2.3), twinkles: true }));
  }
}

const fireworks: Show = (world, { x, y, index, color, other }) => {
  const from = world.height + 10;
  const climb = 0.5;
  const reach = Math.min(world.width, world.height) * [0.33, 0.3, 0.36][index % 3];
  // It gets there with its last push.
  world.add({
    look: 'spark', color: mix(color, '#ffffff', 0.7), x, y: from, vy: (-2 * (from - y)) / climb, gravity: (2 * (from - y)) / climb ** 2,
    size: 2.6, tail: 0.09, life: climb, fadeOut: 0, onEnd: (piece) => explode(world, piece.x, piece.y, reach, color, other, index % 3),
  });
};

// ---------- Confetti ----------

const scrap = (world: World, color: string): Partial<Piece> & Pick<Piece, 'look' | 'color' | 'size'> => {
  const curls = world.random() < 0.08;
  return {
    look: curls ? 'ribbon' : 'paper', color, size: curls ? between(world, 6.5, 8.5) : between(world, 4.2, 6.6), rot: world.random() * TURN,
    spin: between(world, -2.4, 2.4) * (curls ? 0.4 : 1), turn: world.random() * TURN, turning: between(world, 6, 13),
    sway: between(world, 5, 13), swing: between(world, 0.6, 1.2), phase: world.random() * TURN,
  };
};

const confetti: Show = (world, { x, index, colors }) => {
  const side = index % 3;
  times(crowd(world, side === 2 ? 26 : 38), () => {
    const paper = scrap(world, oneOf(world, colors));
    const flight = { gravity: 330, drag: 1.9, life: between(world, 3, 4.2), fadeOut: 0.7, age: -world.random() * 0.1 };
    if (side === 2) {
      world.add({ ...paper, ...flight, x: around(world, x, 1), y: -14 - world.random() * 60, vx: between(world, -40, 40), vy: between(world, 60, 200) });
      return;
    }
    // Out of a popper in each bottom corner, up and inwards.
    const angle = between(world, 0.3, 0.47) * Math.PI;
    const speed = world.height * between(world, 1.45, 2.8);
    const inwards = side ? -1 : 1;
    world.add({ ...paper, ...flight, x: side ? world.width + 6 : -6, y: world.height * 0.96, vx: Math.cos(angle) * speed * 0.8 * inwards, vy: -Math.sin(angle) * speed });
  });
};

// ---------- Hearts ----------

const hearts: Show = (world, { x, color, other }) => times(crowd(world, 7), () => {
  const size = between(world, 8, 21);
  const tint = world.random() < 0.7 ? color : other;
  const isBig = size > 15;
  world.add({
    look: 'heart', color: tint, x: around(world, x, 0.7), y: world.height + size + world.random() * 30, z: size, size, vy: -world.height * between(world, 0.26, 0.46),
    age: -world.random() * 0.3, life: between(world, 1.6, 2.6), fadeOut: isBig ? 0 : 0.6, sway: between(world, 8, 20), swing: between(world, 0.35, 0.6),
    lean: 0.2, phase: world.random() * TURN, beats: true,
    // The big ones burst into little ones.
    ...(isBig && { onEnd: (piece: Piece) => times(7, (i) => {
      const angle = (i / 7) * TURN;
      world.add({
        look: 'heart', color: tint, x: piece.x, y: piece.y, z: piece.z, size: size * 0.32, vx: Math.cos(angle) * 130, vy: Math.sin(angle) * 130 - 30,
        drag: 2.6, gravity: 90, rot: between(world, -0.5, 0.5), life: 0.9, fadeOut: 0.45,
      });
    }) }),
  });
});

// ---------- Stars ----------

const stars: Show = (world, { x, y, index, color, other, colors }) => {
  // One shoots across, shedding glints, and bursts where it ends.
  const way = index % 2 ? -1 : 1;
  const flight = 0.46;
  const [dx, dy] = [world.width * 0.62 * way, -world.height * 0.2];
  const at = (t: number): { x: number; y: number } => ({ x: x - dx * (1 - t), y: y - dy * (1 - t) });
  times(9, (i) => {
    const t = (i + 1) / 10;
    const spot = at(t);
    world.add({
      look: 'twinkle', color: other, x: spot.x + between(world, -7, 7), y: spot.y + between(world, -7, 7), size: between(world, 4, 8), age: -t * flight,
      life: between(world, 0.5, 0.9), fadeOut: 0.4, grow: 0.14, gravity: 40,
    });
  });
  world.add({
    look: 'star', color, ...at(0), z: 2, vx: dx / flight, vy: dy / flight, size: 13, tail: 0.17, spin: 9 * way, life: flight, fadeOut: 0,
    onEnd: (piece) => {
      world.add({ look: 'glow', color, x: piece.x, y: piece.y, z: -1, size: 60, life: 0.4, fadeOut: 0.35, grow: 0.12 });
      times(crowd(world, 13), (i) => {
        const angle = ((i + world.random() * 0.6) / 13) * TURN;
        const speed = between(world, 150, 430);
        world.add({
          look: 'star', color: i % 3 ? color : oneOf(world, colors), x: piece.x, y: piece.y, size: between(world, 5, 12), vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed - 40, drag: 2.3, gravity: 130, rot: world.random() * TURN, spin: between(world, -5, 5), life: between(world, 1.3, 2), fadeOut: 0.5, grow: 0.16,
        });
      });
      times(6, () => world.add({
        look: 'twinkle', color: other, x: piece.x + between(world, -90, 90), y: piece.y + between(world, -80, 80), size: between(world, 5, 11),
        age: -between(world, 0.15, 0.8), life: 0.6, fadeOut: 0.35, grow: 0.18,
      }));
    },
  });
};

// ---------- Treasure and weights: they fall, bounce and stay on the floor for a moment ----------

// The nearer ones land lower and go over the rest.
const landing = (world: World, half: number): Pick<Piece, 'floor' | 'z'> => {
  const back = world.random() * 16;
  return { floor: world.height - half - back, z: -back };
};

const gold: Show = (world, { x }) => times(crowd(world, 15), (i) => {
  const isGem = i % 6 === 5;
  const size = isGem ? between(world, 9, 12) : between(world, 8.5, 13);
  world.add({
    look: isGem ? 'gem' : 'coin', color: isGem ? oneOf(world, GEMS) : GOLD, x: around(world, x, 0.8), y: -size - 6, size, age: -world.random() * 0.45,
    vx: between(world, -45, 45), vy: between(world, 40, 260), gravity: 980, bounce: between(world, 0.36, 0.52), life: 5, fadeOut: 0.45,
    rot: world.random() * TURN, spin: between(world, -5, 5), turn: world.random() * TURN, turning: isGem ? 0 : between(world, 7, 15), ...landing(world, size * 0.6),
    onLand: (piece) => {
      if (world.random() < 0.4) world.add({ look: 'twinkle', color: GOLD, x: piece.x + size * 0.4, y: piece.y - size, z: 1, size: between(world, 6, 10), life: 0.45, fadeOut: 0.25, grow: 0.12 });
    },
  });
});

const WEIGHTS = [
  { look: 'dumbbell', from: 23, to: 31, half: 0.68, rests: Math.PI },
  { look: 'plate', from: 16, to: 23, half: 0.98, rests: TURN },
  { look: 'dumbbell', from: 20, to: 26, half: 0.68, rests: Math.PI },
  { look: 'kettlebell', from: 19, to: 26, half: 0.98, rests: TURN },
] as const;

const dumbbells: Show = (world, { x, color, colors }) => times(crowd(world, 4), (i) => {
  const { look, from, to, half, rests } = WEIGHTS[i % WEIGHTS.length];
  const size = between(world, from, to);
  world.add({
    look, rests, color: i % 2 ? oneOf(world, colors) : color, x: around(world, x, 0.8), y: -size * 1.3, size, age: -world.random() * 0.3, vx: between(world, -50, 50),
    vy: between(world, 0, 160), gravity: 1500, bounce: between(world, 0.28, 0.4), life: 5, fadeOut: 0.45, rot: world.random() * TURN, spin: between(world, -6, 6),
    ...landing(world, size * half),
    // Heavy: they raise dust.
    onLand: (piece) => times(4, (n) => {
      const side = n % 2 ? 1 : -1;
      world.add({
        look: 'puff', color: DUST, x: piece.x + side * size * 0.6, y: piece.y + size * half, z: piece.z - 0.1, size: between(world, 8, 15), vx: side * between(world, 40, 120), vy: -between(world, 5, 35),
        drag: 3, life: between(world, 0.4, 0.6),
      });
    }),
  });
});

// ---------- What rises ----------

function popBubble(world: World, { x, y, size, z }: Piece): void {
  world.add({ look: 'ring', color: DROP, x, y, z, size: size * 1.35, life: 0.24 });
  const drops = size > 13 ? 8 : 5;
  times(drops, (i) => {
    const angle = (i / drops) * TURN + 0.3;
    world.add({ look: 'spark', color: DROP, x: x + Math.cos(angle) * size, y: y + Math.sin(angle) * size, z, size: 1.8, vx: Math.cos(angle) * 95, vy: Math.sin(angle) * 95 - 20, drag: 3, gravity: 320, life: 0.5, fadeOut: 0.25 });
  });
}

const bubbles: Show = (world, { x }) => times(crowd(world, 9), () => {
  const size = world.random() < 0.25 ? between(world, 17, 27) : between(world, 6, 14);
  world.add({
    look: 'bubble', color: DROP, x: around(world, x, 0.7), y: world.height + size + world.random() * 20, z: size, size, vy: -world.height * between(world, 0.2, 0.42),
    age: -world.random() * 0.35, life: between(world, 1.2, 3), fadeOut: 0, sway: between(world, 6, 16), swing: between(world, 0.4, 0.75), phase: world.random() * TURN,
    ceiling: size, onEnd: (piece) => popBubble(world, piece),
  });
});

const balloons: Show = (world, { x, color, colors }) => times(crowd(world, 4), (i) => {
  const size = between(world, 19, 31);
  const tint = i % 2 ? oneOf(world, colors) : color;
  const pops = i % 4 === 3;
  world.add({
    look: 'balloon', color: tint, x: around(world, x, 0.7), y: world.height + size * 1.3, z: size, size, vy: -world.height * between(world, 0.27, 0.4) * (0.7 + size / 80),
    age: -world.random() * 0.4, life: pops ? between(world, 1.1, 1.9) : 7, fadeOut: 0, sway: between(world, 8, 16), swing: between(world, 0.28, 0.45), lean: 0.13,
    phase: world.random() * TURN, ceiling: -size * 3.2,
    ...(pops && { onEnd: (piece: Piece) => {
      world.add({ look: 'ring', color: tint, x: piece.x, y: piece.y, size: size * 1.7, life: 0.28 });
      times(16, (n) => {
        const angle = (n / 16) * TURN;
        world.add({ ...scrap(world, oneOf(world, colors)), x: piece.x, y: piece.y, z: 40, vx: Math.cos(angle) * 210, vy: Math.sin(angle) * 210 - 60, drag: 2.3, gravity: 300, life: between(world, 1.2, 1.8), fadeOut: 0.5 });
      });
    } }),
  });
});

// ---------- Snow ----------

// It is already falling when it appears; what is further is smaller, softer and slower.
const snow: Show = (world, { x }) => times(crowd(world, 17), () => {
  const near = world.random();
  world.add({
    look: near > 0.45 ? 'crystal' : 'fluff', color: oneOf(world, ICE), x: around(world, x, 1.1), y: world.height * between(world, -0.08, 0.5), z: near, size: 3 + near ** 1.6 * 11,
    vy: world.height * (0.07 + near * 0.13), life: between(world, 2.4, 3.6), fadeIn: 0.5, fadeOut: 0.9, rot: world.random() * TURN, spin: between(world, -0.9, 0.9),
    sway: between(world, 8, 24), swing: between(world, 0.15, 0.32), phase: world.random() * TURN,
  });
});

const SHOWS: Record<CelebrationStyle, Show> = { fireworks, confetti, stars, gold, hearts, bubbles, snow, balloons, dumbbells };

// Gets everything ready; from then on it only takes stepping the world.
export function stage(world: World, style: CelebrationStyle, colors: readonly string[], waves = WAVES.length): void {
  WAVES.slice(0, waves).forEach((wave, index) => world.at(wave.at, () => {
    const color = oneOf(world, colors);
    const others = colors.filter((other) => other !== color);
    SHOWS[style](world, {
      x: wave.x * world.width + between(world, -15, 15), y: wave.y * world.height + between(world, -15, 15), index, color,
      other: others.length ? oneOf(world, others) : mix(color, '#ffffff', 0.55), colors,
    });
  }));
}
