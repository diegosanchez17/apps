// Cuenta los discos: a loaded barbell, four totals to pick from. 8 bars per game, more plates as it goes.
// The wrong totals are the usual slips: forgetting the bar, counting one side, a plate off.

import { isIndex, randomInt, shuffle, type Rng } from './random';

export const BAR_KG = 20;
export const PLATE_KG = [25, 20, 15, 10, 5, 2.5, 1.25] as const;
export const PLATES_ROUNDS = 8;
// Right answers needed for the game to count as passed.
export const PLATES_PASS = 6;

export interface PlatesRound {
  // One side, heaviest first (as they are loaded); the other side is the same.
  side: number[];
  options: number[];
}

export interface PlatesGame {
  rounds: PlatesRound[];
  // The total picked for each round answered so far.
  picks: number[];
}

export const totalOf = (side: readonly number[]): number => BAR_KG + 2 * side.reduce((sum, kg) => sum + kg, 0);

// Two plates a side to start, five on the last bars.
export const platesFor = (round: number): number => Math.min(5, 2 + Math.floor(round / 2));

function makeRound(rng: Rng, round: number): PlatesRound {
  const side = Array.from({ length: platesFor(round) }, () => PLATE_KG[randomInt(rng, PLATE_KG.length)]).sort((a, b) => b - a);
  const total = totalOf(side);
  const sum = total - BAR_KG;
  const smallest = side.at(-1)!;
  const slips = [total - BAR_KG, BAR_KG + sum / 2, total - 2 * smallest, total + 2 * smallest, total + 5, total - 5, total + 10, total - 10];
  // Every option is a weight a real bar could show (2.5 kg steps), so a wrong one never gives itself away.
  const real = (kg: number): boolean => kg > BAR_KG && kg !== total && kg % 2.5 === 0;
  const options = new Set<number>([total]);
  for (const kg of [...shuffle(rng, slips), total + 15, total - 15, total + 20, total + 25]) {
    if (options.size === 4) break;
    if (real(kg)) options.add(kg);
  }
  return { side, options: [...options].sort((a, b) => a - b) };
}

export function newPlates(rng: Rng): PlatesGame {
  return { rounds: Array.from({ length: PLATES_ROUNDS }, (_, i) => makeRound(rng, i)), picks: [] };
}

export const platesRound = (game: PlatesGame): number => game.picks.length;
export const isPlatesDone = (game: PlatesGame): boolean => game.picks.length >= game.rounds.length;
export const platesRight = (game: PlatesGame): number =>
  game.picks.filter((kg, i) => kg === totalOf(game.rounds[i].side)).length;
export const isPlatesPassed = (game: PlatesGame): boolean =>
  isPlatesDone(game) && platesRight(game) >= Math.min(PLATES_PASS, game.rounds.length);

// Answers the current bar; ignored once all are answered or for a total that is not an option.
export function pickTotal(game: PlatesGame, kg: number): PlatesGame {
  if (isPlatesDone(game)) return game;
  if (!game.rounds[game.picks.length].options.includes(kg)) return game;
  return { ...game, picks: [...game.picks, kg] };
}

const isKg = (value: unknown): boolean => typeof value === 'number' && Number.isFinite(value) && value > 0 && value < 1000;

export function isPlatesGame(value: unknown): value is PlatesGame {
  const game = value as PlatesGame;
  if (!game || !Array.isArray(game.rounds) || game.rounds.length === 0 || game.rounds.length > 20) return false;
  const roundsOk = game.rounds.every((round) => round && Array.isArray(round.side) && round.side.length > 0 && round.side.length <= 8
    && round.side.every((kg) => (PLATE_KG as readonly number[]).includes(kg))
    && Array.isArray(round.options) && round.options.length >= 2 && round.options.every(isKg));
  return roundsOk && Array.isArray(game.picks) && isIndex(game.picks.length, 0, game.rounds.length + 1) && game.picks.every(isKg);
}
