import { describe, expect, it } from 'vitest';
import { migrate, type SetLog } from './data';
import {
  cleanNumber, dayLabel, durationFrom, fillFromLast, hintsFor, lastBefore, lastLine, resizeRows, shiftDays, weightAbove, withDay,
} from './session-form';

const set = (weight: string, reps: string, side?: 'L' | 'R'): SetLog => ({ weight, reps, done: !!(weight || reps), ...(side && { side }) });

describe('past workout form', () => {
  it('names the day relative to today', () => {
    expect(dayLabel('2026-12-17', '2026-12-17')).toBe('Hoy');
    expect(dayLabel('2026-12-16', '2026-12-17')).toBe('Ayer');
    expect(dayLabel('2026-12-07', '2026-12-17')).toBe('Lunes, 7 dic');
    expect(shiftDays('2026-03-01', -1)).toBe('2026-02-28');
  });

  it('keeps the time of an edited workout and puts a new one at 18:00', () => {
    const kept = new Date(withDay(new Date(2026, 11, 3, 9, 30).toISOString(), '2026-12-05'));
    expect([kept.getDate(), kept.getHours(), kept.getMinutes()]).toEqual([5, 9, 30]);
    expect(new Date(withDay(undefined, '2026-12-05')).getHours()).toBe(18);
  });

  it('finds the last time before the date, leaving out the workout being edited', () => {
    const data = migrate({ sessions: [] });
    data.sessions = [
      { id: 'a', date: new Date(2026, 11, 1, 18).toISOString(), routineId: 'r', dayId: 'd', entries: { bench: [set('60', '8')] } },
      { id: 'b', date: new Date(2026, 11, 8, 18).toISOString(), routineId: 'r', dayId: 'd', entries: { bench: [set('', '')] } },
      { id: 'c', date: new Date(2026, 11, 10, 18).toISOString(), routineId: 'r', dayId: 'd', entries: { bench: [set('65', '6')] } },
    ];
    expect(lastBefore(data, 'bench', '2026-12-12')?.sets[0].weight).toBe('65');
    expect(lastBefore(data, 'bench', '2026-12-12', 'c')?.sets[0].weight).toBe('60');
    expect(lastBefore(data, 'bench', '2026-12-10')?.sets[0].weight).toBe('60');
    expect(lastBefore(data, 'bench', '2026-12-01')).toBeUndefined();
  });

  it('fills only empty rows from last time, across one side and both sides', () => {
    const rows = [set('70', '5'), set('', ''), set('', '')];
    expect(fillFromLast(rows, [set('60', '8'), set('60', '7')])).toBe(1);
    expect(rows.map((row) => `${row.weight}x${row.reps}`)).toEqual(['70x5', '60x7', 'x']);
    const sided = [set('', '', 'L'), set('', '', 'R')];
    fillFromLast(sided, [set('20', '10')]);
    expect(sided.map((row) => row.reps)).toEqual(['10', '10']);
    expect(hintsFor([set('', ''), set('', '')], [set('50', '9')])).toEqual([{ weight: '50', reps: '9' }, { weight: '', reps: '' }]);
  });

  it('repeats the weight above on the same side', () => {
    expect(weightAbove([set('60', '8'), set('', ''), set('', '')], 2)).toBe('60');
    expect(weightAbove([set('20', '8', 'L'), set('22', '8', 'R'), set('', '', 'L'), set('', '', 'R')], 3)).toBe('22');
    expect(weightAbove([set('', '8')], 0)).toBe('');
  });

  it('sums last time up in one line', () => {
    expect(lastLine([set('60', '8'), set('60', '8'), set('65', '5')])).toBe('60 × 8, 8 · 65 × 5');
    expect(lastLine([set('20', '10', 'L'), set('20', '9', 'R')])).toBe('20 × 10/9');
    expect(lastLine([set('', '15'), set('', '12')])).toBe('15, 12 reps');
  });

  it('keeps fields to numbers and a sensible length', () => {
    expect(cleanNumber('62.5kg', true)).toBe('62,5');
    expect(cleanNumber('1,2,3', true)).toBe('1,23');
    expect(cleanNumber('8 reps', false)).toBe('8');
    expect(durationFrom('55')).toBe(3300);
    expect(durationFrom('')).toBeUndefined();
    expect(durationFrom('999')).toBeUndefined();
  });

  it('adds and removes whole sets, both sides at once, keeping at least one', () => {
    const rows = [set('', '', 'L'), set('', '', 'R')];
    expect(resizeRows(rows, 1, 10)).toBe(true);
    expect(rows.map((row) => row.side)).toEqual(['L', 'R', 'L', 'R']);
    expect(resizeRows(rows, -1, 10)).toBe(true);
    expect(resizeRows(rows, -1, 10)).toBe(false);
    expect(resizeRows([set('', '')], 1, 1)).toBe(false);
  });
});
