import { describe, expect, it } from 'vitest';
import { DEFAULT_CHARACTER } from './character';
import { activeRoutine, draftKey, migrate, type Session } from './data';
import { minimiSays, thingsToSay } from './minimi-says';

const now = new Date(2026, 11, 10, 18).getTime(); // A Thursday.
const session = (day: number, entries: Session['entries'] = {}): Session =>
  ({ id: `s${day}`, date: new Date(2026, 11, day, 10).toISOString(), routineId: 'rutina-03', dayId: 'push', entries }) as Session;
const set = (done: boolean, weight = '') => ({ weight, reps: weight && '8', done });
const withSessions = (...sessions: Session[]) => Object.assign(migrate({}), { sessions });

describe('What the Minimí says', () => {
  it('invites to start when there is nothing yet', () => {
    expect(thingsToSay(migrate({}), undefined, now)[0]).toBe('¡Hola! ¿Empezamos con el primero?');
  });

  it('talks only about the workout in progress, once a set is done', () => {
    const data = withSessions(session(9));
    const routine = activeRoutine(data);
    const day = routine.days[0];
    const draft = (...done: boolean[]) => {
      data.drafts[draftKey(routine.id, day.id)] = session(10, { [day.exercises[0].exerciseId]: done.map((value) => set(value)) });
      return thingsToSay(data, day, now);
    };
    expect(draft(true, false, false)).toEqual(['¡Venga, que quedan 2 series!']);
    expect(draft(true, false)).toEqual(['¡Venga, que solo queda una serie!']);
    expect(draft(true, true)).toEqual(['¡Todo hecho! Solo queda guardarlo']);
    expect(draft(false, false)).toContain('¿Qué toca hoy?');
  });

  it('celebrates today, with the record first', () => {
    expect(thingsToSay(withSessions(session(10)), undefined, now)[0]).toBe('¡Hecho! Ahora, a descansar');
    const data = withSessions(session(3, { squat: [set(true, '60')] }), session(10, { squat: [set(true, '70')] }));
    data.exercises.squat = { id: 'squat', name: 'Sentadilla' };
    expect(thingsToSay(data, undefined, now)[0]).toBe('¡Récord en Sentadilla!');
    data.exercises.squat.name = 'Extensión de cuádriceps unilateral';
    expect(thingsToSay(data, undefined, now)[0]).toBe('¡Hoy ha caído un récord!');
  });

  it('misses you after some days, and is gentler after weeks', () => {
    expect(thingsToSay(withSessions(session(5)), undefined, now)).toEqual(['Te echo de menos… ¿vamos hoy?', '5 días de descanso. ¿Le damos?']);
    expect(thingsToSay(withSessions(session(6)), undefined, now)).toContain('¿Qué toca hoy?');
    const later = new Date(2026, 11, 30, 18).getTime();
    expect(thingsToSay(withSessions(session(5)), undefined, later)[0]).toContain('¡Cuánto tiempo!');
  });

  it('knows the week and the streak', () => {
    expect(thingsToSay(withSessions(session(2), session(9)), undefined, now)).toContain('¡2 semanas seguidas! No pares ahora');
    expect(thingsToSay(withSessions(session(7), session(8), session(9)), undefined, now)[0]).toBe('¡Solo te falta un entreno esta semana!');
    const full = withSessions(session(7), session(8), { ...session(9), id: 'a' }, session(9));
    expect(thingsToSay(full, undefined, now)[0]).toBe('¡Semana completa! Qué nivel');
  });

  it('only mentions the shake when holding one', () => {
    const data = withSessions(session(9));
    expect(thingsToSay(data, undefined, now)).toContain('Yo ya tengo el batido listo');
    data.character = { ...DEFAULT_CHARACTER, item: 'cafe' };
    expect(thingsToSay(data, undefined, now)).not.toContain('Yo ya tengo el batido listo');
  });

  it('changes from one time to the next', () => {
    const data = withSessions(session(9));
    expect(minimiSays(data, undefined, now, 0)).not.toBe(minimiSays(data, undefined, now, 1));
  });
});
