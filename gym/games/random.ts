// Seeded randomness for the rest games: the same seed always builds the same puzzle, which keeps tests stable.

export type Rng = () => number;

// mulberry32: tiny, fast and good enough for shuffling letters.
export function createRng(seed: number): Rng {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function randomSeed(): number {
  return Math.floor(Math.random() * 2 ** 32);
}

export function randomInt(rng: Rng, max: number): number {
  return Math.floor(rng() * max);
}

export function shuffle<T>(rng: Rng, items: readonly T[]): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = randomInt(rng, i + 1);
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

// Guards for saved games: whole numbers in [min, max) and plain capital letters (also keeps markup out of innerHTML).
export const isIndex = (value: unknown, min: number, max: number): boolean =>
  Number.isInteger(value) && (value as number) >= min && (value as number) < max;
export const isLetters = (value: unknown, pattern = /^[A-ZÑ]+$/): boolean => typeof value === 'string' && pattern.test(value);

export function pickN<T>(rng: Rng, items: readonly T[], n: number): T[] {
  return shuffle(rng, items).slice(0, n);
}
