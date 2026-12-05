import { describe, expect, it } from 'vitest';
import { migrate, removeDay, activeRoutine, type GymData, type Session } from './data';
import { findRecords, formatRestLabel, historyItems, sessionDay, volumeSeries } from './progress';

const sets = (...weights: string[]) => weights.map((weight) => ({ weight, reps: '8', done: true }));

function session(id: string, date: string, routineId: string, dayId: string, entries: Session['entries']): Session {
  return { id, date, routineId, dayId, entries };
}

function base(): GymData {
  return migrate({});
}

describe('historyItems', () => {
  it('lists entries not in the day', () => {
    const data = base();
    const s = session('a', '2026-12-01T10:00:00.000Z', 'rutina-03', 'push', {
      extra: sets('20'),
      ohp: sets('40'),
      bench: sets('60'),
      'pec-deck': [{ weight: '', reps: '', done: false }],
    });
    data.sessions.push(s);
    const items = historyItems(data, s);
    expect(items.map((i) => i.id)).toEqual(['bench', 'ohp', 'extra']);
    expect(items[0].name).toBe('Press banca plano con barra');
    expect(items[2].name).toBe('extra');
  });

  it('uses snapshot when day removed', () => {
    const data = base();
    const s = session('a', '2026-12-01T10:00:00.000Z', 'rutina-03', 'push', { bench: sets('60') });
    s.day = { name: 'Empuje', color: '#84cc16' };
    data.sessions.push(s);
    removeDay(data, 'rutina-03', 'push');
    expect(sessionDay(data, s)).toEqual({ name: 'Empuje', color: '#84cc16' });
    expect(historyItems(data, s).map((i) => i.id)).toEqual(['bench']);
    const orphan = session('b', '2026-12-02T10:00:00.000Z', 'rutina-03', 'push', {});
    expect(sessionDay(data, orphan).name).toBe('Día eliminado');
  });
});

describe('findRecords', () => {
  it('spans routines', () => {
    const data = base();
    data.routines.push({ id: 'r2', name: 'Otra', createdAt: '', days: [{ id: 'd1', name: 'Pecho', focus: '', color: '#3b82f6', exercises: [] }] });
    data.sessions.push(
      session('a', '2026-12-01T10:00:00.000Z', 'rutina-03', 'push', { bench: sets('60') }),
      session('b', '2026-12-08T10:00:00.000Z', 'r2', 'd1', { bench: sets('62.5') }),
    );
    const records = findRecords(data);
    expect(records).toHaveLength(1);
    expect(records[0].sessionId).toBe('b');
    expect(records[0].exercise).toEqual({ id: 'bench', name: 'Press banca plano con barra' });
    expect(records[0].day).toEqual({ name: 'Pecho', color: '#3b82f6' });
  });
});

describe('volume', () => {
  it('is per routine and day', () => {
    const data = base();
    const day = activeRoutine(data).days.find((d) => d.id === 'push')!;
    data.sessions.push(
      session('a', '2026-12-01T10:00:00.000Z', 'rutina-03', 'push', { bench: sets('60') }),
      session('b', '2026-12-02T10:00:00.000Z', 'other', 'push', { bench: sets('100') }),
      session('c', '2026-12-03T10:00:00.000Z', 'rutina-03', 'quads', { bench: sets('100') }),
      session('d', '2026-12-04T10:00:00.000Z', 'rutina-03', 'push', { bench: sets('70'), stray: sets('500') }),
    );
    expect(volumeSeries(data, 'rutina-03', day)).toEqual([
      { date: '2026-12-01T10:00:00.000Z', value: 480 },
      { date: '2026-12-04T10:00:00.000Z', value: 560 },
    ]);
  });
});

describe('formatRestLabel', () => {
  it('formats m:ss', () => {
    expect(formatRestLabel(150)).toBe('2:30');
    expect(formatRestLabel(60)).toBe('1:00');
    expect(formatRestLabel(75)).toBe('1:15');
  });
});
