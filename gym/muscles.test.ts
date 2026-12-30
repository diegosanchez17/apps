import { describe, expect, it } from 'vitest';
import { makeBankIndex, type BankExercise } from './bank';
import { migrate, type Session } from './data';
import { regionsOfMuscles } from './muscle-map';
import bankData from './bank-data.json';
import { groupByZone, muscleVolume, plannedVolume, renderMuscleVolume, zoneBody } from './muscles';

const bank = makeBankIndex([
  { id: 'B1', name: 'Press banca', group: 'Pecho', primary: ['Pecho'], secondary: ['Tríceps', 'Hombros'], focus: [], equipment: 'Barra', steps: [] },
  { id: 'B2', name: 'Patada de glúteo', group: 'Glúteo', primary: ['Glúteos'], secondary: [], focus: [], equipment: 'Polea', steps: [] },
] as BankExercise[]);

describe('muscleVolume', () => {
  const now = new Date(2026, 11, 17, 20).getTime();
  const done = (n: number) => Array.from({ length: n }, () => ({ weight: '60', reps: '8', done: true }));
  it('counts main muscles whole and secondary ones half, in the last 7 days', () => {
    const data = migrate({ sessions: [] });
    data.exercises.bench.bankId = 'B1';
    data.exercises.mystery = { id: 'mystery', name: 'Invento' };
    const s = (id: string, day: number, entries: Session['entries']): Session =>
      ({ id, date: new Date(2026, 11, day, 18).toISOString(), routineId: 'rutina-03', dayId: 'push', entries });
    data.sessions = [
      s('old', 5, { bench: done(4) }),
      s('a', 12, { bench: [...done(3), { weight: '', reps: '', done: false }], mystery: done(2) }),
      s('b', 16, { bench: done(4) }),
    ];
    const volume = muscleVolume(data, bank, now);
    expect(volume.muscles).toEqual([{ name: 'Pecho', sets: 7 }, { name: 'Hombros', sets: 3.5 }, { name: 'Tríceps', sets: 3.5 }]);
    expect(volume.unknown).toBe(2);
  });
});

describe('the body of the week', () => {
  it('paints each muscle in the colour of its group in the list', () => {
    const html = zoneBody([{ name: 'Pecho', sets: 12 }, { name: 'Gemelos', sets: 3 }, { name: 'Dorsales', sets: 24 }]);
    expect(html).toContain('mm-muscle is-ok');
    expect(html).toContain('mm-muscle is-low');
    expect(html).toContain('mm-muscle is-high');
    expect(zoneBody([])).not.toContain('mm-muscle');
  });
  it('knows where every muscle of the bank is', () => {
    const names = new Set((bankData as BankExercise[]).flatMap(({ primary, secondary }) => [...primary, ...secondary]));
    for (const name of names) expect(regionsOfMuscles(new Map([[name, 'ok']])).size, name).toBeGreaterThan(0);
  });
});

describe('plannedVolume', () => {
  it('adds every day once, a one-sided exercise by its sets per side', () => {
    const data = migrate({ sessions: [] });
    data.exercises.bench.bankId = 'B1';
    const routine = { id: 'r', name: 'R', createdAt: '', days: [
      { id: 'a', name: 'A', focus: '', color: '#000', exercises: [{ exerciseId: 'bench', sets: 4, reps: '8', restSeconds: 90 }] },
      { id: 'b', name: 'B', focus: '', color: '#000', exercises: [{ exerciseId: 'bench', sets: 3, reps: '8', restSeconds: 90 }, { exerciseId: 'nope', sets: 2, reps: '8', restSeconds: 60 }] },
    ] };
    const volume = plannedVolume(data, routine, bank);
    expect(volume.muscles).toEqual([{ name: 'Pecho', sets: 7 }, { name: 'Hombros', sets: 3.5 }, { name: 'Tríceps', sets: 3.5 }]);
    expect(volume.unknown).toBe(2);
  });
});

describe('groupByZone', () => {
  it('puts short, in-range and past muscles apart, the furthest from the band first', () => {
    const groups = groupByZone([
      { name: 'Pecho', sets: 22 }, { name: 'Cuádriceps', sets: 6 }, { name: 'Gemelos', sets: 0 },
      { name: 'Dorsales', sets: 12 }, { name: 'Hombros', sets: 26 }, { name: 'Bíceps', sets: 9 },
    ]);
    expect(groups.map((g) => [g.zone, g.rows.map((r) => r.name)])).toEqual([
      ['low', ['Gemelos', 'Cuádriceps', 'Bíceps']],
      ['ok', ['Dorsales']],
      ['high', ['Hombros', 'Pecho']],
    ]);
  });

  it('leaves out empty groups', () => {
    expect(groupByZone([{ name: 'Pecho', sets: 15 }]).map((g) => g.zone)).toEqual(['ok']);
  });
});

describe('renderMuscleVolume', () => {
  it('folds the muscles the routine trains but the week has not, with their count and the routine mark', () => {
    const data = migrate({ sessions: [] });
    const now = new Date(2026, 11, 17, 20).getTime();
    const routine = data.routines[0];
    for (const day of routine.days) for (const e of day.exercises) data.exercises[e.exerciseId].bankId = undefined;
    data.exercises.bench.bankId = 'B1';
    data.exercises['glute-kickback'].bankId = 'B2';
    data.sessions = [{ id: 'x', date: new Date(2026, 11, 16, 18).toISOString(), routineId: routine.id, dayId: 'push',
      entries: { bench: [{ weight: '60', reps: '8', done: true }] } }];
    const html = renderMuscleVolume(data, bank, now);
    const [trained, pending] = html.split('<details');
    expect(trained).toContain('Por debajo de 10');
    expect(trained).not.toMatch(/mv-value">0</);
    expect(pending).toContain('Sin entrenar esta semana');
    expect(pending).toMatch(/mv-value">0</);
    expect(html).toContain('mv-plan');
    expect(html).toContain('tu rutina prevé');
  });
});
