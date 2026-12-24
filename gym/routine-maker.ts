// What the app makes for the person, out of the hand-picked exercises of routine-pool.ts: a day, from its muscles, the
// number of exercises (or the time) and the equipment; or a whole routine, which is several of those days, from how many
// there are in a week. Rules only, no screen: that is routine-maker-sheet.ts.

import { BANK_GROUPS, bankForDef, linkedDef, type BankExercise, type BankIndex } from './bank';
import {
  activateRoutine, activeRoutine, addDay, addExercise, createExerciseDef, createRoutine, isBlankStart,
  type GymData, type Routine, type RoutineDay,
} from './data';
import { POOL, type Kit, type Move, type Role } from './routine-pool';

export const TIMES = [20, 40, 60] as const;
// As many as anyone may ask for; a time alone never goes past TIMED_MAX.
export const MAX_EXERCISES = 12;
const TIMED_MAX = 8;

export const PRESETS: readonly { label: string; groups: string[] }[] = [
  { label: 'Abdominales', groups: ['Abdomen'] },
  { label: 'Bíceps y espalda', groups: ['Espalda', 'Bíceps'] },
  { label: 'Pierna', groups: ['Cuádriceps', 'Femoral', 'Glúteo', 'Gemelo'] },
  { label: 'Pecho y tríceps', groups: ['Pecho', 'Tríceps'] },
  { label: 'Hombro', groups: ['Hombro'] },
  { label: 'Cuerpo entero', groups: ['Pecho', 'Espalda', 'Hombro', 'Abdomen', 'Cuádriceps', 'Femoral'] },
];

// `title`: what the day is called in the routine it was made for; without it, its muscles name it.
export interface Request { groups: readonly string[]; count: number; kit: Kit; title?: string }

export interface MadeExercise {
  bankId: string; group: string; move: string; role: Role; sets: number; reps: string; restSeconds: number;
  // What this place has already shown, so swapping goes through all of them before repeating.
  seen: string[];
}

export interface Made {
  request: Request;
  exercises: MadeExercise[];
  minutes: number;    // About how long it takes.
  missing: string[];  // Muscles asked for that get none, with so few exercises.
}

export interface Options {
  random: () => number;
  known: ReadonlySet<string>;   // Bank exercises with sets saved: they come up more.
  hidden: ReadonlySet<string>;  // Taken out of their lists by the person: never proposed.
  avoid?: ReadonlySet<string>;  // Just shown: «Otra propuesta» looks for others.
}

// How much of the workout each muscle takes, and with that its place in it: the biggest go first.
const WEIGHT: Record<string, number> = {
  Cuádriceps: 3.2, Espalda: 3.1, Pecho: 3, Femoral: 2.5, Glúteo: 2.5, Hombro: 2.5, Bíceps: 2, Tríceps: 2, Abdomen: 2,
};
const weightOf = (group: string): number => WEIGHT[group] ?? 1;
const bySize = (a: string, b: string): number => weightOf(b) - weightOf(a) || BANK_GROUPS.indexOf(a) - BANK_GROUPS.indexOf(b);
const byBody = (a: string, b: string): number => BANK_GROUPS.indexOf(a) - BANK_GROUPS.indexOf(b);

// How many of a muscle's exercises are big lifts when it has one, two, three… of them.
const BIGS: Record<string, readonly number[]> = { Espalda: [1, 2, 2, 3, 4], Hombro: [1, 1, 1, 1, 2], Tríceps: [0, 1, 1, 1, 2], Trapecio: [0, 1], Lumbar: [0, 1] };
const USUAL_BIGS = [1, 1, 2, 2, 3];

const SET_SECONDS = 40;    // Doing a set.
const SETUP_SECONDS = 45;  // Getting to the next exercise and setting it up.
const SPARE = 1.1;         // A workout can go this much over the time asked for.

const ORDER: Record<Role, number> = { big: 0, small: 1, core: 2, hold: 3 };

type Work = Pick<MadeExercise, 'sets' | 'reps' | 'restSeconds'>;

// `heavy`: the first big lift, with more sets, fewer reps and a longer rest. `bodyweight`: nothing to load, so more reps.
function workOf(role: Role, heavy: boolean, bodyweight: boolean): Work {
  if (role === 'hold') return { sets: 3, reps: '30-45 s', restSeconds: 60 };
  if (role === 'core' || bodyweight) return { sets: 3, reps: '12-20', restSeconds: 60 };
  if (role === 'small') return { sets: 3, reps: '10-15', restSeconds: 60 };
  return heavy ? { sets: 4, reps: '6-10', restSeconds: 150 } : { sets: 3, reps: '8-12', restSeconds: 90 };
}

const secondsOf = (work: Work): number => work.sets * (SET_SECONDS + work.restSeconds) + SETUP_SECONDS;
const isHeavy = ({ count, kit }: Request): boolean => count > 3 && kit !== 'none';

const NONE: ReadonlySet<string> = new Set();
interface Choice { bankId: string; move: Move }
// Everything a muscle can do with that equipment, in the order of the pool.
const choicesOf = (group: string, kit: Kit, hidden = NONE): Choice[] =>
  (POOL[group] ?? []).flatMap((move) => (move[kit] ?? []).filter((id) => !hidden.has(id)).map((bankId) => ({ bankId, move })));
const movesIn = (choices: readonly Choice[]): Move[] => [...new Set(choices.map(({ move }) => move))];

export const availableGroups = (kit: Kit): string[] => BANK_GROUPS.filter((group) => choicesOf(group, kit).length > 0);
const possibleGroups = (groups: readonly string[], kit: Kit, hidden: ReadonlySet<string>): string[] =>
  [...new Set(groups)].filter((group) => choicesOf(group, kit, hidden).length > 0).sort(bySize);

export const maxCount = (groups: readonly string[], kit: Kit, hidden = NONE): number =>
  Math.min(MAX_EXERCISES, possibleGroups(groups, kit, hidden).reduce((sum, group) => sum + choicesOf(group, kit, hidden).length, 0));

// Mostly the first movements of the list, the ones that matter most; now and then one further down, for variety.
function drawMove(moves: readonly Move[], random: () => number): Move {
  let at = 0;
  while (at < moves.length - 1 && random() > 0.85) at++;
  return moves[at];
}

function drawId(ids: readonly string[], { random, known, avoid }: Options): string {
  const weights = ids.map((id, at) => (1 / (at + 1)) * (known.has(id) ? 4 : 1) * (avoid?.has(id) ? 0.1 : 1));
  let point = random() * weights.reduce((sum, weight) => sum + weight, 0);
  return ids.find((_, at) => (point -= weights[at]) < 0) ?? ids[ids.length - 1];
}

type Drawn = Pick<MadeExercise, 'bankId' | 'group' | 'move' | 'role'>;
const countIn = (drawn: readonly Drawn[], group: string): number => drawn.filter((exercise) => exercise.group === group).length;
const isBig = ({ role }: { role: Role }): boolean => role === 'big';
const bigsWanted = (group: string, count: number): number => (BIGS[group] ?? USUAL_BIGS)[count - 1] ?? Math.ceil(count / 2);

// The muscle that gets the next exercise: every one gets its first, the biggest before; then the one with most weight
// per exercise. Movements run out before any is done twice.
function nextGroup(drawn: readonly Drawn[], { groups, kit }: Request, hidden: ReadonlySet<string>): string | undefined {
  const possible = possibleGroups(groups, kit, hidden);
  const has = (group: string): number => countIn(drawn, group);
  const fresh = possible.filter((group) => has(group) < movesIn(choicesOf(group, kit, hidden)).length);
  const open = fresh.length ? fresh : possible.filter((group) => has(group) < choicesOf(group, kit, hidden).length);
  return open.find((group) => !has(group))
    ?? open.reduce<string | undefined>((best, group) =>
      (best === undefined || weightOf(group) / (has(group) + 1) > weightOf(best) / (has(best) + 1) ? group : best), undefined);
}

// One more exercise for that muscle: a big lift or not, whichever it is short of, and a movement nobody does yet.
function drawFor(group: string, drawn: readonly Drawn[], kit: Kit, options: Options): Drawn {
  const mine = drawn.filter((exercise) => exercise.group === group);
  const wantsBig = mine.filter(isBig).length < bigsWanted(group, mine.length + 1);
  const left = choicesOf(group, kit, options.hidden).filter(({ bankId }) => !drawn.some((exercise) => exercise.bankId === bankId));
  const isFresh = ({ move }: Choice): boolean => !drawn.some((exercise) => exercise.move === move.move);
  const isKind = ({ move }: Choice): boolean => isBig(move) === wantsBig;
  const from = [left.filter((choice) => isFresh(choice) && isKind(choice)), left.filter(isFresh), left.filter(isKind), left].find((list) => list.length)!;
  const move = drawMove(movesIn(from), options.random);
  const bankId = drawId(from.filter((choice) => choice.move === move).map((choice) => choice.bankId), options);
  return { bankId, group, move: move.move, role: move.role };
}

// By kind of exercise and then by size of the muscle.
const byPlace = (a: Drawn, b: Drawn): number => ORDER[a.role] - ORDER[b.role] || bySize(a.group, b.group);
const placeInPool = ({ group, move }: Drawn): number => POOL[group].findIndex((other) => other.move === move);

function draw(request: Request, options: Options): Drawn[] {
  const drawn: Drawn[] = [];
  while (drawn.length < Math.min(request.count, MAX_EXERCISES)) {
    const group = nextGroup(drawn, request, options.hidden);
    if (!group) break;
    drawn.push(drawFor(group, drawn, request.kit, options));
  }
  return drawn.sort((a, b) => byPlace(a, b) || placeInPool(a) - placeInPool(b));
}

const minutesOf = (works: readonly Work[]): number => Math.round(works.reduce((sum, work) => sum + secondsOf(work), 0) / 60);

// About how long that many exercises take, before making the workout.
export function minutesFor(groups: readonly string[], kit: Kit, count: number, hidden = NONE): number {
  const request = { groups, kit, count };
  const usual = draw(request, { random: () => 0, known: NONE, hidden });
  return minutesOf(usual.map(({ role }, at) => workOf(role, at === 0 && isHeavy(request), kit === 'none')));
}

// How many exercises fit in that time, each with a movement of its own.
export function countFor(groups: readonly string[], kit: Kit, minutes: number, hidden = NONE): number {
  const moves = new Set(possibleGroups(groups, kit, hidden).flatMap((group) => movesIn(choicesOf(group, kit, hidden)).map(({ move }) => move)));
  const most = Math.min(TIMED_MAX, moves.size);
  let count = Math.min(1, most);
  while (count < most && minutesFor(groups, kit, count + 1, hidden) <= minutes * SPARE) count++;
  return count;
}

const isBodyweight = (kit: Kit, exercise: BankExercise | undefined): boolean =>
  kit !== 'gym' && (exercise?.equipment === 'Peso corporal' || exercise?.equipment === 'Otro');

// Gives every exercise its sets, reps and rest for the place it has, and the workout its time and what it leaves out.
function finish(request: Request, drawn: readonly (Drawn & { seen?: string[] })[], bank: BankIndex, hidden: ReadonlySet<string>): Made {
  const exercises = drawn.map((exercise, at) => ({
    ...exercise,
    seen: exercise.seen ?? [exercise.bankId],
    ...workOf(exercise.role, at === 0 && isHeavy(request), isBodyweight(request.kit, bank.byId.get(exercise.bankId))),
  }));
  const missing = possibleGroups(request.groups, request.kit, hidden).filter((group) => !countIn(exercises, group));
  return { request, exercises, minutes: minutesOf(exercises), missing };
}

export const makeWorkout = (request: Request, bank: BankIndex, options: Options): Made =>
  finish(request, draw(request, options), bank, options.hidden);

// ---- A whole routine ----

export const ROUTINE_DAYS = [2, 3, 4, 5, 6] as const;

export interface PlannedDay { title: string; groups: readonly string[] }

// The usual ways of sharing the body out. The abs go where there is most room for them.
const PUSH: PlannedDay = { title: 'Empuje', groups: ['Pecho', 'Hombro', 'Tríceps'] };
const PULL: PlannedDay = { title: 'Tirón', groups: ['Espalda', 'Bíceps', 'Abdomen'] };
const LEGS: PlannedDay = { title: 'Pierna', groups: ['Cuádriceps', 'Femoral', 'Glúteo', 'Gemelo'] };
const UPPER: PlannedDay = { title: 'Tren superior', groups: ['Pecho', 'Espalda', 'Hombro', 'Bíceps', 'Tríceps'] };
const LOWER: PlannedDay = { title: 'Tren inferior', groups: ['Cuádriceps', 'Femoral', 'Glúteo', 'Abdomen', 'Gemelo'] };
const SPLITS: Record<number, readonly PlannedDay[]> = {
  2: [UPPER, LOWER], 3: [PUSH, PULL, LEGS], 4: [UPPER, LOWER, UPPER, LOWER], 5: [PUSH, PULL, LEGS, UPPER, LOWER], 6: [PUSH, PULL, LEGS, PUSH, PULL, LEGS],
};
// Nothing pulls without equipment, so there the week goes by halves of the body.
const BARE_UPPER: PlannedDay = { title: 'Tren superior', groups: ['Pecho', 'Tríceps', 'Abdomen'] };
const BARE_WHOLE: PlannedDay = { title: 'Cuerpo entero', groups: ['Pecho', 'Cuádriceps', 'Glúteo', 'Femoral', 'Abdomen'] };
const BARE_SPLITS: Record<number, readonly PlannedDay[]> = {
  2: [BARE_UPPER, LEGS], 3: [BARE_UPPER, LEGS, BARE_WHOLE], 4: [BARE_UPPER, LEGS, BARE_UPPER, LEGS],
  5: [BARE_UPPER, LEGS, BARE_WHOLE, BARE_UPPER, LEGS], 6: [BARE_UPPER, LEGS, BARE_WHOLE, BARE_UPPER, LEGS, BARE_WHOLE],
};

// The days of a routine, in order. The ones that come twice are told apart by a letter.
export function weekOf(days: number, kit: Kit): PlannedDay[] {
  const week = (kit === 'none' ? BARE_SPLITS : SPLITS)[days] ?? [];
  return week.map((day, at) => {
    const isTwice = week.filter(({ title }) => title === day.title).length > 1;
    return isTwice ? { ...day, title: `${day.title} ${week.slice(0, at).some(({ title }) => title === day.title) ? 'B' : 'A'}` } : day;
  });
}

// Every day of the routine, made one after another: what one has already is left for last in the next ones.
export function makeRoutine({ days, minutes, kit }: { days: number; minutes: number; kit: Kit }, bank: BankIndex, options: Options): Made[] {
  const avoid = new Set(options.avoid);
  const made: Made[] = [];
  for (const { title, groups } of weekOf(days, kit)) {
    const day = makeWorkout({ title, groups, kit, count: countFor(groups, kit, minutes, options.hidden) }, bank, { ...options, avoid });
    if (!day.exercises.length) continue;
    day.exercises.forEach(({ bankId }) => avoid.add(bankId));
    made.push(day);
  }
  return made;
}

// The same workout with more or fewer exercises: the ones that stay keep their place.
export function withCount(made: Made, count: number, bank: BankIndex, options: Options): Made {
  const request = { ...made.request, count: Math.max(1, Math.min(count, MAX_EXERCISES)) };
  const exercises: (Drawn & { seen?: string[] })[] = [...made.exercises];
  while (exercises.length < request.count) {
    const group = nextGroup(exercises, request, options.hidden);
    if (!group) break;
    const added = drawFor(group, exercises, request.kit, options);
    // Same kinds and muscles are together, so the ones that go before it are all at the front.
    exercises.splice(exercises.filter((other) => byPlace(other, added) <= 0).length, 0, added);
  }
  while (exercises.length > request.count) {
    // The last muscle that got one gives it back: the least weight per exercise, and never its only one while others have more.
    const share = (group: string): number => weightOf(group) / countIn(exercises, group) + (countIn(exercises, group) === 1 ? 100 : 0);
    const group = [...new Set(exercises.map((exercise) => exercise.group))].sort((a, b) => share(a) - share(b) || bySize(b, a))[0];
    const mine = exercises.filter((exercise) => exercise.group === group);
    const dropsBig = mine.filter(isBig).length > (mine.length > 1 ? bigsWanted(group, mine.length - 1) : 0);
    const last = mine.filter((exercise) => isBig(exercise) === dropsBig).pop() ?? mine[mine.length - 1];
    exercises.splice(exercises.indexOf(last), 1);
  }
  return finish(request, exercises, bank, options.hidden);
}

// Every other exercise that could take that place: of the same muscle, not in the workout, and of a movement nobody else
// in it does, unless those are the only ones left.
function othersFor(made: Made, index: number, hidden: ReadonlySet<string>): Choice[] {
  const inUse = new Set(made.exercises.map(({ bankId }) => bankId));
  const taken = new Set(made.exercises.filter((_, at) => at !== index).map(({ move }) => move));
  const all = choicesOf(made.exercises[index].group, made.request.kit, hidden).filter(({ bankId }) => !inUse.has(bankId));
  const free = all.filter(({ move }) => !taken.has(move.move));
  return free.length ? free : all;
}

export const canSwap = (made: Made, index: number, hidden: ReadonlySet<string>): boolean => othersFor(made, index, hidden).length > 0;

// The same workout with another exercise for the same muscle in that place; undefined when there is no other.
export function swapExercise(made: Made, index: number, bank: BankIndex, options: Options): Made | undefined {
  const old = made.exercises[index];
  const others = othersFor(made, index, options.hidden);
  if (!others.length) return undefined;
  const unseen = others.filter(({ bankId }) => !old.seen.includes(bankId));
  const from = unseen.length ? unseen : others;
  // Another way of doing the same movement first, then the same kind of lift.
  const close = [from.filter(({ move }) => move.move === old.move), from.filter(({ move }) => move.role === old.role), from].find((list) => list.length)!;
  const bankId = drawId(close.map((other) => other.bankId), options);
  const { move, role } = close.find((other) => other.bankId === bankId)!.move;
  const seen = unseen.length ? [...old.seen, bankId] : [old.bankId, bankId];
  return finish(made.request, made.exercises.map((exercise, at) => (at === index ? { ...exercise, bankId, move, role, seen } : exercise)), bank, options.hidden);
}

const sameGroups = (a: readonly string[], b: readonly string[]): boolean => a.length === b.length && a.every((group) => b.includes(group));
export const presetOf = (groups: readonly string[]): string | undefined => PRESETS.find((preset) => sameGroups(preset.groups, groups))?.label;

// «Pecho, hombro y tríceps»; with more than three, the first two «y más».
export function nameOf(groups: readonly string[]): string {
  const preset = presetOf(groups);
  if (preset) return preset;
  const names = [...groups].sort(byBody).map((group, at) => (at ? group.toLowerCase() : group));
  const shown = names.length > 3 ? [...names.slice(0, 2), 'más'] : names;
  return shown.length > 1 ? `${shown.slice(0, -1).join(', ')} y ${shown[shown.length - 1]}` : shown[0] ?? 'Entreno';
}

const trained = (made: Made): string[] => [...new Set(made.exercises.map(({ group }) => group))];
// Its place in a routine, or what was asked for when it was a shortcut (a leg day without calves is still one); else, the
// muscles it does train.
export const titleOf = (made: Made): string => made.request.title ?? presetOf(made.request.groups) ?? nameOf(trained(made));
// Its muscles, for the line under its name; empty when the name already says them all.
export const focusOfDay = (made: Made): string => focusOf(trained(made), titleOf(made));

// The muscles under the name of the day, when the name does not already say them all.
function focusOf(groups: readonly string[], name: string): string {
  const said = name.toLowerCase();
  const names = [...groups].sort(byBody);
  if (name === 'Abdominales' || names.every((group) => said.includes(group.toLowerCase()))) return '';
  return names.map((group, at) => (at ? group.toLowerCase() : group)).join(' · ').slice(0, 60);
}

// The bank exercises the person has sets of, and the ones they took out of their lists.
export function knownExercises(data: GymData, bank: BankIndex): Pick<Options, 'known' | 'hidden'> {
  const known = new Set<string>();
  const hidden = new Set<string>();
  const done = new Set(data.sessions.flatMap((session) =>
    Object.entries(session.entries).filter(([, sets]) => sets.some((set) => set.weight || set.reps)).map(([id]) => id)));
  for (const def of Object.values(data.exercises)) {
    const bankId = bankForDef(def, bank)?.id;
    if (!bankId) continue;
    if (done.has(def.id)) known.add(bankId);
    if (def.hidden) hidden.add(bankId);
  }
  return { known, hidden };
}

// Fills a day with the workout. Exercises the person already has are used as they are, with their weights.
function fillDay(data: GymData, routineId: string, day: RoutineDay, made: Made, bank: BankIndex): void {
  day.name = titleOf(made);
  day.focus = focusOfDay(made);
  for (const { bankId, sets, reps, restSeconds } of made.exercises) {
    const exercise = bank.byId.get(bankId);
    if (!exercise) continue;
    const def = linkedDef(data, bankId, bank) ?? createExerciseDef(data, exercise.name, bankId);
    delete def.hidden;
    if (day.exercises.some((other) => other.exerciseId === def.id)) continue;
    addExercise(data, routineId, day.id, { exerciseId: def.id, sets, reps, restSeconds });
  }
}

// One more day of a routine.
export function keepAsDay(data: GymData, made: Made, bank: BankIndex, routineId: string): RoutineDay {
  const day = addDay(data, routineId);
  fillDay(data, routineId, day, made, bank);
  return day;
}

// A routine with all those days. The active one stays as it is, unless the person had none yet: then this is it.
export function keepAsRoutine(data: GymData, days: readonly Made[], bank: BankIndex): Routine {
  const isFirst = isBlankStart(data);
  const routine = isFirst ? activeRoutine(data) : createRoutine(data, '');
  routine.name = `Rutina de ${days.length} ${days.length === 1 ? 'día' : 'días'}`;
  routine.days = [];
  for (const made of days) keepAsDay(data, made, bank, routine.id);
  if (isFirst) activateRoutine(data, routine.id);
  return routine;
}
