import { describe, expect, it } from 'vitest';
import { daysSinceLast, greeting } from './buddy';
import { migrate, type GymData } from './data';
import { dressForSeason, DEFAULT_CHARACTER, isChristmas, isNewYearsNight, OPTIONS } from './character';
import { skyAt } from './plaza';

// Thursday 17 December 2026, in the evening. The seed routine has 4 days: 4 workouts a week.
const now = new Date(2026, 11, 17, 20).getTime();
const at = (month: number, day: number): string => new Date(2026, month, day, 18).toISOString();
const withSessions = (...dates: string[]): GymData => ({
  ...migrate({ sessions: [] }), sessions: dates.map((date, i) => ({ id: `s${i}`, date, routineId: 'rutina-03', dayId: 'push', entries: {} })),
});

describe('greeting', () => {
  it('counts calendar days since the last workout', () => {
    expect(daysSinceLast(withSessions(), now)).toBeUndefined();
    expect(daysSinceLast(withSessions(at(11, 17)), now)).toBe(0);
    expect(daysSinceLast(withSessions(at(11, 10), at(11, 15)), now)).toBe(2);
  });

  it('goes from glad to sad the longer it has been', () => {
    expect(greeting(withSessions(), now).mood).toBe('guino');
    expect(greeting(withSessions(at(11, 17)), now).mood).toBe('carcajada');
    expect(greeting(withSessions(at(11, 16)), now).mood).toBe('sonrisa');
    expect(greeting(withSessions(at(11, 15)), now).mood).toBe('picara');
    expect(greeting(withSessions(at(11, 13)), now)).toEqual({ mood: 'seria', text: 'Llevamos 4 días sin entrenar.' });
    expect(greeting(withSessions(at(11, 1)), now)).toEqual({ mood: 'triste', text: 'Te echo de menos… 16 días ya.' });
  });

  it('celebrates a full week', () => {
    expect(greeting(withSessions(at(11, 14), at(11, 15), at(11, 16), at(11, 17)), now).mood).toBe('enamorada');
    expect(greeting(withSessions(at(11, 14), at(11, 14), at(11, 15), at(11, 15)), now).text).toContain('Semana cumplida');
  });
});

describe('dressForSeason', () => {
  it('puts the Christmas hat on everyone from December to Twelfth Night, whatever they wear, except over a scarf or a turban', () => {
    expect(isChristmas(new Date(2026, 11, 1))).toBe(true);
    expect(isChristmas(new Date(2027, 0, 6))).toBe(true);
    expect(isChristmas(new Date(2027, 0, 7))).toBe(false);
    expect(isChristmas(new Date(2026, 10, 30))).toBe(false);
    const bare = { ...DEFAULT_CHARACTER, head: 'nada' };
    expect(dressForSeason(bare, new Date(2026, 11, 17)).head).toBe('navidad');
    for (const { id } of OPTIONS.head) {
      expect(dressForSeason({ ...bare, head: id }, new Date(2026, 11, 17)).head, id).toBe(id === 'panuelo' || id === 'turbante' ? id : 'navidad');
    }
    expect(dressForSeason({ ...bare, head: 'gorra' }, new Date(2027, 0, 7)).head).toBe('gorra');
    expect(dressForSeason(bare, new Date(2026, 6, 1)).head).toBe('nada');
  });

  it('changes it for a party hat on New Year’s Eve and New Year’s Day, and then back', () => {
    const at = (month: number, date: number, hour = 12) => dressForSeason({ ...DEFAULT_CHARACTER, head: 'gorra', item: 'cafe' }, new Date(month ? 2026 : 2027, month, date, hour));
    expect([at(11, 30), at(11, 31), at(0, 1), at(0, 2)].map(({ head }) => head)).toEqual(['navidad', 'nochevieja', 'nochevieja', 'navidad']);
    expect(dressForSeason({ ...DEFAULT_CHARACTER, head: 'turbante' }, new Date(2026, 11, 31)).head).toBe('turbante');
  });

  it('puts the grapes in every hand until that night is over', () => {
    const item = (date: Date) => dressForSeason({ ...DEFAULT_CHARACTER, item: 'nada' }, date).item;
    expect(item(new Date(2026, 11, 30, 23, 59))).toBe('nada');
    expect(item(new Date(2026, 11, 31, 0, 0))).toBe('uvas');
    expect(item(new Date(2027, 0, 1, 6, 59))).toBe('uvas');
    expect(item(new Date(2027, 0, 1, 7, 0))).toBe('nada');
  });

  it('has fireworks only that night, all of it under the night sky', () => {
    expect(isNewYearsNight(new Date(2026, 11, 31, 3))).toBe(false);
    expect(isNewYearsNight(new Date(2027, 0, 1, 22))).toBe(false);
    for (const date of [new Date(2026, 11, 31, 21), new Date(2026, 11, 31, 23, 59), new Date(2027, 0, 1, 0), new Date(2027, 0, 1, 6, 59)]) {
      expect(isNewYearsNight(date)).toBe(true);
      expect(skyAt(date.getTime())).toBe('noche');
    }
    expect(skyAt(new Date(2026, 11, 31, 20, 59).getTime())).not.toBe('noche');
  });
});
