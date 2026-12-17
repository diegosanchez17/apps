// Weekly sets per muscle: how much work each muscle got in the last 7 days, from the bank's muscles of each exercise.
// A set counts whole for the exercise's main muscles and half for the secondary ones, the usual way to count volume.
// The same counting gives what a routine plans for a week: each day once, with its sets.
import { escapeHtml } from '../shared/html';
import { icon } from '../shared/icons';
import { bankForDef, type BankIndex } from './bank';
import { activeRoutine, type GymData, type Routine, type Session } from './data';

const DAY_MS = 86_400_000;
const WINDOW_DAYS = 7;
// Hard sets per muscle and week that most hypertrophy guidance aims for.
export const TARGET = { low: 10, high: 20 };

export type Zone = 'low' | 'ok' | 'high';
export const zoneOf = (sets: number): Zone => (sets < TARGET.low ? 'low' : sets > TARGET.high ? 'high' : 'ok');

export interface MuscleVolume {
  muscles: { name: string; sets: number }[];
  // Sets of exercises the bank does not know, so their muscles are unknown.
  unknown: number;
}

// Sets that were done (ticked, or with data in a workout added by hand). A one-sided pair is one set.
function setsDone(session: Session, exerciseId: string): number {
  const rows = session.entries[exerciseId] ?? [];
  const done = rows.filter((set) => set.done).length;
  return rows.some((set) => set.side) ? done / 2 : done;
}

// Adds `sets` of one exercise to each of its muscles; false when the bank does not know it.
function addSets(totals: Map<string, number>, data: GymData, bank: BankIndex, exerciseId: string, sets: number): boolean {
  const def = data.exercises[exerciseId];
  const exercise = def && bankForDef(def, bank);
  if (!exercise) return false;
  for (const muscle of exercise.primary) totals.set(muscle, (totals.get(muscle) ?? 0) + sets);
  for (const muscle of exercise.secondary) totals.set(muscle, (totals.get(muscle) ?? 0) + sets / 2);
  return true;
}

const sorted = (totals: Map<string, number>): MuscleVolume['muscles'] =>
  [...totals].map(([name, sets]) => ({ name, sets })).sort((a, b) => b.sets - a.sets || a.name.localeCompare(b.name, 'es'));

export function muscleVolume(data: GymData, bank: BankIndex, now: number): MuscleVolume {
  const since = now - WINDOW_DAYS * DAY_MS;
  const totals = new Map<string, number>();
  let unknown = 0;
  for (const session of data.sessions) {
    const time = Date.parse(session.date);
    if (!(time > since && time <= now)) continue;
    for (const id of Object.keys(session.entries)) {
      const sets = setsDone(session, id);
      if (sets && !addSets(totals, data, bank, id, sets)) unknown += sets;
    }
  }
  return { muscles: sorted(totals), unknown };
}

// What a routine plans per week: every day done once, with the sets each exercise has
// (per side in one-sided ones, which is how a done pair counts above).
export function plannedVolume(data: GymData, routine: Routine, bank: BankIndex): MuscleVolume {
  const totals = new Map<string, number>();
  let unknown = 0;
  for (const day of routine.days) {
    for (const exercise of day.exercises) {
      if (!addSets(totals, data, bank, exercise.exerciseId, exercise.sets)) unknown += exercise.sets;
    }
  }
  return { muscles: sorted(totals), unknown };
}

const SETS = new Intl.NumberFormat('es-ES', { maximumFractionDigits: 1 });
const setsLabel = (n: number): string => `${SETS.format(n)} ${n === 1 ? 'serie' : 'series'}`;

interface Row { name: string; sets: number; planned?: number }

const GROUPS: { zone: Zone; title: string }[] = [
  { zone: 'low', title: `Por debajo de ${TARGET.low}` },
  { zone: 'ok', title: 'En rango' },
  { zone: 'high', title: `Por encima de ${TARGET.high}` },
];

// The muscles split by how far they are from the band, the furthest first in each group:
// what is missing on top, then what is in range, then what is left over.
export function groupByZone<T extends { name: string; sets: number }>(rows: T[]): { zone: Zone; rows: T[] }[] {
  const middle = (TARGET.low + TARGET.high) / 2;
  return GROUPS.map(({ zone }) => ({
    zone,
    rows: rows.filter((row) => zoneOf(row.sets) === zone)
      .sort((a, b) => Math.abs(b.sets - middle) - Math.abs(a.sets - middle) || a.name.localeCompare(b.name, 'es')),
  })).filter((group) => group.rows.length > 0);
}

// Bars on a shared scale with the 10–20 band behind them, grouped by zone. `planned` draws a mark where the routine aims.
function renderGroups(rows: Row[], idPrefix: string): string {
  const max = Math.max(TARGET.high + 4, ...rows.map((row) => Math.max(row.sets, row.planned ?? 0)));
  const pct = (value: number): string => `${((value / max) * 100).toFixed(1)}%`;
  const titles = Object.fromEntries(GROUPS.map((group) => [group.zone, group.title]));
  const groups = groupByZone(rows).map(({ zone, rows: list }) => {
    const items = list.map(({ name, sets, planned }) => {
      const plan = planned === undefined ? '' : `<i class="mv-plan" style="left:${pct(planned)}"></i>`;
      const planText = planned === undefined ? '' : `<span class="sr-only">, tu rutina prevé ${setsLabel(planned)}</span>`;
      return `
        <li class="mv-row is-${zone}">
          <span class="mv-name">${escapeHtml(name)}</span>
          <span class="mv-track" aria-hidden="true"><i class="mv-fill" style="width:${pct(sets)}"></i>${plan}</span>
          <span class="mv-value">${SETS.format(sets)}${planText}</span>
        </li>`;
    }).join('');
    const id = `${idPrefix}-${zone}`;
    return `
      <div class="mv-group is-${zone}">
        <h4 class="mv-group-title" id="${id}"><i class="mv-dot" aria-hidden="true"></i>${titles[zone]}<span class="mv-count">${list.length}</span></h4>
        <ul class="mv-list" aria-labelledby="${id}">${items}</ul>
      </div>`;
  }).join('');
  return `<div class="mv-groups" style="--mv-low:${pct(TARGET.low)};--mv-high:${pct(TARGET.high)}">${groups}</div>`;
}

const unknownNote = (unknown: number, verb: string): string =>
  (unknown ? `<p class="pc-hint">${setsLabel(unknown)} de ejercicios sin ficha en el banco no ${verb} aquí.</p>` : '');

// «Progreso → General»: the last 7 days, with a mark where the active routine aims. A muscle the routine
// trains but the week has not reached yet shows at 0, so the biggest gap is never missing from the list.
export function renderMuscleVolume(data: GymData, bank: BankIndex | undefined, now = Date.now()): string {
  if (!bank) return '';
  const { muscles, unknown } = muscleVolume(data, bank, now);
  const planned = new Map(plannedVolume(data, activeRoutine(data), bank).muscles.map((m) => [m.name, m.sets]));
  const rows: Row[] = muscles.map((m) => ({ ...m, ...(planned.has(m.name) && { planned: planned.get(m.name) }) }));
  for (const [name, sets] of planned) if (!rows.some((row) => row.name === name)) rows.push({ name, sets: 0, planned: sets });
  if (muscles.length === 0) return '';
  return `
    <section class="card muscle-volume" aria-labelledby="mv-title">
      <div class="pc-head"><h3 id="mv-title">Series por músculo</h3><span class="mv-window">Últimos 7 días</span></div>
      <p class="pc-hint">La franja marca ${TARGET.low}–${TARGET.high} series por semana, lo habitual para ganar músculo. Las de músculos secundarios cuentan media.${planned.size ? ' La raya es lo que prevé tu rutina.' : ''}</p>
      ${renderGroups(rows, 'mv')}
      ${unknownNote(unknown, 'cuentan')}
    </section>`;
}

// The routine editor: what the whole routine plans per week, folded under a one-line summary.
export function renderPlannedVolume(data: GymData, routine: Routine, bank: BankIndex | undefined, open: boolean): string {
  if (!bank) return '';
  const { muscles, unknown } = plannedVolume(data, routine, bank);
  if (muscles.length === 0) return '';
  const low = muscles.filter((m) => zoneOf(m.sets) === 'low').length;
  const high = muscles.filter((m) => zoneOf(m.sets) === 'high').length;
  const summary = [low && `${low} por debajo`, high && `${high} por encima`].filter(Boolean).join(' · ') || 'Todo en rango';
  return `
    <details class="card muscle-volume rt-volume" data-rt-volume ${open ? 'open' : ''}>
      <summary>
        <span class="rt-volume-text"><b>Series por semana</b><small>${summary}</small></span>
        ${icon('chevron')}
      </summary>
      <p class="pc-hint">Lo que suma la rutina si haces cada día una vez por semana. La franja marca ${TARGET.low}–${TARGET.high} series, lo habitual para ganar músculo; las de músculos secundarios cuentan media.</p>
      ${renderGroups(muscles, 'rtv')}
      ${unknownNote(unknown, 'se cuentan')}
    </details>`;
}
