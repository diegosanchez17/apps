import { describe, expect, it } from 'vitest';
import { dateRange, dayCount, formatDay, formatRange, yearOf } from './dates';

describe('dates', () => {
  it('builds inclusive ranges', () => {
    expect(dateRange('2027-05-12', '2027-05-15')).toEqual(['2027-05-12', '2027-05-13', '2027-05-14', '2027-05-15']);
    expect(dateRange('2027-02-27', '2027-03-01')).toHaveLength(3);
    expect(dateRange('2027-03-27', '2027-03-29')).toHaveLength(3); // DST change in Spain
    expect(dateRange('2027-05-15', '2027-05-12')).toEqual([]);
    expect(dateRange('', '2027-05-12')).toEqual([]);
  });
  it('counts days', () => {
    expect(dayCount('2027-05-12', '2027-05-15')).toBe(4);
    expect(dayCount(undefined, '2027-05-15')).toBe(0);
    expect(dayCount('2027-05-15', '2027-05-12')).toBe(0);
  });
  it('formats in Spanish', () => {
    expect(formatDay('2027-05-12')).toBe('mié 12 may');
    expect(formatRange('2027-05-12', '2027-05-15')).toBe('12–15 may 2027');
    expect(formatRange('2027-04-28', '2027-05-02')).toBe('28 abr – 2 may 2027');
    expect(formatRange('2026-12-28', '2027-01-03')).toBe('28 dic 2026 – 3 ene 2027');
    expect(formatRange('2027-05-12')).toBe('12 may 2027');
    expect(formatRange()).toBe('Sin fechas');
    expect(yearOf('2027-05-12')).toBe(2027);
    expect(yearOf()).toBeNull();
  });
});
