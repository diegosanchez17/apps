// Más o menos: a chain of sets written as series × reps × kg. Is the next one more or less total weight moved
// than the one before? Values stay close (within about a quarter) so it takes the sums. 10 calls, 8 to pass.

import { isIndex, randomInt, type Rng } from './random';

export const HL_ROUNDS = 10;
export const HL_PASS = 8;
export const HL_EXERCISES = [
  'Sentadilla', 'Press banca', 'Peso muerto', 'Remo con barra', 'Press militar', 'Hip thrust', 'Prensa', 'Dominadas lastradas',
  'Curl de bíceps', 'Fondos', 'Zancadas', 'Press inclinado', 'Remo en polea', 'Jalón al pecho', 'Extensión de cuádriceps',
] as const;

export interface HlCard { name: string; sets: number; reps: number; kg: number }
export type HlCall = 'more' | 'less';

export interface HigherGame {
  // HL_ROUNDS + 1 cards: each round compares card i + 1 with card i.
  cards: HlCard[];
  calls: HlCall[];
}

export const volume = (card: HlCard): number => card.sets * card.reps * card.kg;

function makeCard(rng: Rng, near?: number): HlCard {
  for (;;) {
    const card: HlCard = {
      name: HL_EXERCISES[randomInt(rng, HL_EXERCISES.length)],
      sets: 3 + randomInt(rng, 3),
      reps: [5, 6, 8, 10, 12, 15][randomInt(rng, 6)],
      kg: 10 + 2.5 * randomInt(rng, 41),
    };
    const v = volume(card);
    if (near === undefined) return card;
    // Close to the previous, never equal.
    if (v !== near && Math.abs(v - near) / near <= 0.25) return card;
  }
}

export function newHigher(rng: Rng): HigherGame {
  const cards = [makeCard(rng)];
  while (cards.length < HL_ROUNDS + 1) cards.push(makeCard(rng, volume(cards.at(-1)!)));
  return { cards, calls: [] };
}

export const rightCall = (game: HigherGame, round: number): HlCall =>
  volume(game.cards[round + 1]) > volume(game.cards[round]) ? 'more' : 'less';
export const isHigherDone = (game: HigherGame): boolean => game.calls.length >= game.cards.length - 1;
export const higherRight = (game: HigherGame): number => game.calls.filter((call, i) => call === rightCall(game, i)).length;
export const isHigherPassed = (game: HigherGame): boolean =>
  isHigherDone(game) && higherRight(game) >= Math.min(HL_PASS, game.cards.length - 1);

export function callHigher(game: HigherGame, call: HlCall): HigherGame {
  if (isHigherDone(game) || (call !== 'more' && call !== 'less')) return game;
  return { ...game, calls: [...game.calls, call] };
}

export function isHigherGame(value: unknown): value is HigherGame {
  const game = value as HigherGame;
  if (!game || !Array.isArray(game.cards) || game.cards.length < 2 || game.cards.length > 30) return false;
  const cardsOk = game.cards.every((c) => c && (HL_EXERCISES as readonly string[]).includes(c.name)
    && isIndex(c.sets, 1, 20) && isIndex(c.reps, 1, 50) && typeof c.kg === 'number' && c.kg > 0 && c.kg < 1000);
  return cardsOk && Array.isArray(game.calls) && game.calls.length < game.cards.length
    && game.calls.every((call) => call === 'more' || call === 'less');
}
