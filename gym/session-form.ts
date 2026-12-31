// The logic behind the past-workout editor, kept apart from its markup so it can be tested.
import { isSided } from './sides';
import type { GymData, SetLog } from './data';

const pad = (value: number): string => String(value).padStart(2, '0');

// YYYY-MM-DD in local time.
export const localDate = (date: Date): string => `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;

export function shiftDays(day: string, days: number): string {
  const [year, month, date] = day.split('-').map(Number);
  return localDate(new Date(year, month - 1, date + days));
}

// The chosen day at the time of the original workout (or 18:00 for one added by hand), as ISO.
export function withDay(iso: string | undefined, day: string): string {
  const [year, month, date] = day.split('-').map(Number);
  const time = iso ? new Date(iso) : undefined;
  return new Date(year, month - 1, date, time?.getHours() ?? 18, time?.getMinutes() ?? 0).toISOString();
}

// «Hoy», «Ayer», else the weekday and date: «lunes, 7 dic».
export function dayLabel(day: string, today: string): string {
  if (day === today) return 'Hoy';
  if (day === shiftDays(today, -1)) return 'Ayer';
  const [year, month, date] = day.split('-').map(Number);
  const when = new Date(year, month - 1, date);
  const label = when.toLocaleDateString('es-ES', { weekday: 'long', day: 'numeric', month: 'short' }).replace('.', '');
  return label.charAt(0).toUpperCase() + label.slice(1);
}

export const hasData = (set: SetLog): boolean => !!(set.weight.trim() || set.reps.trim());

// The sets of an exercise from the latest workout before `day` that logged it (the one being edited left out).
export function lastBefore(data: GymData, exerciseId: string, day: string, skipId?: string): { date: string; sets: SetLog[] } | undefined {
  for (let i = data.sessions.length - 1; i >= 0; i--) {
    const session = data.sessions[i];
    if (session.id === skipId || localDate(new Date(session.date)) >= day) continue;
    const sets = session.entries[exerciseId];
    if (sets?.some(hasData)) return { date: session.date, sets };
  }
  return undefined;
}

// The set of `previous` that matches row `index` of `rows`, across a change between both-sides and one-sided logging.
function matching(previous: readonly SetLog[], rows: readonly SetLog[], index: number): SetLog | undefined {
  const now = isSided(rows);
  const before = isSided(previous);
  if (now === before) return previous[index];
  return now ? previous[Math.floor(index / 2)] : previous[index * 2];
}

// What last time's rows suggest for each row: the placeholders.
export function hintsFor(rows: readonly SetLog[], previous: readonly SetLog[] | undefined): { weight: string; reps: string }[] {
  return rows.map((_, index) => {
    const set = previous ? matching(previous, rows, index) : undefined;
    return { weight: set?.weight ?? '', reps: set?.reps ?? '' };
  });
}

// Fills the rows left empty with last time's values; rows already typed in stay as they are. Returns how many it filled.
export function fillFromLast(rows: SetLog[], previous: readonly SetLog[]): number {
  let filled = 0;
  rows.forEach((row, index) => {
    const set = matching(previous, rows, index);
    if (hasData(row) || !set || !hasData(set)) return;
    row.weight = set.weight;
    row.reps = set.reps;
    filled++;
  });
  return filled;
}

// The weight typed nearest above row `index`, on the same side: a set usually repeats the weight before it.
export function weightAbove(rows: readonly SetLog[], index: number): string {
  const step = isSided(rows) ? 2 : 1;
  for (let i = index - step; i >= 0; i -= step) if (rows[i].weight.trim()) return rows[i].weight.trim();
  return '';
}

// Last time in one short line: sets at the same weight grouped («60 × 8, 8, 7 · 65 × 5»), both sides as «10/9».
export function lastLine(sets: readonly SetLog[], timed = false): string {
  const sided = isSided(sets);
  const rows = sided
    ? sets.flatMap((set, index) => (index % 2 ? [] : [{ weight: set.weight || sets[index + 1]?.weight || '', reps: [set.reps, sets[index + 1]?.reps].filter(Boolean).join('/') }]))
    : sets.map((set) => ({ weight: set.weight, reps: set.reps }));
  if (timed) return `${rows.map(({ reps }) => reps).filter(Boolean).join(', ') || '–'} s`;
  const groups: { weight: string; reps: string[] }[] = [];
  for (const row of rows) {
    if (!row.weight && !row.reps) continue;
    const group = groups.at(-1);
    if (group && group.weight === row.weight) group.reps.push(row.reps); else groups.push({ weight: row.weight, reps: [row.reps] });
  }
  return groups.map(({ weight, reps }) => {
    const list = reps.filter(Boolean).join(', ');
    if (!weight) return `${list} reps`;
    return list ? `${weight} × ${list}` : `${weight} kg`;
  }).join(' · ');
}

// Only what a number field can hold: digits and one decimal mark for weights, digits for reps.
export function cleanNumber(text: string, decimals: boolean): string {
  if (!decimals) return text.replace(/\D/g, '').slice(0, 3);
  const [whole, ...rest] = text.replace(/[^\d.,]/g, '').split(/[.,]/);
  return (rest.length ? `${whole},${rest.join('').slice(0, 2)}` : whole).slice(0, 6);
}

// Minutes typed for the length, as seconds; nothing when empty or not a sensible length (1 min to 6 h).
export function durationFrom(minutes: string): number | undefined {
  const value = Number(minutes);
  return Number.isInteger(value) && value >= 1 && value <= 360 ? value * 60 : undefined;
}

// One set more or one fewer (both sides together for one-sided exercises), between 1 and `max` sets.
export function resizeRows(rows: SetLog[], change: 1 | -1, max: number): boolean {
  const sided = isSided(rows);
  const per = sided ? 2 : 1;
  const count = rows.length / per;
  if (change > 0) {
    if (count >= max) return false;
    rows.push(...(sided ? [{ weight: '', reps: '', done: false, side: 'L' as const }, { weight: '', reps: '', done: false, side: 'R' as const }] : [{ weight: '', reps: '', done: false }]));
    return true;
  }
  if (count <= 1) return false;
  rows.splice(-per);
  return true;
}
