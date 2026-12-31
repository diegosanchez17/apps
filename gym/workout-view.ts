// The workout under way: the strip with its exercises and the open one, with the set to do now in big and the rest as
// lines. Only what it looks like; main.ts keeps the sets and handles the touches.

import { escapeHtml } from '../shared/html';
import { icon } from '../shared/icons';
import { MAX_NOTE_LENGTH, MAX_SETS_PER_EXERCISE, type SetLog } from './data';
import { moreMenuHtml, type MenuItem } from './more-menu';
import { shownSet } from './set-steps';
import { isSided, nextRow, previousSet, rowOrder, type SideOrder } from './sides';
import { goalSeconds } from './timed';
import type { TodayRow } from './today';

export interface ExerciseView {
  row: TodayRow;
  name: string;
  sets: SetLog[];
  // Last time's, which fill in what is still empty.
  previous?: SetLog[];
  // By time: its sets have only seconds.
  timed?: boolean;
  order: SideOrder;
  // Its stopwatch is on, for the set `selected`: the seconds held or, below 0, those left to start (watch.ts).
  watch?: number;
  // Position of the set opened by hand; otherwise it is the first still to do.
  selected?: number;
  // Sets whose weight was taken down to nothing: last time's does not come back.
  cleared: ReadonlySet<number>;
  tags: readonly { kind: 'raise' | 'guide' | 'today'; text: string }[];
  // It has stopped going up (stall.ts): a label that opens what to do about it.
  stall?: string;
  // Its «ficha técnica» in the bank.
  sheetId?: string;
  // It was done before: its sheet, or one of its own when it is not in the bank, shows the last times.
  hasPast?: boolean;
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
// The same on its own button, which has no text and says whose it is.
export const noteButtonLabel = (text: string | undefined, name: string): string => `${noteLabel(text)} ${text ? 'de' : 'a'} ${name}`;
const minutes = (seconds: number): string => `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;

// What a set shows: its own figures and, where it has none, last time's.
export const figuresOf = ({ sets, previous, cleared, timed }: Pick<ExerciseView, 'sets' | 'previous' | 'cleared' | 'timed'>, index: number): { weight: string; reps: string } => {
  const last = previousSet(previous, sets, index);
  const shown = shownSet(sets[index], last && cleared.has(index) ? { ...last, weight: '' } : last);
  return timed ? { ...shown, weight: '' } : shown;
};

// Up to five fit; with more it slides (main.ts keeps the open one in sight). It ends with the way to add another one,
// right where it will appear.
export function stripHtml(rows: readonly TodayRow[], entries: Record<string, SetLog[]>, open: string | undefined, nameOf: (id: string) => string, pictureOf: (id: string) => string): string {
  return rows.map(({ exercise: { exerciseId: id }, skipped }) => {
    const sets = entries[id] ?? [];
    const done = sets.filter((set) => set.done).length;
    const finished = !skipped && sets.length > 0 && done === sets.length;
    return `<button type="button" class="wk-fig${finished ? ' is-done' : ''}${skipped ? ' is-skipped' : ''}" data-open="${escapeHtml(id)}"${id === open ? ' aria-current="step"' : ''}
      aria-label="${escapeHtml(nameOf(id))}, ${skipped ? 'hoy no' : `${done} de ${sets.length} series`}"><span class="hm-pic" data-figure="${escapeHtml(id)}">${pictureOf(id)}</span><i>${icon('check')}</i></button>`;
  }).join('') + `<button type="button" class="wk-fig wk-add" data-action="today-add" aria-label="Añadir ejercicio, solo hoy" aria-haspopup="dialog">${icon('plus')}</button>`;
}

const sideOf = (set: SetLog): string => (set.side === 'R' ? 'derecha' : 'izquierda');
const numberOf = (sets: SetLog[], index: number): number => (isSided(sets) ? Math.floor(index / 2) : index) + 1;

function figureText({ weight, reps }: { weight: string; reps: string }, timed = false): string {
  if (timed) return reps ? `${reps} s` : NONE;
  if (!weight) return reps ? `${reps} reps` : NONE;
  return `${weight} kg × ${reps || NONE}`;
}

// One of the two figures of the set in big: − and + around a number that opens the keyboard when touched.
function stepperHtml(view: ExerciseView, index: number, field: 'weight' | 'reps', label: string): string {
  const own = view.sets[index][field];
  const shown = figuresOf(view, index)[field] || NONE;
  const [unit, what] = field === 'weight' ? ['kg', 'kilos'] : view.timed ? ['segundos', 'segundos'] : ['reps', 'repeticiones'];
  const at = `data-ex="${escapeHtml(view.row.exercise.exerciseId)}" data-set="${index}" data-field="${field}"`;
  const step = (by: 1 | -1): string => `<button type="button" class="wk-step" data-step="${by}" ${at} aria-label="${by < 0 ? 'Menos' : 'Más'} ${what}">${icon(by < 0 ? 'minus' : 'plus')}</button>`;
  return `
          <div class="wk-num">${step(-1)}
            <label><input class="x" inputmode="${field === 'weight' ? 'decimal' : 'numeric'}" autocomplete="off" value="${escapeHtml(own)}" placeholder="${escapeHtml(shown)}" style="--len:${(own || shown).length}" ${at}
              aria-label="${field === 'weight' ? 'Peso' : view.timed ? 'Segundos' : 'Repeticiones'}, ${label}"><small>${unit}</small></label>${step(1)}
          </div>`;
}

// What changes every second, for main.ts to keep it up to date.
export const watchFigure = (seconds: number): string => String(Math.abs(seconds));
export const isGoalMet = (goal: string, seconds: number): boolean => goalSeconds(goal).some((least) => seconds >= least);

// In place of the figure and its buttons, which are as tall, so nothing moves under the finger.
function watchHtml(seconds: number, goal: string): string {
  const isReady = seconds < 0;
  return `
          <div class="wk-face${isGoalMet(goal, seconds) ? ' is-met' : ''}" role="timer"><b class="x" data-watch>${watchFigure(seconds)}</b><small>${isReady ? 'Colócate' : `Objetivo: ${escapeHtml(goal)}`}</small></div>
          <button type="button" class="go wk-done" data-action="${isReady ? 'watch-now' : 'watch-stop'}">${isReady ? `${icon('play')}Empezar ya` : `${icon('stop')}Parar y apuntar`}</button>
          <button type="button" class="go is-soft" data-action="watch-cancel">Cancelar</button>`;
}

function currentHtml(view: ExerciseView, index: number): string {
  const { sets, order } = view;
  const set = sets[index];
  const alternate = isSided(sets) && order === 'alternate';
  const number = numberOf(sets, index);
  const label = `serie ${number}${isSided(sets) ? ` ${sideOf(set)}` : ''} de ${escapeHtml(view.name)}`;
  const button = set.done ? '<button type="button" class="go is-soft" data-action="set-close">Listo</button>'
    : `<button type="button" class="go wk-done" data-action="set-done" data-set="${index}">${icon('check')}${alternate ? `${set.side === 'R' ? 'Derecha' : 'Izquierda'} hecha` : `Serie ${number} hecha`}</button>`;
  // Starting the stopwatch of the one that was next brings in no title: the buttons would move under the finger.
  const isPicked = view.selected === index && (view.watch === undefined || nextRow(sets, order) !== index);
  const title = alternate ? `Serie ${number}, ${sideOf(set)}` : set.done || isPicked ? `Serie ${number}` : '';
  return `
        <li class="wk-cur" data-set="${index}">
          ${title ? `<p>${title}</p>` : ''}
          ${view.watch !== undefined ? watchHtml(view.watch, view.row.exercise.reps) : `<div class="wk-nums${view.timed ? ' is-one' : ''}">${view.timed ? '' : stepperHtml(view, index, 'weight', label)}${stepperHtml(view, index, 'reps', label)}</div>
          ${view.timed && !set.done ? `<button type="button" class="go is-soft" data-action="watch-start" data-set="${index}">${icon('timer')}Cronómetro</button>` : ''}
          ${button}`}
        </li>`;
}

function lineHtml(view: ExerciseView, index: number): string {
  const { sets, order, row } = view;
  const set = sets[index];
  const sided = isSided(sets);
  const number = numberOf(sets, index);
  const figures = figureText(figuresOf(view, index), view.timed);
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

// Under the sets, what is only for this workout: the ⋯ menu, or just the note once there is nothing left to swap or skip.
function menuHtml(view: ExerciseView, isOver: boolean): string {
  const { row, name, note } = view;
  const id = row.exercise.exerciseId;
  const today = 'solo hoy';
  const items: MenuItem[] = [
    { action: 'note-open', icon: 'note', label: noteLabel(note) },
    { action: 'today-swap', icon: 'swap', label: 'Cambiar', hint: today },
    { action: 'today-skip', icon: 'skip', label: 'Saltar', hint: today, disabled: !view.canSkip },
  ];
  return isOver
    ? `<button type="button" class="ic" data-action="note-open" aria-label="${escapeHtml(noteButtonLabel(note, name))}">${icon('note')}</button>`
    : moreMenuHtml({ key: 'ex-id', id, name, items, buttonClass: 'ic' });
}

// How many sets today, with − and +, at the foot of their block.
function countHtml({ sets, row, name, changedToday }: ExerciseView): string {
  const exId = escapeHtml(row.exercise.exerciseId);
  const perSet = isSided(sets) ? 2 : 1;
  const count = sets.length / perSet;
  const step = (action: string, disabled: boolean, label: string, by: 'minus' | 'plus'): string =>
    `<button type="button" class="ic" data-action="${action}" data-ex-id="${exId}"${disabled ? ' disabled' : ''} aria-label="${label} ${escapeHtml(name)}, solo hoy">${icon(by)}</button>`;
  return `
        <div class="wk-count" role="group" aria-label="Series de hoy"><span>${count} ${count === 1 ? 'serie' : 'series'}${changedToday ? ' hoy' : ''}</span>
          ${step('set-remove', !canRemoveSet(sets, perSet), 'Quitar la última serie de', 'minus')}${step('set-add', count >= MAX_SETS_PER_EXERCISE, 'Añadir una serie a', 'plus')}</div>`;
}

// The rest is changed by touching it, except in one that is over for today.
function restHtml({ exerciseId, restSeconds }: ExerciseView['row']['exercise'], stopped: boolean): string {
  const label = `<span class="sr-only">Descanso, </span>${minutes(restSeconds)} min`;
  return stopped ? `<span class="wk-chip is-rest">${label}</span>`
    : `<button type="button" class="wk-chip is-rest" data-action="rest" data-ex-id="${escapeHtml(exerciseId)}" aria-haspopup="dialog">${label}${icon('chevron')}</button>`;
}

// Under the name, which has the whole width: the goal, the rest and what is worth knowing today, each in its own label.
const tagsHtml = ({ row: { exercise, stopped }, tags, stall }: ExerciseView): string => `<div class="wk-tags"><span class="wk-chip">${exercise.sets} × ${escapeHtml(exercise.reps)}</span>
          ${restHtml(exercise, stopped)}
          ${tags.map(({ kind, text }) => `<span class="wk-chip is-${kind}">${escapeHtml(text)}</span>`).join('')}
          ${stall ? `<button type="button" class="wk-chip is-stall" data-action="stall" data-ex-id="${escapeHtml(exercise.exerciseId)}" aria-haspopup="dialog">${escapeHtml(stall)}${icon('chevron')}</button>` : ''}</div>`;

export function exerciseHtml(view: ExerciseView): string {
  const { row, name, sets, next, sheetId, hasPast, note, lastNote } = view;
  const { exercise, skipped, stopped } = row;
  const id = escapeHtml(exercise.exerciseId);
  const over = stopped || sets.every((set) => set.done);
  const resume = `<button type="button" class="go is-soft" data-action="today-resume" data-ex-id="${id}">Recuperar</button>`;
  const goOn = next ? `<button type="button" class="go" data-open="${escapeHtml(next.id)}">Siguiente: ${escapeHtml(next.name)}</button>`
    : '<button type="button" class="go" data-action="finish">Terminar entreno</button>';
  const help = sheetId || hasPast ? `<button type="button" class="wk-help" data-action="bank-info" data-bank="${escapeHtml(sheetId ?? '')}" data-ex-id="${id}" aria-label="${sheetId ? 'Ficha técnica' : 'Últimas veces'} de ${escapeHtml(name)}" aria-haspopup="dialog"><i>${icon('help')}</i></button>` : '';
  return `
      <div class="wk-head">
        <h2 id="wk-name" tabindex="-1">${escapeHtml(name)}${help}</h2>
        ${skipped ? '<p>Hoy no lo haces</p>' : `${exercise.notes ? `<p>${escapeHtml(exercise.notes)}</p>` : ''}${tagsHtml(view)}`}
      </div>
      ${skipped ? '' : `<div class="blk wk-block">${setsHtml(view)}${stopped ? '' : countHtml(view)}
      </div>
      <div class="wk-tools">${menuHtml(view, over)}</div>
      ${noteHtml(note, exercise.exerciseId, name)}
      ${lastNote ? `<p class="ex-last-note">${icon('note')}<span><b>${escapeHtml(lastNote.date)}:</b> ${escapeHtml(lastNote.text)}</span></p>` : ''}`}
      ${over ? `<div class="wk-next">${stopped ? resume : ''}${goOn}</div>` : ''}`;
}
