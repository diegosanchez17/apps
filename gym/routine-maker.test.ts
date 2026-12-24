import { beforeEach, describe, expect, it } from 'vitest';
import bankData from './bank-data.json';
import { BANK_GROUPS, makeBankIndex, type BankExercise } from './bank';
import { activeRoutine, createExerciseDef, createRoutine, isBlankStart, migrate, type GymData } from './data';
import { KITS, POOL, type Kit } from './routine-pool';
import {
  availableGroups, countFor, keepAsDay, keepAsRoutine, knownExercises, makeRoutine, makeWorkout, MAX_EXERCISES, maxCount, minutesFor, nameOf,
  PRESETS, ROUTINE_DAYS, swapExercise, TIMES, titleOf, weekOf, withCount, type Made,
} from './routine-maker';

const bank = makeBankIndex(bankData as BankExercise[]);
// A different, repeatable run of random numbers for each seed.
const seeded = (seed: number) => () => { seed = (seed * 1103515245 + 12345) % 2147483648; return seed / 2147483648; };
// By a number of exercises, or by the ones that fit in a time (40 min if nothing is said).
const make = ({ groups = ['Abdomen'], kit = 'gym', minutes = 40, count }: { groups?: string[]; kit?: Kit; minutes?: number; count?: number },
  seed = 1, known = new Set<string>(), hidden = new Set<string>()): Made =>
  makeWorkout({ groups, kit, count: count ?? countFor(groups, kit, minutes, hidden) }, bank, { random: seeded(seed), known, hidden });
const idsOf = (made: Made): string[] => made.exercises.map((e) => e.bankId);
const groupsOf = (made: Made): string[] => made.exercises.map((e) => bank.byId.get(e.bankId)!.group);
const presetOf = (label: string): string[] => PRESETS.find((p) => p.label === label)!.groups;

// Every request a person can make from the shortcuts, with a few draws of each.
const everything = PRESETS.flatMap((preset) => TIMES.flatMap((minutes) => (Object.keys(KITS) as Kit[]).flatMap((kit) =>
  [1, 2, 3, 4, 5].map((seed) => ({ name: `${preset.label} ${minutes} ${kit} ${seed}`, kit, minutes, made: make({ groups: preset.groups, minutes, kit }, seed) })))));

describe('The selection it chooses from', () => {
  const entries = Object.entries(POOL).flatMap(([group, moves]) => moves.flatMap((move) =>
    (Object.keys(KITS) as Kit[]).flatMap((kit) => (move[kit] ?? []).map((id) => ({ group, kit, id })))));

  it('names only exercises of the bank, each under its own muscle', () => {
    expect(entries.filter(({ group, id }) => bank.byId.get(id)?.group !== group)).toEqual([]);
    expect(Object.keys(POOL).sort()).toEqual([...BANK_GROUPS].sort());
  });

  it('asks only for the equipment chosen', () => {
    const gear = (kit: Kit): string[] => [...new Set(entries.filter((e) => e.kit === kit).map((e) => bank.byId.get(e.id)!.equipment))].sort();
    expect(gear('dumbbells')).toEqual(['Mancuernas', 'Otro', 'Peso corporal']);
    expect(gear('none')).toEqual(['Otro', 'Peso corporal']);
    // «Otro» there is only a towel on the floor and walking lunges.
    const other = entries.filter((e) => e.kit !== 'gym' && bank.byId.get(e.id)!.equipment === 'Otro').map((e) => e.id);
    expect([...new Set(other)].sort()).toEqual(['Bodyweight_Walking_Lunge', 'Platform_Hamstring_Slides']);
    // Nothing that hangs from a bar or needs parallel bars.
    expect(entries.filter((e) => e.kit !== 'gym' && /Pull-?up|Chin|Hanging|Dips_-|Parallel/i.test(e.id))).toEqual([]);
  });

  it('knows which muscles each equipment can train', () => {
    expect(availableGroups('gym')).toEqual(BANK_GROUPS);
    expect(availableGroups('none')).toEqual(['Pecho', 'Tríceps', 'Abdomen', 'Cuádriceps', 'Femoral', 'Glúteo']);
    expect(availableGroups('dumbbells')).toContain('Espalda');
  });
});

describe('A workout made from muscles, time and equipment', () => {
  it('trains only the muscles asked for, and all of them when they fit', () => {
    for (const { name, kit, made } of everything) {
      const asked = PRESETS.find((p) => name.startsWith(p.label))!.groups;
      expect(groupsOf(made).filter((g) => !asked.includes(g)), name).toEqual([]);
      const possible = asked.filter((g) => availableGroups(kit).includes(g));
      expect([...new Set(groupsOf(made)), ...made.missing].sort(), name).toEqual([...possible].sort());
    }
  });

  it('never repeats an exercise or a movement', () => {
    const moveOf = new Map(Object.values(POOL).flat().flatMap((move) =>
      (Object.keys(KITS) as Kit[]).flatMap((kit) => (move[kit] ?? []).map((id) => [`${kit}:${id}`, move.move] as const))));
    for (const { name, kit, made } of everything) {
      expect(new Set(idsOf(made)).size, name).toBe(made.exercises.length);
      const moves = idsOf(made).map((id) => moveOf.get(`${kit}:${id}`));
      expect(new Set(moves).size, name).toBe(moves.length);
    }
  });

  it('fits the time asked for', () => {
    for (const { name, minutes, made } of everything) {
      expect(made.minutes, name).toBeLessThanOrEqual(minutes * 1.1);
      expect(made.exercises.length, name).toBeLessThanOrEqual(MAX_EXERCISES);
    }
    expect(make({ groups: presetOf('Pierna'), minutes: 20 }).exercises).toHaveLength(3);
    expect(make({ groups: presetOf('Pierna'), minutes: 40 }).exercises.length).toBeGreaterThanOrEqual(5);
    expect(make({ groups: presetOf('Pierna'), minutes: 60 }).exercises.length).toBeGreaterThanOrEqual(7);
    // Close to what was asked, not half of it, wherever there is enough to choose from.
    for (const minutes of TIMES) expect(make({ groups: presetOf('Bíceps y espalda'), minutes }).minutes).toBeGreaterThan(minutes * 0.75);
  });

  it('says which muscles did not fit', () => {
    const made = make({ groups: presetOf('Cuerpo entero'), minutes: 20 });
    expect(new Set(groupsOf(made))).toEqual(new Set(['Cuádriceps', 'Pecho', 'Espalda']));
    expect(made.missing).toEqual(['Hombro', 'Femoral', 'Abdomen']);
  });

  it('gives the big muscle more exercises than the small one', () => {
    for (const seed of [1, 2, 3, 4]) {
      const groups = groupsOf(make({ groups: ['Bíceps', 'Espalda'], minutes: 40 }, seed));
      expect(groups.filter((g) => g === 'Espalda').length).toBeGreaterThan(groups.filter((g) => g === 'Bíceps').length);
      expect(groups.at(0)).toBe('Espalda');
    }
  });

  it('starts with the big lifts and leaves the abs for the end', () => {
    for (const { name, made } of everything) {
      const order = made.exercises.map((e) => ['big', 'small', 'core', 'hold'].indexOf(e.role)).map((n) => Math.min(n, 2));
      expect(order, name).toEqual([...order].sort());
    }
  });

  it('sets the work of each kind of exercise', () => {
    const [first, second] = make({ groups: ['Espalda'], minutes: 60 }).exercises;
    expect(first).toMatchObject({ role: 'big', sets: 4, reps: '6-10', restSeconds: 150 });
    expect(second).toMatchObject({ role: 'big', sets: 3, reps: '8-12', restSeconds: 90 });
    expect(make({ groups: ['Espalda'], minutes: 20 }).exercises[0]).toMatchObject({ sets: 3, reps: '8-12' });
    expect(make({ groups: ['Bíceps'] }).exercises[0]).toMatchObject({ role: 'small', sets: 3, reps: '10-15', restSeconds: 60 });
    const abs = make({ groups: ['Abdomen'], minutes: 40 }).exercises;
    expect(abs.find((e) => e.bankId === 'Plank')).toMatchObject({ role: 'hold', sets: 3, reps: '30-45 s', restSeconds: 60 });
    expect(abs[0]).toMatchObject({ role: 'core', reps: '12-20' });
    // With the body's own weight, more reps instead of a heavy first lift.
    expect(make({ groups: ['Pecho'], kit: 'none' }).exercises[0]).toMatchObject({ sets: 3, reps: '12-20', restSeconds: 60 });
  });

  it('proposes something else each time', () => {
    const drawn = new Set([1, 2, 3, 4, 5, 6].map((seed) => idsOf(make({ groups: ['Espalda', 'Bíceps'] }, seed)).join()));
    expect(drawn.size).toBeGreaterThan(3);
  });

  it('leans on what the person already does, and leaves out what they hid', () => {
    const known = new Set(['Leverage_Iso_Row']);
    const count = (set: Set<string>): number =>
      Array.from({ length: 60 }, (_, seed) => make({ groups: ['Espalda'] }, seed + 1, set)).filter((made) => idsOf(made).includes('Leverage_Iso_Row')).length;
    expect(count(known)).toBeGreaterThan(count(new Set()) * 1.5);
    const hidden = new Set(['Seated_Cable_Rows', 'Bent_Over_Barbell_Row']);
    for (let seed = 1; seed < 30; seed++) expect(idsOf(make({ groups: ['Espalda'] }, seed, new Set(), hidden)).filter((id) => hidden.has(id))).toEqual([]);
  });

  it('makes nothing out of muscles that equipment cannot train', () => {
    expect(make({ groups: ['Bíceps', 'Espalda'], kit: 'none' }).exercises).toEqual([]);
    expect(make({ groups: [] }).exercises).toEqual([]);
  });
});

describe('The number of exercises', () => {
  const moveOf = (made: Made): string[] => made.exercises.map((e) => e.move);
  const each = PRESETS.flatMap(({ label, groups }) => (Object.keys(KITS) as Kit[]).map((kit) => ({ label: `${label} ${kit}`, groups, kit })));

  it('is exactly the one asked for, as far as there are exercises', () => {
    for (const { label, groups, kit } of each) {
      const max = maxCount(groups, kit);
      for (let count = 1; count <= MAX_EXERCISES + 2; count++) {
        const made = make({ groups, kit, count }, count);
        expect(made.exercises.length, `${label} ${count}`).toBe(Math.min(count, max));
        expect(new Set(idsOf(made)).size, `${label} ${count}`).toBe(made.exercises.length);
      }
    }
  });

  it('goes up to twelve, or to what the equipment gives', () => {
    expect(MAX_EXERCISES).toBe(12);
    expect(maxCount(['Bíceps'], 'gym')).toBe(12);
    expect(maxCount(['Femoral'], 'none')).toBe(1);
    expect(maxCount(['Bíceps'], 'none')).toBe(0);
    expect(maxCount([], 'gym')).toBe(0);
    expect(maxCount(['Femoral'], 'none', new Set(['Platform_Hamstring_Slides']))).toBe(0);
  });

  it('repeats a movement only once there are no others left', () => {
    const moves = POOL['Bíceps'].length;
    expect(new Set(moveOf(make({ groups: ['Bíceps'], count: moves }))).size).toBe(moves);
    const more = make({ groups: ['Bíceps'], count: moves + 3 });
    expect(new Set(moveOf(more)).size).toBe(moves);
    expect(new Set(idsOf(more)).size).toBe(moves + 3);
  });

  it('says about how long it will take before making it', () => {
    for (const { label, groups, kit } of each) {
      for (let count = 1; count <= maxCount(groups, kit); count++) {
        expect(Math.abs(minutesFor(groups, kit, count) - make({ groups, kit, count }, count).minutes), `${label} ${count}`).toBeLessThanOrEqual(6);
      }
    }
    expect(minutesFor(['Pecho'], 'gym', 6)).toBeGreaterThan(minutesFor(['Pecho'], 'gym', 5));
    expect(minutesFor(['Bíceps'], 'none', 4)).toBe(0);
  });

  it('starts heavy only when there are more than three', () => {
    expect(make({ groups: ['Espalda'], count: 3 }).exercises[0]).toMatchObject({ sets: 3, reps: '8-12' });
    expect(make({ groups: ['Espalda'], count: 4 }).exercises[0]).toMatchObject({ sets: 4, reps: '6-10' });
  });
});

describe('One more or one less in a workout already made', () => {
  const options = { random: seeded(5), known: new Set<string>(), hidden: new Set<string>() };

  it('keeps the others, in the same order', () => {
    for (const { label, groups } of PRESETS) {
      const made = make({ groups, count: 5 });
      const more = withCount(made, 6, bank, options);
      expect(more.exercises, label).toHaveLength(6);
      expect(idsOf(more).filter((id) => idsOf(made).includes(id)), label).toEqual(idsOf(made));
      expect(more.request.count, label).toBe(6);
      const less = withCount(made, 4, bank, options);
      expect(less.exercises, label).toHaveLength(4);
      expect(idsOf(made).filter((id) => idsOf(less).includes(id)), label).toEqual(idsOf(less));
      expect(less.minutes, label).toBeLessThan(more.minutes);
    }
  });

  it('gives and takes from the muscle whose turn it is', () => {
    const made = make({ groups: ['Espalda', 'Bíceps'], count: 2 });
    expect(groupsOf(made)).toEqual(['Espalda', 'Bíceps']);
    const one = withCount(made, 1, bank, options);
    expect(groupsOf(one)).toEqual(['Espalda']);
    expect(one.missing).toEqual(['Bíceps']);
    const three = withCount(one, 3, bank, options);
    expect(groupsOf(three).filter((g) => g === 'Espalda')).toHaveLength(2);
    expect(three.missing).toEqual([]);
  });

  it('keeps the big lifts first, and stops at the first and at the last one there is', () => {
    let made = make({ groups: presetOf('Pierna'), count: 1 });
    for (let count = 2; count <= 12; count++) {
      made = withCount(made, count, bank, options);
      const order = made.exercises.map((e) => ['big', 'small', 'core', 'hold'].indexOf(e.role));
      expect(order).toEqual([...order].sort());
    }
    const legs = make({ groups: ['Femoral'], kit: 'none', count: 1 });
    expect(withCount(legs, 2, bank, options).exercises).toHaveLength(1);
    expect(withCount(legs, 0, bank, options).exercises).toHaveLength(1);
  });
});

describe('Swapping one exercise', () => {
  const options = { random: seeded(3), known: new Set<string>(), hidden: new Set<string>() };

  it('puts another of the same muscle in its place, and goes through them before repeating', () => {
    let made = make({ groups: ['Espalda', 'Bíceps'] });
    const group = groupsOf(made)[1];
    const seen = [idsOf(made)[1]];
    for (let i = 0; i < 4; i++) {
      const next = swapExercise(made, 1, bank, options)!;
      expect(groupsOf(next)[1]).toBe(group);
      expect(idsOf(next).filter((_, at) => at !== 1)).toEqual(idsOf(made).filter((_, at) => at !== 1));
      expect(new Set(idsOf(next)).size).toBe(next.exercises.length);
      seen.push(idsOf(next)[1]);
      made = next;
    }
    expect(new Set(seen).size).toBe(seen.length);
  });

  it('changes the work when the new one is of another kind, and says no when there is no other', () => {
    const abs = make({ groups: ['Abdomen'], minutes: 40 });
    const at = idsOf(abs).indexOf('Plank');
    const next = swapExercise(abs, at, bank, options)!;
    expect(next.exercises[at].reps).toBe(next.exercises[at].role === 'hold' ? '30-45 s' : '12-20');
    const legs = make({ groups: ['Femoral'], kit: 'none' });
    expect(idsOf(legs)).toEqual(['Platform_Hamstring_Slides']);
    expect(swapExercise(legs, 0, bank, options)).toBeUndefined();
  });
});

describe('Its name', () => {
  it('is the shortcut, or the muscles', () => {
    expect(nameOf(presetOf('Abdominales'))).toBe('Abdominales');
    expect(nameOf(['Bíceps', 'Espalda'])).toBe('Bíceps y espalda');
    expect(nameOf([...presetOf('Pierna')].reverse())).toBe('Pierna');
    expect(nameOf(['Gemelo'])).toBe('Gemelo');
    expect(nameOf(['Hombro', 'Pecho', 'Tríceps'])).toBe('Pecho, hombro y tríceps');
    expect(nameOf(['Gemelo', 'Hombro', 'Pecho', 'Tríceps'])).toBe('Pecho, hombro y más');
  });

  it('keeps the shortcut even when some muscle is left out, and otherwise says what it trains', () => {
    expect(titleOf(make({ groups: presetOf('Pierna'), kit: 'none' }))).toBe('Pierna');
    expect(titleOf(make({ groups: ['Pecho', 'Bíceps'], kit: 'none' }))).toBe('Pecho');
    expect(titleOf(make({ groups: ['Pecho', 'Bíceps'] }))).toBe('Pecho y bíceps');
  });
});

describe('A whole routine', () => {
  const kits = Object.keys(KITS) as Kit[];
  const options = (seed = 1, hidden = new Set<string>()) => ({ random: seeded(seed), known: new Set<string>(), hidden });
  const routine = (days: number, kit: Kit = 'gym', minutes = 40, seed = 1): Made[] => makeRoutine({ days, minutes, kit }, bank, options(seed));

  it('shares the week out as it is usually done, each day with a name of its own', () => {
    const names = (days: number): string[] => weekOf(days, 'gym').map(({ title }) => title);
    expect(names(2)).toEqual(['Tren superior', 'Tren inferior']);
    expect(names(3)).toEqual(['Empuje', 'Tirón', 'Pierna']);
    expect(names(4)).toEqual(['Tren superior A', 'Tren inferior A', 'Tren superior B', 'Tren inferior B']);
    expect(names(5)).toEqual(['Empuje', 'Tirón', 'Pierna', 'Tren superior', 'Tren inferior']);
    expect(names(6)).toEqual(['Empuje A', 'Tirón A', 'Pierna A', 'Empuje B', 'Tirón B', 'Pierna B']);
  });

  it('has the days asked for, each with exercises and within its time, whatever the equipment', () => {
    for (const days of ROUTINE_DAYS) for (const kit of kits) for (const minutes of TIMES) {
      const made = routine(days, kit, minutes);
      const where = `${days} días, ${kit}, ${minutes} min`;
      expect(made, where).toHaveLength(days);
      expect(new Set(made.map(titleOf)).size, where).toBe(days);
      for (const day of made) {
        expect(day.exercises.length, `${where}, ${titleOf(day)}`).toBeGreaterThanOrEqual(2);
        expect(day.minutes, `${where}, ${titleOf(day)}`).toBeLessThanOrEqual(minutes * 1.1);
      }
    }
  });

  it('leaves no big muscle out of the week', () => {
    for (const days of ROUTINE_DAYS) for (const kit of kits) for (const seed of [1, 2, 3]) {
      const trained = new Set(routine(days, kit, 40, seed).flatMap(groupsOf));
      const can = availableGroups(kit);
      for (const group of ['Pecho', 'Espalda', 'Hombro', 'Bíceps', 'Tríceps', 'Abdomen', 'Cuádriceps', 'Femoral', 'Glúteo'].filter((g) => can.includes(g))) {
        expect(trained, `${days} días, ${kit}`).toContain(group);
      }
    }
  });

  it('does not train the same way the days that come twice', () => {
    for (const seed of [1, 2, 3, 4]) {
      const [first, , second] = routine(4, 'gym', 40, seed).map(idsOf);
      expect(second.filter((id) => first.includes(id)).length).toBeLessThanOrEqual(2);
    }
  });

  it('keeps the name of a day when its exercises change', () => {
    const [push] = routine(3);
    const more = withCount(push, push.exercises.length + 1, bank, options());
    expect(titleOf(more)).toBe('Empuje');
    expect(titleOf(swapExercise(more, 0, bank, options())!)).toBe('Empuje');
  });

  it('skips a day with everything hidden', () => {
    const legs = new Set(['Cuádriceps', 'Femoral', 'Glúteo', 'Gemelo'].flatMap((group) => POOL[group].flatMap((move) => move.gym ?? [])));
    expect(makeRoutine({ days: 3, minutes: 40, kit: 'gym' }, bank, options(1, legs)).map(titleOf)).toEqual(['Empuje', 'Tirón']);
  });
});

describe('Keeping it', () => {
  let data: GymData;
  beforeEach(() => { data = migrate(undefined); });
  const made = make({ groups: ['Espalda', 'Bíceps'] });

  const week = makeRoutine({ days: 3, minutes: 40, kit: 'gym' }, bank, { random: seeded(1), known: new Set(), hidden: new Set() });

  it('becomes the first routine of someone who had none, with all its days', () => {
    expect(isBlankStart(data)).toBe(true);
    const routine = keepAsRoutine(data, week, bank);
    expect(data.routines).toEqual([routine]);
    expect(activeRoutine(data)).toBe(routine);
    expect(routine.name).toBe('Rutina de 3 días');
    expect(routine.days.map(({ name }) => name)).toEqual(['Empuje', 'Tirón', 'Pierna']);
    expect(routine.days[0].focus).toBe('Pecho · hombro · tríceps');
    expect(isBlankStart(data)).toBe(false);
  });

  it('is a new routine that leaves the active one alone, each day in its own colour', () => {
    keepAsRoutine(data, week, bank);
    const active = activeRoutine(data);
    const before = JSON.stringify(active);
    const other = keepAsRoutine(data, week.slice(0, 2), bank);
    expect(activeRoutine(data)).toBe(active);
    expect(JSON.stringify(active)).toBe(before);
    expect(data.routines).toHaveLength(2);
    expect(other.name).toBe('Rutina de 2 días');
    expect(other.days).toHaveLength(2);
    expect(new Set(active.days.map(({ color }) => color)).size).toBe(3);
  });

  it('or one more day of the routine it is for, and of no other', () => {
    const active = keepAsRoutine(data, week, bank);
    const other = createRoutine(data, 'Verano');
    const day = keepAsDay(data, make({ groups: ['Abdomen'] }), bank, other.id);
    expect(active.days).toHaveLength(3);
    expect(other.days.map(({ name }) => name)).toEqual(['Día 1', 'Abdominales']);
    expect(day.color).not.toBe(other.days[0].color);
  });

  it('keeps the sets, reps and rest shown, linked to the bank', () => {
    const day = keepAsDay(data, made, bank, activeRoutine(data).id);
    expect(day.exercises.map(({ sets, reps, restSeconds }) => ({ sets, reps, restSeconds })))
      .toEqual(made.exercises.map(({ sets, reps, restSeconds }) => ({ sets, reps, restSeconds })));
    expect(day.exercises.map((e) => data.exercises[e.exerciseId].bankId)).toEqual(idsOf(made));
  });

  it('uses the entry the person already has, so its weights come along', () => {
    const id = idsOf(made)[0];
    const mine = createExerciseDef(data, bank.byId.get(id)!.name, id);
    data.sessions.push({ id: 's', date: '2026-12-01T10:00:00.000Z', routineId: 'x', dayId: 'y', entries: { [mine.id]: [{ weight: '50', reps: '8', done: true }] } });
    expect(knownExercises(data, bank)).toEqual({ known: new Set([id]), hidden: new Set() });
    mine.hidden = true;
    expect(knownExercises(data, bank).hidden).toEqual(new Set([id]));
    const day = keepAsDay(data, made, bank, activeRoutine(data).id);
    expect(day.exercises[0].exerciseId).toBe(mine.id);
    expect(mine.hidden).toBeUndefined();
  });
});
