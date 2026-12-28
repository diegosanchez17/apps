import { describe, expect, it } from 'vitest';
import { HOLD_MS, READY_MS, startRun, tick } from './stretch-run';
import { barOf, clockText, minutesLabel, phaseText, sideText, spokenTurn, stretchText } from './stretch-view';
import { STRETCHES } from './stretches';

const both = STRETCHES.find(({ perSide }) => perSide)!, single = STRETCHES.find(({ perSide }) => !perSide)!;

describe('The stretching screen', () => {
  it('counts down in whole seconds, down to the last one', () => {
    expect([30_000, 29_001, 1, 0].map(clockText)).toEqual(['0:30', '0:30', '0:01', '0:00']);
  });

  it('says how long it takes', () => {
    expect(minutesLabel([both, both, both, both, single])).toBe('5 min');
    expect(minutesLabel([single])).toBe('1 min');
  });

  it('names the side and what to do', () => {
    const run = startRun([both, single], 0);
    expect(run.turns.map(sideText)).toEqual(['Izquierda', 'Derecha', 'Los dos lados']);
    expect(spokenTurn(run.turns[1])).toBe(`${both.name}, lado derecho`);
    expect(phaseText(run)).toBe('Colócate');
    tick(run, READY_MS);
    expect(phaseText(run)).toBe('Aguanta');
    expect(phaseText({ ...run, turns: [{ stretch: { ...single, moving: true }, index: 0 }], at: 0 })).toBe('Muévete');
    run.paused = true;
    expect(phaseText(run)).toBe('En pausa');
  });

  it('fills the step of a posture with its two sides', () => {
    const run = startRun([both, single], 0);
    expect(barOf(run)).toEqual([0, 0]);
    tick(run, READY_MS);
    tick(run, READY_MS + HOLD_MS / 2);
    expect(barOf(run)).toEqual([0.25, 0]);
    tick(run, READY_MS + HOLD_MS);
    expect(barOf(run)).toEqual([0.5, 0]);
  });

  it('shows the steps and what to avoid', () => {
    const html = stretchText(both);
    expect(html.match(/<li>/g)).toHaveLength(both.steps.length);
    expect(html).toContain('<b>Evita:</b>');
  });
});
