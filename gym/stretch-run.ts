// The clock of a stretching session, or of a warm-up: a few seconds to get into each posture and then the time held, one side after the
// other. Pure: it is told the time, so the tests need no waiting.
import type { Stretch } from './stretches';

export const READY_MS = 5000;
export const HOLD_MS = 30_000;
const MOVING_SIDE_MS = 20_000;
export const holdOf = ({ moving, perSide }: Stretch): number => (moving && perSide ? MOVING_SIDE_MS : HOLD_MS);

export type StretchSide = 'left' | 'right';
export interface Turn { stretch: Stretch; index: number; side?: StretchSide }
export type RunEvent = 'hold' | 'turn' | 'done';
export interface Run {
  turns: Turn[];
  at: number;
  phase: 'ready' | 'hold' | 'done';
  left: number;
  paused: boolean;
  // How many were held to the end, and when the clock was last read.
  held: number;
  now: number;
}

export const turnsOf = (list: readonly Stretch[]): Turn[] => list.flatMap((stretch, index): Turn[] =>
  (stretch.perSide ? [{ stretch, index, side: 'left' }, { stretch, index, side: 'right' }] : [{ stretch, index }]));

export const lengthOf = (list: readonly Stretch[]): number => turnsOf(list).reduce((sum, { stretch }) => sum + READY_MS + holdOf(stretch), 0) / 1000;

export const startRun = (list: readonly Stretch[], now: number): Run =>
  ({ turns: turnsOf(list), at: 0, phase: 'ready', left: READY_MS, paused: false, held: 0, now });

function goTo(run: Run, at: number): RunEvent {
  const isOver = at >= run.turns.length;
  Object.assign(run, isOver ? { phase: 'done', left: 0 } : { at: Math.max(0, at), phase: 'ready', left: READY_MS });
  return isOver ? 'done' : 'turn';
}

// One step at most each time, with its whole time: a phone that was asleep never skips a posture.
export function tick(run: Run, now: number): RunEvent | undefined {
  const spent = Math.max(0, now - run.now);
  run.now = now;
  if (run.paused || run.phase === 'done') return undefined;
  run.left = Math.max(0, run.left - spent);
  if (run.left > 0) return undefined;
  if (run.phase === 'ready') {
    Object.assign(run, { phase: 'hold', left: holdOf(run.turns[run.at].stretch) });
    return 'hold';
  }
  run.held++;
  return goTo(run, run.at + 1);
}

export const skip = (run: Run): RunEvent => goTo(run, run.at + 1);
export const goBack = (run: Run): RunEvent => goTo(run, run.at - 1);

export function setPaused(run: Run, paused: boolean, now: number): void {
  run.paused = paused;
  run.now = now;
}

// Skipping them all is not stretching.
export const isStretched = (run: Run): boolean => run.phase === 'done' && run.held > 0;
