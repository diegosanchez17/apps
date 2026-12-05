import { describe, expect, it } from 'vitest';
import { planDaySync } from './days';

describe('planDaySync', () => {
  it('plans creations, removals and conflicts', () => {
    const days = [{ id: 'a', date: '2027-05-12' }, { id: 'b', date: '2027-05-13' }, { id: 'c' }];
    expect(planDaySync(days, new Set(['b']), '2027-05-14', '2027-05-15'))
      .toEqual({ create: ['2027-05-14', '2027-05-15'], removeEmpty: ['a'], conflicts: ['b'] });
  });
  it('creates 4 days for 12–15 May', () => {
    expect(planDaySync([], new Set(), '2027-05-12', '2027-05-15').create).toHaveLength(4);
  });
  it('keeps existing days inside the range', () => {
    const days = [{ id: 'a', date: '2027-05-12' }];
    expect(planDaySync(days, new Set(), '2027-05-12', '2027-05-13'))
      .toEqual({ create: ['2027-05-13'], removeEmpty: [], conflicts: [] });
  });
});
