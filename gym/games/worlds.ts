// What makes each rest game a place of its own: the colours of its stage, how far along a game is (the bar under the
// title) and the stars a passed one earns. Pure.

import { ARCADE_RULES, isArcadeId } from './arcade';
import { anagramSolved } from './anagram';
import { boarded } from './boarding';
import { solvedWords } from './crossword';
import { crownCount } from './crowns';
import { FT_TARGET } from './fit';
import { flowFilled } from './flow';
import { MAX_GUESSES } from './hidden';
import { litCount } from './lights';
import { rowDone } from './nono';
import { parkingMoves } from './parking';
import { platesRight } from './plates';
import { SQ_GOAL, SQ_START } from './sequence';
import { isWon, type GameId, type GamesState } from './state';
import { SW_TRIES } from './stopwatch';

// `deep`, `mid` and `high`: the stage from the floor to the light above. `accent` lights it and paints the buttons;
// `ink` is what is written on it.
export interface World { deep: string; mid: string; high: string; accent: string; ink: string }

export const WORLDS: Record<GameId, World> = {
  wordsearch: { deep: '#050d24', mid: '#0d2556', high: '#1b4a9c', accent: '#7cc0ff', ink: '#04142e' },
  crossword: { deep: '#120828', mid: '#2a1259', high: '#4c2796', accent: '#c4a8ff', ink: '#1b0a40' },
  hidden: { deep: '#1c0d02', mid: '#472505', high: '#85480b', accent: '#ffc55a', ink: '#2b1500' },
  pairs: { deep: '#220419', mid: '#560d3b', high: '#961a63', accent: '#ff9ad0', ink: '#3a0424' },
  lift: { deep: '#02140a', mid: '#073a1b', high: '#0f6b34', accent: '#5cee94', ink: '#03200e' },
  plates: { deep: '#1d0405', mid: '#551012', high: '#971f1c', accent: '#ff9c8a', ink: '#2d0403' },
  stopwatch: { deep: '#01151c', mid: '#053c4c', high: '#0b6f87', accent: '#6be5ff', ink: '#02222c' },
  sequence: { deep: '#1d0a02', mid: '#551f04', high: '#973b09', accent: '#ffb072', ink: '#2c0f00' },
  anagram: { deep: '#1a0d06', mid: '#48250e', high: '#7f4418', accent: '#ffc890', ink: '#2b1303' },
  parking: { deep: '#080e17', mid: '#1b2b42', high: '#35537b', accent: '#a9cefa', ink: '#0a1626' },
  boarding: { deep: '#021613', mid: '#07443c', high: '#0f7a6b', accent: '#6ff0da', ink: '#02231e' },
  flow: { deep: '#0a1402', mid: '#233f07', high: '#437410', accent: '#c0f45c', ink: '#132503' },
  lights: { deep: '#06051c', mid: '#191558', high: '#322b9b', accent: '#ffe07a', ink: '#2a1c00' },
  slide: { deep: '#021710', mid: '#06452f', high: '#0c7a54', accent: '#6cf4bf', ink: '#02251a' },
  fit: { deep: '#1d030c', mid: '#560c24', high: '#981a40', accent: '#ff9db4', ink: '#35040f' },
  nono: { deep: '#1a0420', mid: '#4a0e58', high: '#7f1c95', accent: '#f6b0ff', ink: '#2c0535' },
  crowns: { deep: '#1a0b02', mid: '#4c2505', high: '#87500c', accent: '#ffdb7a', ink: '#2b1700' },
  stack: { deep: '#1d0903', mid: '#561d08', high: '#9a3c12', accent: '#ffb184', ink: '#2e0d00' },
  merge: { deep: '#200412', mid: '#580d30', high: '#9a1a54', accent: '#ff9dc9', ink: '#36041c' },
  rope: { deep: '#02101d', mid: '#073556', high: '#0f6299', accent: '#7fd0ff', ink: '#021a2c' },
  sprint: { deep: '#1d0404', mid: '#561111', high: '#992222', accent: '#ff9f9f', ink: '#330505' },
  munch: { deep: '#07061f', mid: '#1a1860', high: '#3330a3', accent: '#aab2ff', ink: '#0b0a30' },
};

const clamp = (share: number): number => Math.max(0, Math.min(1, share));

// How much of the game is done, 0 to 1. Undefined where nothing says it (the parking, the arcade runs).
export function shareOf(state: GamesState, id: GameId): number | undefined {
  switch (id) {
    case 'wordsearch': return clamp(state.wordsearch!.found.length / state.wordsearch!.words.length);
    case 'crossword': return clamp(solvedWords(state.crossword!).size / state.crossword!.words.length);
    case 'hidden': return clamp(state.hidden!.guesses.length / MAX_GUESSES);
    case 'pairs': return clamp(state.pairs!.matched.length / state.pairs!.cards.length);
    case 'lift': return clamp(state.lift!.reps / state.lift!.zones.length);
    case 'plates': return clamp(state.plates!.picks.length / state.plates!.rounds.length);
    case 'stopwatch': return clamp(state.stopwatch!.tries.length / SW_TRIES);
    case 'sequence': {
      const { level, input } = state.sequence!;
      return clamp((level - SQ_START + input.length / Math.max(1, level)) / (SQ_GOAL - SQ_START + 1));
    }
    case 'anagram': return clamp(anagramSolved(state.anagram!) / state.anagram!.words.length);
    case 'boarding': return clamp(boarded(state.boarding!) / state.boarding!.people.length);
    case 'flow': return clamp(flowFilled(state.flow!));
    case 'lights': return clamp(1 - litCount(state.lights!) / state.lights!.on.length);
    case 'slide': return clamp(state.slide!.tiles.filter((t, i) => t && t === i + 1).length / 8);
    case 'fit': return clamp(state.fit!.score / FT_TARGET);
    case 'nono': {
      const game = state.nono!;
      return clamp(Array.from({ length: game.size }, (_, r) => rowDone(game, r)).filter(Boolean).length / game.size);
    }
    case 'crowns': return clamp(crownCount(state.crowns!) / state.crowns!.size);
    default: return undefined;
  }
}

export type Stars = 1 | 2 | 3;
const grade = (value: number, three: number, two: number): Stars => (value <= three ? 3 : value <= two ? 2 : 1);

// One star for passing and up to three for doing it well. Undefined when it was not passed, or when the game has
// nothing to tell a good one from another: then it gets a trophy.
export function starsOf(state: GamesState, id: GameId): Stars | undefined {
  if (!isWon(state, id)) return undefined;
  if (isArcadeId(id)) {
    const { target } = ARCADE_RULES[id];
    return grade(-state[id]!.score, -target * 2, -target * 1.5);
  }
  switch (id) {
    case 'crossword': return grade(state.crossword!.revealed.length, 0, 1);
    case 'hidden': return grade(state.hidden!.guesses.length, 3, 4);
    // Ten pairs: 16 goes is a good memory, 22 a fair one.
    case 'pairs': return grade(state.pairs!.moves, 16, 22);
    case 'lift': return grade(state.lift!.misses, 0, 1);
    case 'plates': return grade(state.plates!.rounds.length - platesRight(state.plates!), 0, 1);
    case 'stopwatch': return grade(state.stopwatch!.tries.length, 1, 2);
    case 'anagram': return grade(state.anagram!.words.length - anagramSolved(state.anagram!), 0, 0);
    case 'parking': return grade(parkingMoves(state.parking!), state.parking!.min, state.parking!.min * 1.5);
    case 'lights': return grade(state.lights!.taps.length, state.lights!.par, state.lights!.par * 2);
    case 'slide': return grade(state.slide!.moves, state.slide!.min * 1.25, state.slide!.min * 2);
    default: return undefined;
  }
}
