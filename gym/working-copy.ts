// The editors of routines and exercises work on a copy of the data; only «Listo» takes the changes to the real one.

import { findRoutine, isExerciseInUse, type ExerciseDef, type GymData } from './data';

export interface WorkingCopy {
  // Routines and catalog are its own; everything else is the real one, only to be read.
  data: GymData;
  // The catalog as it was when the copy was made.
  catalog: Map<string, string>;
}

export const workingCopy = (data: GymData): WorkingCopy => ({
  data: { ...data, routines: structuredClone(data.routines), exercises: structuredClone(data.exercises) },
  catalog: new Map(Object.values(data.exercises).map((def) => [def.id, JSON.stringify(def)])),
});

// Catalog entries to keep: the ones changed, and the new ones that ended up in a routine.
export const changedDefs = ({ data, catalog }: WorkingCopy): ExerciseDef[] =>
  Object.values(data.exercises).filter((def) =>
    catalog.has(def.id) ? catalog.get(def.id) !== JSON.stringify(def) : isExerciseInUse(data, def.id));

export function saveDefs(copy: WorkingCopy, target: GymData): void {
  for (const def of changedDefs(copy)) target.exercises[def.id] = def;
}

// Takes one routine (new or not) and the catalog entries it changed.
export function saveRoutine(copy: WorkingCopy, routineId: string, target: GymData): void {
  const routine = findRoutine(copy.data, routineId);
  if (!routine) return;
  saveDefs(copy, target);
  const at = target.routines.findIndex(({ id }) => id === routineId);
  if (at < 0) target.routines.push(routine);
  else target.routines[at] = routine;
}
