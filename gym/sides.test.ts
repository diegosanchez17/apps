import { describe, expect, it } from 'vitest';
import { migrate, replaceExercise, syncDraft, type SetLog } from './data';
import { SEED_EXERCISES, SEED_ROUTINE } from './routine';
import bankData from './bank-data.json';
import { formatSets, isUnilateral, missingField, nextRow, nextWeight, previousSet, restsAfter, rowOrder, shouldRaiseWeight, syncRows } from './sides';

const row = (weight = '', reps = '', done = false, side?: 'L' | 'R'): SetLog => ({ weight, reps, done, ...(side && { side }) });
const sided = (...reps: string[]): SetLog[] => reps.map((r, i) => row(r && '20', r, !!r, i % 2 ? 'R' : 'L'));
const def = (name: string, unilateral?: boolean) => ({ id: 'x', name, ...(unilateral !== undefined && { unilateral }) });

describe('which exercises are one-sided', () => {
  it('marks the ones of the starting routine by name or note', () => {
    const found = SEED_ROUTINE.days.flatMap((day) => day.exercises)
      .filter((ex) => isUnilateral(SEED_EXERCISES.find((e) => e.id === ex.exerciseId), ex.notes)).map((ex) => ex.exerciseId);
    expect(found).toEqual(['smith-bulgarian', 'single-leg-extension', 'glute-kickback']);
  });

  it('marks only the clear ones of the bank', () => {
    const marked = (name: string) => { expect(bankData.some((e) => e.name === name), name).toBe(true); return isUnilateral(def(name)); };
    for (const name of ['Remo con mancuerna a una mano', 'Puente de glúteo a una pierna', 'Patada de glúteo en polea', 'Búlgaras en Smith']) expect(marked(name), name).toBe(true);
    for (const name of ['Zancadas con mancuernas', 'Curl alterno con mancuernas', 'Elevación lateral en polea', 'Curl concentrado', 'Patada de tríceps']) expect(marked(name), name).toBe(false);
  });

  it('the person has the last word', () => {
    expect(isUnilateral(def('Zancadas', true))).toBe(true);
    expect(isUnilateral(def('Remo a una mano', false), 'Por brazo')).toBe(false);
    expect(isUnilateral(undefined)).toBe(false);
  });
});

describe('swapping a one-sided exercise', () => {
  it('drops the note that only said «Por pierna», and keeps any other', () => {
    const data = migrate({ sessions: [] });
    const day = data.routines[0].days[0];
    data.exercises.squat = { id: 'squat', name: 'Sentadilla' };
    data.exercises.press = { id: 'press', name: 'Prensa' };
    replaceExercise(data, 'rutina-03', day.id, 1, 'squat');
    expect(day.exercises[1].notes).toBeUndefined();
    expect(isUnilateral(data.exercises.squat, day.exercises[1].notes)).toBe(false);
    replaceExercise(data, 'rutina-03', day.id, 0, 'press');
    expect(day.exercises[0].notes).toBe('Básico pesado del día');
  });
});

describe('rows of a workout', () => {
  it('gives each side its sets', () => {
    const rows: SetLog[] = [];
    syncRows(rows, 3, true);
    expect(rows.map((r) => r.side)).toEqual(['L', 'R', 'L', 'R', 'L', 'R']);
    syncRows(rows, 2, true);
    expect(rows).toHaveLength(4);
  });

  it('keeps what was logged on the left when it becomes one-sided', () => {
    const rows = [row('20', '10', true), row('20', '9', true), row()];
    syncRows(rows, 3, true);
    expect(rows).toEqual([row('20', '10', true, 'L'), row('', '', false, 'R'), row('20', '9', true, 'L'), row('', '', false, 'R'), row('', '', false, 'L'), row('', '', false, 'R')]);
  });

  it('goes back to one side only while the right is empty', () => {
    const left = sided('10', '', '9', '');
    syncRows(left, 2, false);
    expect(left).toEqual([row('20', '10', true), row('20', '9', true)]);
    const both = sided('10', '10', '', '');
    syncRows(both, 2, false);
    expect(both).toEqual(sided('10', '10', '', ''));
  });

  it('never drops a pair with anything logged', () => {
    const rows = sided('10', '10', '', '8');
    syncRows(rows, 1, true);
    expect(rows).toHaveLength(4);
  });

  it('survives a save and a reload, with the choices of the exercise', () => {
    const data = migrate({ sessions: [] });
    const day = data.routines[0].days[0];
    const draft = { id: 'd', date: '', routineId: 'rutina-03', dayId: day.id, entries: {} as Record<string, SetLog[]> };
    data.exercises['hack-squat'].unilateral = true;
    data.exercises['hack-squat'].sideOrder = 'block';
    syncDraft(draft, day, data.exercises);
    expect(draft.entries['hack-squat']).toHaveLength(8);
    expect(draft.entries['smith-bulgarian']).toHaveLength(6);
    expect(draft.entries['lying-leg-curl']).toHaveLength(3);
    data.drafts.k = draft;
    const again = migrate(JSON.parse(JSON.stringify(data)));
    expect(Object.values(again.drafts)[0].entries).toEqual(draft.entries);
    expect(again.exercises['hack-squat']).toMatchObject({ unilateral: true, sideOrder: 'block' });
  });
});

describe('order and rest', () => {
  it('alternates sides, resting once both are done', () => {
    const sets = sided('10', '', '', '');
    expect(rowOrder(sets, 'alternate')).toEqual([0, 1, 2, 3]);
    expect(nextRow(sets, 'alternate')).toBe(1);
    expect(restsAfter(sets, 0, 'alternate')).toBe(false);
    sets[1].done = true;
    expect(restsAfter(sets, 1, 'alternate')).toBe(true);
    expect(restsAfter(sided('', '10'), 1, 'alternate')).toBe(false);
  });

  it('does a whole side first, resting after every set', () => {
    const sets = sided('10', '', '', '');
    expect(rowOrder(sets, 'block')).toEqual([0, 2, 1, 3]);
    expect(nextRow(sets, 'block')).toBe(2);
    expect(restsAfter(sets, 0, 'block')).toBe(true);
    expect(nextRow(sided('1', '1'), 'block')).toBe(-1);
  });

  it('leaves the other exercises as they were', () => {
    const sets = [row('20', '10', true), row()];
    expect(nextRow(sets, 'block')).toBe(1);
    expect(restsAfter(sets, 0, 'alternate')).toBe(true);
  });
});

describe('last time', () => {
  it('compares each side with itself, or with the only one there was', () => {
    const old = [row('20', '10'), row('20', '9')];
    const now = sided('', '', '', '');
    expect([0, 1, 2, 3].map((i) => previousSet(old, now, i)?.reps)).toEqual(['10', '10', '9', '9']);
    expect([0, 1].map((i) => previousSet(sided('10', '8'), now, i)?.reps)).toEqual(['10', '8']);
    expect([0, 1].map((i) => previousSet(sided('10', '8', '9', '7'), [row(), row()], i)?.reps)).toEqual(['10', '9']);
    expect(previousSet(undefined, now, 0)).toBeUndefined();
  });

  it('tells the sides apart only when they differ', () => {
    expect(formatSets(sided('10', '10', '9', '9'))).toBe('20 kg · 10/9 por lado');
    expect(formatSets(sided('10', '8', '9', '7'))).toBe('Izq 20 kg · 10/9 · Der 20 kg · 8/7');
    expect(formatSets(sided('10', ''))).toBe('Izq 20 kg · 10');
    expect(formatSets([row('60', '8'), row('55', '8')])).toBe('60×8 · 55×8');
  });

  it('raises the weight only when both sides reach the top', () => {
    const goal = { sets: 2, reps: '8-10' };
    expect(shouldRaiseWeight(goal, sided('10', '10', '10', '10'))).toBe(true);
    expect(shouldRaiseWeight(goal, sided('10', '10', '10', '9'))).toBe(false);
    expect(shouldRaiseWeight(goal, sided('10', '10'))).toBe(false);
    expect(shouldRaiseWeight(goal, [row('20', '10'), row('20', '10')])).toBe(true);
  });
});

describe('nextWeight', () => {
  const rows = (...weights: string[]) => weights.map((weight) => ({ weight, reps: '10', done: true }));
  it('adds a step to the heaviest set', () => {
    expect(nextWeight(rows('60', '57,5'), 2.5)).toBe('62,5');
    expect(nextWeight(rows('20'), 2)).toBe('22');
  });
  it('takes help away in assisted exercises, down to none', () => {
    expect(nextWeight(rows('30', '25'), 5, true)).toBe('20');
    expect(nextWeight(rows('2'), 5, true)).toBe('0');
  });
  it('has nothing to suggest without weights', () => {
    expect(nextWeight(rows('', ''), 2.5)).toBeUndefined();
  });
});

describe('what a set still needs before it can be ticked', () => {
  it('asks for the weight first, then the reps', () => {
    expect(missingField(row(), false)).toBe('weight');
    expect(missingField(row('60'), false)).toBe('reps');
    expect(missingField(row(' ', ' '), false)).toBe('weight');
  });

  it('goes straight to the reps when the exercise is done without weight', () => {
    expect(missingField(row(), true)).toBe('reps');
  });

  it('needs nothing once there are reps, with or without weight', () => {
    expect(missingField(row('60', '8'), false)).toBeUndefined();
    expect(missingField(row('', '8'), false)).toBeUndefined();
  });
});
