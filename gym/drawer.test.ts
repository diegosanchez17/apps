import { describe, expect, it } from 'vitest';
import { activeRoutine, draftKey, migrate, type Session } from './data';
import { drawerHead, drawerNotes } from './drawer';

const now = new Date(2026, 11, 10, 18).getTime(); // A Thursday.
const session = (day: number, dayId = 'push', coins = 0): Session =>
  ({ id: `s${day}`, date: new Date(2026, 11, day, 10).toISOString(), routineId: 'rutina-03', dayId, entries: {}, coins }) as Session;

describe('Side menu', () => {
  it('says what is known with no workouts yet', () => {
    const notes = drawerNotes(migrate({}), undefined, now);
    expect(notes).toMatchObject({ workout: 'Elige qué entrenas hoy', stats: 'Aún sin entrenar', shop: '0 monedas' });
  });

  it('counts the sets done of the workout on screen', () => {
    const data = migrate({});
    const routine = activeRoutine(data);
    const day = routine.days[0];
    expect(drawerNotes(data, day, now).workout).toBe(day.name);
    const set = (done: boolean) => ({ weight: '', reps: '', done });
    data.drafts[draftKey(routine.id, day.id)] = { ...session(10, day.id), entries: { [day.exercises[0].exerciseId]: [set(true), set(false)] } };
    expect(drawerNotes(data, day, now).workout).toBe(`${day.name} · 1/2`);
  });

  it('uses the latest workout whatever the order, and the coins earned', () => {
    const data = migrate({});
    data.sessions = [session(9, 'push', 2), session(7, 'push', 1)];
    expect(drawerNotes(data, undefined, now)).toMatchObject({ stats: 'Último entreno: ayer', shop: '3 monedas' });
    data.sessions.push(session(10));
    expect(drawerNotes(data, undefined, now).workout).toBe('Hoy ya has entrenado');
  });

  it('escapes names and shows the week against the goal', () => {
    const data = migrate({});
    const routine = activeRoutine(data);
    routine.name = '<b>x</b>';
    data.sessions = [session(8), session(9)];
    expect(drawerNotes(data, undefined, now).routines).toBe('&#60;b&#62;x&#60;/b&#62;');
    expect(drawerHead(data, now)).toContain(`<b>2</b> de ${routine.days.length}`);
  });
});
