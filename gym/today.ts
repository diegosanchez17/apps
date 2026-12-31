// Changes to the exercises of the workout under way only: one swapped for another, skipped or added. They live in the
// draft, as changes over the day of the routine (never a copy of it), so the routine stays as it is and an edit of it
// halfway through still shows. Pure, so it is tested on its own.

import { MAX_SETS_PER_EXERCISE, newExercise, setsToday, syncDraft, type ExerciseDef, type RoutineDay, type RoutineExercise, type Session, type SetLog } from './data';
import { goalFor, isTimed } from './timed';
import { isSided } from './sides';

export interface TodayChanges {
  // When the last change was made (ISO).
  at: string;
  // Exercises left as they are: skipped, or swapped for another one. They keep only the sets done.
  stopped?: string[];
  // Exercises that are not in the routine: right after the one they replaced, or at the end.
  extra?: { exercise: RoutineExercise; after?: string }[];
}

export interface TodayRow {
  exercise: RoutineExercise;
  extra: boolean;
  stopped: boolean;
  // Stopped with nothing done: it is listed, but it is not part of the workout.
  skipped: boolean;
}

function fixExercise(raw: unknown): RoutineExercise | undefined {
  const { exerciseId, sets, reps, restSeconds } = (raw && typeof raw === 'object' ? raw : {}) as Partial<RoutineExercise>;
  if (typeof exerciseId !== 'string' || !exerciseId || typeof reps !== 'string') return undefined;
  if (!Number.isInteger(sets) || sets! < 1 || sets! > MAX_SETS_PER_EXERCISE) return undefined;
  if (!Number.isFinite(restSeconds) || restSeconds! < 0) return undefined;
  return { exerciseId, sets: sets!, reps, restSeconds: restSeconds! };
}

// Only what makes sense of a stored draft; undefined when nothing is left.
export function fixToday(raw: unknown): TodayChanges | undefined {
  if (!raw || typeof raw !== 'object') return undefined;
  const { at, stopped, extra } = raw as Record<string, unknown>;
  if (typeof at !== 'string' || !Number.isFinite(Date.parse(at))) return undefined;
  const ids = Array.isArray(stopped) ? stopped.filter((id): id is string => typeof id === 'string') : [];
  const rows = Array.isArray(extra) ? extra.flatMap((item: { exercise?: unknown; after?: unknown } | null) => {
    const exercise = fixExercise(item?.exercise);
    return exercise ? [{ exercise, ...(typeof item?.after === 'string' && { after: item.after }) }] : [];
  }) : [];
  if (!ids.length && !rows.length) return undefined;
  return { at, ...(ids.length && { stopped: ids }), ...(rows.length && { extra: rows }) };
}

const isStopped = (draft: Session, id: string): boolean => !!draft.today?.stopped?.includes(id);
// One-sided exercises have two rows per set.
const setCount = (rows: readonly SetLog[]): number => (isSided(rows) ? Math.ceil(rows.length / 2) : rows.length);

// The exercises of this workout in order, the ones skipped too. One that was swapped before doing any set is left
// out: the one in its place says it all.
export function todayRows(day: RoutineDay, draft: Session): TodayRow[] {
  const list = day.exercises.map((exercise) => ({ exercise, extra: false }));
  const replaced = new Set<string>();
  for (const { exercise, after } of draft.today?.extra ?? []) {
    // The routine was edited meanwhile and has it now.
    if (list.some((item) => item.exercise.exerciseId === exercise.exerciseId)) continue;
    const at = after === undefined ? -1 : list.findIndex((item) => item.exercise.exerciseId === after);
    if (at >= 0) replaced.add(after!);
    list.splice(at < 0 ? list.length : at + 1, 0, { exercise, extra: true });
  }
  return list.flatMap(({ exercise, extra }): TodayRow[] => {
    const id = exercise.exerciseId;
    if (!isStopped(draft, id)) return [{ exercise, extra, stopped: false, skipped: false }];
    const sets = setCount(draft.entries[id] ?? []);
    if (sets) return [{ exercise: { ...exercise, sets }, extra, stopped: true, skipped: false }];
    return replaced.has(id) ? [] : [{ exercise, extra, stopped: true, skipped: true }];
  });
}

// The day as it is trained today: what the workout screen shows and counts.
export const todayDay = (day: RoutineDay, draft: Session): RoutineDay =>
  ({ ...day, exercises: todayRows(day, draft).filter((row) => !row.skipped).map((row) => row.exercise) });

const liveRow = (day: RoutineDay, draft: Session, id: string): TodayRow | undefined =>
  todayRows(day, draft).find((row) => row.exercise.exerciseId === id && !row.stopped);

// Leaves no empty lists behind, so a workout whose changes were all undone is like one never changed.
function tidy(draft: Session): void {
  const { today } = draft;
  if (!today) return;
  if (!today.stopped?.length) delete today.stopped;
  if (!today.extra?.length) delete today.extra;
  if (!today.stopped && !today.extra) delete draft.today;
}

// Brings the draft's rows in line with today's exercises. Changes from another day with no set done go: that workout
// never started, and next week's must be the one in the routine.
export function syncToday(draft: Session, day: RoutineDay, catalog: Record<string, ExerciseDef>, now: Date): void {
  const { today } = draft;
  const started = Object.values(draft.entries).flat().some((set) => set.done);
  if (today && !started && new Date(today.at).toDateString() !== now.toDateString()) {
    for (const { exercise } of today.extra ?? []) delete draft.entries[exercise.exerciseId];
    delete draft.today;
  }
  const live = todayRows(day, draft).filter((row) => !row.stopped).map((row) => row.exercise);
  syncDraft(draft, { ...day, exercises: live }, catalog);
}

// Drops the sets not done. A one-sided pair stays whole as soon as one of its sides is done.
function keepDone(rows: readonly SetLog[]): SetLog[] {
  if (!isSided(rows)) return rows.filter((set) => set.done);
  return rows.filter((_, index) => rows[index - (index % 2)]?.done || rows[index - (index % 2) + 1]?.done);
}

// An exercise is over for today with what it has. Returns whether it is still in the workout's lists: one that was
// only there for today and has nothing done just goes.
function stop(draft: Session, now: Date, id: string, extra: boolean): boolean {
  const today = draft.today ??= { at: '' };
  today.at = now.toISOString();
  const kept = keepDone(draft.entries[id] ?? []);
  if (extra && !kept.length) {
    delete draft.entries[id];
    if (draft.extraSets) {
      delete draft.extraSets[id];
      if (!Object.keys(draft.extraSets).length) delete draft.extraSets;
    }
    return false;
  }
  draft.entries[id] = kept;
  today.stopped = [...(today.stopped ?? []), id];
  return true;
}

export function resumeToday(draft: Session, id: string): void {
  if (!draft.today?.stopped) return;
  draft.today.stopped = draft.today.stopped.filter((item) => item !== id);
  tidy(draft);
}

// Something must be left to train: the only exercise can go just when it has sets done, which stay.
export function canSkip(draft: Session, day: RoutineDay, id: string): boolean {
  if (!liveRow(day, draft, id)) return false;
  return !!draft.entries[id]?.some((set) => set.done)
    || todayRows(day, draft).some((row) => !row.skipped && row.exercise.exerciseId !== id);
}

export function skipToday(draft: Session, day: RoutineDay, id: string, now: Date): void {
  if (!canSkip(draft, day, id)) return;
  if (!stop(draft, now, id, liveRow(day, draft, id)!.extra)) {
    draft.today!.extra = draft.today!.extra?.filter((item) => item.exercise.exerciseId !== id);
  }
  tidy(draft);
}

// `to` takes the place of `from` with its reps and rest, and the sets that were left to do. Going back to one that was
// in the workout before takes it up where it was.
export function swapToday(draft: Session, day: RoutineDay, from: string, to: string, now: Date, defs: Record<string, ExerciseDef> = {}): void {
  const row = liveRow(day, draft, from);
  if (!row || from === to || liveRow(day, draft, to)) return;
  const total = setsToday(draft, row.exercise);
  const stays = stop(draft, now, from, row.extra);
  const today = draft.today!;
  const extra = [...(today.extra ?? [])];
  const at = extra.findIndex((item) => item.exercise.exerciseId === from);
  const known = isStopped(draft, to);
  const next = {
    exercise: {
      exerciseId: to, sets: Math.max(1, total - (stays ? setCount(draft.entries[from]) : 0)),
      reps: isTimed(defs[from]) === isTimed(defs[to]) ? row.exercise.reps : goalFor(isTimed(defs[to]), row.exercise.reps), restSeconds: row.exercise.restSeconds,
    },
    ...(stays ? { after: from } : at >= 0 && extra[at].after !== undefined && { after: extra[at].after }),
  };
  if (!stays && at >= 0) extra.splice(at, 1, ...(known ? [] : [next]));
  else if (!known) extra.push(next);
  today.extra = extra;
  if (known) resumeToday(draft, to);
  tidy(draft);
}

// An exercise that is only there today keeps its own rest; those of the routine are changed in it.
export function restToday(draft: Session, id: string, restSeconds: number): boolean {
  const own = draft.today?.extra?.find((item) => item.exercise.exerciseId === id);
  if (own) own.exercise.restSeconds = restSeconds;
  return !!own;
}

export function addToday(draft: Session, day: RoutineDay, ids: readonly string[], now: Date, defs: Record<string, ExerciseDef> = {}): void {
  for (const id of ids) {
    if (isStopped(draft, id)) { resumeToday(draft, id); continue; }
    if (liveRow(day, draft, id)) continue;
    const today = draft.today ??= { at: '' };
    today.at = now.toISOString();
    today.extra = [...(today.extra ?? []), { exercise: { exerciseId: id, ...newExercise(defs[id]) } }];
  }
}

// Runs a change over the exercises `ids` and returns how to undo it: everything as it was, also what was typed. Once
// there is something new to lose (another change, or a set done in what came in), `otherwise` runs instead.
export function undoableToday(draft: Session, ids: readonly string[], change: () => void, otherwise: (draft: Session) => void): (draft: Session) => void {
  const state = (from: Session) => structuredClone({
    today: from.today,
    rows: ids.map((id) => ({ id, sets: from.entries[id], extra: from.extraSets?.[id] })),
  });
  const before = state(draft);
  change();
  const after = JSON.stringify(draft.today);
  return (now) => {
    const isNew = before.rows.some(({ id, sets }) => !sets && now.entries[id]?.some((set) => set.done));
    if (isNew || JSON.stringify(now.today) !== after) { otherwise(now); return; }
    if (before.today) now.today = before.today; else delete now.today;
    for (const { id, sets, extra } of before.rows) {
      if (sets) now.entries[id] = sets; else delete now.entries[id];
      if (extra !== undefined) now.extraSets = { ...now.extraSets, [id]: extra };
    }
  };
}
