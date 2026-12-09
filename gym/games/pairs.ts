// Parejas: 16 face-down cards, 8 of 20 icons twice. Two that do not match stay open until the next flip.

import { isIndex, pickN, shuffle, type Rng } from './random';
import type { IconName } from '../../shared/icons';

export interface PairsGame {
  cards: string[];
  matched: number[];
  open: number[];
  moves: number;
}

export const PAIR_ICONS: readonly IconName[] = [
  'dumbbell', 'kettlebell', 'timer', 'trophy', 'shoe', 'bottle', 'plate', 'heart', 'ball', 'bike',
  'rope', 'racket', 'medal', 'whistle', 'glove', 'target', 'star', 'mountain', 'waves', 'coffee',
];

// What a screen reader says for each card face.
export const PAIR_NAMES: Record<string, string> = {
  dumbbell: 'mancuerna', kettlebell: 'pesa rusa', timer: 'cronómetro', trophy: 'trofeo',
  shoe: 'zapatilla', bottle: 'botella', plate: 'disco', heart: 'corazón',
  ball: 'balón', bike: 'bicicleta', rope: 'comba', racket: 'raqueta', medal: 'medalla', whistle: 'silbato',
  glove: 'guante', target: 'diana', star: 'estrella', mountain: 'montaña', waves: 'olas', coffee: 'café',
};

export const PAIRS_PER_GAME = 10;

// PAIRS_PER_GAME icons from the pool, each twice, shuffled.
export function newPairs(rng: Rng, pool: readonly string[] = PAIR_ICONS): PairsGame {
  const icons = pickN(rng, pool, PAIRS_PER_GAME);
  return { cards: shuffle(rng, [...icons, ...icons]), matched: [], open: [], moves: 0 };
}

export function flip(game: PairsGame, index: number): PairsGame {
  if (index < 0 || index >= game.cards.length || game.matched.includes(index) || game.open.includes(index)) return game;
  // A missed pair still showing closes as the next card turns.
  const open = game.open.length === 2 ? [index] : [...game.open, index];
  if (open.length < 2) return { ...game, open };
  const [a, b] = open;
  const moves = game.moves + 1;
  if (game.cards[a] === game.cards[b]) return { ...game, matched: [...game.matched, a, b], open: [], moves };
  return { ...game, open, moves };
}

export function isPairsDone(game: PairsGame): boolean {
  return game.matched.length === game.cards.length;
}

export function isPairsGame(value: unknown): value is PairsGame {
  const game = value as PairsGame;
  if (!game || !Array.isArray(game.cards) || game.cards.length === 0) return false;
  const inRange = (list: unknown) => Array.isArray(list) && list.every((i) => isIndex(i, 0, game.cards.length));
  return game.cards.every((card) => (PAIR_ICONS as readonly string[]).includes(card))
    && inRange(game.matched) && inRange(game.open) && Number.isInteger(game.moves);
}
