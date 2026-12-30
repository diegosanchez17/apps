import { describe, expect, it } from 'vitest';
import type { Card } from './card';
import { DEFAULT_CHARACTER } from './character';
import { migrate } from './data';
import type { Friend, FriendKind } from './friends';
import { daysSince, keepIds, labelOf, lineOf, meFrom, moodOf, peopleOf, pickIds, isBedtime, skyAt, type Person } from './plaza';

const now = new Date(2026, 11, 22, 12).getTime(); // A Tuesday.
const day = (ago: number): string => `2026-12-${String(22 - ago).padStart(2, '0')}`;
const card = (over: Partial<Card> = {}): Card => ({ character: null, name: null, level: 3, streak: 0, last_workout: null, ...over });
const person = (over: Partial<Card> | null, name = 'Marta'): Person => ({ id: 'm', name, isMe: false, character: DEFAULT_CHARACTER, card: over && card(over) });
const trained = (ago: number, streak = 0): Person => person({ last_workout: day(ago), streak });
const friend = (id: string, last: string | null, kind: FriendKind = 'friend'): Friend => ({ id, username: id, kind, card: card({ last_workout: last }) });
// Twenty friends, who trained last first, as fetchFriends gives them.
const twenty = Array.from({ length: 20 }, (_, i) => friend(`f${i}`, day(i)));

describe('how each one is', () => {
  it('follows the calendar days since the last workout', () => {
    expect([0, 1, 2, 3, 4, 5, 20].map((ago) => moodOf(trained(ago), now))).toEqual(['today', 'recent', 'recent', 'resting', 'resting', 'sad', 'sad']);
    expect(moodOf(person({}), now)).toBe('sad');
    expect(moodOf(person(null), now)).toBe('unknown');
  });

  it('counts a day ahead, from another time zone, as today', () => {
    expect(moodOf(person({ last_workout: '2026-12-23' }), now)).toBe('today');
    expect(daysSince('2026-12-23', now)).toBe(0);
  });

  it('changes at midnight, not a day later', () => {
    expect(moodOf(trained(0), new Date(2026, 11, 22, 23, 59).getTime())).toBe('today');
    expect(moodOf(trained(0), new Date(2026, 11, 23, 0, 1).getTime())).toBe('recent');
  });
});

describe('what each one says', () => {
  it('has a line for every state', () => {
    expect([0, 1, 2, 3, 6].map((ago) => lineOf(trained(ago), now))).toEqual([
      '¡Hoy ya está!', 'Entrené ayer.', 'Entrené hace 2 días.', 'Llevo 3 días de descanso.', 'Jo… 6 días sin entrenar.',
    ]);
    expect(lineOf(person({}), now)).toBe('Mi primer entreno está por llegar.');
    expect(lineOf(person(null), now)).toBe('Aún no he abierto la versión nueva.');
  });

  it('adds the streak from two weeks on, and never when sad', () => {
    expect(lineOf(trained(0, 5), now)).toBe('¡Hoy ya está! 5 semanas seguidas.');
    expect(lineOf(trained(0, 1), now)).toBe('¡Hoy ya está!');
    expect(lineOf(trained(6, 5), now)).toBe('Jo… 6 días sin entrenar.');
  });

  it('names the button with the state', () => {
    expect([0, 1, 3].map((ago) => labelOf(trained(ago), now))).toEqual(['Marta, ha entrenado hoy', 'Marta, entrenó ayer', 'Marta, entrenó hace 3 días']);
    expect(labelOf(person({}), now)).toBe('Marta, aún sin entrenar');
    expect(labelOf(person(null), now)).toBe('Marta, sin datos todavía');
  });

  it('speaks to me in my own button', () => {
    expect(labelOf({ ...trained(0), isMe: true, name: 'Tú' }, now)).toBe('Tú, has entrenado hoy');
    expect(labelOf({ ...trained(1), isMe: true, name: 'Tú' }, now)).toBe('Tú, entrenaste ayer');
  });
});

describe('who comes out', () => {
  it('takes everyone up to nine, and only friends', () => {
    expect(pickIds(twenty.slice(0, 9), 0)).toHaveLength(9);
    expect(pickIds([friend('a', null, 'received'), friend('b', null), friend('c', null, 'sent')], 0)).toEqual(['b']);
  });

  it('always takes the six who trained last, and the others by turns', () => {
    const visits = [0, 1, 2, 3, 4].map((visit) => pickIds(twenty, visit));
    for (const ids of visits) {
      expect(ids.slice(0, 6)).toEqual(['f0', 'f1', 'f2', 'f3', 'f4', 'f5']);
      expect(new Set(ids).size).toBe(9);
    }
    expect(new Set(visits.flat()).size).toBe(20);
  });

  it('stays the same during a visit', () => {
    const ids = pickIds(twenty, 2);
    expect(keepIds(ids, [...twenty].reverse(), 2)).toEqual(ids);
  });

  it('fills the place of whoever leaves, and takes newcomers while there is room', () => {
    const ids = pickIds(twenty, 0);
    const kept = keepIds(ids, twenty.filter((one) => one.id !== 'f3'), 0);
    expect(kept.slice(0, 8)).toEqual(ids.filter((id) => id !== 'f3'));
    expect(new Set(kept).size).toBe(9);
    expect(kept).not.toContain('f3');
    expect(keepIds(['f0'], [twenty[1], twenty[0]], 0)).toEqual(['f0', 'f1']);
  });

  it('puts me first and names each friend', () => {
    const data = migrate({});
    data.characterName = 'Kiko';
    const me = meFrom(data, now);
    expect(me).toMatchObject({ id: 'me', name: 'Tú', isMe: true });
    const named = { ...friend('ana', null), card: card({ name: 'Anita' }) };
    expect(peopleOf(me, [named, friend('luis', null)], ['luis', 'ana', 'gone']).map((one) => one.name)).toEqual(['Tú', 'luis', 'Anita']);
  });
});

it('the sky follows the clock', () => {
  const at = (hour: number, minute: number): string => skyAt(new Date(2026, 11, 22, hour, minute).getTime());
  expect([at(6, 59), at(7, 0), at(17, 59), at(18, 0), at(20, 59), at(21, 0), at(0, 0)]).toEqual(['noche', 'dia', 'dia', 'tarde', 'tarde', 'noche', 'noche']);
});

it('it is time for bed from ten to seven', () => {
  const at = (hour: number, minute: number): boolean => isBedtime(new Date(2026, 11, 22, hour, minute).getTime());
  expect([at(21, 59), at(22, 0), at(3, 0), at(6, 59), at(7, 0), at(12, 0)]).toEqual([false, true, true, true, false, false]);
});

it('stays up until three on New Year’s Eve', () => {
  const at = (date: Date): boolean => isBedtime(date.getTime());
  expect(at(new Date(2026, 11, 31, 0, 30))).toBe(true);
  expect(at(new Date(2026, 11, 31, 23, 59))).toBe(false);
  expect(at(new Date(2027, 0, 1, 2, 59))).toBe(false);
  expect(at(new Date(2027, 0, 1, 3))).toBe(true);
  expect(at(new Date(2027, 0, 1, 22))).toBe(true);
});
