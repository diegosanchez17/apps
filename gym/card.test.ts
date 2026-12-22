import { describe, expect, it } from 'vitest';
import { cardFrom, lastTrained, liveStreak, readCard, type Card } from './card';
import { DEFAULT_CHARACTER } from './character';
import { migrate, type Session } from './data';

const now = new Date(2026, 11, 10, 18).getTime(); // A Thursday.
const session = (date: Date, i = 0): Session => ({ id: `s${i}`, date: date.toISOString(), routineId: 'r', dayId: 'd', entries: {} });
const dataWith = (dates: Date[]) => { const data = migrate({}); data.sessions = dates.map(session); return data; };
const card = (over: Partial<Card> = {}): Card => ({ character: null, name: null, level: 8, streak: 5, last_workout: '2026-12-10', ...over });

describe('cardFrom', () => {
  it('starts empty', () => {
    expect(cardFrom(migrate({}), now)).toEqual({ character: null, name: null, level: 1, streak: 0, last_workout: null });
  });

  it('takes the level, the streak and the day of the newest workout, whatever their order', () => {
    const days = [3, 9, 1, 2, 4, 7, 8, 5].map((day) => new Date(2026, 11, day, 10));
    expect(cardFrom(dataWith(days), now)).toMatchObject({ level: 4, streak: 2, last_workout: '2026-12-09' });
  });

  it('keeps the local day of a workout close to midnight', () => {
    expect(cardFrom(dataWith([new Date(2026, 11, 9, 23, 30)]), now).last_workout).toBe('2026-12-09');
    expect(cardFrom(dataWith([new Date(2026, 11, 9, 0, 10)]), now).last_workout).toBe('2026-12-09');
  });

  it('holds nothing but what friends see', () => {
    const data = dataWith([new Date(2026, 11, 9, 10)]);
    data.character = { ...DEFAULT_CHARACTER };
    data.characterName = 'Kiko';
    expect(Object.keys(cardFrom(data, now)).sort()).toEqual(['character', 'last_workout', 'level', 'name', 'streak']);
    expect(cardFrom(data, now)).toMatchObject({ character: DEFAULT_CHARACTER, name: 'Kiko' });
  });
});

describe('readCard', () => {
  it('gives null for what is not a card', () => {
    expect(readCard(null)).toBeNull();
    expect(readCard('x')).toBeNull();
    expect(readCard([])).toBeNull();
  });

  it('repairs whatever comes broken or from a newer version', () => {
    const read = readCard({ character: { ...DEFAULT_CHARACTER, hair: 'del-futuro' }, name: '  Un nombre larguísimo ', level: 'a', streak: -3, last_workout: 'ayer' })!;
    expect(read.character!.hair).toBe(DEFAULT_CHARACTER.hair);
    expect(read.name!.length).toBeLessThanOrEqual(12);
    expect(read).toMatchObject({ level: 1, streak: 0, last_workout: null });
    expect(readCard({ last_workout: '2026-99-99' })!.last_workout).toBeNull();
  });
});

describe('lastTrained', () => {
  it('counts the days since the last workout', () => {
    expect(lastTrained(card(), now)).toBe('Hoy');
    expect(lastTrained(card({ last_workout: '2026-12-09' }), now)).toBe('Ayer');
    expect(lastTrained(card({ last_workout: '2026-11-25' }), now)).toBe('Hace 15 días');
    expect(lastTrained(card({ last_workout: null }), now)).toBe('Aún sin entrenar');
  });
});

describe('liveStreak', () => {
  it('holds this week and the last one, from two weeks on', () => {
    expect(liveStreak(card(), now)).toBe(5);
    expect(liveStreak(card({ last_workout: '2026-12-01' }), now)).toBe(5);
    expect(liveStreak(card({ last_workout: '2026-11-26' }), now)).toBe(0);
    expect(liveStreak(card({ streak: 1 }), now)).toBe(0);
    expect(liveStreak(card({ last_workout: null }), now)).toBe(0);
  });
});
