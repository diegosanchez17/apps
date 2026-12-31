import { describe, expect, it } from 'vitest';
import { migrate, type GymData, type Session } from './data';
import { workoutsCsv } from './workouts-csv';

function gym(...sessions: Partial<Session>[]): GymData {
  const data = migrate({ sessions: [] });
  data.sessions = sessions.map((session, i) => ({ id: `s${i}`, date: new Date(2026, 11, 9, 18, 5).toISOString(), routineId: 'rutina-03', dayId: 'push', entries: {}, ...session }));
  return data;
}
const rows = (data: GymData): string[][] => workoutsCsv(data).replace('\uFEFF', '').trimEnd().split('\r\n').map((line) => line.split(';'));

describe('the workouts as a spreadsheet', () => {
  it('has a row per set, oldest workout first', () => {
    const data = gym(
      { entries: { bench: [{ weight: '62.5', reps: '8', done: true }, { weight: '60', reps: '7', done: true }] }, durationSeconds: 3600 },
      { date: new Date(2026, 10, 2, 9, 0).toISOString(), entries: { bench: [{ weight: '55', reps: '8', done: true }] } },
    );
    const [head, ...body] = rows(data);
    expect(head).toEqual(['Fecha', 'Hora', 'Entreno', 'Duración (min)', 'Ejercicio', 'Serie', 'Lado', 'Peso (kg)', 'Ayuda (kg)', 'Repeticiones', 'Tiempo (s)', 'Nota']);
    expect(body.map((row) => row[0])).toEqual(['02/11/2026', '09/12/2026', '09/12/2026']);
    expect(body[1].slice(1, 4)).toEqual(['18:05', 'Empuje', '60']);
    expect(body[1].slice(5)).toEqual(['1', '', '62,5', '', '8', '', '']);
    expect(body[2].slice(5)).toEqual(['2', '', '60', '', '7', '', '']);
    // Excel reads the accents only with the mark in front.
    expect(workoutsCsv(data).startsWith('\uFEFF')).toBe(true);
  });

  it('leaves out the sets not done, names the sides and keeps the help apart from the weight', () => {
    const data = gym({ entries: { asis: [{ weight: '20', reps: '8', done: true, side: 'L' }, { weight: '20', reps: '7', done: true, side: 'R' }, { weight: '', reps: '', done: false }] } });
    data.exercises.asis = { id: 'asis', name: 'Remo asistido' };
    expect(rows(data).slice(1).map((row) => row.slice(5, 10))).toEqual([['1', 'Izquierdo', '', '20', '8'], ['1', 'Derecho', '', '20', '7']]);
  });

  it('quotes what would break a row and never leaves a formula to run', () => {
    const data = gym({ entries: { mio: [{ weight: '10', reps: '8', done: true }] }, notes: { mio: 'Con "pausa"; lento' } });
    data.exercises.mio = { id: 'mio', name: '=HYPERLINK("http://x")' };
    const csv = workoutsCsv(data);
    expect(csv).toContain(`"'=HYPERLINK(""http://x"")"`);
    expect(csv).toContain('"Con ""pausa""; lento"');
    expect(csv).not.toMatch(/(^|;)"?=/m);
  });

  it('is only its headings without workouts', () => {
    expect(rows(gym())).toHaveLength(1);
  });
});
