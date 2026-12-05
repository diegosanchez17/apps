import { describe, expect, it } from 'vitest';
import { activeRoutine, draftKey, exerciseName, findDay, migrate, type GymData } from './data';

const set = { weight: '80', reps: '8', done: true };

describe('gym data migration', () => {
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
