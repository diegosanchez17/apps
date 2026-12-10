// Sal del parking: a 6×6 car park of cars (2 cells) and vans (3) that only slide along their own axis. Slide them
// until the red car can leave by the exit on the right of its row. Each board is built here: a random park with
// the red car already out, then a solver walks every position reachable from it and picks one whose shortest way
// out takes PK_MIN–PK_MAX moves (sliding one vehicle any distance is one move). Always ends solved.

import { isIndex, randomInt, type Rng } from './random';

export const PK_SIZE = 6;
export const PK_EXIT_ROW = 2;
export const PK_MIN = 7;
export const PK_MAX = 14;
// Positions walked per random park before it is given up for another: parks that loose are easy anyway.
const STATE_CAP = 6000;

export interface Car { row: number; col: number; len: number; horizontal: boolean }

export interface ParkingGame {
  start: Car[];
  cars: Car[];
  // One per move, for «Deshacer»: which vehicle, and where along its axis it was before.
  history: { car: number; from: number }[];
  // Fewest moves out from the start.
  min: number;
}

const offsetOf = (car: Car): number => (car.horizontal ? car.col : car.row);
const placed = (car: Car, offset: number): Car => (car.horizontal ? { ...car, col: offset } : { ...car, row: offset });
const solvedAt = PK_SIZE - 2;

// Cell → vehicle index + 1 (0 = free).
function grid(cars: readonly Car[]): Int8Array {
  const cells = new Int8Array(PK_SIZE * PK_SIZE);
  cars.forEach((car, i) => {
    for (let k = 0; k < car.len; k++) cells[(car.row + (car.horizontal ? 0 : k)) * PK_SIZE + car.col + (car.horizontal ? k : 0)] = i + 1;
  });
  return cells;
}

function rangeIn(cells: Int8Array, car: Car): [number, number] {
  const at = offsetOf(car);
  const free = (offset: number) => {
    const r = car.horizontal ? car.row : offset;
    const c = car.horizontal ? offset : car.col;
    return cells[r * PK_SIZE + c] === 0;
  };
  let lo = at;
  while (lo > 0 && free(lo - 1)) lo--;
  let hi = at;
  while (hi + car.len < PK_SIZE && free(hi + car.len)) hi++;
  return [lo, hi];
}

// Where vehicle `index` can be slid to (offsets along its axis: column if horizontal, row if vertical).
export const carRange = (game: ParkingGame, index: number): [number, number] => rangeIn(grid(game.cars), game.cars[index]);

export const isParkingDone = (game: ParkingGame): boolean => game.cars[0].col === PK_SIZE - game.cars[0].len;
export const parkingMoves = (game: ParkingGame): number => game.history.length;

export function moveCar(game: ParkingGame, index: number, to: number): ParkingGame {
  const car = game.cars[index];
  if (!car || isParkingDone(game) || !Number.isInteger(to) || to === offsetOf(car)) return game;
  const [lo, hi] = carRange(game, index);
  if (to < lo || to > hi) return game;
  const cars = game.cars.map((c, i) => (i === index ? placed(c, to) : c));
  return { ...game, cars, history: [...game.history, { car: index, from: offsetOf(car) }] };
}

export function undoParking(game: ParkingGame): ParkingGame {
  const last = game.history.at(-1);
  if (!last) return game;
  const cars = game.cars.map((c, i) => (i === last.car ? placed(c, last.from) : c));
  return { ...game, cars, history: game.history.slice(0, -1) };
}

export const resetParking = (game: ParkingGame): ParkingGame =>
  game.history.length ? { ...game, cars: game.start, history: [] } : game;

// ---------- Solver ----------
// A position is a number: each vehicle's offset as one base-6 digit (13 vehicles still fit in a double exactly).

const POW = Array.from({ length: 17 }, (_, i) => PK_SIZE ** i);
const encode = (offsets: readonly number[]): number => offsets.reduce((key, o, i) => key + o * POW[i], 0);
const decode = (key: number, n: number): number[] => Array.from({ length: n }, (_, i) => Math.floor(key / POW[i]) % PK_SIZE);

const redAt = (key: number): number => key % PK_SIZE;

// Calls `visit` with every position one move away from `key`, and which vehicle went where. Runs for every
// position walked, so it reuses two buffers instead of building cars and grids.
const OFFS = new Int8Array(17);
const CELLS = new Int8Array(PK_SIZE * PK_SIZE);
function eachStep(layout: readonly Car[], key: number, visit: (next: number, car: number, to: number) => void): void {
  const n = layout.length;
  CELLS.fill(0);
  for (let i = 0, rest = key; i < n; i++, rest = Math.floor(rest / PK_SIZE)) {
    const o = rest % PK_SIZE;
    OFFS[i] = o;
    const car = layout[i];
    const step = car.horizontal ? 1 : PK_SIZE;
    const base = car.horizontal ? car.row * PK_SIZE + o : o * PK_SIZE + car.col;
    for (let k = 0; k < car.len; k++) CELLS[base + k * step] = 1;
  }
  for (let i = 0; i < n; i++) {
    const car = layout[i];
    const o = OFFS[i];
    const step = car.horizontal ? 1 : PK_SIZE;
    const lane = car.horizontal ? car.row * PK_SIZE : car.col;
    for (let to = o - 1; to >= 0 && CELLS[lane + to * step] === 0; to--) visit(key + (to - o) * POW[i], i, to);
    for (let to = o + 1; to + car.len - 1 < PK_SIZE && CELLS[lane + (to + car.len - 1) * step] === 0; to++) visit(key + (to - o) * POW[i], i, to);
  }
}

// Shortest way out from where the cars are now (empty when already out, or if there is none).
export function parkingSolution(game: ParkingGame): { car: number; to: number }[] {
  const layout = game.cars;
  const first = encode(layout.map(offsetOf));
  const parent = new Map<number, { prev: number; car: number; to: number } | null>([[first, null]]);
  const queue = [first];
  for (let head = 0; head < queue.length && parent.size < STATE_CAP * 5; head++) {
    const key = queue[head];
    if (redAt(key) === solvedAt) {
      const path: { car: number; to: number }[] = [];
      for (let at = parent.get(key); at; at = parent.get(at.prev)) path.unshift({ car: at.car, to: at.to });
      return path;
    }
    eachStep(layout, key, (next, car, to) => {
      if (parent.has(next)) return;
      parent.set(next, { prev: key, car, to });
      queue.push(next);
    });
  }
  return [];
}

// ---------- Building a board ----------

function randomPark(rng: Rng): Car[] | undefined {
  const cars: Car[] = [{ row: PK_EXIT_ROW, col: solvedAt, len: 2, horizontal: true }];
  const want = 9 + randomInt(rng, 4);
  let cells = grid(cars);
  for (let tries = 0; tries < 300 && cars.length <= want; tries++) {
    const horizontal = rng() < 0.5;
    const len = rng() < 0.3 ? 3 : 2;
    // Nothing else lies across the exit row: it would only ever block the red car for good.
    const row = horizontal ? [0, 1, 3, 4, 5][randomInt(rng, 5)] : randomInt(rng, PK_SIZE - len + 1);
    const col = horizontal ? randomInt(rng, PK_SIZE - len + 1) : randomInt(rng, PK_SIZE);
    const car = { row, col, len, horizontal };
    let free = true;
    for (let k = 0; k < len && free; k++) free = cells[(row + (horizontal ? 0 : k)) * PK_SIZE + col + (horizontal ? k : 0)] === 0;
    if (!free) continue;
    cars.push(car);
    cells = grid(cars);
  }
  return cars.length >= 9 ? cars : undefined;
}

// Every position reachable from the park, how far each is from the way out, and one in range picked at random.
function hardPosition(rng: Rng, layout: Car[]): { cars: Car[]; min: number } | undefined {
  const seen = new Set<number>([encode(layout.map(offsetOf))]);
  const all = [...seen];
  for (let head = 0; head < all.length; head++) {
    eachStep(layout, all[head], (next) => {
      if (seen.has(next) || seen.size > STATE_CAP) return;
      seen.add(next);
      all.push(next);
    });
    if (seen.size > STATE_CAP) return undefined;
  }
  // Moves undo each other, so the distance out is a walk back from every position with the red car out.
  const dist = new Map<number, number>();
  const back = all.filter((key) => redAt(key) === solvedAt);
  for (const key of back) dist.set(key, 0);
  let hardest = 0;
  for (let head = 0; head < back.length; head++) {
    const d = dist.get(back[head])! + 1;
    if (d > PK_MAX) break;
    eachStep(layout, back[head], (next) => {
      if (dist.has(next)) return;
      dist.set(next, d);
      back.push(next);
      hardest = Math.max(hardest, d);
    });
  }
  if (hardest < PK_MIN) return undefined;
  const target = Math.min(hardest, PK_MIN + randomInt(rng, PK_MAX - PK_MIN + 1));
  const pool = back.filter((key) => dist.get(key) === target);
  const offsets = decode(pool[randomInt(rng, pool.length)], layout.length);
  return { cars: layout.map((car, i) => placed(car, offsets[i])), min: target };
}

export function newParking(rng: Rng): ParkingGame {
  for (let attempt = 0; attempt < 500; attempt++) {
    const park = randomPark(rng);
    const picked = park && hardPosition(rng, park);
    if (picked) return { start: picked.cars, cars: picked.cars, history: [], min: picked.min };
  }
  // Practically never reached: a fixed board drawn for this game.
  const cars: Car[] = [
    { row: 2, col: 1, len: 2, horizontal: true }, { row: 0, col: 0, len: 3, horizontal: false }, { row: 0, col: 3, len: 2, horizontal: false },
    { row: 1, col: 4, len: 3, horizontal: false }, { row: 3, col: 0, len: 3, horizontal: true }, { row: 4, col: 3, len: 2, horizontal: false },
    { row: 5, col: 0, len: 2, horizontal: true }, { row: 0, col: 4, len: 2, horizontal: true }, { row: 3, col: 5, len: 3, horizontal: false },
  ];
  const game: ParkingGame = { start: cars, cars, history: [], min: 0 };
  return { ...game, min: parkingSolution(game).length };
}

// ---------- Saved games ----------

function isCar(value: unknown): value is Car {
  const car = value as Car;
  return !!car && typeof car.horizontal === 'boolean' && (car.len === 2 || car.len === 3)
    && isIndex(car.row, 0, PK_SIZE - (car.horizontal ? 0 : car.len - 1))
    && isIndex(car.col, 0, PK_SIZE - (car.horizontal ? car.len - 1 : 0));
}

function isPark(cars: unknown): cars is Car[] {
  if (!Array.isArray(cars) || cars.length < 2 || cars.length > 16 || !cars.every(isCar)) return false;
  const red = cars[0];
  if (!red.horizontal || red.len !== 2 || red.row !== PK_EXIT_ROW) return false;
  const cells = new Set<number>();
  for (const car of cars) {
    for (let k = 0; k < car.len; k++) {
      const cell = (car.row + (car.horizontal ? 0 : k)) * PK_SIZE + car.col + (car.horizontal ? k : 0);
      if (cells.has(cell)) return false;
      cells.add(cell);
    }
  }
  return true;
}

export function isParkingGame(value: unknown): value is ParkingGame {
  const game = value as ParkingGame;
  if (!game || !isPark(game.start) || !isPark(game.cars) || game.start.length !== game.cars.length) return false;
  const same = game.cars.every((car, i) => {
    const s = game.start[i];
    return car.len === s.len && car.horizontal === s.horizontal && (car.horizontal ? car.row === s.row : car.col === s.col);
  });
  return same && isIndex(game.min, 1, 60) && Array.isArray(game.history) && game.history.length <= 2000
    && game.history.every((h) => h && isIndex(h.car, 0, game.cars.length) && isIndex(h.from, 0, PK_SIZE - game.cars[h.car].len + 1));
}
