import { describe, expect, it } from 'vitest';
import { addDay, addExercise, createExerciseDef, createRoutine, migrate, renameExercise, updateExercise } from './data';
import { changedDefs, saveRoutine, workingCopy } from './working-copy';

describe('Working copy of an editor', () => {
  it('leaves the real data alone until it is saved', () => {
    const data = migrate({ sessions: [] });
    const before = JSON.stringify(data);
    const routine = data.routines[0];
    const { exerciseId } = routine.days[0].exercises[0];
    const copy = workingCopy(data);
    updateExercise(copy.data, routine.id, routine.days[0].id, 0, { sets: 9 });
    renameExercise(copy.data, exerciseId, 'Otro nombre');
    addDay(copy.data, routine.id);
    expect(JSON.stringify(data)).toBe(before);
    saveRoutine(copy, routine.id, data);
    expect(data.routines[0].days[0].exercises[0].sets).toBe(9);
    expect(data.routines[0].days).toHaveLength(routine.days.length + 1);
    expect(data.exercises[exerciseId].name).toBe('Otro nombre');
  });

  it('adds a new routine only when saved', () => {
    const data = migrate({ sessions: [] });
    const copy = workingCopy(data);
    const created = createRoutine(copy.data, 'Nueva');
    expect(data.routines).toHaveLength(1);
    saveRoutine(copy, created.id, data);
    expect(data.routines.map(({ name }) => name)).toContain('Nueva');
  });

  it('keeps new exercises only if a routine uses them', () => {
    const data = migrate({ sessions: [] });
    const copy = workingCopy(data);
    const routine = copy.data.routines[0];
    expect(changedDefs(copy)).toEqual([]);
    createExerciseDef(copy.data, 'Sin usar');
    const used = createExerciseDef(copy.data, 'Usado');
    addExercise(copy.data, routine.id, routine.days[0].id, { exerciseId: used.id, sets: 3, reps: '8', restSeconds: 90 });
    expect(changedDefs(copy)).toEqual([used]);
    saveRoutine(copy, routine.id, data);
    const names = Object.values(data.exercises).map(({ name }) => name);
    expect(names).toContain('Usado');
    expect(names).not.toContain('Sin usar');
  });

  it('does not undo what changed elsewhere in the catalog', () => {
    const data = migrate({ sessions: [] });
    const copy = workingCopy(data);
    const { exerciseId } = data.routines[0].days[0].exercises[0];
    data.exercises[exerciseId].name = 'Nombre del banco';
    saveRoutine(copy, data.routines[0].id, data);
    expect(data.exercises[exerciseId].name).toBe('Nombre del banco');
  });
});
