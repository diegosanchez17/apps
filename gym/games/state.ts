// Saved rest games, per phone (like the settings): the game in play of each kind and the last one used.
// Kept apart from GymData, so backups and imports never carry them.

import { createStore } from '../../shared/storage';
import { generateWordSearch, isWordSearchDone, isWordSearchGame, type WordSearchGame } from './wordsearch';
import { generateCrossword, isCrosswordDone, isCrosswordGame, type CrosswordGame } from './crossword';
import { hiddenStatus, isHiddenGame, newHidden, type HiddenGame } from './hidden';
import { isPairsDone, isPairsGame, newPairs, PAIR_ICONS, PAIRS_PER_GAME, type PairsGame } from './pairs';
import type { Rng } from './random';
import { ANSWERS_5, CROSS_ENTRIES, SEARCH_WORDS } from './words';

export type GameId = 'wordsearch' | 'crossword' | 'hidden' | 'pairs';
export const GAME_IDS: readonly GameId[] = ['wordsearch', 'crossword', 'hidden', 'pairs'];

export interface GamesState {
  version: 1;
  last?: GameId;
  wordsearch?: WordSearchGame;
  crossword?: CrosswordGame;
  hidden?: HiddenGame;
  pairs?: PairsGame;
  // What each game has already shown this round (words, answers, icons): not used again until the list runs out.
  seen?: Partial<Record<GameId, string[]>>;
}

const GUARDS: Record<GameId, (value: unknown) => boolean> = {
  wordsearch: isWordSearchGame,
  crossword: isCrosswordGame,
  hidden: isHiddenGame,
  pairs: isPairsGame,
};

// Anything unreadable (old shape, hand-edited, half-written) is dropped: that game simply starts afresh.
export function loadGames(raw: unknown): GamesState {
  const state: GamesState = { version: 1 };
  if (!raw || typeof raw !== 'object' || (raw as { version?: unknown }).version !== 1) return state;
  const source = raw as Record<string, unknown>;
  if (GAME_IDS.includes(source.last as GameId)) state.last = source.last as GameId;
  for (const id of GAME_IDS) {
    if (GUARDS[id](source[id])) (state as unknown as Record<string, unknown>)[id] = source[id];
  }
  const seen = source.seen;
  if (seen && typeof seen === 'object' && !Array.isArray(seen)) {
    const kept: GamesState['seen'] = {};
    for (const id of GAME_IDS) {
      const list = (seen as Record<string, unknown>)[id];
      if (Array.isArray(list) && list.every((item) => typeof item === 'string')) kept[id] = list;
    }
    if (Object.keys(kept).length) state.seen = kept;
  }
  return state;
}

// A game counts as «in progress» once a move is made, until it is finished.
export function hasProgress(state: GamesState, id: GameId): boolean {
  switch (id) {
    case 'wordsearch': return !!state.wordsearch && state.wordsearch.found.length > 0 && !isWordSearchDone(state.wordsearch);
    case 'crossword': return !!state.crossword && Object.keys(state.crossword.entries).length > 0 && !isCrosswordDone(state.crossword);
    case 'hidden': return !!state.hidden && (state.hidden.guesses.length > 0 || state.hidden.draft.length > 0) && hiddenStatus(state.hidden) === 'playing';
    case 'pairs': return !!state.pairs && (state.pairs.moves > 0 || state.pairs.open.length > 0) && !isPairsDone(state.pairs);
  }
}

// How much unseen content each game needs to build a full game; below it, a new round starts.
const MIN_FRESH: Record<GameId, number> = { wordsearch: 24, crossword: 80, hidden: 1, pairs: PAIRS_PER_GAME };

// What the saved game of `id` shows, in the terms `seen` keeps.
function lastUsed(state: GamesState, id: GameId): string[] {
  switch (id) {
    case 'wordsearch': return state.wordsearch?.words.map((w) => w.word) ?? [];
    case 'crossword': return state.crossword?.words.map((w) => w.word) ?? [];
    case 'hidden': return state.hidden ? [state.hidden.answer] : [];
    case 'pairs': return state.pairs ? [...new Set(state.pairs.cards)] : [];
  }
}

// Starts a new game of `id` from content not shown yet this round, and remembers what it used.
export function startGame(state: GamesState, id: GameId, rng: Rng): GamesState {
  let seen = new Set(state.seen?.[id] ?? []);
  const fresh = <T>(all: readonly T[], keyOf: (item: T) => string): T[] => {
    const unseen = all.filter((item) => !seen.has(keyOf(item)));
    if (unseen.length >= MIN_FRESH[id]) return unseen;
    // New round: everything except what the game just played showed, so it never comes straight back.
    seen = new Set(lastUsed(state, id));
    return all.filter((item) => !seen.has(keyOf(item)));
  };
  const next: GamesState = { ...state };
  let usedNow: string[];
  switch (id) {
    case 'wordsearch':
      next.wordsearch = generateWordSearch(rng, 10, 8, fresh(SEARCH_WORDS, (w) => w));
      usedNow = next.wordsearch.words.map((w) => w.word);
      break;
    case 'crossword':
      next.crossword = generateCrossword(rng, 7, fresh(CROSS_ENTRIES, (e) => e.word));
      usedNow = next.crossword.words.map((w) => w.word);
      break;
    case 'hidden':
      next.hidden = newHidden(rng, fresh(ANSWERS_5, (w) => w));
      usedNow = [next.hidden.answer];
      break;
    case 'pairs':
      next.pairs = newPairs(rng, fresh(PAIR_ICONS, (w) => w));
      usedNow = [...new Set(next.pairs.cards)];
      break;
  }
  next.seen = { ...state.seen, [id]: [...seen, ...usedNow] };
  return next;
}

export const gamesStore = createStore<unknown>('gym-games', {});

export function saveGames(state: GamesState): void {
  gamesStore.save(state);
}

// ---- The block of four: each rest game once per workout ----

// `completed` is what the open workout already finished; undefined means no workout is open, so nothing locks.
export const isLocked = (id: GameId, completed: readonly GameId[] | undefined): boolean => !!completed?.includes(id);

export const blockDone = (completed: readonly GameId[] | undefined): boolean =>
  !!completed && GAME_IDS.every((id) => completed.includes(id));
