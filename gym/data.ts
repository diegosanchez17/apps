// Gym data model (v2): routines and an exercise catalog, plus the migration from the pre-routines format.
// Pure and DOM-free so it can be unit-tested; gym/routine.ts only holds the seed used to migrate.

import { SEED_EXERCISES, SEED_ROUTINE } from './routine';

export interface SetLog {
  weight: string;
  reps: string;
  done: boolean;
}

export interface Session {
  id: string;
  date: string;
  routineId: string;
  dayId: string;
  // Copy of the day's name and color at save time, for when the day is later removed from its routine.
  day?: { name: string; color: string };
  entries: Record<string, SetLog[]>;
  demo?: boolean;
}

export interface ExerciseDef {
  id: string;
  name: string;
  hidden?: boolean;  // Hidden from the picker only; never affects history.
}

export interface RoutineExercise {
  exerciseId: string;
  sets: number;
  reps: string;
  restSeconds: number;
  notes?: string;
}

export interface RoutineDay {
  id: string;
  name: string;
  shortName?: string;
  focus: string;
  color: string;
  exercises: RoutineExercise[];
}

export interface Routine {
  id: string;
  name: string;
  createdAt: string;
  activatedAt?: string;
  archived?: boolean;
  days: RoutineDay[];
}

export interface GymData {
  version: 2;
  sessions: Session[];
  // One in-progress workout per (routine, day), so switching day tabs never loses what was typed.
  drafts: Record<string, Session>;
  exercises: Record<string, ExerciseDef>;
  routines: Routine[];
  activeRoutineId: string;
}

export const draftKey = (routineId: string, dayId: string): string => `${routineId}:${dayId}`;

export const findRoutine = (data: GymData, id: string): Routine | undefined =>
  data.routines.find((routine) => routine.id === id);

export function activeRoutine(data: GymData): Routine {
  return findRoutine(data, data.activeRoutineId) ?? data.routines[0];
}

export const findDay = (data: GymData, routineId: string, dayId: string): RoutineDay | undefined =>
  findRoutine(data, routineId)?.days.find((day) => day.id === dayId);

export const exerciseName = (data: GymData, id: string): string => data.exercises[id]?.name ?? id;

// Legacy (pre-routines) and v2 data share the same loose shape on load, so everything is optional here.
interface RawData {
  version?: number;
  sessions?: Partial<Session>[];
  drafts?: Record<string, Partial<Session>>;
  draft?: Partial<Session> | null;
  exercises?: Record<string, ExerciseDef>;
  routines?: Routine[];
  activeRoutineId?: string;
}

const seedDay = (dayId: string | undefined) => SEED_ROUTINE.days.find((day) => day.id === dayId);

function fixSession(raw: Partial<Session>, routineId: string): Session {
  const dayId = raw.dayId ?? '';
  const day = raw.day ?? (routineId === SEED_ROUTINE.id && seedDay(dayId)
    ? { name: seedDay(dayId)!.name, color: seedDay(dayId)!.color }
    : undefined);
  return { ...raw, id: raw.id ?? '', date: raw.date ?? '', routineId, dayId, entries: raw.entries ?? {}, ...(day && { day }) };
}

export function migrate(input: unknown): GymData {
  const raw = (input && typeof input === 'object' ? input : {}) as RawData;
  const isV2 = raw.version === 2 && Array.isArray(raw.routines) && raw.routines.length > 0;

  const routines = isV2 ? raw.routines! : [structuredClone(SEED_ROUTINE)];
  const activeRoutineId = isV2 && routines.some((r) => r.id === raw.activeRoutineId)
    ? raw.activeRoutineId!
    : (isV2 ? routines[0].id : SEED_ROUTINE.id);

  const exercises: Record<string, ExerciseDef> = isV2
    ? { ...raw.exercises }
    : Object.fromEntries(SEED_EXERCISES.map((exercise) => [exercise.id, { ...exercise }]));

  // Demo sessions were sample data from an old build; they are dropped, as before.
  const sessions = (raw.sessions ?? []).filter((session) => !session.demo)
    .map((session) => fixSession(session, session.routineId ?? SEED_ROUTINE.id));

  const drafts: Record<string, Session> = {};
  for (const [key, draft] of Object.entries(raw.drafts ?? {})) {
    if (isV2) { drafts[key] = fixSession(draft, draft.routineId ?? SEED_ROUTINE.id); continue; }
    const fixed = fixSession(draft, SEED_ROUTINE.id);
    drafts[draftKey(fixed.routineId, fixed.dayId || key)] = fixed;
  }
  if (raw.draft) {
    const fixed = fixSession(raw.draft, SEED_ROUTINE.id);
    drafts[draftKey(fixed.routineId, fixed.dayId)] ??= fixed;
  }

  // Exercise ids that no catalog entry knows (old routines already gone from the code) keep their data
  // under a provisional entry named after the id; the user can rename or hide it later.
  const referenced = [...sessions, ...Object.values(drafts)].flatMap((session) => Object.keys(session.entries));
  for (const id of referenced) exercises[id] ??= { id, name: id };

  return { version: 2, sessions, drafts, exercises, routines, activeRoutineId };
}
