import { describe, expect, it } from 'vitest';
import { goBack, HOLD_MS, isStretched, lengthOf, READY_MS, setPaused, skip, startRun, tick, turnsOf } from './stretch-run';
import { STRETCHES } from './stretches';
import { WARMUPS } from './warmups';

const both = STRETCHES.find(({ perSide }) => perSide)!, single = STRETCHES.find(({ perSide }) => !perSide)!;

describe('A stretching session', () => {
  it('holds each side of the ones done per side', () => {
    expect(turnsOf([both, single]).map(({ index, side }) => [index, side])).toEqual([[0, 'left'], [0, 'right'], [1, undefined]]);
    expect(lengthOf([both, single])).toBe(105);
  });

  it('gives time to get ready, holds and goes on by itself to the end', () => {
    const run = startRun([both], 0);
    expect(tick(run, READY_MS - 1)).toBeUndefined();
    expect(tick(run, READY_MS)).toBe('hold');
    expect(run.left).toBe(HOLD_MS);
    expect(tick(run, READY_MS + HOLD_MS)).toBe('turn');
    expect(run).toMatchObject({ at: 1, phase: 'ready', held: 1 });
    tick(run, 2 * READY_MS + HOLD_MS);
    expect(tick(run, 2 * (READY_MS + HOLD_MS))).toBe('done');
    expect(isStretched(run)).toBe(true);
    expect(tick(run, 1e9)).toBeUndefined();
  });

  it('after a long sleep goes on with the next step, whole, without skipping any', () => {
    const run = startRun([both, single], 0);
    expect(tick(run, 600_000)).toBe('hold');
    expect(run).toMatchObject({ at: 0, left: HOLD_MS });
  });

  it('paused, no time goes by', () => {
    const run = startRun([single], 0);
    tick(run, 2000);
    setPaused(run, true, 2000);
    expect(tick(run, 90_000)).toBeUndefined();
    setPaused(run, false, 95_000);
    tick(run, 96_000);
    expect(run.left).toBe(READY_MS - 3000);
  });

  it('skips and goes back with the whole time again, never before the first one', () => {
    const run = startRun([both, single], 0);
    tick(run, READY_MS);
    expect(skip(run)).toBe('turn');
    expect(run).toMatchObject({ at: 1, phase: 'ready', left: READY_MS });
    goBack(run);
    goBack(run);
    expect(run.at).toBe(0);
  });

  it('is not done by skipping them all, nor by leaving halfway', () => {
    const run = startRun([both], 0);
    tick(run, READY_MS);
    tick(run, READY_MS + HOLD_MS);
    expect(isStretched(run)).toBe(false);
    const skipped = startRun([single], 0);
    expect(skip(skipped)).toBe('done');
    expect(isStretched(skipped)).toBe(false);
  });

  it('a clock set back does not add time', () => {
    const run = startRun([single], 10_000);
    tick(run, 5000);
    expect(run.left).toBe(READY_MS);
  });
});

describe('A warm-up', () => {
  it('gives less time to each side, and the whole time to the rest', () => {
    const sided = WARMUPS.find(({ perSide }) => perSide)!, whole = WARMUPS.find(({ perSide }) => !perSide)!;
    expect(lengthOf([sided, whole])).toBe(2 * 25 + 35);
    const run = startRun([sided], 0);
    tick(run, READY_MS);
    expect(run.left).toBe(20_000);
  });
});
