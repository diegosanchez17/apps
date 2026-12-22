import { describe, expect, it } from 'vitest';
import { lastSetsOf, linkSimilar, migrate, type Session } from './data';
import { sameMuscles, type BankExercise } from './bank';

const session = (id: string, entries: Session['entries']): Session => ({ id, date: new Date(2026, 11, Number(id.slice(1)) || 1).toISOString(), routineId: 'r', dayId: 'd', entries });
const bankEx = (primary: string[]): BankExercise => ({ id: primary.join(), name: '', group: 'Pierna', primary, secondary: [], focus: [], equipment: '', steps: [] });

describe('Swapping for a similar exercise', () => {
  it('tells exercises that share a main muscle', () => {
    expect(sameMuscles(bankEx(['Cuádriceps']), bankEx(['Cuádriceps', 'Glúteos']))).toBe(true);
    expect(sameMuscles(bankEx(['Cuádriceps']), bankEx(['Isquiotibiales']))).toBe(false);
    expect(sameMuscles(undefined, bankEx(['Cuádriceps']))).toBe(false);
  });

  it('borrows the last sets of the exercise it replaced until it has its own', () => {
    const data = migrate({ sessions: [] });
    data.exercises.hack = { id: 'hack', name: 'Sentadilla hack' };
    data.exercises.prensa = { id: 'prensa', name: 'Prensa' };
    data.sessions = [session('s1', { hack: [{ weight: '60', reps: '8', done: true }] })];
    linkSimilar(data, 'hack', 'prensa');
    expect(lastSetsOf(data, 'prensa')).toEqual({ sets: [{ weight: '60', reps: '8', done: true }], from: 'hack' });
    data.sessions.push(session('s2', { prensa: [{ weight: '120', reps: '10', done: true }] }));
    expect(lastSetsOf(data, 'prensa')?.from).toBe('prensa');
  });

  it('never links an exercise that already has its own history, nor to itself', () => {
    const data = migrate({ sessions: [] });
    data.exercises.a = { id: 'a', name: 'A' };
    data.exercises.b = { id: 'b', name: 'B' };
    data.sessions = [session('s1', { a: [{ weight: '20', reps: '8', done: true }], b: [{ weight: '30', reps: '8', done: true }] })];
    linkSimilar(data, 'a', 'b');
    linkSimilar(data, 'a', 'a');
    expect(data.exercises.b.similarTo).toBeUndefined();
    expect(data.exercises.a.similarTo).toBeUndefined();
  });

  it('follows a chain of swaps without looping', () => {
    const data = migrate({ sessions: [] });
    for (const id of ['a', 'b', 'c']) data.exercises[id] = { id, name: id };
    data.sessions = [session('s1', { a: [{ weight: '40', reps: '6', done: true }] })];
    linkSimilar(data, 'a', 'b');
    linkSimilar(data, 'b', 'c');
    expect(lastSetsOf(data, 'c')?.from).toBe('a');
    data.exercises.a.similarTo = 'c';
    data.sessions = [];
    expect(lastSetsOf(data, 'c')).toBeUndefined();
  });
});
