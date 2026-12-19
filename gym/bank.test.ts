import { describe, expect, it } from 'vitest';
import { BANK_ALIASES, adoptBankNames, equipmentInGroup, bankForDef, bankImages, bankInGroup, bankSheetFor, closestBank, isBankEntry, linkedDef, makeBankIndex, searchBank, type BankExercise } from './bank';
import { createExerciseDef, migrate } from './data';
import bankData from './bank-data.json';

const sample: BankExercise[] = [
  { id: 'Face_Pull', name: 'Face pull', group: 'Hombro', primary: ['Hombros'], secondary: ['Espalda media'], focus: ['x'], equipment: 'Polea', steps: ['a'] },
  { id: 'Side_Lateral_Raise', name: 'Elevaciones laterales', group: 'Hombro', primary: ['Hombros'], secondary: [], focus: ['x'], equipment: 'Mancuernas', steps: ['b'] },
  { id: 'Barbell_Hip_Thrust', name: 'Hip thrust', group: 'Glúteo', primary: ['Glúteos'], secondary: ['Femorales'], focus: ['x'], equipment: 'Barra', steps: ['c'] },
  { id: 'Romanian_Deadlift', name: 'Peso muerto rumano', group: 'Femoral', primary: ['Femorales'], secondary: [], focus: ['x'], equipment: 'Barra', steps: ['d'] },
];
const index = makeBankIndex(sample);

describe('exercise bank', () => {
  it('lists a group sorted by name', () => {
    expect(bankInGroup(index, 'Hombro').map((e) => e.name)).toEqual(['Elevaciones laterales', 'Face pull']);
    expect(bankInGroup(index, 'Pecho')).toEqual([]);
  });

  it('searches names ignoring accents and case', () => {
    expect(searchBank(index, 'FACE').map((e) => e.id)).toEqual(['Face_Pull']);
    expect(searchBank(index, 'peso muerto').map((e) => e.id)).toEqual(['Romanian_Deadlift']);
    expect(searchBank(index, 'elevacion').map((e) => e.id)).toEqual(['Side_Lateral_Raise']);
    expect(searchBank(index, '  ')).toEqual([]);
  });

  it('links a catalog exercise by its bank id, its seed id or its name', () => {
    expect(bankForDef({ id: 'x', name: 'Otro nombre', bankId: 'Face_Pull' }, index)?.id).toBe('Face_Pull');
    expect(bankForDef({ id: 'hip-thrust', name: 'Mi hip thrust' }, index)?.id).toBe('Barbell_Hip_Thrust');
    expect(bankForDef({ id: 'y', name: 'peso muerto RUMANO' }, index)?.id).toBe('Romanian_Deadlift');
    expect(bankForDef({ id: 'z', name: 'Algo inventado' }, index)).toBeUndefined();
    // A stale or broken bank id falls back to the name.
    expect(bankForDef({ id: 'w', name: 'Face pull', bankId: 'Gone' }, index)?.id).toBe('Face_Pull');
  });

  it('finds the catalog entry already linked to a bank exercise', () => {
    const data = migrate({});
    expect(linkedDef(data, 'Barbell_Hip_Thrust', index)?.id).toBe('hip-thrust');
    expect(linkedDef(data, 'Face_Pull', index)).toBeUndefined();
    const def = createExerciseDef(data, 'Face pull', 'Face_Pull');
    expect(def.bankId).toBe('Face_Pull');
    expect(linkedDef(data, 'Face_Pull', index)?.id).toBe(def.id);
  });

  it('builds both photo urls from the source repo', () => {
    expect(bankImages(sample[0])).toEqual([
      'https://raw.githubusercontent.com/yuhonas/free-exercise-db/1932bd844ae839ec2d9bcdc95be43f49636ee0d4/exercises/Face_Pull/0.jpg',
      'https://raw.githubusercontent.com/yuhonas/free-exercise-db/1932bd844ae839ec2d9bcdc95be43f49636ee0d4/exercises/Face_Pull/1.jpg',
    ]);
  });
});

describe('createExerciseDef with a bank id', () => {
  it('links an existing entry with the same name instead of duplicating it', () => {
    const data = migrate({});
    const before = Object.keys(data.exercises).length;
    const def = createExerciseDef(data, 'hip THRUST', 'Barbell_Hip_Thrust');
    expect(def.id).toBe('hip-thrust');
    expect(def.bankId).toBe('Barbell_Hip_Thrust');
    expect(Object.keys(data.exercises)).toHaveLength(before);
  });
});

describe('bundled bank data', () => {
  const all = bankData as BankExercise[];
  const full = makeBankIndex(all);

  it('is well formed', () => {
    expect(all.length).toBeGreaterThan(150);
    expect(new Set(all.map((e) => e.id)).size).toBe(all.length);
    expect(new Set(all.map((e) => e.name.toLowerCase())).size).toBe(all.length);
    for (const e of all) {
      expect(e.name.trim()).toBe(e.name);
      expect(e.primary.length).toBeGreaterThan(0);
      expect(e.steps.length).toBeGreaterThan(0);
      expect(e.focus.length).toBeGreaterThan(0);
      expect(new Set(e.focus).size).toBe(e.focus.length);
      for (const part of e.focus) expect(part.trim()).toBe(part);
    }
  });

  it('links every seed exercise it claims to', () => {
    const data = migrate({});
    const linked = Object.values(data.exercises).filter((def) => bankForDef(def, full));
    expect(linked.length).toBeGreaterThanOrEqual(15);
  });

  it('sends a removed duplicate to the exercise kept, by id and by its old name', () => {
    for (const [gone, kept] of Object.entries(BANK_ALIASES)) {
      expect(full.byId.has(gone)).toBe(false);
      expect(full.byId.has(kept)).toBe(true);
    }
    expect(bankForDef({ id: 'a', name: 'Mi press', bankId: 'Seated_Dumbbell_Press' }, full)?.id).toBe('Dumbbell_Shoulder_Press');
    expect(bankForDef({ id: 'b', name: 'Press de hombro sentado con mancuernas' }, full)?.id).toBe('Dumbbell_Shoulder_Press');
    expect(bankForDef({ id: 'c', name: 'Rotación externa boca abajo con mancuerna' }, full)?.id).toBe('Dumbbell_Lying_Pronation');
  });

  it('renames a linked exercise to the one kept, keeping its id and history', () => {
    const data = migrate({});
    data.exercises.mine = { id: 'mine', name: 'Press de hombro sentado con mancuernas', bankId: 'Seated_Dumbbell_Press' };
    expect(adoptBankNames(data, full)).toBe(true);
    expect(data.exercises.mine).toMatchObject({ id: 'mine', name: 'Press de hombro con mancuernas', bankId: 'Dumbbell_Shoulder_Press' });
  });
});

describe('technique sheet for exercises without an exact match', () => {
  const full = makeBankIndex(bankData as BankExercise[]);

  it('gives every starting-routine exercise a sheet', () => {
    const data = migrate({});
    const missing = Object.values(data.exercises).filter((def) => !bankSheetFor(def, full)).map((def) => def.name);
    expect(missing).toEqual([]);
  });

  it('uses the closest one for the four seeds the bank lacks, without linking them', () => {
    const data = migrate({});
    const sheet = (id: string) => bankSheetFor(data.exercises[id], full)?.name;
    expect(sheet('bayesian-curl')).toBe('Curl a una mano en polea');
    expect(sheet('assisted-pullup')).toBe('Dominadas asistidas con banda');
    expect(sheet('glute-kickback')).toBe('Patada de glúteo en polea');
    expect(sheet('glute-hyperextension')).toBe('Hiperextensiones lumbares');
    // Approximate: picking the real bank exercise must not reuse these entries.
    expect(bankForDef(data.exercises['glute-kickback'], full)).toBeUndefined();
  });

  it('finds the closest name for one of your own exercises', () => {
    const sheet = (name: string) => closestBank(name, full)?.name;
    expect(sheet('Press inclinado máquina')).toBe('Press inclinado en máquina');
    expect(sheet('elevaciones laterales')).toBe('Elevaciones laterales');
    expect(sheet('elevación lateral mancuerna')).toMatch(/^Elevaci[oó]n(es)? lateral.*mancuerna/i);
    expect(sheet('Jalón al pecho')).toBe('Jalón al pecho agarre abierto');
    expect(sheet('Zumba')).toBeUndefined();
    expect(sheet('Máquina')).toBeUndefined();
  });
});

describe('adoptBankNames', () => {
  const full = makeBankIndex(bankData as BankExercise[]);

  it('gives the starting routine the bank names and links, keeping ids', () => {
    const data = migrate({});
    expect(adoptBankNames(data, full)).toBe(true);
    expect(data.exercises['bench']).toMatchObject({ name: 'Press banca con barra', bankId: 'Barbell_Bench_Press_-_Medium_Grip' });
    expect(data.exercises['lat-pulldown'].name).toBe('Jalón al pecho agarre abierto');
    expect(data.exercises['hip-thrust'].name).toBe('Hip thrust');
    // Not in the bank: stays as it is, a custom exercise.
    expect(data.exercises['bayesian-curl']).toEqual({ id: 'bayesian-curl', name: 'Curl bayesian en polea' });
    expect(adoptBankNames(data, full)).toBe(false);
  });

  it('never makes two entries share a name', () => {
    const data = migrate({});
    data.exercises['mine'] = { id: 'mine', name: 'Press banca con barra' };
    adoptBankNames(data, full);
    expect(data.exercises['bench'].name).toBe('Press banca plano con barra');
    expect(data.exercises['bench'].bankId).toBe('Barbell_Bench_Press_-_Medium_Grip');
  });

  it('tells bank entries from custom ones', () => {
    const data = migrate({});
    expect(isBankEntry(data.exercises['bench'], full)).toBe(true);
    expect(isBankEntry(data.exercises['bayesian-curl'], full)).toBe(false);
    expect(isBankEntry({ id: 'x', name: 'Face pull' }, full)).toBe(true);
  });
});

describe('equipment of a bank group', () => {
  const shoulder = (id: string, equipment: string): BankExercise =>
    ({ id, name: id, group: 'Hombro', primary: [], secondary: [], focus: ['x'], equipment, steps: [] });
  const groups = makeBankIndex([
    shoulder('a', 'Polea'), shoulder('b', 'Mancuernas'), shoulder('c', 'Otro'), shoulder('d', 'Mancuernas'),
  ]);

  it('lists the equipment the group has, most used first and «Otro» last', () => {
    expect(equipmentInGroup(groups, 'Hombro')).toEqual([
      { equipment: 'Mancuernas', count: 2 }, { equipment: 'Polea', count: 1 }, { equipment: 'Otro', count: 1 },
    ]);
  });

  it('is empty for a group with no exercises', () => {
    expect(equipmentInGroup(groups, 'Pecho')).toEqual([]);
  });
});
