// Saved rest games, per phone (like the settings): the game in play of each kind and the last one used.
// Kept apart from GymData, so backups and imports never carry them.

import { createSyncedStore } from '../../shared/storage';
import { generateWordSearch, WS_SIZE, WS_WORDS, isWordSearchDone, isWordSearchGame, type WordSearchGame } from './wordsearch';
import { generateCrossword, isCrosswordDone, isCrosswordGame, type CrosswordGame } from './crossword';
import { hiddenStatus, isHiddenGame, newHidden, type HiddenGame } from './hidden';
import { isPairsDone, isPairsGame, newPairs, PAIR_ICONS, PAIRS_PER_GAME, type PairsGame } from './pairs';
import { isLiftGame, liftStatus, newLift, type LiftGame } from './lift';
import { isPlatesDone, isPlatesGame, isPlatesPassed, newPlates, type PlatesGame } from './plates';
import { isStopwatchGame, newStopwatch, stopwatchStatus, type StopwatchGame } from './stopwatch';
import { isSequenceGame, newSequence, SQ_START, sequenceStatus, type SequenceGame } from './sequence';
import { anagramPool, AN_WORDS, isAnagramDone, isAnagramGame, isAnagramPassed, newAnagram, type AnagramGame } from './anagram';
import { isParkingDone, isParkingGame, newParking, type ParkingGame } from './parking';
import { boardingStatus, isBoardingGame, newBoarding, type BoardingGame } from './boarding';
import { isFlowDone, isFlowGame, newFlow, type FlowGame } from './flow';
import { isArcadeGame, isArcadePassed, newArcade, type ArcadeGame } from './arcade';
import { isLightsDone, isLightsGame, newLights, type LightsGame } from './lights';
import { isSlideDone, isSlideGame, newSlide, type SlideGame } from './slide';
import { fitStatus, isFitGame, newFit, type FitGame } from './fit';
import { isNonoDone, isNonoGame, newNono, NN_PICTURES, type NonoGame } from './nono';
import { isCrownsDone, isCrownsGame, newCrowns, type CrownsGame } from './crowns';
import { shuffle, type Rng } from './random';
import { ANSWERS_5, CROSS_ENTRIES, SEARCH_WORDS } from './words';

export type GameId = 'wordsearch' | 'crossword' | 'hidden' | 'anagram' | 'pairs' | 'sequence' | 'lift' | 'stopwatch' | 'plates' | 'parking' | 'boarding' | 'flow' | 'lights' | 'slide' | 'fit' | 'nono' | 'crowns' | 'stack' | 'merge' | 'rope' | 'sprint' | 'munch';
export const GAME_IDS: readonly GameId[] = ['wordsearch', 'crossword', 'hidden', 'anagram', 'pairs', 'sequence', 'lift', 'stopwatch', 'plates', 'parking', 'boarding', 'flow', 'lights', 'slide', 'fit', 'nono', 'crowns', 'stack', 'merge', 'rope', 'sprint', 'munch'];

export interface GamesState {
  version: 1;
  last?: GameId;
  wordsearch?: WordSearchGame;
  crossword?: CrosswordGame;
  hidden?: HiddenGame;
  pairs?: PairsGame;
  lift?: LiftGame;
  plates?: PlatesGame;
  stopwatch?: StopwatchGame;
  sequence?: SequenceGame;
  anagram?: AnagramGame;
  parking?: ParkingGame;
  boarding?: BoardingGame;
  flow?: FlowGame;
  lights?: LightsGame;
  slide?: SlideGame;
  fit?: FitGame;
  nono?: NonoGame;
  crowns?: CrownsGame;
  stack?: ArcadeGame;
  merge?: ArcadeGame;
  rope?: ArcadeGame;
  sprint?: ArcadeGame;
  munch?: ArcadeGame;
  // What each game has already shown this round (words, answers, icons): not used again until the list runs out.
  seen?: Partial<Record<GameId, string[]>>;
}

const GUARDS: Record<GameId, (value: unknown) => boolean> = {
  wordsearch: isWordSearchGame,
  crossword: isCrosswordGame,
  hidden: isHiddenGame,
  pairs: isPairsGame,
  lift: isLiftGame,
  plates: isPlatesGame,
  stopwatch: isStopwatchGame,
  sequence: isSequenceGame,
  anagram: isAnagramGame,
  parking: isParkingGame,
  boarding: isBoardingGame,
  flow: isFlowGame,
  lights: isLightsGame,
  slide: isSlideGame,
  fit: isFitGame,
  nono: isNonoGame,
  crowns: isCrownsGame,
  stack: isArcadeGame,
  merge: isArcadeGame,
  rope: isArcadeGame,
  sprint: isArcadeGame,
  munch: isArcadeGame,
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

// Only a passed game counts for the workout's block: the hidden word guessed, the 10 reps made, 6 of 8 bars right.
// Word search, crossword and pairs always end solved.
export function isWon(state: GamesState, id: GameId): boolean {
  switch (id) {
    case 'wordsearch': return !!state.wordsearch && isWordSearchDone(state.wordsearch);
    case 'crossword': return !!state.crossword && isCrosswordDone(state.crossword);
    case 'hidden': return !!state.hidden && hiddenStatus(state.hidden) === 'won';
    case 'pairs': return !!state.pairs && isPairsDone(state.pairs);
    case 'lift': return !!state.lift && liftStatus(state.lift) === 'won';
    case 'plates': return !!state.plates && isPlatesPassed(state.plates);
    case 'stopwatch': return !!state.stopwatch && stopwatchStatus(state.stopwatch) === 'won';
    case 'sequence': return !!state.sequence && sequenceStatus(state.sequence) === 'won';
    case 'anagram': return !!state.anagram && isAnagramPassed(state.anagram);
    case 'parking': return !!state.parking && isParkingDone(state.parking);
    case 'boarding': return !!state.boarding && boardingStatus(state.boarding) === 'won';
    case 'flow': return !!state.flow && isFlowDone(state.flow);
    case 'lights': return !!state.lights && isLightsDone(state.lights);
    case 'slide': return !!state.slide && isSlideDone(state.slide);
    case 'fit': return !!state.fit && fitStatus(state.fit) === 'won';
    case 'nono': return !!state.nono && isNonoDone(state.nono);
    case 'crowns': return !!state.crowns && isCrownsDone(state.crowns);
    case 'stack': case 'merge': case 'rope': case 'sprint': case 'munch': return !!state[id] && isArcadePassed(id, state[id]!);
  }
}

// A game counts as «in progress» once a move is made, until it is finished.
export function hasProgress(state: GamesState, id: GameId): boolean {
  switch (id) {
    case 'wordsearch': return !!state.wordsearch && state.wordsearch.found.length > 0 && !isWordSearchDone(state.wordsearch);
    case 'crossword': return !!state.crossword && Object.keys(state.crossword.entries).length > 0 && !isCrosswordDone(state.crossword);
    case 'hidden': return !!state.hidden && (state.hidden.guesses.length > 0 || state.hidden.draft.length > 0) && hiddenStatus(state.hidden) === 'playing';
    case 'pairs': return !!state.pairs && (state.pairs.moves > 0 || state.pairs.open.length > 0) && !isPairsDone(state.pairs);
    case 'lift': return !!state.lift && state.lift.reps + state.lift.misses > 0 && liftStatus(state.lift) === 'playing';
    case 'plates': return !!state.plates && state.plates.picks.length > 0 && !isPlatesDone(state.plates);
    case 'stopwatch': return !!state.stopwatch && state.stopwatch.tries.length > 0 && stopwatchStatus(state.stopwatch) === 'playing';
    case 'sequence': return !!state.sequence && state.sequence.level > SQ_START && sequenceStatus(state.sequence) === 'playing';
    case 'anagram': return !!state.anagram && (state.anagram.solved.some(Boolean) || state.anagram.draft.length > 0) && !isAnagramDone(state.anagram);
    case 'parking': return !!state.parking && state.parking.history.length > 0 && !isParkingDone(state.parking);
    case 'boarding': return !!state.boarding && state.boarding.next > 0 && boardingStatus(state.boarding) === 'playing';
    case 'flow': return !!state.flow && state.flow.paths.some((p) => p.length > 1) && !isFlowDone(state.flow);
    case 'lights': return !!state.lights && state.lights.taps.length > 0 && !isLightsDone(state.lights);
    case 'slide': return !!state.slide && state.slide.moves > 0 && !isSlideDone(state.slide);
    case 'fit': return !!state.fit && state.fit.score > 0 && fitStatus(state.fit) === 'playing';
    case 'nono': return !!state.nono && state.nono.marks.some(Boolean) && !isNonoDone(state.nono);
    case 'crowns': return !!state.crowns && state.crowns.marks.some(Boolean) && !isCrownsDone(state.crowns);
    // A run is not saved while it is played: leaving it ends it.
    case 'stack': case 'merge': case 'rope': case 'sprint': case 'munch': return false;
  }
}

// How much unseen content each game needs to build a full game; below it, a new round starts.
// Levanta la barra and Cuenta los discos are generated, with no list to run out of.
const MIN_FRESH: Record<GameId, number> = {
  wordsearch: 24, crossword: 80, hidden: 1, pairs: PAIRS_PER_GAME, anagram: AN_WORDS, lift: 0, plates: 0, stopwatch: 0, sequence: 0, parking: 0, boarding: 0, flow: 0, lights: 0, slide: 0, fit: 0, nono: 1, crowns: 0, stack: 0, merge: 0, rope: 0, sprint: 0, munch: 0,
};

// What the saved game of `id` shows, in the terms `seen` keeps.
function lastUsed(state: GamesState, id: GameId): string[] {
  switch (id) {
    case 'wordsearch': return state.wordsearch?.words.map((w) => w.word) ?? [];
    case 'crossword': return state.crossword?.words.map((w) => w.word) ?? [];
    case 'hidden': return state.hidden ? [state.hidden.answer] : [];
    case 'pairs': return state.pairs ? [...new Set(state.pairs.cards)] : [];
    case 'anagram': return state.anagram?.words.map((w) => w.word) ?? [];
    case 'nono': return state.nono ? [state.nono.name] : [];
    case 'lift': case 'plates': case 'stopwatch': case 'sequence': case 'parking': case 'boarding': case 'flow': case 'lights': case 'slide': case 'fit': case 'crowns': case 'stack': case 'merge': case 'rope': case 'sprint': case 'munch': return [];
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
      next.wordsearch = generateWordSearch(rng, WS_SIZE, WS_WORDS, fresh(SEARCH_WORDS, (w) => w));
      usedNow = next.wordsearch.words.map((w) => w.word);
      break;
    case 'crossword':
      next.crossword = generateCrossword(rng, 9, fresh(CROSS_ENTRIES, (e) => e.word));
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
    case 'lift':
      next.lift = newLift(rng);
      usedNow = [];
      break;
    case 'plates':
      next.plates = newPlates(rng);
      usedNow = [];
      break;
    case 'anagram':
      next.anagram = newAnagram(rng, fresh(anagramPool(SEARCH_WORDS), (w) => w));
      usedNow = next.anagram.words.map((w) => w.word);
      break;
    case 'stopwatch':
      next.stopwatch = newStopwatch(rng);
      usedNow = [];
      break;
    case 'sequence':
      next.sequence = newSequence(rng);
      usedNow = [];
      break;
    case 'parking':
      next.parking = newParking(rng);
      usedNow = [];
      break;
    case 'boarding':
      next.boarding = newBoarding(rng);
      usedNow = [];
      break;
    case 'flow':
      next.flow = newFlow(rng);
      usedNow = [];
      break;
    case 'lights':
      next.lights = newLights(rng);
      usedNow = [];
      break;
    case 'slide':
      next.slide = newSlide(rng);
      usedNow = [];
      break;
    case 'fit':
      next.fit = newFit(rng);
      usedNow = [];
      break;
    case 'nono':
      next.nono = newNono(rng, fresh(NN_PICTURES, (p) => p.name));
      usedNow = [next.nono.name];
      break;
    case 'crowns':
      next.crowns = newCrowns(rng);
      usedNow = [];
      break;
    case 'stack': case 'merge': case 'rope': case 'sprint': case 'munch':
      next[id] = newArcade();
      usedNow = [];
      break;
  }
  next.seen = { ...state.seen, [id]: [...seen, ...usedNow] };
  return next;
}

export const gamesStore = createSyncedStore<unknown>('gym-games', {});

export function saveGames(state: GamesState): void {
  gamesStore.save(state);
}

// ---- The block: the rest games picked for each workout, each to pass once ----

export const BLOCK_SIZE = 8;

// BLOCK_SIZE at random from the games the `recent` blocks (newest first) left out; if those run short, the ones
// played longest ago come back first. In the picker's order.
export function pickBlock(rng: Rng, recent: readonly (readonly GameId[])[] = []): GameId[] {
  const age = (id: GameId): number => {
    const index = recent.findIndex((block) => block.includes(id));
    return index < 0 ? recent.length : index;
  };
  const picked = shuffle(rng, GAME_IDS).sort((a, b) => age(b) - age(a)).slice(0, BLOCK_SIZE);
  return GAME_IDS.filter((id) => picked.includes(id));
}

// `completed` is what the open workout already finished; undefined means no workout is open, so nothing locks.
export const isLocked = (id: GameId, completed: readonly GameId[] | undefined): boolean => !!completed?.includes(id);

export const blockDone = (block: readonly GameId[], completed: readonly GameId[] | undefined): boolean =>
  !!completed && block.every((id) => completed.includes(id));
