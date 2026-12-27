import { describe, expect, it } from 'vitest';
import bankData from './bank-data.json';
import { makeBankIndex, type BankExercise } from './bank';
import { figureMuscles } from './figure-muscles';
import { SEED_EXERCISES, SEED_ROUTINE } from './routine';
import { BY_MUSCLE, STRETCHES, stretchesFor } from './stretches';

const bank = makeBankIndex(bankData as BankExercise[]);
const seed = { exercises: Object.fromEntries(SEED_EXERCISES.map((def) => [def.id, def])) };
const ids = (day: (typeof SEED_ROUTINE.days)[number]): string[] => stretchesFor(day, seed, bank).map(({ id }) => id);
const dayOf = (names: string[]) => ({
  day: { exercises: names.map((_, i) => ({ exerciseId: `e${i}`, sets: 3, reps: '8', restSeconds: 60 })) },
  data: { exercises: Object.fromEntries(names.map((name, i) => [`e${i}`, { id: `e${i}`, name }])) },
});

describe('The list of stretches', () => {
  it('has one for every muscle of the bank, and uses them all', () => {
    const muscles = new Set((bankData as BankExercise[]).flatMap((exercise) => exercise.primary));
    for (const muscle of muscles) expect(BY_MUSCLE[muscle]?.length, muscle).toBeGreaterThan(0);
    expect(new Set(Object.values(BY_MUSCLE).flat())).toEqual(new Set(STRETCHES.map(({ id }) => id)));
  });

  it.each(STRETCHES.map((stretch) => [stretch.id, stretch] as const))('%s says how it is done and paints a muscle', (_, stretch) => {
    expect([...figureMuscles(stretch.focus).values()]).toContain('main');
    expect(stretch.steps.length).toBeGreaterThan(1);
    expect(stretch.mistake).toMatch(/\.$/);
  });

  it('goes from standing to the floor', () => {
    const floor = STRETCHES.map((stretch) => stretch.floor);
    expect(floor).toEqual([...floor].sort((a, b) => Number(a) - Number(b)));
  });
});

describe('The stretches of a day', () => {
  it('are the ones of what it works', () => {
    const [quads, push, glutes, pull] = SEED_ROUTINE.days.map(ids);
    expect(quads.sort()).toEqual(['cuadriceps-pie', 'femoral-sentado', 'femoral-tumbado', 'mariposa', 'zancada']);
    expect(push.sort()).toEqual(['brazo-cruzado', 'manos-atras', 'pecho-marco', 'triceps-nuca']);
    expect(glutes.sort()).toEqual(['femoral-tumbado', 'figura-4', 'giro-sentado', 'rodilla-hombro', 'rodillas-pecho']);
    expect(pull.sort()).toEqual(['abrazo', 'biceps-pared', 'brazo-cruzado', 'dorsal-soporte', 'nino']);
  });

  it('are always the same ones in the same order', () => {
    const day = SEED_ROUTINE.days[2];
    expect(ids(day)).toEqual(ids({ ...day, exercises: [...day.exercises].reverse() }));
  });

  it('are six at most, the ones of the most worked muscles', () => {
    const { day, data } = dayOf(['Press militar', 'Hip thrust', 'Pec deck', 'Curl femoral tumbado', 'Aductores', 'Abductores', 'Remo en T', 'Extensión de cuádriceps']);
    day.exercises[7].sets = 9;
    const list = stretchesFor(day, data, bank).map(({ id }) => id);
    expect(list).toHaveLength(6);
    expect(list).toContain('cuadriceps-pie');
  });

  it('are none when the bank knows none of its exercises', () => {
    const { day, data } = dayOf(['Zzyzx', 'Qwfp']);
    expect(stretchesFor(day, data, bank)).toEqual([]);
    expect(stretchesFor({ exercises: [] }, data, bank)).toEqual([]);
  });
});
