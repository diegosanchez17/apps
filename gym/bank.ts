// Exercise bank: a hand-picked selection of free-exercise-db (github.com/yuhonas/free-exercise-db, public domain
// under the Unlicense) with names, muscles and technique in Spanish. Names gyms use in English stay in English.
// The data is its own lazy chunk; the two photos of each exercise load from the source repo when its sheet opens,
// and the service worker keeps them for offline use.

import { normalizeName, type ExerciseDef, type GymData } from './data';

export interface BankExercise {
  id: string;           // free-exercise-db id, also the folder of its photos.
  name: string;
  group: string;        // One of BANK_GROUPS.
  primary: string[];
  secondary: string[];
  focus: string[];      // The specific muscles and parts it trains, main first («Músculo: parte»).
  equipment: string;
  steps: string[];
}

export interface BankIndex {
  byId: Map<string, BankExercise>;
  byName: Map<string, BankExercise>;
  list: BankExercise[];
}

// Order of the group filter in the picker: upper body, core, legs.
export const BANK_GROUPS = [
  'Pecho', 'Espalda', 'Hombro', 'Trapecio', 'Bíceps', 'Tríceps', 'Antebrazo', 'Abdomen', 'Lumbar',
  'Cuádriceps', 'Femoral', 'Glúteo', 'Aductores y abductores', 'Gemelo',
];

// Exercises of the starting routine whose names differ from the bank's.
const SEED_LINKS: Record<string, string> = {
  'hack-squat': 'Hack_Squat',
  'smith-bulgarian': 'Smith_Single-Leg_Split_Squat',
  'lying-leg-curl': 'Lying_Leg_Curls',
  'single-leg-extension': 'Single-Leg_Leg_Extension',
  adductor: 'Thigh_Adductor',
  abductor: 'Thigh_Abductor',
  bench: 'Barbell_Bench_Press_-_Medium_Grip',
  'pec-deck': 'Butterfly',
  ohp: 'Standing_Military_Press',
  'cable-lateral': 'Standing_Low-Pulley_Deltoid_Raise',
  'dip-machine-triceps': 'Dip_Machine',
  'hip-thrust': 'Barbell_Hip_Thrust',
  rdl: 'Romanian_Deadlift',
  't-row': 'T-Bar_Row_with_Handle',
  'lat-pulldown': 'Wide-Grip_Lat_Pulldown',
  'reverse-pec-deck': 'Reverse_Machine_Flyes',
};

// Pinned to the commit the bank was built from, so the photos never change under it.
const IMAGE_BASE = 'https://raw.githubusercontent.com/yuhonas/free-exercise-db/1932bd844ae839ec2d9bcdc95be43f49636ee0d4/exercises/';

export function makeBankIndex(list: BankExercise[]): BankIndex {
  return {
    list,
    byId: new Map(list.map((e) => [e.id, e])),
    byName: new Map(list.map((e) => [normalizeName(e.name), e])),
  };
}

let loading: Promise<BankIndex> | undefined;
let loaded: BankIndex | undefined;

// Loads the bank once; later calls share the same promise. A failed load (offline before the chunk was cached)
// is forgotten, so the next call tries again.
export function loadBank(): Promise<BankIndex> {
  loading ??= import('./bank-data.json').then((module) => {
    loaded = makeBankIndex(module.default as BankExercise[]);
    return loaded;
  }, (error: unknown) => {
    loading = undefined;
    throw error;
  });
  return loading;
}

// The bank when it has already loaded, for synchronous renders.
export const bankIfLoaded = (): BankIndex | undefined => loaded;

const byName = (a: BankExercise, b: BankExercise): number => a.name.localeCompare(b.name, 'es');

export const bankInGroup = (index: BankIndex, group: string): BankExercise[] =>
  index.list.filter((e) => e.group === group).sort(byName);

// The equipment a group's exercises use, for its filter: most used first, «Otro» always last.
export function equipmentInGroup(index: BankIndex, group: string): { equipment: string; count: number }[] {
  const counts = new Map<string, number>();
  for (const e of index.list) if (e.group === group) counts.set(e.equipment, (counts.get(e.equipment) ?? 0) + 1);
  return [...counts].map(([equipment, count]) => ({ equipment, count })).sort((a, b) =>
    Number(a.equipment === 'Otro') - Number(b.equipment === 'Otro') || b.count - a.count || a.equipment.localeCompare(b.equipment, 'es'));
}

export function searchBank(index: BankIndex, query: string): BankExercise[] {
  const key = normalizeName(query);
  if (!key) return [];
  return index.list.filter((e) => normalizeName(e.name).includes(key)).sort(byName);
}

// Exercises the source repeats under another name and photos (the same movement): taken out of the bank,
// each pointing to the one kept, so entries linked to them, or named like them, keep their sheet and history.
export const BANK_ALIASES: Record<string, string> = {
  Seated_Dumbbell_Press: 'Dumbbell_Shoulder_Press',
  Incline_Dumbbell_Bench_With_Palms_Facing_In: 'Hammer_Grip_Incline_DB_Bench_Press',
  'Two-Arm_Kettlebell_Jerk': 'Double_Kettlebell_Jerk',
  Alternating_Hang_Clean: 'Double_Kettlebell_Alternating_Hang_Clean',
  'Standing_One-Arm_Dumbbell_Triceps_Extension': 'Dumbbell_One-Arm_Triceps_Extension',
  Lying_Triceps_Press: 'EZ-Bar_Skullcrusher',
  Barbell_Shoulder_Press: 'Seated_Barbell_Military_Press',
  Decline_Smith_Press: 'Smith_Machine_Decline_Press',
  Machine_Bench_Press: 'Leverage_Chest_Press',
  'Incline_Push-Up_Medium': 'Incline_Push-Up',
  Rope_Crunch: 'Cable_Crunch',
};

// Names the bank used before (the removed duplicates, and names corrected since), to the exercise they mean now.
const OLD_NAMES: Record<string, string> = Object.fromEntries(Object.entries({
  'Press de hombro sentado con mancuernas': 'Dumbbell_Shoulder_Press',
  'Press inclinado con mancuernas palmas hacia dentro': 'Hammer_Grip_Incline_DB_Bench_Press',
  'Press inclinado con mancuernas agarre martillo': 'Hammer_Grip_Incline_DB_Bench_Press',
  'Jerk doble con kettlebells': 'Double_Kettlebell_Jerk',
  'Clean alterno desde colgado con kettlebells': 'Double_Kettlebell_Alternating_Hang_Clean',
  'Extensión de tríceps sobre la cabeza con mancuerna a una mano de pie': 'Dumbbell_One-Arm_Triceps_Extension',
  'Press de tríceps tumbado con barra Z': 'EZ-Bar_Skullcrusher',
  'Skull crusher': 'EZ-Bar_Skullcrusher',
  'Press de hombro con barra': 'Seated_Barbell_Military_Press',
  'Press declinado en Smith con agarre ancho': 'Smith_Machine_Decline_Press',
  'Press banca en máquina': 'Leverage_Chest_Press',
  'Flexiones inclinadas agarre medio': 'Incline_Push-Up',
  'Crunch con cuerda en polea alta': 'Cable_Crunch',
  'Crunch en polea': 'Cable_Crunch',
  'Rotación externa boca abajo con mancuerna': 'Dumbbell_Lying_Pronation',
  'Rotación externa tumbado de lado con mancuerna': 'Dumbbell_Lying_Supination',
  'Elevación frontal con mancuerna': 'Front_Dumbbell_Raise',
  'Floor press con kettlebell a una mano': 'Extended_Range_One-Arm_Kettlebell_Floor_Press',
}).map(([name, id]) => [normalizeName(name), id]));

// The bank exercise a catalog entry stands for: its own link (or what a removed duplicate became), then the
// starting routine's, then the same name, then a name the bank used before.
// Two bank exercises for the same muscles: they share a main one.
export const sameMuscles = (a: BankExercise | undefined, b: BankExercise | undefined): boolean =>
  !!a && !!b && a.primary.some((muscle) => b.primary.includes(muscle));

export function bankForDef(def: ExerciseDef, index: BankIndex): BankExercise | undefined {
  const bankId = typeof def.bankId === 'string' ? def.bankId : undefined;
  const linked = bankId ? index.byId.get(bankId) ?? index.byId.get(BANK_ALIASES[bankId] ?? '') : undefined;
  const key = normalizeName(def.name);
  return linked ?? index.byId.get(SEED_LINKS[def.id] ?? '') ?? index.byName.get(key) ?? index.byId.get(OLD_NAMES[key] ?? '');
}

// Starting-routine exercises the bank lacks, shown with the sheet of the closest variant. Only for the sheet:
// they are not linked, so picking the real bank exercise never reuses them.
const SEED_CLOSEST: Record<string, string> = {
  'bayesian-curl': 'Standing_One-Arm_Cable_Curl',
  'assisted-pullup': 'Band_Assisted_Pull-Up',
  'glute-kickback': 'One-Legged_Cable_Kickback',
  'glute-hyperextension': 'Hyperextensions_Back_Extensions',
};

const STOPWORDS = new Set(['en', 'con', 'de', 'del', 'a', 'al', 'la', 'el', 'los', 'las', 'y', 'o', 'un', 'una', 'para', 'sobre', 'tras']);
// Words that say how or with what, not which exercise: a match needs at least one other word in common.
const GENERIC = new Set(['maquina', 'polea', 'barra', 'mancuerna', 'banco', 'smith', 'agarre', 'sentado', 'pie', 'mano', 'unilateral', 'abierto', 'estrecho', 'z']);

// Words of a name without accents, filler words or plurals («Elevaciones laterales» → elevacion, lateral).
function words(name: string): Set<string> {
  const stem = (w: string): string => (w.length > 4 && w.endsWith('es') ? w.slice(0, -2) : w.length > 3 && w.endsWith('s') ? w.slice(0, -1) : w);
  return new Set(normalizeName(name).split(/[^a-z0-9]+/).filter((w) => w && !STOPWORDS.has(w)).map(stem));
}

const closestCache = new WeakMap<BankIndex, Map<string, BankExercise | undefined>>();

// Bank exercise whose name shares the most words with `name` (at least half of them, one not generic);
// on a tie, the one with the fewest extra words.
export function closestBank(name: string, index: BankIndex): BankExercise | undefined {
  let cache = closestCache.get(index);
  if (!cache) closestCache.set(index, (cache = new Map()));
  const key = normalizeName(name);
  if (cache.has(key)) return cache.get(key);
  const mine = words(name);
  let best: { exercise: BankExercise; shared: number; extra: number } | undefined;
  for (const exercise of index.list) {
    const theirs = words(exercise.name);
    const common = [...mine].filter((w) => theirs.has(w));
    if (common.length * 2 < mine.size || !common.some((w) => !GENERIC.has(w))) continue;
    const candidate = { exercise, shared: common.length, extra: theirs.size - common.length };
    if (!best || candidate.shared > best.shared || (candidate.shared === best.shared && candidate.extra < best.extra)) best = candidate;
  }
  cache.set(key, best?.exercise);
  return best?.exercise;
}

// Technique sheet for a catalog entry: its bank exercise, else the closest one.
export const bankSheetFor = (def: ExerciseDef, index: BankIndex): BankExercise | undefined =>
  bankForDef(def, index) ?? index.byId.get(SEED_CLOSEST[def.id] ?? '') ?? closestBank(def.name, index);

// The catalog entry (hidden ones too) already standing for a bank exercise.
export const linkedDef = (data: GymData, bankId: string, index: BankIndex): ExerciseDef | undefined =>
  Object.values(data.exercises).find((def) => bankForDef(def, index)?.id === bankId);

export const bankImages = (exercise: BankExercise): string[] =>
  [0, 1].map((i) => `${IMAGE_BASE}${encodeURIComponent(exercise.id)}/${i}.jpg`);

// A catalog entry that stands for a bank exercise: its name and technique come from the bank, so it is not
// renamed or hidden. Every other entry is a custom exercise.
export const isBankEntry = (def: ExerciseDef, index: BankIndex): boolean => bankForDef(def, index) !== undefined;

// Gives every bank entry its bank link and the bank's name (ids stay, so history and records keep going).
// A name another entry already has is left alone. Returns whether anything changed.
export function adoptBankNames(data: GymData, index: BankIndex): boolean {
  let changed = false;
  for (const def of Object.values(data.exercises)) {
    const linked = bankForDef(def, index);
    if (!linked) continue;
    if (def.bankId !== linked.id) { def.bankId = linked.id; changed = true; }
    if (def.name === linked.name) continue;
    const key = normalizeName(linked.name);
    if (Object.values(data.exercises).some((other) => other !== def && normalizeName(other.name) === key)) continue;
    def.name = linked.name;
    changed = true;
  }
  return changed;
}
