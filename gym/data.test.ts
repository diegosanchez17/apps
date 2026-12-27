import { describe, expect, it } from 'vitest';
import {
  activeRoutine, activateRoutine, addDay, addExercise, createExerciseDef, createRoutine, draftKey, duplicateRoutine,
  exerciseName, findDay, findExerciseIndex, formatDuration, insertExercise, isBlankStart, isExerciseInUse, markSetDone, markSetUndone, migrate, moveExercise,
  nextDayId, normalizeName, removeExercise, removeRoutine, replaceExercise, sessionDuration,
  setsToday, syncDraft,
  type GymData, type Session,
} from './data';
import { isUnilateral } from './sides';

const set = { weight: '80', reps: '8', done: true };

describe('a new account', () => {
  it('starts from scratch: no days, no exercises, no workouts', () => {
    const data = migrate({});
    expect(activeRoutine(data).days).toEqual([]);
    expect(data.exercises).toEqual({});
    expect(data.sessions).toEqual([]);
    expect(isBlankStart(data)).toBe(true);
    expect(isBlankStart(migrate(JSON.parse(JSON.stringify(data))))).toBe(true);
  });

  it('is no longer blank once its routine has a day', () => {
    const data = migrate({});
    addDay(data, activeRoutine(data).id);
    expect(isBlankStart(data)).toBe(false);
  });

  it('leaves the accounts that already have the old starting routine as they are', () => {
    const old = migrate({ sessions: [] });
    expect(activeRoutine(old).name).toBe('Rutina 03');
    expect(migrate(JSON.parse(JSON.stringify(old)))).toEqual(old);
    expect(isBlankStart(old)).toBe(false);
  });
});

describe('session duration', () => {
  const s = (startedAt?: string, lastSetAt?: string) => ({ startedAt, lastSetAt });

  it('measures from the first to the last ticked set', () => {
    expect(sessionDuration(s('2026-12-10T10:00:00.000Z', '2026-12-10T10:52:30.000Z'))).toBe(3150);
  });

  it('drops missing, negative and over-4h durations', () => {
    expect(sessionDuration(s(undefined, '2026-12-10T10:00:00.000Z'))).toBeUndefined();
    expect(sessionDuration(s('nope', '2026-12-10T10:00:00.000Z'))).toBeUndefined();
    expect(sessionDuration(s('2026-12-10T10:00:00.000Z', '2026-12-10T09:59:00.000Z'))).toBeUndefined();
    expect(sessionDuration(s('2026-12-09T19:00:00.000Z', '2026-12-10T10:00:00.000Z'))).toBeUndefined();
    expect(sessionDuration(s('2026-12-10T10:00:00.000Z', '2026-12-10T14:00:00.000Z'))).toBe(14_400);
  });

  it('markSetDone keeps the first start and moves the end', () => {
    const draft = { id: 'd', date: '', routineId: 'r', dayId: 'd', entries: {} } as Session;
    markSetDone(draft, new Date('2026-12-10T10:00:00.000Z'));
    markSetDone(draft, new Date('2026-12-10T10:40:00.000Z'));
    expect(draft.startedAt).toBe('2026-12-10T10:00:00.000Z');
    expect(draft.lastSetAt).toBe('2026-12-10T10:40:00.000Z');
  });

  it('never rounds 59:59 and a bit up to a full hour', () => {
    expect(sessionDuration(s('2026-12-10T10:00:00.000Z', '2026-12-10T10:59:59.600Z'))).toBe(3599);
  });

  it('forgets the start once no set is ticked any more', () => {
    const draft = { id: 'd', date: '', routineId: 'r', dayId: 'd', entries: { a: [{ weight: '', reps: '', done: false }] } } as Session;
    draft.startedAt = '2026-12-10T09:00:00.000Z';
    draft.lastSetAt = '2026-12-10T09:00:00.000Z';
    markSetUndone(draft);
    expect(draft).not.toHaveProperty('startedAt');
    expect(draft).not.toHaveProperty('lastSetAt');
  });

  it('keeps the start while some set is still ticked', () => {
    const draft = { id: 'd', date: '', routineId: 'r', dayId: 'd', entries: { a: [{ weight: '', reps: '', done: true }] } } as Session;
    draft.startedAt = '2026-12-10T09:00:00.000Z';
    markSetUndone(draft);
    expect(draft.startedAt).toBe('2026-12-10T09:00:00.000Z');
  });

  it('formats durations', () => {
    expect(formatDuration(0)).toBe('<1 min');
    expect(formatDuration(59)).toBe('<1 min');
    expect(formatDuration(3150)).toBe('52 min');
    expect(formatDuration(3599)).toBe('59 min');
    expect(formatDuration(3600)).toBe('1 h 00 min');
    expect(formatDuration(3900)).toBe('1 h 05 min');
  });

  it('migration keeps valid timing fields and drops corrupt ones', () => {
    const base = { id: 'a', date: '2026-12-10T11:00:00.000Z', routineId: 'rutina-03', dayId: 'push', entries: {} };
    const data = migrate({ version: 2, routines: [], drafts: {}, exercises: {}, activeRoutineId: 'rutina-03', sessions: [
      { ...base, startedAt: '2026-12-10T10:00:00.000Z', lastSetAt: '2026-12-10T10:52:00.000Z', durationSeconds: 3120 },
      { ...base, id: 'b', startedAt: 'nope', lastSetAt: 42, durationSeconds: '52' },
      { ...base, id: 'c', durationSeconds: 99_999 },
    ] });
    expect(data.sessions[0].durationSeconds).toBe(3120);
    expect(data.sessions[0].startedAt).toBe('2026-12-10T10:00:00.000Z');
    expect(data.sessions[0].lastSetAt).toBe('2026-12-10T10:52:00.000Z');
    expect(data.sessions[1]).not.toHaveProperty('startedAt');
    expect(data.sessions[1]).not.toHaveProperty('lastSetAt');
    expect(data.sessions[1]).not.toHaveProperty('durationSeconds');
    expect(data.sessions[2]).not.toHaveProperty('durationSeconds');
  });
});

describe('gym data migration', () => {
  it('keeps a workout block, dropping unknown games', () => {
    const data = migrate({
      version: 2, sessions: [], routines: [], activeRoutineId: 'rutina-03', exercises: {},
      drafts: { x: { id: 'd', date: '', routineId: 'rutina-03', dayId: 'quads', entries: {}, block: ['flow', 'bogus', 'pairs'] } },
    });
    expect(Object.values(data.drafts)[0].block).toEqual(['pairs', 'flow']);
  });

  it('migrates empty storage to seed', () => {
    const data = migrate({ sessions: [], drafts: {} });
    expect(data.version).toBe(2);
    expect(data.activeRoutineId).toBe('rutina-03');
    expect(data.routines).toHaveLength(1);
    expect(activeRoutine(data).days).toHaveLength(4);
    expect(data.exercises.bench.name).toBe('Press banca plano con barra');
  });

  it('migrates legacy backup with draft and demo sessions', () => {
    const data = migrate({
      sessions: [
        { id: 'a', date: '2026-11-01T10:00:00.000Z', dayId: 'push', entries: { bench: [set] } },
        { id: 'b', date: '2026-11-02T10:00:00.000Z', dayId: 'push', entries: {}, demo: true },
      ],
      drafts: {},
      draft: { id: 'd', date: '', dayId: 'quads', entries: { 'hack-squat': [set] } },
    });
    expect(data.sessions).toHaveLength(1);
    expect(data.sessions[0].routineId).toBe('rutina-03');
    expect(data.sessions[0].day?.name).toBe('Empuje');
    expect(data.drafts[draftKey('rutina-03', 'quads')]).toBeDefined();
    expect(data.drafts[draftKey('rutina-03', 'quads')].routineId).toBe('rutina-03');
  });

  it('rekeys legacy drafts keyed by day id', () => {
    const data = migrate({ sessions: [], drafts: { pull: { id: 'd', date: '', dayId: 'pull', entries: {} } } });
    expect(Object.keys(data.drafts)).toEqual(['rutina-03:pull']);
  });

  it('unknown exercise ids get provisional catalog entries', () => {
    const data = migrate({
      sessions: [{ id: 'a', date: '2026-10-01T10:00:00.000Z', dayId: 'push', entries: { 'incline-db-press': [set] } }],
      drafts: {},
    });
    expect(data.exercises['incline-db-press'].name).toBe('incline-db-press');
    expect(exerciseName(data, 'incline-db-press')).toBe('incline-db-press');
  });

  it('is idempotent', () => {
    const raw = {
      sessions: [{ id: 'a', date: '2026-10-01T10:00:00.000Z', dayId: 'push', entries: { x: [set] } }],
      drafts: {},
      draft: { id: 'd', date: '', dayId: 'quads', entries: {} },
    };
    const once = migrate(raw);
    expect(migrate(once)).toEqual(once);
  });

  it('migrates a realistic v1 localStorage payload (parsed from JSON) and stays idempotent', () => {
    const stored = JSON.stringify({
      sessions: [
        { id: 's1', date: '2026-10-05T17:30:00.000Z', dayId: 'push', entries: { bench: [set, { weight: '82.5', reps: '6', done: true }] } },
        { id: 's2', date: '2026-10-07T17:30:00.000Z', dayId: 'pull', entries: { 'old-curl': [set] } },
        { id: 'demo1', date: '2026-09-01T10:00:00.000Z', dayId: 'quads', entries: { 'hack-squat': [set] }, demo: true },
      ],
      drafts: {
        glutes: { id: 'dg', date: '2026-10-09T09:00:00.000Z', dayId: 'glutes', entries: { 'hack-squat': [{ weight: '100', reps: '10', done: false }] } },
      },
      draft: { id: 'dq', date: '2026-10-10T09:00:00.000Z', dayId: 'quads', entries: { 'hack-squat': [set] } },
    });
    const data = migrate(JSON.parse(stored));

    expect(data.sessions.map((s) => s.id)).toEqual(['s1', 's2']);
    expect(data.sessions.every((s) => s.routineId === 'rutina-03')).toBe(true);
    expect(data.sessions[0].day?.name).toBe('Empuje');
    expect(Object.keys(data.drafts).sort()).toEqual([draftKey('rutina-03', 'glutes'), draftKey('rutina-03', 'quads')]);
    expect(data.drafts[draftKey('rutina-03', 'glutes')].routineId).toBe('rutina-03');
    expect(data.exercises['old-curl']).toEqual({ id: 'old-curl', name: 'old-curl' });

    const again = migrate(JSON.parse(JSON.stringify(data)));
    expect(again).toEqual(data);
  });

  it('accepts v2 data untouched', () => {
    const base = migrate({ sessions: [], drafts: {} });
    const other = {
      id: 'r2', name: 'Otra', createdAt: '2027-01-01T00:00:00.000Z', activatedAt: '2027-01-02T00:00:00.000Z',
      days: [{ id: 'd1', name: 'Día 1', focus: 'Todo', color: '#fff', exercises: [{ exerciseId: 'bench', sets: 3, reps: '10', restSeconds: 90 }] }],
    };
    const v2: GymData = {
      ...base,
      routines: [...base.routines, other],
      activeRoutineId: 'r2',
      sessions: [{ id: 's', date: '2027-01-03T00:00:00.000Z', routineId: 'r2', dayId: 'd1', entries: { bench: [set] }, day: { name: 'Día 1', color: '#fff' } }],
    };
    expect(migrate(v2)).toEqual(v2);
    expect(findDay(v2, 'r2', 'd1')?.name).toBe('Día 1');
    expect(activeRoutine(v2).id).toBe('r2');
  });
});

const fresh = (): GymData => migrate({ sessions: [], drafts: {} });
const session = (routineId: string, dayId: string, date: string): Session => ({ id: date, date, routineId, dayId, entries: {} });

describe('gym routine operations', () => {
  it('duplicateRoutine keeps exercise ids', () => {
    const data = fresh();
    const src = activeRoutine(data);
    const copy = duplicateRoutine(data, src.id);
    expect(copy.name).toBe('Rutina 03 (copia)');
    expect(copy.id).not.toBe(src.id);
    expect(copy.days.map((d) => d.id)).toEqual(src.days.map((d) => d.id));
    expect(copy.days[0].exercises.map((e) => e.exerciseId)).toEqual(src.days[0].exercises.map((e) => e.exerciseId));
    copy.days[0].exercises[0].sets = 99;
    expect(src.days[0].exercises[0].sets).not.toBe(99);
    expect(data.routines).toContain(copy);
  });

  it('removeRoutine archives when sessions exist', () => {
    const data = fresh();
    const other = createRoutine(data, 'Otra');
    data.sessions.push(session(other.id, other.days[0].id, '2026-12-01T00:00:00.000Z'));
    expect(removeRoutine(data, other.id)).toBe('archived');
    expect(other.archived).toBe(true);
    expect(data.routines).toContain(other);
  });

  it('removeRoutine deletes when unused', () => {
    const data = fresh();
    const other = createRoutine(data, 'Otra');
    data.drafts[draftKey(other.id, other.days[0].id)] = session(other.id, other.days[0].id, '');
    expect(removeRoutine(data, other.id)).toBe('deleted');
    expect(data.routines).not.toContain(other);
    expect(Object.keys(data.drafts)).toEqual([]);
  });

  it('removeRoutine throws on active', () => {
    const data = fresh();
    expect(() => removeRoutine(data, data.activeRoutineId)).toThrow();
    expect(data.routines).toHaveLength(1);
  });

  it('activateRoutine sets activatedAt and unarchives', () => {
    const data = fresh();
    const other = createRoutine(data, 'Otra');
    other.archived = true;
    activateRoutine(data, other.id);
    expect(data.activeRoutineId).toBe(other.id);
    expect(other.archived).toBeUndefined();
    expect(other.activatedAt).toBeDefined();
  });

  it('nextDayId ignores sessions from other routines', () => {
    const data = fresh();
    const r = activeRoutine(data);
    const [d0, d1] = r.days;
    expect(nextDayId(data)).toBe(d0.id);
    data.sessions.push(session(r.id, d0.id, '2026-12-01T00:00:00.000Z'));
    expect(nextDayId(data)).toBe(d1.id);
    data.sessions.push(session('other', r.days[3].id, '2026-12-02T00:00:00.000Z'));
    expect(nextDayId(data)).toBe(d1.id);
    data.sessions.push(session(r.id, r.days[3].id, '2026-12-03T00:00:00.000Z'));
    expect(nextDayId(data)).toBe(d0.id);
  });

  it('nextDayId keeps the day trained today until the real day changes', () => {
    const data = fresh();
    const r = activeRoutine(data);
    const [d0, d1, d2] = r.days;
    data.sessions.push(session(r.id, d0.id, new Date(2026, 11, 9, 18).toISOString()));
    data.sessions.push(session(r.id, d1.id, new Date(2026, 11, 10, 9).toISOString()));
    expect(nextDayId(data, new Date(2026, 11, 10, 23, 59))).toBe(d1.id);
    expect(nextDayId(data, new Date(2026, 11, 11, 0, 1))).toBe(d2.id);
  });

  it('nextDayId undefined for empty routine', () => {
    const data = fresh();
    activeRoutine(data).days = [];
    expect(nextDayId(data)).toBeUndefined();
  });

  it('addDay picks the first unused color', () => {
    const data = fresh();
    const r = createRoutine(data, 'Nueva');
    const day = addDay(data, r.id);
    expect(day.color).not.toBe(r.days[0].color);
    expect(new Set(r.days.map((d) => d.id)).size).toBe(2);
  });

  it('addExercise rejects duplicate in day', () => {
    const data = fresh();
    const r = createRoutine(data, 'Nueva');
    const ex = { exerciseId: 'bench', sets: 3, reps: '8', restSeconds: 90 };
    addExercise(data, r.id, r.days[0].id, ex);
    expect(() => addExercise(data, r.id, r.days[0].id, { ...ex })).toThrow();
    expect(r.days[0].exercises).toHaveLength(1);
  });

  it('replaceExercise keeps the row settings and rejects duplicates', () => {
    const data = fresh();
    const r = createRoutine(data, 'Nueva');
    const dayId = r.days[0].id;
    addExercise(data, r.id, dayId, { exerciseId: 'bench', sets: 4, reps: '6-8', restSeconds: 150, notes: 'Pausa' });
    addExercise(data, r.id, dayId, { exerciseId: 'dips', sets: 3, reps: '10', restSeconds: 90 });
    replaceExercise(data, r.id, dayId, 0, 'incline');
    expect(r.days[0].exercises[0]).toEqual({ exerciseId: 'incline', sets: 4, reps: '6-8', restSeconds: 150, notes: 'Pausa' });
    expect(() => replaceExercise(data, r.id, dayId, 0, 'dips')).toThrow();
    replaceExercise(data, r.id, dayId, 1, 'dips');
    expect(r.days[0].exercises[1].exerciseId).toBe('dips');
  });

  it('findExerciseIndex follows an exercise after an undo shifts the rows', () => {
    const data = fresh();
    const r = createRoutine(data, 'Nueva');
    const day = r.days[0];
    for (const id of ['a', 'b', 'c']) addExercise(data, r.id, day.id, { exerciseId: id, sets: 3, reps: '8', restSeconds: 90 });
    const removed = removeExercise(data, r.id, day.id, 0);
    expect(findExerciseIndex(day, 'c')).toBe(1);
    insertExercise(data, r.id, day.id, 0, removed);
    expect(findExerciseIndex(day, 'c')).toBe(2);
    expect(findExerciseIndex(day, 'a')).toBe(0);
    expect(findExerciseIndex(day, 'zzz')).toBe(-1);
  });

  it('normalizeName ignores case, accents and spaces', () => {
    expect(normalizeName('  Dominádas ÑU ')).toBe('dominadas nu');
  });

  it("createExerciseDef reuses 'press banca plano con barra' for 'Press Banca Plano con barra'", () => {
    const data = fresh();
    data.exercises.bench.name = 'press banca plano con barra';
    data.exercises.bench.hidden = true;
    const def = createExerciseDef(data, '  Press Banca Plano con barra ');
    expect(def.id).toBe('bench');
    expect(def.hidden).toBeFalsy();
    const accent = createExerciseDef(data, 'Fondos Pecho Ñ');
    expect(createExerciseDef(data, 'fondos pecho n')).toBe(accent);
    expect(createExerciseDef(data, 'Dominadas')).toBe(createExerciseDef(data, 'dominádas'));
  });

  it('isExerciseInUse checks all routines', () => {
    const data = fresh();
    expect(isExerciseInUse(data, 'bench')).toBe(true);
    expect(isExerciseInUse(data, 'nope')).toBe(false);
  });

  it('moveExercise reorders', () => {
    const data = fresh();
    const r = activeRoutine(data);
    const day = r.days[0];
    const ids = day.exercises.map((e) => e.exerciseId);
    moveExercise(data, r.id, day.id, 0, 2);
    expect(day.exercises.map((e) => e.exerciseId)).toEqual([ids[1], ids[2], ids[0], ...ids.slice(3)]);
  });
});

describe('syncDraft', () => {
  const full = { weight: '80', reps: '8', done: true };
  const empty = () => ({ weight: '', reps: '', done: false });
  const mkDay = (sets: number, ids = ['a']) => ({
    id: 'd', name: 'D', focus: '', color: '#fff',
    exercises: ids.map((exerciseId) => ({ exerciseId, sets, reps: '8', restSeconds: 60 })),
  });
  const mkDraft = (entries: Session['entries']): Session => ({ id: 'x', date: '', routineId: 'r', dayId: 'd', entries });

  it('pads and trims only empty rows', () => {
    const a = mkDraft({ a: [full, empty(), empty(), empty()] });
    syncDraft(a, mkDay(2));
    expect(a.entries.a).toEqual([full, empty()]);

    const b = mkDraft({ a: [full, full, empty(), full] });
    syncDraft(b, mkDay(2));
    expect(b.entries.a).toHaveLength(4);

    const c = mkDraft({ a: [full, empty(), empty()] });
    syncDraft(c, mkDay(5));
    expect(c.entries.a).toHaveLength(5);

    const d = mkDraft({ a: [full] });
    syncDraft(d, mkDay(3, ['a', 'n']));
    expect(d.entries.n).toEqual([empty(), empty(), empty()]);
  });
});

describe('workout extras', () => {
  it('adds or removes sets for one workout only', () => {
    const data = migrate({ sessions: [] });
    const day = data.routines[0].days[0];
    const draft = { id: 'x', date: '', routineId: data.routines[0].id, dayId: day.id, entries: {}, extraSets: { [day.exercises[0].exerciseId]: 2 } } as Session;
    syncDraft(draft, day, data.exercises);
    const id = day.exercises[0].exerciseId;
    expect(draft.entries[id]).toHaveLength((day.exercises[0].sets + 2) * (isUnilateral(data.exercises[id]) ? 2 : 1));
    expect(day.exercises[0].sets).toBe(4);
    expect(setsToday({ extraSets: { [id]: -9 } }, day.exercises[0])).toBe(1);
  });

  it('keeps notes and extra sets through a backup, dropping bad values', () => {
    const data = migrate({ version: 2, routines: migrate({ sessions: [] }).routines, activeRoutineId: 'rutina-03',
      sessions: [{ id: 'a', date: '2026-12-01T10:00:00.000Z', routineId: 'rutina-03', dayId: 'push', entries: {},
        note: '  Bien  ', notes: { bench: 'Hombro raro', bad: 4 }, extraSets: { bench: 1, ohp: 'x' }, edited: true }] });
    const [session] = data.sessions;
    expect(session.note).toBe('Bien');
    expect(session.notes).toEqual({ bench: 'Hombro raro' });
    expect(session.extraSets).toEqual({ bench: 1 });
    expect(session.edited).toBe(true);
    expect(session).not.toHaveProperty('stretched');
  });

  it('keeps the mark of the stretches, and only a true one', () => {
    const saved = (stretched: unknown): unknown => migrate({ version: 2, routines: migrate({ sessions: [] }).routines, activeRoutineId: 'rutina-03',
      sessions: [{ id: 'a', date: '2026-12-01T10:00:00.000Z', routineId: 'rutina-03', dayId: 'push', entries: {}, stretched }] }).sessions[0].stretched;
    expect(saved(true)).toBe(true);
    expect(saved('yes')).toBeUndefined();
  });
});
