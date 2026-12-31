// One-sided exercises: each set is done with the left and then the right side, so a workout shows a row for each.
// Rows are always stored in pairs (L, R, L, R…); the order chosen on the card only changes how they are walked.
// Pure, so it is tested on its own.

import type { ExerciseDef, SetLog } from './data';

export type SideOrder = 'alternate' | 'block';

// The choice in the exercise editors (sheet and routine list); `attrs` names the action of its buttons.
export function sideOrderHtml(order: SideOrder | undefined, hidden: boolean, attrs = 'data-ex-action="side-order"'): string {
  const choice = (value: SideOrder, label: string): string =>
    `<button type="button" class="metric-btn" ${attrs} data-order="${value}" aria-pressed="${(order ?? 'alternate') === value}">${label}</button>`;
  return `<div class="metric-seg side-seg ex-side-order" role="group" aria-label="Orden de los lados"${hidden ? ' hidden' : ''}>${choice('alternate', 'Alternando')}${choice('block', 'Un lado entero')}</div>`;
}
type Side = NonNullable<SetLog['side']>;

export const plain = (text: string): string => text.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();

// Only the clear cases: lunges, alternating lifts and the like are left for the person to mark.
// «Plancha lateral» only at the start: «Flexión con giro a plancha lateral» turns to both sides in the same set.
const BY_NAME = /^planchas? lateral(es)?\b|\b(unilateral(es)?|(a|con|de) una? (mano|brazo|pierna|pie)|bulgaras?|pistol|patadas? de gluteo)\b/;
const BY_NOTE = /\b(por|cada) (pierna|brazo|lado|mano)\b/;

// What the person chose for the exercise, else what its name or its note in the routine says.
export const isUnilateral = (def: ExerciseDef | undefined, notes = ''): boolean =>
  def?.unilateral ?? (BY_NAME.test(plain(def?.name ?? '')) || BY_NOTE.test(plain(notes)));

// A note that says nothing but the side: it belongs to the exercise, so it goes when that one is swapped.
export const isSideNote = (notes = ''): boolean => /^(por|cada) (pierna|brazo|lado|mano)\.?$/.test(plain(notes).trim());

export const isSided = (sets: readonly SetLog[]): boolean => sets.some((set) => set.side);

const isEmpty = (set: SetLog | undefined): boolean => !set || (!set.weight && !set.reps && !set.done);
const emptySet = (side?: Side): SetLog => ({ weight: '', reps: '', done: false, ...(side && { side }) });

// The rows an exercise should have now, changed in place: `sets` of them, or that many per side. Only empty rows are
// ever dropped. What was logged before becoming one-sided stays on the left; and while the right side holds
// anything, the workout keeps both sides even if the exercise no longer is.
export function syncRows(rows: SetLog[], sets: number, unilateral: boolean): void {
  if (unilateral && !isSided(rows)) {
    const logged = rows.filter((row) => !isEmpty(row));
    rows.splice(0, rows.length, ...logged.flatMap((row) => [{ ...row, side: 'L' as const }, emptySet('R')]));
  } else if (!unilateral && isSided(rows) && rows.every((row) => row.side !== 'R' || isEmpty(row))) {
    rows.splice(0, rows.length, ...rows.filter((row) => row.side !== 'R').map(({ side: _, ...row }) => row));
  }
  if (unilateral || isSided(rows)) {
    while (rows.length > sets * 2 && isEmpty(rows.at(-1)) && isEmpty(rows.at(-2))) rows.splice(-2);
    while (rows.length < sets * 2) rows.push(emptySet(rows.length % 2 ? 'R' : 'L'));
    return;
  }
  while (rows.length > sets && isEmpty(rows.at(-1))) rows.pop();
  while (rows.length < sets) rows.push(emptySet());
}

// The set of last time that row `index` is compared with: the same side, or the only one there was.
export function previousSet(previous: readonly SetLog[] | undefined, sets: readonly SetLog[], index: number): SetLog | undefined {
  if (!previous) return undefined;
  const now = isSided(sets);
  const before = isSided(previous);
  if (now === before) return previous[index];
  return now ? previous[Math.floor(index / 2)] : previous[index * 2];
}

// Positions of the rows in the order they are done.
export function rowOrder(sets: readonly SetLog[], order: SideOrder): number[] {
  const all = sets.map((_, index) => index);
  if (!isSided(sets) || order === 'alternate') return all;
  return [...all.filter((index) => sets[index].side !== 'R'), ...all.filter((index) => sets[index].side === 'R')];
}

// The first row still to do, in that order; -1 when they are all done.
export const nextRow = (sets: readonly SetLog[], order: SideOrder): number =>
  rowOrder(sets, order).find((index) => !sets[index].done) ?? -1;

// The field to fill in before a set can count as done: without reps it would be saved blank and left out of the
// history. The weight comes first, unless the exercise is done without any; a set with reps and no weight is fine.
export const missingField = (set: SetLog, unweighted: boolean): 'weight' | 'reps' | undefined => {
  if (set.reps.trim()) return undefined;
  return set.weight.trim() || unweighted ? 'reps' : 'weight';
};

// Whether the rest starts after ticking a row: alternating, only once both sides of that set are done.
export const restsAfter = (sets: readonly SetLog[], index: number, order: SideOrder): boolean =>
  !isSided(sets) || order === 'block' || !!sets[index % 2 ? index - 1 : index + 1]?.done;

// "60 kg · 8/8/7" when every set used the same weight, "60×8 · 55×8" otherwise.
function formatSide(sets: readonly SetLog[], timed: boolean): string {
  if (timed) return `${sets.filter((set) => set.reps).map((set) => set.reps).join('/') || '–'} s`;
  const filled = sets.filter((set) => set.weight || set.reps);
  const weights = new Set(filled.map((set) => set.weight));
  // With the body's own weight: just the reps.
  if (weights.size === 1 && !filled[0].weight) return `${filled.map((set) => set.reps).join('/')} reps`;
  if (weights.size === 1 && filled[0].weight) return `${filled[0].weight} kg · ${filled.map((set) => set.reps || '–').join('/')}`;
  return filled.map((set) => `${set.weight || '–'}×${set.reps || '–'}`).join(' · ');
}

// Both sides are told apart only when they differ.
export function formatSets(sets: readonly SetLog[], timed = false): string {
  if (!isSided(sets)) return formatSide(sets, timed);
  const left = formatSide(sets.filter((set) => set.side !== 'R'), timed);
  const right = formatSide(sets.filter((set) => set.side === 'R'), timed);
  if (left === right) return `${left} por lado`;
  return [left && `Izq ${left}`, right && `Der ${right}`].filter(Boolean).join(' · ');
}

// Double progression: every set, on both sides, at the top of the rep range means it is time to add weight.
export function shouldRaiseWeight({ sets, reps }: { sets: number; reps: string }, previous?: readonly SetLog[]): boolean {
  const top = Number(reps.split('-').at(-1));
  return !!previous && previous.length >= sets * (isSided(previous) ? 2 : 1) && previous.every((set) => Number(set.reps) >= top);
}

const kilos = (text: string): number => Number(text.replace(',', '.'));
const KG_TEXT = new Intl.NumberFormat('es-ES', { maximumFractionDigits: 2, useGrouping: false });

// The weight to try once the top of the range is reached: the heaviest of last time plus one step, or, in
// assisted exercises, the lightest help minus one step (never below no help). Undefined without any weight.
export function nextWeight(previous: readonly SetLog[], step: number, assisted = false): string | undefined {
  const weights = previous.filter((set) => set.weight.trim()).map((set) => kilos(set.weight)).filter((value) => Number.isFinite(value) && (assisted ? value >= 0 : value > 0));
  if (weights.length === 0) return undefined;
  const next = assisted ? Math.max(0, Math.min(...weights) - step) : Math.max(...weights) + step;
  return KG_TEXT.format(next);
}
