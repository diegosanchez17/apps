import { describe, expect, it } from 'vitest';
import type { Session } from './data';
import { backupDue, backupLabel, shouldNudge, unsavedSessions } from './backup';

const at = (d: number, h = 10) => new Date(2026, 11, d, h).toISOString();
const now = new Date(2026, 11, 20, 18).getTime();
const s = (id: string, date: string): Session => ({ id, date, routineId: 'r', dayId: 'd', entries: {} });

describe('backup', () => {
  it('counts only workouts saved after the last copy', () => {
    expect(unsavedSessions([s('a', at(1)), s('b', at(10))], at(5)).map((x) => x.id)).toEqual(['b']);
    expect(unsavedSessions([s('a', at(1))], undefined)).toHaveLength(1);
  });

  it('is due once a workout has waited two weeks outside any copy', () => {
    expect(backupDue([s('a', at(10))], undefined, now)).toBe(false);
    expect(backupDue([s('a', at(6))], undefined, now)).toBe(true);
    expect(backupDue([s('a', at(6))], at(7), now)).toBe(false);
  });

  it('is due once ten workouts pile up, however recent', () => {
    const many = Array.from({ length: 10 }, (_, i) => s(`s${i}`, at(18, 8 + i)));
    expect(backupDue(many, undefined, now)).toBe(true);
    expect(backupDue(many.slice(1), undefined, now)).toBe(false);
  });

  it('nudges again only after a few days', () => {
    const old = [s('a', at(1))];
    expect(shouldNudge(old, undefined, undefined, now)).toBe(true);
    expect(shouldNudge(old, undefined, at(19), now)).toBe(false);
    expect(shouldNudge(old, undefined, at(16), now)).toBe(true);
  });

  it('labels the last copy in calendar days', () => {
    expect(backupLabel(undefined, now)).toBe('Aún no has hecho ninguna copia.');
    expect(backupLabel(at(20, 8), now)).toBe('Última copia: hoy.');
    expect(backupLabel(at(19, 23), now)).toBe('Última copia: ayer.');
    expect(backupLabel(at(8), now)).toBe('Última copia: hace 12 días.');
  });
});
