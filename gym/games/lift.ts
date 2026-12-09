// Levanta la barra: a marker sweeps a meter back and forth; tap while it is inside the green zone to make a rep.
// 10 reps to finish, 3 misses and the set is over. Each rep the zone narrows and the marker speeds up.
// Pure: the screen turns time into a position (markerAt) and hands it to tapLift.

import { isIndex, type Rng } from './random';

export const LIFT_REPS = 10;
export const LIFT_LIVES = 3;

export interface LiftZone {
  // Centre and width of the green zone, as fractions of the meter (0–1).
  center: number;
  width: number;
  // Full sweeps (there and back) per second.
  speed: number;
}

export interface LiftGame {
  zones: LiftZone[];
  reps: number;
  misses: number;
}

export function newLift(rng: Rng): LiftGame {
  const zones = Array.from({ length: LIFT_REPS }, (_, i): LiftZone => {
    const t = i / (LIFT_REPS - 1);
    const width = +(0.26 - 0.16 * t).toFixed(3);
    const margin = width / 2 + 0.04;
    const center = +(margin + rng() * (1 - 2 * margin)).toFixed(3);
    return { center, width, speed: +(0.5 + 0.7 * t).toFixed(3) };
  });
  return { zones, reps: 0, misses: 0 };
}

// Where the marker is after `seconds`: starts at the left edge, goes to the right and back (a triangle wave).
export function markerAt(seconds: number, speed: number): number {
  const phase = (seconds * speed) % 1;
  return phase < 0.5 ? phase * 2 : 2 - phase * 2;
}

export const liftZone = (game: LiftGame): LiftZone => game.zones[Math.min(game.reps, game.zones.length - 1)];
export const inZone = (zone: LiftZone, position: number): boolean => Math.abs(position - zone.center) <= zone.width / 2;

export function liftStatus(game: LiftGame): 'playing' | 'won' | 'lost' {
  if (game.reps >= game.zones.length) return 'won';
  return game.misses >= LIFT_LIVES ? 'lost' : 'playing';
}

export function tapLift(game: LiftGame, position: number): LiftGame {
  if (liftStatus(game) !== 'playing') return game;
  return inZone(liftZone(game), position) ? { ...game, reps: game.reps + 1 } : { ...game, misses: game.misses + 1 };
}

const isFraction = (value: unknown): boolean => typeof value === 'number' && value > 0 && value < 1;

export function isLiftGame(value: unknown): value is LiftGame {
  const game = value as LiftGame;
  if (!game || !Array.isArray(game.zones) || game.zones.length === 0 || game.zones.length > 30) return false;
  return game.zones.every((z) => z && isFraction(z.center) && isFraction(z.width) && typeof z.speed === 'number' && z.speed > 0 && z.speed < 5)
    && isIndex(game.reps, 0, game.zones.length + 1) && isIndex(game.misses, 0, LIFT_LIVES + 1);
}
