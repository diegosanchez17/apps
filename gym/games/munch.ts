// Comecocos: a hungry kettlebell eats every dot of a maze while the sleepy pillows of its laziness hunt it down. A shake
// turns the chase round for a few seconds: caught, a pillow bursts into feathers and goes back to bed. Three lives; each
// maze cleared brings another one, faster. Everything moves from cell to cell of a 13 × 18 board.

import type { Dir } from './arcade-run';
import { randomInt, type Rng } from './random';

export const MU_COLS = 13;
export const MU_ROWS = 18;
export const MU_LIVES = 3;
export const MU_POINTS = { dot: 1, shake: 5, banana: 15, pillow: 10 } as const;

// The left half of each maze and its middle column; the right half mirrors it. «o» is a shake, «-» the bedroom's door,
// «h» the bedroom, a space a corridor with nothing to eat. Open sides lead to the other side.
const HALVES = [
  ['#######', '#.....#', '#o###.#', '#......', '#.#.###', '#.#...#', '#.###.#', '#.#....', '#.#.##-', ' ...#hh', '#.#.###', '#.#....', '#...###', '###.#..', '#.....#', '#o###.#', '#..... ', '#######'],
  ['#######', '#......', '#.#.###', '#o#....', '#.#.#.#', '#...#..', '###.###', '#......', '#.#.##-', '#.#.#hh', '#.#.###', '#.#....', ' ...###', '#.###..', '#.....#', '#o#.###', '#..... ', '#######'],
  ['#######', '#...#..', '#.#.#.#', '#o#....', '#.###.#', '#......', '#.#.###', '#.#....', '#...##-', '###.#hh', ' ...###', '#.#....', '#.#.###', '#......', '#.###.#', '#o#...#', '#...#. ', '#######'],
] as const;

export const MAZES: readonly (readonly string[])[] = HALVES.map((half) => half.map((row) => row + [...row.slice(0, -1)].reverse().join('')));

const START = { r: 16, c: 6 };
export const DOOR = { r: 8, c: 6 };
const HOME = { r: 9, c: 6 };
export const EXIT = { r: 7, c: 6 };
export const BANANA = { r: 11, c: 6 };

export const STEP: Record<Dir, readonly [number, number]> = { up: [-1, 0], left: [0, -1], down: [1, 0], right: [0, 1] };
const DIRS: readonly Dir[] = ['up', 'left', 'down', 'right'];
const BACK: Record<Dir, Dir> = { up: 'down', down: 'up', left: 'right', right: 'left' };

const at = (maze: readonly string[], r: number, c: number): string => maze[r]?.[(c + MU_COLS) % MU_COLS] ?? '#';
// The bedroom is only for the pillows, and only on their way in or out of it.
export const isOpen = (maze: readonly string[], r: number, c: number, indoors = false): boolean => {
  const cell = at(maze, r, c);
  return cell !== '#' && (indoors || (cell !== '-' && cell !== 'h'));
};

// How many steps from every cell to `to`, through the bedroom's door too.
function stepsTo(maze: readonly string[], to: { r: number; c: number }): number[] {
  const steps = new Array<number>(MU_COLS * MU_ROWS).fill(Infinity);
  steps[to.r * MU_COLS + to.c] = 0;
  const queue = [to];
  for (const { r, c } of queue) {
    for (const dir of DIRS) {
      const [nr, nc] = [r + STEP[dir][0], (c + STEP[dir][1] + MU_COLS) % MU_COLS];
      if (!isOpen(maze, nr, nc, true) || steps[nr * MU_COLS + nc] < Infinity) continue;
      steps[nr * MU_COLS + nc] = steps[r * MU_COLS + c] + 1;
      queue.push({ r: nr, c: nc });
    }
  }
  return steps;
}
const WAYS = MAZES.map((maze) => ({ home: stepsTo(maze, HOME), exit: stepsTo(maze, EXIT) }));

// Something that walks: the cell it left, where it heads and how far it has got (0–1).
export interface Walker { r: number; c: number; dir: Dir; t: number; moving: boolean }

export type PillowMode = 'bed' | 'leaving' | 'roam' | 'home';
export interface Pillow extends Walker {
  // Its way of hunting: after the kettlebell, ahead of it, keeping its distance, or wherever.
  kind: number;
  mode: PillowMode;
  wait: number;
  scared: boolean;
}

export interface MunchWorld {
  level: number;
  maze: number;
  // What is left to eat in each cell: 0 nothing, 1 a dot, 2 a shake.
  food: number[];
  left: number;
  total: number;
  player: Walker & { want: Dir };
  pillows: Pillow[];
  fright: number;
  // Pillows caught with the same shake.
  chain: number;
  banana: number;
  bananas: number;
  clock: number;
  // Seconds everything stands still: at the start, after a hit and with the maze cleared.
  pause: { left: number; why: 'ready' | 'hit' | 'clear' } | undefined;
  lives: number;
  score: number;
  over: boolean;
}

export type MunchEvent =
  | { kind: 'dot' | 'shake' | 'banana' | 'hit' | 'clear' | 'ready'; r: number; c: number }
  | { kind: 'pillow'; r: number; c: number; points: number; pillow: number };

const READY = 0.9;
export const HIT = 1.25;
const CLEAR = 1.3;
const BANANA_FOR = 9;
// Pillows give up the hunt now and then and go to their corner.
const REST = 5;
const HUNT = 15;
const CORNERS = [[1, 11], [1, 1], [16, 11], [16, 1]] as const;

export const playerSpeed = (level: number): number => Math.min(7.6, 6.1 + (level - 1) * 0.3);
export const pillowSpeed = (level: number): number => Math.min(7.4, 4.4 + (level - 1) * 0.45);
export const frightTime = (level: number): number => Math.max(2.5, 6.5 - (level - 1) * 0.7);

function toStart(world: MunchWorld): void {
  world.player = { ...START, dir: 'left', want: 'left', t: 0, moving: false };
  world.pillows = Array.from({ length: world.level === 1 ? 3 : 4 }, (_, kind): Pillow => ({
    ...(kind ? { r: HOME.r, c: HOME.c + [0, 0, -1, 1][kind] } : EXIT), dir: 'left', t: 0, moving: false,
    kind, mode: kind ? 'bed' : 'roam', wait: [0, 1.5, 5, 9][kind], scared: false,
  }));
  world.fright = 0;
  world.chain = 0;
  world.clock = 0;
  world.banana = 0;
  world.pause = { left: READY, why: 'ready' };
}

function openMaze(world: MunchWorld): void {
  world.food = MAZES[world.maze].flatMap((row) => [...row].map((cell) => (cell === '.' ? 1 : cell === 'o' ? 2 : 0)));
  world.total = world.left = world.food.filter(Boolean).length;
  world.bananas = 0;
  toStart(world);
}

export function newMunch(rng: Rng): MunchWorld {
  const world = { level: 1, maze: randomInt(rng, MAZES.length), lives: MU_LIVES, score: 0, over: false } as MunchWorld;
  openMaze(world);
  return world;
}

// Where a walker is, between the cell it left and the next one.
export const whereIs = (w: Walker): { r: number; c: number } => ({ r: w.r + STEP[w.dir][0] * w.t, c: w.c + STEP[w.dir][1] * w.t });

function enter(w: Walker): void {
  w.r += STEP[w.dir][0];
  w.c = (w.c + STEP[w.dir][1] + MU_COLS) % MU_COLS;
  w.t = 0;
}

// The turn is kept until there is a gap for it; straight back is at once.
export function steerMunch(world: MunchWorld, dir: Dir): void {
  const player = world.player;
  player.want = dir;
  if (player.t > 0 && dir === BACK[player.dir]) {
    const t = 1 - player.t;
    enter(player);
    player.dir = dir;
    player.t = t;
  }
}

// Moves a walker `far` cells; `choose` says where to at each cell, and `arrive` what happens there.
function walk(w: Walker, far: number, choose: () => Dir | undefined, arrive: () => boolean): void {
  while (far > 0) {
    if (w.t === 0) {
      const dir = choose();
      w.moving = !!dir;
      if (!dir) return;
      w.dir = dir;
    }
    const rest = 1 - w.t;
    if (far < rest) { w.t += far; return; }
    far -= rest;
    enter(w);
    if (!arrive()) return;
  }
}

function pillowTurn(world: MunchWorld, pillow: Pillow, rng: Rng): Dir | undefined {
  const maze = MAZES[world.maze];
  const ways = WAYS[world.maze];
  if (pillow.mode === 'leaving' || pillow.mode === 'home') {
    const steps = pillow.mode === 'home' ? ways.home : ways.exit;
    return DIRS.filter((dir) => isOpen(maze, pillow.r + STEP[dir][0], pillow.c + STEP[dir][1], true))
      .sort((a, b) => cost(steps, pillow, a) - cost(steps, pillow, b))[0];
  }
  const open = DIRS.filter((dir) => dir !== BACK[pillow.dir] && isOpen(maze, pillow.r + STEP[dir][0], pillow.c + STEP[dir][1]));
  if (!open.length) return BACK[pillow.dir];
  if (pillow.scared || (pillow.kind === 3 && rng() < 0.5)) return open[randomInt(rng, open.length)];
  const [tr, tc] = targetOf(world, pillow);
  const far = (dir: Dir): number => (pillow.r + STEP[dir][0] - tr) ** 2 + (pillow.c + STEP[dir][1] - tc) ** 2;
  return open.reduce((best, dir) => (far(dir) < far(best) ? dir : best));
}
const cost = (steps: number[], from: Walker, dir: Dir): number => steps[(from.r + STEP[dir][0]) * MU_COLS + ((from.c + STEP[dir][1] + MU_COLS) % MU_COLS)];

function targetOf(world: MunchWorld, pillow: Pillow): readonly [number, number] {
  const { player } = world;
  const corner = CORNERS[pillow.kind];
  if (world.clock % (REST + HUNT) < REST) return corner;
  if (pillow.kind === 1) return [player.r + STEP[player.dir][0] * 3, player.c + STEP[player.dir][1] * 3];
  // The shy one hunts from afar and goes off when it gets close.
  if (pillow.kind === 2 && Math.hypot(player.r - pillow.r, player.c - pillow.c) < 5) return corner;
  return [player.r, player.c];
}

export function stepMunch(world: MunchWorld, dt: number, rng: Rng): MunchEvent[] {
  const events: MunchEvent[] = [];
  if (world.over) return events;
  if (world.pause) {
    world.pause.left -= dt;
    if (world.pause.left > 0) return events;
    const { why } = world.pause;
    world.pause = undefined;
    if (why === 'hit') {
      if (!world.lives) { world.over = true; return events; }
      toStart(world);
    } else if (why === 'clear') {
      world.level++;
      world.maze = (world.maze + 1) % MAZES.length;
      openMaze(world);
    }
    if (why !== 'ready') events.push({ kind: 'ready', ...START });
    return events;
  }
  world.clock += dt;
  const maze = MAZES[world.maze];
  const { player } = world;

  if (world.fright > 0) {
    world.fright = Math.max(0, world.fright - dt);
    if (!world.fright) for (const pillow of world.pillows) pillow.scared = false;
  }
  if (world.banana > 0) world.banana = Math.max(0, world.banana - dt);

  const free = (dir: Dir): boolean => isOpen(maze, player.r + STEP[dir][0], player.c + STEP[dir][1]);
  walk(player, playerSpeed(world.level) * dt, () => (free(player.want) ? player.want : free(player.dir) ? player.dir : undefined), () => {
    const i = player.r * MU_COLS + player.c;
    const here = { r: player.r, c: player.c };
    if (world.banana && here.r === BANANA.r && here.c === BANANA.c) {
      world.banana = 0;
      world.score += MU_POINTS.banana;
      events.push({ kind: 'banana', ...here });
    }
    const food = world.food[i];
    if (!food) return true;
    world.food[i] = 0;
    world.left--;
    world.score += food === 2 ? MU_POINTS.shake : MU_POINTS.dot;
    events.push({ kind: food === 2 ? 'shake' : 'dot', ...here });
    if (food === 2) {
      world.fright = frightTime(world.level);
      world.chain = 0;
      for (const pillow of world.pillows) {
        if (pillow.mode === 'home') continue;
        pillow.scared = true;
        // They turn on their heels.
        if (pillow.mode === 'roam' && pillow.t > 0) { const t = 1 - pillow.t; enter(pillow); pillow.dir = BACK[pillow.dir]; pillow.t = t; }
      }
    }
    // A banana by the bedroom twice a maze.
    const eaten = (world.total - world.left) / world.total;
    if (world.bananas < 2 && eaten > [0.35, 0.7][world.bananas]) { world.bananas++; world.banana = BANANA_FOR; }
    if (!world.left) {
      world.pause = { left: CLEAR, why: 'clear' };
      events.push({ kind: 'clear', ...here });
      return false;
    }
    return true;
  });
  if (world.pause) return events;

  for (const pillow of world.pillows) {
    if (pillow.mode === 'bed') {
      pillow.wait -= dt;
      if (pillow.wait <= 0) pillow.mode = 'leaving';
      continue;
    }
    const speed = pillow.mode === 'home' ? 13 : pillow.mode === 'leaving' ? 3.5 : pillow.scared ? 3.1 : pillowSpeed(world.level) * (1 - pillow.kind * 0.03);
    walk(pillow, speed * dt, () => pillowTurn(world, pillow, rng), () => {
      if (pillow.mode === 'leaving' && pillow.r === EXIT.r && pillow.c === EXIT.c) pillow.mode = 'roam';
      if (pillow.mode === 'home' && pillow.r === HOME.r && pillow.c === HOME.c) { pillow.mode = 'bed'; pillow.wait = 1.2; return false; }
      return true;
    });
  }

  const me = whereIs(player);
  for (const pillow of world.pillows) {
    if (pillow.mode !== 'roam' && pillow.mode !== 'leaving') continue;
    const it = whereIs(pillow);
    if (Math.hypot(me.r - it.r, me.c - it.c) > 0.62) continue;
    if (pillow.scared) {
      world.chain++;
      const points = MU_POINTS.pillow * world.chain;
      world.score += points;
      pillow.scared = false;
      pillow.mode = 'home';
      events.push({ kind: 'pillow', ...it, points, pillow: pillow.kind });
    } else {
      world.lives--;
      world.pause = { left: HIT, why: 'hit' };
      events.push({ kind: 'hit', ...me });
      break;
    }
  }
  return events;
}
