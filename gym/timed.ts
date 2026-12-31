// Exercises done by time, not by reps: a plank is held. Their sets keep the seconds where the others keep the reps, and
// no weight. Pure.

import type { ExerciseDef } from './data';
import { plain } from './sides';

// Those of the bank (gym/bank.ts) that are held or kept up, gone through one by one; the rest of it goes by reps.
const IN_BANK = new Set(['Plank', 'Side_Bridge', 'Battling_Ropes', 'Plate_Pinch', 'Balance_Board', 'Downward_Facing_Balance', 'Sled_Overhead_Backward_Walk']);
// Those written by hand: only the clear cases, the whole name for a plank («Plancha con toque de hombro» goes by reps).
const BY_NAME = /^(planchas?|plank)( (abdominal|frontal|lateral|alta|baja|isometrica|inversa|copenhague))*$|\bisometric[oa]s?\b|\b(side plank|hollow hold|dead hang|wall sit|l-sit)\b|\bsentadilla en (la )?pared\b/;

// What the person chose for the exercise, else what the bank or its name says.
export const isTimed = (def: ExerciseDef | undefined): boolean =>
  !!def && (def.timed ?? (def.bankId ? IN_BANK.has(def.bankId) : BY_NAME.test(plain(def.name).trim())));

export const TIMED_GOAL = '30-45 s';
const REPS_GOAL = '8-12';
const HAS_UNIT = /\d\s*(s|seg|segs|segundos?|m|min|mins|minutos?|"|'|″|′)\.?$/i;
// Fewer seconds than this are no goal for a hold: they are reps left from before.
const LEAST_SECONDS = 20;

// The goal of an exercise that now goes by time, or by reps: what does not fit it is changed for the usual one.
export function goalFor(timed: boolean, goal: string): string {
  if (HAS_UNIT.test(goal.trim())) return timed ? goal : REPS_GOAL;
  if (!timed || !/^\d+(\s*-\s*\d+)?$/.test(goal.trim())) return goal;
  return parseInt(goal, 10) >= LEAST_SECONDS ? `${goal.trim()} s` : TIMED_GOAL;
}

// A goal just typed: a bare number is seconds, whatever it is.
export const typedGoal = (timed: boolean, goal: string): string => (timed && /^\d+(\s*-\s*\d+)?$/.test(goal) ? `${goal} s` : goal);

// The seconds a goal asks for, the least and the most if it is a range; none when it has no figures («al fallo»).
export function goalSeconds(goal: string): number[] {
  const unit = HAS_UNIT.exec(goal.trim())?.[1].toLowerCase();
  if (!unit) return [];
  const isMinutes = unit.startsWith('m') || unit === "'" || unit === '′';
  return (goal.match(/\d+/g) ?? []).map((figure) => Number(figure) * (isMinutes ? 60 : 1));
}
