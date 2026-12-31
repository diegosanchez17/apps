import { describe, expect, it } from 'vitest';
import { goalSeconds } from './timed';
import { isMark, READY_SECONDS, startWatch, watchSeconds } from './watch';
import { exerciseHtml, type ExerciseView } from './workout-view';

const NOW = Date.UTC(2026, 11, 31, 10);
const view = (extra: Partial<ExerciseView> = {}): ExerciseView => ({
  row: { exercise: { exerciseId: 'plank', sets: 2, reps: '30-45 s', restSeconds: 60 } } as ExerciseView['row'], name: 'Plancha', timed: true,
  sets: [{ weight: '', reps: '', done: false }, { weight: '', reps: '', done: false }], order: 'alternate', cleared: new Set(), tags: [], canSkip: true, ...extra,
});

describe('the stopwatch of a set', () => {
  it('gives time to get into place and then counts up', () => {
    const watch = startWatch('w', 'plank', 0, NOW);
    const at = (ms: number): number => watchSeconds(watch, NOW + ms);
    expect(at(0)).toBe(-READY_SECONDS);
    expect(at(READY_SECONDS * 1000 - 1)).toBe(-1);
    expect(at(READY_SECONDS * 1000)).toBe(0);
    expect(at(READY_SECONDS * 1000 + 42_900)).toBe(42);
    // Forgotten on: never more than what can be written down.
    expect(at(3_600_000)).toBe(999);
  });

  it('reads the goal in seconds', () => {
    expect(goalSeconds('30-45 s')).toEqual([30, 45]);
    expect(goalSeconds('1-2 min')).toEqual([60, 120]);
    expect(goalSeconds('60"')).toEqual([60]);
    expect(goalSeconds("1'")).toEqual([60]);
    expect(goalSeconds('al fallo')).toEqual([]);
  });

  it('tells when it starts and at each end of the goal, once, also when a reading was missed', () => {
    expect(isMark('30-45 s', -1, 0)).toBe(true);
    expect(isMark('30-45 s', 0, 1)).toBe(false);
    expect(isMark('30-45 s', 29, 30)).toBe(true);
    expect(isMark('30-45 s', 30, 31)).toBe(false);
    expect(isMark('30-45 s', 40, 50)).toBe(true);
    expect(isMark('al fallo', 29, 30)).toBe(false);
  });

  it('is offered only in the sets by time still to do', () => {
    expect(exerciseHtml(view())).toContain('data-action="watch-start" data-set="0"');
    expect(exerciseHtml(view({ timed: false }))).not.toContain('watch-start');
    const done = view({ selected: 0, sets: [{ weight: '', reps: '40', done: true }, { weight: '', reps: '', done: false }] });
    expect(exerciseHtml(done)).not.toContain('watch-start');
  });

  it('takes the place of the figure while it is on, and cannot be stopped before it counts', () => {
    const ready = exerciseHtml(view({ selected: 0, watch: -3 }));
    expect(ready).toMatch(/data-watch>3<.*Colócate/s);
    expect(ready).toContain('data-action="watch-now"');
    // No title comes in above it: it would push the buttons down under the finger.
    expect(ready).not.toContain('<p>Serie 1</p>');
    expect(exerciseHtml(view({ selected: 1, watch: -3 }))).toContain('<p>Serie 2</p>');
    expect(ready).not.toMatch(/watch-stop|set-done|data-field/);
    const on = exerciseHtml(view({ selected: 0, watch: 12 }));
    expect(on).toMatch(/data-watch>12<.*Objetivo: 30-45 s/s);
    expect(on).toContain('data-action="watch-stop"');
    expect(on).not.toContain('is-met');
    expect(exerciseHtml(view({ selected: 0, watch: 30 }))).toContain('is-met');
  });
});
