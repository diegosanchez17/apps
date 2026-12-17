// Leaves the person's character ready for the opening screen. index.html paints before any script loads, so it cannot
// draw: it fills its slots (data-cp) with the layers kept here, or shows the original character when there are none.
// The layers are always drawn on this phone from option ids; a backup never carries them.

import { liftOf, pieces, type Pieces } from './character-art';
import { DEFAULT_CHARACTER, dressForSeason, isChristmas, type Character } from './character';

// Both are repeated in the inline script of index.html. Change the version when the slots change.
export const SPLASH_KEY = 'apps:gym-splash';
export const SPLASH_VERSION = 2;

export interface SavedSplash { v: number; lift: number; pieces: Pieces }

export function syncSplash(character: Character | undefined): void {
  try {
    // Not made yet: the original, which index.html already has, except at Christmas, when it wears the hat.
    const base = character ?? (isChristmas(new Date()) ? DEFAULT_CHARACTER : undefined);
    if (!base) { localStorage.removeItem(SPLASH_KEY); return; }
    const dressed = dressForSeason(base);
    const next = JSON.stringify({ v: SPLASH_VERSION, lift: liftOf(dressed), pieces: pieces(dressed) } satisfies SavedSplash);
    if (localStorage.getItem(SPLASH_KEY) !== next) localStorage.setItem(SPLASH_KEY, next);
  } catch {
    // Storage full or blocked: the opening screen keeps the character it had.
  }
}
