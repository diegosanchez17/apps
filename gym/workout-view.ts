// The workout under way: the strip with its exercises and the open one, with the set to do now in big and the rest as
// lines. Only what it looks like; main.ts keeps the sets and handles the touches.

import { escapeHtml } from '../shared/html';
import { icon } from '../shared/icons';
import { MAX_NOTE_LENGTH, MAX_SETS_PER_EXERCISE, type SetLog } from './data';
import { moreMenuHtml, type MenuItem } from './more-menu';
import { shownSet } from './set-steps';
import { isSided, nextRow, previousSet, rowOrder, type SideOrder } from './sides';
import type { TodayRow } from './today';

export interface ExerciseView {
  row: TodayRow;
  name: string;
  sets: SetLog[];
  // Last time's, which fill in what is still empty.
  previous?: SetLog[];
  order: SideOrder;
  // Position of the set opened by hand; otherwise it is the first still to do.
  selected?: number;
  // Sets whose weight was taken down to nothing: last time's does not come back.
  cleared: ReadonlySet<number>;
  tags: readonly { kind: 'raise' | 'guide' | 'today'; text: string }[];
  // Its «ficha técnica» in the bank.
  sheetId?: string;
  note?: string;
  lastNote?: { date: string; text: string };
  // Sets added or taken away only for today.
  changedToday?: boolean;
  canSkip: boolean;
  // The exercise to go on with; none when everything else is done.
  next?: { id: string; name: string };
}

const NONE = '–';
export const noteLabel = (text: string | undefined): string => (text ? 'Editar nota' : 'Añadir nota');
const minutes = (seconds: number): string => `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;

// What a set shows: its own figures and, where it has none, last time's.
export const figuresOf = ({ sets, previous, cleared }: Pick<ExerciseView, 'sets' | 'previous' | 'cleared'>, index: number): { weight: string; reps: string } => {
  const last = previousSet(previous, sets, index);
  return shownSet(sets[index], last && cleared.has(index) ? { ...last, weight: '' } : last);
};

// Up to five fit; with more it slides (main.ts keeps the open one in sight).
export function stripHtml(rows: readonly TodayRow[], entries: Record<string, SetLog[]>, open: string | undefined, nameOf: (id: string) => string, pictureOf: (id: string) => string): string {
  return rows.map(({ exercise: { exerciseId: id }, skipped }) => {
    const sets = entries[id] ?? [];
    const done = sets.filter((set) => set.done).length;
    const finished = !skipped && sets.length > 0 && done === sets.length;
    return `<button type="button" class="wk-fig${finished ? ' is-done' : ''}${skipped ? ' is-skipped' : ''}" data-open="${escapeHtml(id)}"${id === open ? ' aria-current="step"' : ''}
      aria-label="${escapeHtml(nameOf(id))}, ${skipped ? 'hoy no' : `${done} de ${sets.length} series`}"><span class="hm-pic" data-figure="${escapeHtml(id)}">${pictureOf(id)}</span><i>${icon('check')}</i></button>`;
  }).join('');
}

const sideOf = (set: SetLog): string => (set.side === 'R' ? 'derecha' : 'izquierda');
const numberOf = (sets: SetLog[], index: number): number => (isSided(sets) ? Math.floor(index / 2) : index) + 1;

function figureText({ weight, reps }: { weight: string; reps: string }): string {
  if (!weight) return reps ? `${reps} reps` : NONE;
  return `${weight} kg × ${reps || NONE}`;
}

// One of the two figures of the set in big: − and + around a number that opens the keyboard when touched.
function stepperHtml(view: ExerciseView, index: number, field: 'weight' | 'reps', label: string): string {
  const own = view.sets[index][field];
  const shown = figuresOf(view, index)[field] || NONE;
  const [unit, what] = field === 'weight' ? ['kg', 'kilos'] : ['reps', 'repeticiones'];
  const at = `data-ex="${escapeHtml(view.row.exercise.exerciseId)}" data-set="${index}" data-field="${field}"`;
  const step = (by: 1 | -1): string => `<button type="button" class="wk-step" data-step="${by}" ${at} aria-label="${by < 0 ? 'Menos' : 'Más'} ${what}">${icon(by < 0 ? 'minus' : 'plus')}</button>`;
  return `
          <div class="wk-num">${step(-1)}
            <label><input class="x" inputmode="${field === 'weight' ? 'decimal' : 'numeric'}" autocomplete="off" value="${escapeHtml(own)}" placeholder="${escapeHtml(shown)}" style="--len:${(own || shown).length}" ${at}
              aria-label="${field === 'weight' ? 'Peso' : 'Repeticiones'}, ${label}"><small>${unit}</small></label>${step(1)}
          </div>`;
}

function currentHtml(view: ExerciseView, index: number): string {
  const { sets, order } = view;
  const set = sets[index];
  const alternate = isSided(sets) && order === 'alternate';
  const number = numberOf(sets, index);
  const label = `serie ${number}${isSided(sets) ? ` ${sideOf(set)}` : ''} de ${escapeHtml(view.name)}`;
  const button = set.done ? '<button type="button" class="go is-soft" data-action="set-close">Listo</button>'
    : `<button type="button" class="go wk-done" data-action="set-done" data-set="${index}">${icon('check')}${alternate ? `${set.side === 'R' ? 'Derecha' : 'Izquierda'} hecha` : `Serie ${number} hecha`}</button>`;
  const title = alternate ? `Serie ${number}, ${sideOf(set)}` : set.done || view.selected === index ? `Serie ${number}` : '';
  return `
        <li class="wk-cur" data-set="${index}">
          ${title ? `<p>${title}</p>` : ''}
          <div class="wk-nums">${stepperHtml(view, index, 'weight', label)}${stepperHtml(view, index, 'reps', label)}</div>
          ${button}
        </li>`;
}

function lineHtml(view: ExerciseView, index: number): string {
  const { sets, order, row } = view;
  const set = sets[index];
  const sided = isSided(sets);
  const number = numberOf(sets, index);
  const figures = figureText(figuresOf(view, index));
  const label = `Serie ${number}${sided ? ` ${sideOf(set)}` : ''}`;
  return `
        <li class="wk-set${set.done ? ' is-done' : ''}">
          <button type="button" class="wk-line" data-action="set-open" data-set="${index}" aria-label="${label}, ${escapeHtml(figures)}. Cambiar">
            <span class="wk-n">${number}</span>${sided && order === 'alternate' ? `<span class="wk-side">${set.side === 'R' ? 'Der' : 'Izq'}</span>` : ''}<span>${escapeHtml(figures)}</span></button>
          <button type="button" class="wk-check" data-check="${escapeHtml(row.exercise.exerciseId)}" data-set="${index}" aria-pressed="${set.done}" aria-label="${label}, hecha"><i>${icon('check')}</i></button>
        </li>`;
}

function setsHtml(view: ExerciseView): string {
  const { sets, order, row } = view;
  const open = row.stopped ? -1 : view.selected ?? nextRow(sets, order);
  const all = rowOrder(sets, order);
  const list = (rows: number[]): string => `<ol class="wk-sets">${rows.map((index) => (index === open ? currentHtml(view, index) : lineHtml(view, index))).join('')}</ol>`;
  if (!isSided(sets) || order === 'alternate') return list(all);
  const half = all.length / 2;
  return `<h3 class="wk-group">Izquierda</h3>${list(all.slice(0, half))}<h3 class="wk-group">Derecha</h3>${list(all.slice(half))}`;
}

// A row (or a pair, one-sided) can go only while the last one is empty, and one set always stays.
export function canRemoveSet(sets: SetLog[], perSet: number): boolean {
  return sets.length > perSet && sets.slice(-perSet).every((set) => !set.done && !set.weight && !set.reps);
}

// A note, shown as its text once written. Tapping it (or its line in the ⋯ menu) opens the field, which folds back
// into the text when it loses focus.
function noteHtml(text: string | undefined, id: string, name: string): string {
  const label = `Nota de ${escapeHtml(name)}`;
  return `
      <button type="button" class="note-view" data-action="note-open" aria-label="${label}: ${escapeHtml(text ?? '')}. Editar"${text === undefined ? ' hidden' : ''}>
        ${icon('note')}<span>${escapeHtml(text ?? '')}</span></button>
      <textarea class="ex-note" data-note="${escapeHtml(id)}" rows="2" maxlength="${MAX_NOTE_LENGTH}" placeholder="Algo para recordar la próxima vez…" aria-label="${label}" hidden>${escapeHtml(text ?? '')}</textarea>`;
}

// At the foot, what is only for this workout: the ⋯ menu and, on the right, today's sets with − and +.
function toolsHtml(view: ExerciseView): string {
  const { row, name, sets, note, lastNote } = view;
  const id = row.exercise.exerciseId;
  const exId = escapeHtml(id);
  const perSet = isSided(sets) ? 2 : 1;
  const count = sets.length / perSet;
  const today = 'solo hoy';
  const items: MenuItem[] = [
    { action: 'note-open', icon: 'note', label: noteLabel(note) },
    ...(row.stopped || sets.every((set) => set.done) ? [] : [
      { action: 'today-swap', icon: 'swap', label: 'Cambiar', hint: today },
      { action: 'today-skip', icon: 'skip', label: 'Saltar', hint: today, disabled: !view.canSkip },
    ] satisfies MenuItem[]),
    { action: 'today-add', icon: 'plus', label: 'Añadir otro', hint: today },
  ];
  const step = (action: string, disabled: boolean, label: string, by: 'minus' | 'plus'): string =>
    `<button type="button" class="ic" data-action="${action}" data-ex-id="${exId}"${disabled ? ' disabled' : ''} aria-label="${label} ${escapeHtml(name)}, solo hoy">${icon(by)}</button>`;
  return `
      <div class="wk-tools">
        ${moreMenuHtml({ key: 'ex-id', id, name, items, buttonClass: 'ic' })}
        ${row.stopped ? '' : `<div class="wk-count" role="group" aria-label="Series de hoy"><span>${count} ${count === 1 ? 'serie' : 'series'}${view.changedToday ? ' hoy' : ''}</span>
          ${step('set-remove', !canRemoveSet(sets, perSet), 'Quitar la última serie de', 'minus')}${step('set-add', count >= MAX_SETS_PER_EXERCISE, 'Añadir una serie a', 'plus')}</div>`}
      </div>
      ${noteHtml(note, id, name)}
      ${lastNote ? `<p class="ex-last-note">${icon('note')}<span><b>${escapeHtml(lastNote.date)}:</b> ${escapeHtml(lastNote.text)}</span></p>` : ''}`;
}

export function exerciseHtml(view: ExerciseView): string {
  const { row, name, sets, next, sheetId } = view;
  const { exercise, skipped, stopped } = row;
  const id = escapeHtml(exercise.exerciseId);
  const over = stopped || sets.every((set) => set.done);
  const resume = `<button type="button" class="go is-soft" data-action="today-resume" data-ex-id="${id}">Recuperar</button>`;
  const goOn = next ? `<button type="button" class="go" data-open="${escapeHtml(next.id)}">Siguiente: ${escapeHtml(next.name)}</button>`
    : '<button type="button" class="go" data-action="finish">Terminar entreno</button>';
  const help = sheetId ? `<button type="button" class="wk-help" data-action="bank-info" data-bank="${escapeHtml(sheetId)}" aria-label="Ficha técnica de ${escapeHtml(name)}" aria-haspopup="dialog"><i>${icon('help')}</i></button>` : '';
  const tags = view.tags.map(({ kind, text }) => `<span class="wk-tag is-${kind}">${escapeHtml(text)}</span>`).join('');
  return `
      <div class="wk-head">
        <div class="wk-title">
          <h2 id="wk-name" tabindex="-1">${escapeHtml(name)}${help}</h2>
          ${skipped ? '<p>Hoy no lo haces</p>' : `${exercise.notes ? `<p>${escapeHtml(exercise.notes)}</p>` : ''}${tags ? `<p class="wk-tags">${tags}</p>` : ''}`}
        </div>
        ${skipped ? '' : `<div class="wk-goal"><b>${exercise.sets} × ${escapeHtml(exercise.reps)}</b><span aria-label="Descanso, ${minutes(exercise.restSeconds)} min">${minutes(exercise.restSeconds)} min</span></div>`}
      </div>
      ${skipped ? '' : `${setsHtml(view)}${toolsHtml(view)}`}
      ${over ? `<div class="wk-next">${stopped ? resume : ''}${goOn}</div>` : ''}`;
}
