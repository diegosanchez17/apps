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

export function searchBank(index: BankIndex, query: string): BankExercise[] {
  const key = normalizeName(query);
  if (!key) return [];
  return index.list.filter((e) => normalizeName(e.name).includes(key)).sort(byName);
}

// The bank exercise a catalog entry stands for: its own link, then the starting routine's, then the same name.
export function bankForDef(def: ExerciseDef, index: BankIndex): BankExercise | undefined {
  const linked = typeof def.bankId === 'string' ? index.byId.get(def.bankId) : undefined;
  return linked ?? index.byId.get(SEED_LINKS[def.id] ?? '') ?? index.byName.get(normalizeName(def.name));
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
