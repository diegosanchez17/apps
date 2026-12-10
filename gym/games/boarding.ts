// Todos a bordo: people of five colours come out one by one; send each to a vehicle of their colour. Vehicles
// have 4 seats and leave when full; the empty bay is then filled with the vehicle you pick from the garage. With
// no vehicle of their colour, a person waits on the bench (3 seats) and boards on their own once one arrives.
// A full bench with nowhere to go loses. Boards are built here and checked with a solver, so there is always a
// way; picking which vehicle comes in next is where it is won or lost.

import { isIndex, randomInt, shuffle, type Rng } from './random';

export const BD_SEATS = 4;
export const BD_BAYS = 3;
export const BD_BENCH = 3;
export const BD_VEHICLES = 6;
export const BD_COLORS = ['#e5484d', '#3b82f6', '#22c55e', '#eab308', '#a855f7'] as const;
export const BD_NAMES = ['rojo', 'azul', 'verde', 'amarillo', 'morado'] as const;

export interface Bay { color: number; seated: number }

export interface BoardingGame {
  // Everyone's colour, in the order they come out.
  people: number[];
  // Who is at the front.
  next: number;
  bays: (Bay | null)[];
  // Colours of the vehicles still to come; any of them can be called in.
  garage: number[];
  bench: number[];
}

export type BoardingStatus = 'playing' | 'won' | 'lost';

// Waiting people board any vehicle of their colour with room; full vehicles leave.
function settle(game: BoardingGame): BoardingGame {
  let bench = [...game.bench];
  const bays = game.bays.map((bay) => {
    if (!bay) return bay;
    let seated = bay.seated;
    while (seated < BD_SEATS && bench.includes(bay.color)) {
      bench.splice(bench.indexOf(bay.color), 1);
      seated++;
    }
    return seated >= BD_SEATS ? null : { ...bay, seated };
  });
  bench = [...bench];
  return { ...game, bays, bench };
}

export const boardingFront = (game: BoardingGame): number | undefined => game.people[game.next];
export const boarded = (game: BoardingGame): number => game.next - game.bench.length;

// The front person into bay `index`: 'wrong' if that vehicle is another colour (or the bay is empty).
export function sendToBay(game: BoardingGame, index: number): { game: BoardingGame; error?: 'wrong' } {
  const person = boardingFront(game);
  const bay = game.bays[index];
  if (person === undefined || boardingStatus(game) !== 'playing') return { game };
  if (!bay || bay.color !== person) return { game, error: 'wrong' };
  const bays = game.bays.map((b, i) => (i === index ? { ...bay, seated: bay.seated + 1 } : b));
  return { game: settle({ ...game, bays, next: game.next + 1 }) };
}

export function sendToBench(game: BoardingGame): BoardingGame {
  const person = boardingFront(game);
  if (person === undefined || game.bench.length >= BD_BENCH || boardingStatus(game) !== 'playing') return game;
  return settle({ ...game, bench: [...game.bench, person], next: game.next + 1 });
}

// Brings the garage's vehicle `index` into the first empty bay.
export function callVehicle(game: BoardingGame, index: number): BoardingGame {
  const bay = game.bays.indexOf(null);
  if (bay < 0 || !isIndex(index, 0, game.garage.length) || boardingStatus(game) !== 'playing') return game;
  const bays = game.bays.map((b, i) => (i === bay ? { color: game.garage[index], seated: 0 } : b));
  return settle({ ...game, bays, garage: game.garage.filter((_, i) => i !== index) });
}

function canMove(game: BoardingGame): boolean {
  if (game.bays.includes(null) && game.garage.length) return true;
  const person = boardingFront(game);
  if (person === undefined) return false;
  return game.bench.length < BD_BENCH || game.bays.some((bay) => bay?.color === person);
}

export function boardingStatus(game: BoardingGame): BoardingStatus {
  if (game.next >= game.people.length && !game.bench.length) return 'won';
  return canMove(game) ? 'playing' : 'lost';
}

// ---------- Solver ----------

type Move = { kind: 'bay' | 'bench' | 'call'; index: number };

function moves(game: BoardingGame): Move[] {
  const list: Move[] = [];
  const person = boardingFront(game);
  if (person !== undefined) {
    const bay = game.bays.findIndex((b) => b?.color === person);
    if (bay >= 0) list.push({ kind: 'bay', index: bay });
    if (game.bench.length < BD_BENCH) list.push({ kind: 'bench', index: 0 });
  }
  if (game.bays.includes(null)) {
    const colours = [...new Set(game.garage)];
    for (const colour of colours) list.push({ kind: 'call', index: game.garage.indexOf(colour) });
  }
  return list;
}

const play = (game: BoardingGame, move: Move): BoardingGame =>
  move.kind === 'bay' ? sendToBay(game, move.index).game : move.kind === 'bench' ? sendToBench(game) : callVehicle(game, move.index);

const keyOf = (game: BoardingGame): string =>
  `${game.next}|${game.bays.map((b) => (b ? `${b.color}.${b.seated}` : '-')).sort().join(',')}|${[...game.garage].sort().join('')}|${[...game.bench].sort().join('')}`;

export function isBoardingSolvable(game: BoardingGame, seen = new Map<string, boolean>()): boolean {
  const status = boardingStatus(game);
  if (status !== 'playing') return status === 'won';
  const key = keyOf(game);
  const known = seen.get(key);
  if (known !== undefined) return known;
  seen.set(key, false);
  const ok = moves(game).some((move) => isBoardingSolvable(play(game, move), seen));
  seen.set(key, ok);
  return ok;
}

// The careless way: board when you can, else bench, else call whichever vehicle is first in the garage.
function carelessWins(game: BoardingGame): boolean {
  let at = game;
  while (boardingStatus(at) === 'playing') {
    const person = boardingFront(at);
    const bay = person === undefined ? -1 : at.bays.findIndex((b) => b?.color === person);
    if (bay >= 0) at = sendToBay(at, bay).game;
    else if (at.bays.includes(null) && at.garage.length) at = callVehicle(at, 0);
    else at = sendToBench(at);
  }
  return boardingStatus(at) === 'won';
}

// ---------- Building a board ----------

export function newBoarding(rng: Rng): BoardingGame {
  let fallback: BoardingGame | undefined;
  for (let attempt = 0; attempt < 400; attempt++) {
    // Every colour at least once, one of them twice.
    const vehicles = shuffle(rng, [...BD_COLORS.keys(), randomInt(rng, BD_COLORS.length)]);
    const people = shuffle(rng, vehicles.flatMap((colour) => Array<number>(BD_SEATS).fill(colour)));
    const game = settle({
      people, next: 0, bench: [],
      bays: vehicles.slice(0, BD_BAYS).map((color) => ({ color, seated: 0 })),
      garage: vehicles.slice(BD_BAYS),
    });
    if (!isBoardingSolvable(game)) continue;
    // Prefer boards where the vehicle you call in matters.
    if (!carelessWins(game)) return game;
    fallback ??= game;
  }
  return fallback!;
}

// ---------- Saved games ----------

export function isBoardingGame(value: unknown): value is BoardingGame {
  const game = value as BoardingGame;
  const colour = (c: unknown) => isIndex(c, 0, BD_COLORS.length);
  if (!game || !Array.isArray(game.people) || game.people.length > 60 || !game.people.every(colour)) return false;
  if (!isIndex(game.next, 0, game.people.length + 1)) return false;
  if (!Array.isArray(game.bays) || game.bays.length !== BD_BAYS) return false;
  if (!game.bays.every((b) => b === null || (b && colour(b.color) && isIndex(b.seated, 0, BD_SEATS)))) return false;
  return Array.isArray(game.garage) && game.garage.length <= 20 && game.garage.every(colour)
    && Array.isArray(game.bench) && game.bench.length <= BD_BENCH && game.bench.every(colour);
}
