// "Rutinas" view: the list of routines (activate, duplicate, delete), the routine editor (days and
// their exercise list) and the day sheet. The exercise sheet lives in exercise-sheet.ts.

import { scrollPageTop } from './nav';
import Sortable from 'sortablejs';
import { icon } from '../shared/icons';
import { moreMenuHtml } from './more-menu';
import { escapeHtml } from '../shared/html';
import { showToast } from '../shared/toast';
import { animate, navigate } from '../shared/motion';
import { paintFor, paintStyle } from '../shared/color';
import { dayColors } from './shop';
import { dayTimeLabel, formatRestLabel } from './progress';
import { closeSheet, commitFocusedField, openSheet, saveEdit } from './sheet';
import { changedDefs, workingCopy, type WorkingCopy } from './working-copy';
import { isUnilateral, sideOrderHtml } from './sides';
import { isTimed, typedGoal } from './timed';
import { MAX_SETS, MIN_SETS, openExerciseSheet, REST_CHOICES } from './exercise-sheet';
import { openBankBrowser } from './bank-browser';
import { bankEntryHtml } from './bank-views';
import { askWhoMakes } from './maker-choice-sheet';
import { keepAsDay, keepAsRoutine } from './routine-maker';
import { openMaker } from './routine-maker-sheet';
import { bankIfLoaded } from './bank';
import { exercisePicture } from './bank-rows';
import { askConfirm } from '../shared/confirm';
import {
  activateRoutine, activeRoutine, addDay, createRoutine, duplicateRoutine, exerciseName,
  findDay, findRoutine, hasDraftProgress, isBlankStart, moveDay, moveExercise, removeDay, routineHasDraftProgress, removeRoutine, setTimed, setUnilateral, suggestDay, updateDay, updateExercise, removeExercise, insertExercise,
  type GymData, type Routine, type RoutineDay,
} from './data';

export type RoutinesState = { screen: 'list' } | {
  screen: 'edit'; routineId: string; dayId?: string;
  // What is being edited, apart from the real data until «Listo», and the routine as it was (a new one, as created).
  copy: WorkingCopy; start: string;
};
type EditState = Extract<RoutinesState, { screen: 'edit' }>;

export interface RoutinesContext {
  data: GymData;
  state: RoutinesState;
  persist(): void;
  rerender(animate?: boolean): void;
  goWorkout(): void;
  // The editor of a routine: just opened, left by its cross, saved by «Listo».
  opened(): void;
  leave(): void;
  save(): void;
}

// The editor on a routine, or on a new one, which is not added until «Listo».
// `dayId` opens it on that day.
export function editRoutine(data: GymData, id?: string, dayId?: string): RoutinesState {
  const copy = workingCopy(data);
  const routine = id === undefined ? createRoutine(copy.data, 'Rutina nueva') : findRoutine(copy.data, id);
  // The first routine opens like any new one, with a day ready to fill in.
  if (routine && isBlankStart(copy.data)) addDay(copy.data, routine.id);
  return { screen: 'edit', routineId: routine?.id ?? '', copy, start: JSON.stringify(routine) ?? '', ...(dayId && { dayId }) };
}

export const isRoutineChanged = (state: RoutinesState): boolean => state.screen === 'edit'
  && ((JSON.stringify(findRoutine(state.copy.data, state.routineId)) ?? '') !== state.start || changedDefs(state.copy).length > 0);

// UI state that must survive the re-renders triggered by the view itself.
let archivedOpen = false;
let tabsScroll = 0;
let sortables: Sortable[] = [];
const HOLD_MS = 150;
// The exercise open for quick editing in the list (one at a time); dropped when the day changes.
let openRow: { dayId: string; exerciseId: string } | undefined;

export function setArchivedOpen(open: boolean): void {
  archivedOpen = open;
}

// Replaces the routines view state in place (the object is shared with main.ts).
export function resetRoutines(state: RoutinesState, next: RoutinesState = { screen: 'list' }): void {
  for (const key of Object.keys(state)) delete (state as unknown as Record<string, unknown>)[key];
  Object.assign(state, next);
  openRow = undefined;
  tabsScroll = 0;
}

// ---------- List ----------

const monthYear = (iso: string): string => new Date(iso).toLocaleDateString('es-ES', { month: 'short', year: 'numeric' });
const month = (iso: string): string => new Date(iso).toLocaleDateString('es-ES', { month: 'short' });

// "ago–nov 2026", "dic 2025–feb 2026" or just "nov 2026" for the sessions logged with a routine.
function sessionRange(data: GymData, routine: Routine): string | undefined {
  const dates = data.sessions.filter((s) => s.routineId === routine.id).map((s) => s.date).sort();
  if (dates.length === 0) return undefined;
  const first = dates[0];
  const last = dates[dates.length - 1];
  if (monthYear(first) === monthYear(last)) return monthYear(last);
  const sameYear = new Date(first).getFullYear() === new Date(last).getFullYear();
  return `${sameYear ? month(first) : monthYear(first)}–${monthYear(last)}`;
}

const count = (n: number, one: string, many: string): string => `${n} ${n === 1 ? one : many}`;

function summary(data: GymData, routine: Routine, active: boolean): string {
  const days = count(routine.days.length, 'día', 'días');
  const sessions = data.sessions.filter((s) => s.routineId === routine.id).length;
  const workouts = count(sessions, 'entreno', 'entrenos');
  if (active) return [`Activa desde ${monthYear(routine.activatedAt ?? routine.createdAt)}`, sessions ? workouts : ''].filter(Boolean).join(', ');
  const range = sessionRange(data, routine);
  return range ? `${range}, ${workouts}` : days;
}

// The ⋯ of a routine that is not the active one.
const moreMenu = (routine: Routine): string => moreMenuHtml({
  key: 'id', id: routine.id, name: routine.name, isEnd: true, buttonClass: 'ic',
  items: [
    { action: 'rt-dup', icon: 'copy', label: 'Duplicar' },
    { action: 'rt-delete', icon: 'trash', label: 'Borrar', isDanger: true },
  ],
});

// The title of the page: the routine in use, or the section when there is none yet. The editor has a field there.
export const routinesTitle = (state: RoutinesState, data: GymData): string => (state.screen === 'edit'
  ? findRoutine(data, state.routineId)?.name ?? 'Rutinas'
  : isBlankStart(data) ? 'Rutinas' : activeRoutine(data).name);

// What can be done with the one in use, at the right of its name.
export function activeTools(data: GymData): string {
  const { id, name } = activeRoutine(data);
  const tool = (action: string, picture: 'edit' | 'copy', label: string): string =>
    `<button type="button" class="ic" data-action="${action}" data-id="${escapeHtml(id)}" aria-label="${label} ${escapeHtml(name)}" title="${label}">${icon(picture)}</button>`;
  return tool('rt-edit', 'edit', 'Editar') + tool('rt-dup', 'copy', 'Duplicar');
}

// The last row of a list, with what is added to it: a day to this routine, or a routine beside the others.
const addRow = (action: string, label: string): string => `
      <li><button type="button" class="li rt-line rt-add" data-action="${action}" aria-haspopup="dialog">
        <span class="rt-plus" aria-hidden="true">${icon('plus')}</span><b class="li-main">${label}</b>
      </button></li>`;

// The routine in use: each day with its first figure, its colour, what it trains and how much; it opens the editor on it.
function renderActive(data: GymData, routine: Routine): string {
  const day = (d: RoutineDay): string => {
    const first = d.exercises[0]?.exerciseId;
    // The count stays in one piece when the line has to break.
    const what = d.exercises.length ? [d.focus, count(d.exercises.length, 'ejercicio', 'ejercicios').replace(' ', '\u00a0')].filter(Boolean).join(', ') : 'Sin ejercicios todavía';
    return `
      <li><button type="button" class="li rt-line" data-action="rt-open-day" data-id="${escapeHtml(routine.id)}" data-day="${escapeHtml(d.id)}">
        <span class="rt-pic" aria-hidden="true"><span class="hm-pic"${first ? ` data-figure="${escapeHtml(first)}"` : ''}>${exercisePicture(first ? data.exercises[first] : undefined, bankIfLoaded())}</span></span>
        <span class="li-main"><i class="hm-dot" style="background:${escapeHtml(d.color)}"></i><b>${escapeHtml(d.name)}</b><small>${escapeHtml(what)}</small></span>${icon('chevron')}
      </button></li>`;
  };
  return `
      <p class="rt-meta">${summary(data, routine, true)}</p>
      <ul class="hm-list blk" aria-label="Días de la rutina">${routine.days.map(day).join('')}${addRow('rt-add-day', 'Añadir día')}</ul>`;
}

// Any other routine: a row with its dates, «Activar» and (unless archived) the ⋯ menu; its name opens the editor.
function renderOther(data: GymData, routine: Routine, archived: boolean): string {
  const name = escapeHtml(routine.name);
  const id = escapeHtml(routine.id);
  return `
      <li class="rt-other">
        <button type="button" class="rt-other-main" data-action="rt-edit" data-id="${id}" aria-label="Editar ${name}"><b>${name}</b><small>${summary(data, routine, false)}</small></button>
        <button type="button" class="pill" data-action="rt-activate" data-id="${id}" aria-label="Activar ${name}">Activar</button>
        ${archived ? '' : moreMenu(routine)}
      </li>`;
}

function renderList(data: GymData): string {
  const active = activeRoutine(data);
  if (isBlankStart(data)) {
    return `
    <div class="routines">
      <section class="hm-block">
        <h2 class="x">Crea tu primera rutina</h2>
        <button type="button" class="go" data-action="rt-make" aria-haspopup="dialog">${icon('wand')}Que me la haga la app</button>
        <button type="button" class="go is-soft" data-action="rt-edit" data-id="${escapeHtml(active.id)}">${icon('edit')}La hago yo</button>
      </section>
      ${bankEntryHtml(bankIfLoaded()?.list.length)}
    </div>`;
  }
  // Most recently activated (or created) first.
  const stamp = (r: Routine): string => r.activatedAt ?? r.createdAt;
  const recent = (a: Routine, b: Routine): number => stamp(b).localeCompare(stamp(a));
  const others = data.routines.filter((r) => r.id !== active.id && !r.archived).sort(recent);
  const archived = data.routines.filter((r) => r.id !== active.id && r.archived).sort(recent);
  return `
    <div class="routines">${renderActive(data, active)}
      <h2 class="hm-title">Otras rutinas</h2>
      <ul class="hm-list blk">${others.map((r) => renderOther(data, r, false)).join('')}${addRow('rt-new', 'Nueva rutina')}</ul>
      ${archived.length ? `
        <details class="rt-archived" ${archivedOpen ? 'open' : ''}>
          <summary>Archivadas (${archived.length})${icon('chevron')}</summary>
          <ul class="hm-list blk">${archived.map((r) => renderOther(data, r, true)).join('')}</ul>
        </details>` : ''}
      ${bankEntryHtml(bankIfLoaded()?.list.length)}
    </div>`;
}

// ---------- Editor ----------

const selectedDay = (routine: Routine, state: EditState): RoutineDay | undefined =>
  routine.days.find((day) => day.id === state.dayId) ?? routine.days[0];

// The active tab is painted with its own day colour (the page's --day belongs to the active routine).
function tabStyle(color: string, active: boolean): string {
  if (!active) return `--c:${escapeHtml(color)}`;
  const paint = paintFor(color);
  return escapeHtml(`--c:${color};--day-on:${paint.on};--day-from:${paint.from};--day-to:${paint.to}`);
}

// Its name is the title of the page (main.ts), beside leaving and saving: tap it to change it.
export const routineNameHtml = (state: RoutinesState, data: GymData): string => {
  const name = routinesTitle(state, data);
  return `<input class="rt-name${name.length > 10 ? ' is-long' : ''}" data-field="routine-name" value="${escapeHtml(name)}" maxlength="60"
               autocomplete="off" enterkeyhint="done" aria-label="Nombre de la rutina" />`;
};

const exerciseLine = (exercise: RoutineDay['exercises'][number], sided: boolean): string =>
  `${exercise.sets} × ${exercise.reps}${sided ? ' por lado' : ''}, descanso ${formatRestLabel(exercise.restSeconds)}`;

function renderEdit(data: GymData, state: EditState): string {
  const routine = findRoutine(data, state.routineId);
  if (!routine) {
    return `
      <div class="routines">
        <button class="rt-back" data-action="rt-back">${icon('back')}Rutinas</button>
        <div class="card empty">${icon('list')}Esta rutina ya no existe.</div>
      </div>`;
  }
  const day = selectedDay(routine, state);
  if (!day) {
    return `
      <div class="routines rt-editor">
        <section class="hm-block"><h2 class="x">Esta rutina aún no tiene días</h2>
          <button type="button" class="go" data-action="rt-add-day">${icon('plus')}Añadir día</button></section>
      </div>`;
  }

  // The dots of the exercise rows: the days are dragged into another order by them too. One alone has nowhere to go.
  const grip = routine.days.length > 1 ? `<span class="day-grip" aria-hidden="true">${icon('grip')}</span>` : '';
  const tabs = routine.days.map((d) => {
    const active = d.id === day.id;
    const label = escapeHtml(d.shortName || d.name);
    return `
      <button class="day-tab ${active ? 'active' : ''}" style="${tabStyle(d.color, active)}" data-action="rt-day" data-day-id="${escapeHtml(d.id)}"
              ${active ? `aria-current="true" aria-label="Editar día ${escapeHtml(d.name)}"` : `aria-label="${escapeHtml(d.name)}"`}>
        ${grip}<strong>${label}</strong>
      </button>`;
  }).join('');

  const paint = paintFor(day.color);
  const rows = day.exercises.map((exercise, index) => {
    const open = openRow?.dayId === day.id && openRow.exerciseId === exercise.exerciseId;
    const name = escapeHtml(exerciseName(data, exercise.exerciseId));
    const sided = isUnilateral(data.exercises[exercise.exerciseId], exercise.notes);
    const timed = isTimed(data.exercises[exercise.exerciseId]);
    const summary = `
        <span class="ex-thumb" data-thumb="${escapeHtml(exercise.exerciseId)}">${exercisePicture(data.exercises[exercise.exerciseId], bankIfLoaded())}</span>
        <span class="rt-ex-text"><b>${name}</b><small>${escapeHtml(exerciseLine(exercise, sided))}</small></span>
        ${icon('chevron')}`;
    const rests = REST_CHOICES.includes(exercise.restSeconds) ? REST_CHOICES : [...REST_CHOICES, exercise.restSeconds].sort((x, y) => x - y);
    // Open: the usual changes right here; the button below opens the sheet to swap it or write a note.
    const editor = !open ? '' : `
      <div class="rt-quick" id="rt-quick-${index}">
        <div class="rt-quick-row">
          <span class="rt-quick-label" id="rt-sets-${index}">${sided ? 'Series por lado' : 'Series'}</span>
          <div class="ex-stepper" role="group" aria-labelledby="rt-sets-${index}">
            <button type="button" class="ex-step" data-action="rt-sets" data-index="${index}" data-step="-1" aria-label="Una serie menos" ${exercise.sets <= MIN_SETS ? 'disabled' : ''}>−</button>
            <output class="ex-sets" aria-live="polite">${exercise.sets}</output>
            <button type="button" class="ex-step" data-action="rt-sets" data-index="${index}" data-step="1" aria-label="Una serie más" ${exercise.sets >= MAX_SETS ? 'disabled' : ''}>+</button>
          </div>
        </div>
        <button type="button" class="rt-quick-row rt-sides" role="switch" aria-checked="${sided}" data-action="rt-sides" data-index="${index}">
          <span class="rt-quick-label">Unilateral</span>
          <span class="switch" aria-hidden="true"></span>
        </button>
        ${sided ? sideOrderHtml(data.exercises[exercise.exerciseId]?.sideOrder, false, `data-action="rt-side-order" data-index="${index}"`) : ''}
        <button type="button" class="rt-quick-row rt-sides" role="switch" aria-checked="${timed}" data-action="rt-timed" data-index="${index}">
          <span class="rt-quick-label">Por tiempo</span>
          <span class="switch" aria-hidden="true"></span>
        </button>
        <label class="rt-quick-row">
          <span class="rt-quick-label">${timed ? 'Tiempo' : 'Repeticiones'}</span>
          <input class="rt-reps" data-rt-reps="${index}" value="${escapeHtml(exercise.reps)}" inputmode="text" maxlength="12"
                 autocomplete="off" enterkeyhint="done" placeholder="8-12" />
        </label>
        <div class="rt-quick-col">
          <span class="rt-quick-label" id="rt-rest-${index}">Descanso</span>
          <div class="ex-chips" role="radiogroup" aria-labelledby="rt-rest-${index}">
            ${rests.map((seconds) => `<button type="button" class="ex-chip" role="radio" aria-checked="${seconds === exercise.restSeconds}"
              data-action="rt-rest" data-index="${index}" data-rest="${seconds}">${formatRestLabel(seconds)}</button>`).join('')}
          </div>
        </div>
        <div class="rt-quick-foot">
          <button type="button" class="btn rt-more-options" data-action="rt-exercise" data-index="${index}">${icon('edit')} Cambiar ejercicio o nota</button>
          <button type="button" class="btn rt-ex-remove" data-action="rt-ex-remove" data-index="${index}" aria-label="Quitar ${name} del día" title="Quitar del día">${icon('trash')}</button>
        </div>
      </div>`;
    return `
    <li class="rt-ex-row ${open ? 'is-open' : ''}">
      <div class="rt-ex-line">
        <span class="grip" aria-hidden="true">${icon('grip')}</span>
        <button class="rt-ex" data-action="rt-toggle" data-index="${index}" aria-expanded="${open}" ${open ? `aria-controls="rt-quick-${index}"` : ''}>${summary}</button>
      </div>
      ${editor}
    </li>`;
  }).join('');

  const total = day.exercises.length;
  const sets = day.exercises.reduce((sum, ex) => sum + ex.sets * (isUnilateral(data.exercises[ex.exerciseId], ex.notes) ? 2 : 1), 0);
  const time = dayTimeLabel(data, routine.id, day);
  const stats = total ? `${count(total, 'ejercicio', 'ejercicios')}, ${count(sets, 'serie', 'series')}${time ? `, ${time}` : ''}` : 'Sin ejercicios todavía';
  // The whole editor wears the colour of the day on screen (rows, steppers, rest chips), like its title card;
  // the page's own colour is the one of the day being trained, which may be another.
  const dayStyle = `--day:${day.color};--day-on:${paint.on};--day-from:${paint.from};--day-to:${paint.to}`;
  return `
    <div class="routines rt-editor" style="${escapeHtml(dayStyle)}">
      <div class="rt-days" role="group" aria-label="Días de la rutina">
        ${tabs}
        <button class="day-tab rt-add-day" data-action="rt-add-day" aria-label="Añadir día">${icon('plus')}</button>
      </div>
      <section class="rt-day" aria-labelledby="rt-day-name">
        <div class="li-main">
          <h2 id="rt-day-name">${escapeHtml(day.name)}</h2>
          ${day.focus ? `<p>${escapeHtml(day.focus)}</p>` : ''}
          <p>${stats}</p>
        </div>
        <button type="button" class="ic" data-action="rt-day-edit" aria-label="Editar día" title="Editar día">${icon('edit')}</button>
        <button type="button" class="ic" data-action="rt-day-remove" aria-label="Quitar día" title="Quitar día">${icon('trash')}</button>
      </section>
      ${total ? `<ol class="rt-exercises blk" aria-label="Ejercicios de ${escapeHtml(day.name)}">${rows}</ol>` : ''}
      <button type="button" class="go is-soft" data-action="rt-add-exercise">${icon('plus')}Añadir ejercicios</button>
    </div>`;
}

export function renderRoutines(state: RoutinesState, data: GymData): string {
  return state.screen === 'edit' ? renderEdit(data, state) : renderList(data);
}

// Called by main.ts after every render: wires what plain HTML cannot (Sortable, the name field).
export function mountRoutines(root: HTMLElement | null, ctx: RoutinesContext): void {
  sortables.forEach((s) => s.destroy());
  sortables = [];
  const state = ctx.state;
  if (!root || state.screen !== 'edit') return;
  const routine = findRoutine(ctx.data, state.routineId);
  if (!routine) return;

  const name = root.querySelector<HTMLInputElement>('[data-field="routine-name"]');
  name?.addEventListener('change', () => {
    const value = name.value.trim();
    if (!value || value === routine.name) {
      name.value = routine.name;
      return;
    }
    routine.name = value;
    name.value = value;
    saveEdit(ctx, false);
  });
  name?.addEventListener('keydown', (event) => {
    if (event.key === 'Enter') name.blur();
  });

  const tabs = root.querySelector<HTMLElement>('.rt-days');
  if (tabs) {
    // Re-renders rebuild the tab strip: keep its scroll and make sure the selected tab is visible.
    tabs.scrollLeft = tabsScroll;
    const active = tabs.querySelector<HTMLElement>('.day-tab.active');
    if (active) {
      const left = active.offsetLeft - tabs.offsetLeft;
      if (left < tabs.scrollLeft) tabs.scrollLeft = left - 8;
      else if (left + active.offsetWidth > tabs.scrollLeft + tabs.clientWidth) tabs.scrollLeft = left + active.offsetWidth - tabs.clientWidth + 8;
    }
    tabsScroll = tabs.scrollLeft;
    tabs.addEventListener('scroll', () => { tabsScroll = tabs.scrollLeft; }, { passive: true });

    const days = Sortable.create(tabs, {
      draggable: '[data-day-id]',
      direction: 'horizontal',
      animation: 180,
      // A short hold on the name starts the drag on touch, so a swipe still scrolls the strip. By the dots it starts at once.
      delay: HOLD_MS,
      delayOnTouchOnly: true,
      fallbackTolerance: 4,
      ghostClass: 'drag-ghost',
      chosenClass: 'drag-chosen',
      onEnd: (event) => {
        const from = event.oldDraggableIndex;
        const to = event.newDraggableIndex;
        if (from === undefined || to === undefined || from === to) return;
        // The day on show stays the same one, also when none has been picked yet and it is just the first.
        state.dayId = selectedDay(routine, state)?.id;
        moveDay(ctx.data, routine.id, from, to);
        // Re-render once Sortable has finished its own cleanup.
        queueMicrotask(() => saveEdit(ctx));
      },
    });
    sortables.push(days);
    tabs.addEventListener('pointerdown', (event) => {
      days.option('delay', (event.target as Element).closest('.day-grip') ? 0 : HOLD_MS);
    }, { capture: true });
  }

  const list = root.querySelector<HTMLElement>('.rt-exercises');
  const day = selectedDay(routine, state);
  const reps = root.querySelector<HTMLInputElement>('[data-rt-reps]');
  if (reps && day) {
    reps.addEventListener('change', () => {
      const index = Number(reps.dataset.rtReps);
      const exercise = day.exercises[index];
      if (!exercise) return;
      const value = typedGoal(isTimed(ctx.data.exercises[exercise.exerciseId]), reps.value.trim());
      if (!value || value === exercise.reps) { reps.value = exercise.reps; return; }
      updateExercise(ctx.data, routine.id, day.id, index, { reps: value });
      reps.value = value;
      // In place: redrawing the list here would swallow the tap (on «Listo», say) that took the focus away.
      const summary = reps.closest('.rt-ex-row')?.querySelector('.rt-ex-text small');
      if (summary) summary.textContent = exerciseLine(exercise, isUnilateral(ctx.data.exercises[exercise.exerciseId], exercise.notes));
      ctx.persist();
    });
    reps.addEventListener('keydown', (event) => { if (event.key === 'Enter') reps.blur(); });
  }
  if (list && day) {
    sortables.push(Sortable.create(list, {
      handle: '.grip',
      animation: 180,
      fallbackTolerance: 4,
      ghostClass: 'drag-ghost',
      chosenClass: 'drag-chosen',
      onEnd: (event) => {
        const from = event.oldIndex;
        const to = event.newIndex;
        if (from === undefined || to === undefined || from === to) return;
        moveExercise(ctx.data, routine.id, day.id, from, to);
        queueMicrotask(() => saveEdit(ctx));
      },
    }));
  }
}

// ---------- Day sheet ----------

const COLOR_NAMES: Record<string, string> = {
  '#10b981': 'Esmeralda', '#84cc16': 'Lima', '#ef4444': 'Rojo', '#eab308': 'Amarillo',
  '#3b82f6': 'Azul', '#8b5cf6': 'Violeta', '#ec4899': 'Rosa', '#f97316': 'Naranja',
};

const activeTab = (): HTMLElement | null =>
  document.querySelector<HTMLElement>('.rt-days .day-tab.active') ?? document.querySelector<HTMLElement>('[data-action="rt-add-day"]');

// Asks first (today's logged sets for that day would be lost), then shows the routine's first day.
async function removeDayAsk(ctx: RoutinesContext, routineId: string, dayId: string): Promise<void> {
  const current = findDay(ctx.data, routineId, dayId);
  if (!current) return;
  const lost = hasDraftProgress(ctx.data, routineId, dayId) ? ' Tienes series apuntadas hoy en este día; se perderán.' : '';
  if (!await askConfirm({ title: `¿Quitar el día «${current.name}»?`, detail: `Los entrenos ya guardados no se pierden.${lost}`, action: 'Quitar' })) return;
  if (!findDay(ctx.data, routineId, dayId)) return;
  removeDay(ctx.data, routineId, dayId);
  const state = ctx.state;
  if (state.screen === 'edit' && (state.dayId === dayId || !state.dayId)) {
    state.dayId = findRoutine(ctx.data, routineId)?.days[0]?.id;
  }
  ctx.persist();
  ctx.rerender();
  activeTab()?.focus({ preventScroll: true });
  showToast('Día quitado', current.name, { color: current.color });
}

// Without `dayId`, a new day: added with «Listo», and its placeholder name comes selected, ready to be typed over.
function openDaySheet(ctx: RoutinesContext, routineId: string, dayId?: string): void {
  const day = dayId === undefined ? suggestDay(ctx.data, routineId) : findDay(ctx.data, routineId, dayId);
  if (!day) return;
  let picked = day.color;
  const palette = dayColors(ctx.data);
  const colors = palette.includes(day.color) ? palette : [...palette, day.color];
  const chip = (color: string): string => {
    const checked = color === day.color;
    return `<button type="button" class="rt-color" role="radio" aria-checked="${checked}" tabindex="${checked ? 0 : -1}"
              style="${escapeHtml(paintStyle(color))}" data-color="${escapeHtml(color)}" aria-label="${COLOR_NAMES[color] ?? 'Color actual'}">${icon('check')}</button>`;
  };
  const html = `
    <div class="sheet-grab" aria-hidden="true"></div>
    <div class="sheet-head">
      <button type="button" class="ex-back" data-sheet-close aria-label="Salir sin guardar">${icon('close')}</button>
      <h2 id="sheet-title">${dayId === undefined ? 'Añadir día' : 'Editar día'}</h2>
      <button type="button" class="btn sheet-done" data-day-save>Listo</button>
    </div>
    <label class="field">
      <span>Nombre</span>
      <input data-day-field="name" value="${escapeHtml(day.name)}" maxlength="40" autocomplete="off" enterkeyhint="done" required />
    </label>
    <label class="field">
      <span>Nombre corto <small>para la pestaña, opcional</small></span>
      <input data-day-field="shortName" value="${escapeHtml(day.shortName ?? '')}" maxlength="14" autocomplete="off" enterkeyhint="done"
             placeholder="${escapeHtml(day.name)}" />
    </label>
    <label class="field">
      <span>Enfoque</span>
      <input data-day-field="focus" value="${escapeHtml(day.focus)}" maxlength="60" autocomplete="off" enterkeyhint="done"
             placeholder="Pecho, hombro y tríceps" />
    </label>
    <div class="field">
      <span id="rt-color-label">Color</span>
      <div class="rt-colors" role="radiogroup" aria-labelledby="rt-color-label">${colors.map(chip).join('')}</div>
    </div>`;

  const setColor = (body: HTMLElement, button: HTMLElement): void => {
    const color = button.dataset.color!;
    body.querySelectorAll<HTMLElement>('.rt-color').forEach((item) => {
      const checked = item === button;
      item.setAttribute('aria-checked', String(checked));
      item.tabIndex = checked ? 0 : -1;
    });
    picked = color;
    body.style.setProperty('--day', color);
  };
  // The form as it stands. The name is required: clearing it keeps the one it had.
  const read = () => {
    const value = (field: string): string => body.querySelector<HTMLInputElement>(`[data-day-field="${field}"]`)!.value.trim();
    return { name: value('name') || day.name, shortName: value('shortName') || undefined, focus: value('focus'), color: picked };
  };
  const isChanged = (): boolean => {
    const now = read();
    return now.name !== day.name || (now.shortName ?? '') !== (day.shortName ?? '') || now.focus !== day.focus || now.color !== day.color;
  };
  const save = (): void => {
    if (dayId === undefined) {
      addDay(ctx.data, routineId, { ...day, ...read() });
      if (ctx.state.screen === 'edit') ctx.state.dayId = day.id;
      saveEdit(ctx);
    } else if (isChanged()) {
      updateDay(ctx.data, routineId, dayId, read());
      saveEdit(ctx);
    }
    closeSheet();
  };

  const body: HTMLElement = openSheet(html, {
    returnFocus: activeTab,
    draft: {
      isChanged,
      detail: () => (dayId === undefined ? 'El día no se añadirá. Para guardarlo, pulsa Listo.' : 'El día se quedará como estaba. Para guardarlos, pulsa Listo.'),
    },
    setup(body) {
      // Field focus rings take the colour of the day being edited.
      body.style.setProperty('--day', day.color);
      body.addEventListener('input', (event) => {
        const input = event.target as HTMLInputElement;
        if (input.dataset.dayField !== 'name') return;
        body.querySelector<HTMLInputElement>('[data-day-field="shortName"]')!.placeholder = input.value.trim() || day.name;
      });
      body.addEventListener('keydown', (event) => {
        const target = event.target as HTMLElement;
        if (event.key === 'Enter' && target instanceof HTMLInputElement) target.blur();
        // Arrow keys move through the colour radios, as in a native radio group.
        if (!target.classList.contains('rt-color')) return;
        const step = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[event.key];
        if (!step) return;
        event.preventDefault();
        const chips = [...body.querySelectorAll<HTMLElement>('.rt-color')];
        const next = chips[(chips.indexOf(target) + step + chips.length) % chips.length];
        next.focus();
        setColor(body, next);
      });
      body.addEventListener('click', (event) => {
        const target = event.target as HTMLElement;
        const color = target.closest<HTMLElement>('.rt-color');
        if (color) setColor(body, color);
        else if (target.closest('[data-day-save]')) save();
      });
    },
  });
  if (dayId === undefined) body.querySelector<HTMLInputElement>('[data-day-field="name"]')?.select();
}

// ---------- Clicks ----------

// Removes the exercise at `at`, keeps the focus in the list and offers «Deshacer».
function removeExerciseAt(ctx: RoutinesContext, routineId: string, day: RoutineDay, at: number): void {
    const removed = removeExercise(ctx.data, routineId, day.id, at);
    const name = exerciseName(ctx.data, removed.exerciseId);
    openRow = undefined;
    saveEdit(ctx);
    const rowAt = (index: number): HTMLElement | null => document.querySelector<HTMLElement>(`[data-action="rt-toggle"][data-index="${index}"]`);
    (rowAt(Math.min(at, day.exercises.length - 1)) ?? document.querySelector<HTMLElement>('[data-action="rt-add-exercise"]'))?.focus({ preventScroll: true });
    showToast('Ejercicio quitado', name, {
      icon: icon('trash'),
      color: day.color,
      action: {
        label: 'Deshacer',
        onClick() {
          const target = findDay(ctx.data, routineId, day.id);
          if (!target) return;
          try {
            insertExercise(ctx.data, routineId, day.id, Math.min(at, target.exercises.length), removed);
          } catch {
            showToast('No se pudo deshacer', `«${name}» ya está otra vez en el día.`, { icon: icon('close'), color: '#d6422b' });
            return;
          }
          saveEdit(ctx);
          const current = ctx.state;
          const shown = current.screen === 'edit' && current.routineId === routineId
            && (current.dayId ?? findRoutine(ctx.data, routineId)?.days[0]?.id) === day.id;
          if (shown) rowAt(Math.min(at, target.exercises.length - 1))?.focus({ preventScroll: true });
        },
      },
    });
}

function handleEditorClick(button: HTMLElement, ctx: RoutinesContext, state: EditState): boolean {
  const { action } = button.dataset;
  const routine = findRoutine(ctx.data, state.routineId);
  if (!routine) return false;

  if (action === 'rt-day') {
    const dayId = button.dataset.dayId!;
    if (dayId === selectedDay(routine, state)?.id) {
      openDaySheet(ctx, routine.id, dayId);
      return true;
    }
    state.dayId = dayId;
    // Only the day's content changes: a quick fade instead of replaying the editor's entry animation.
    ctx.rerender();
    for (const element of document.querySelectorAll('.rt-day, .rt-exercises, [data-action="rt-add-exercise"]')) {
      animate(element, [{ opacity: 0, transform: 'translateY(6px)' }, { opacity: 1, transform: 'none' }], { duration: 220 });
    }
    document.querySelector<HTMLElement>(`[data-action="rt-day"][data-day-id="${CSS.escape(dayId)}"]`)?.focus({ preventScroll: true });
  } else if (action === 'rt-ex-remove') {
    const day = selectedDay(routine, state);
    const asked = day?.exercises[Number(button.dataset.index)];
    if (!day || !asked) return true;
    void askConfirm({ title: `¿Quitar «${exerciseName(ctx.data, asked.exerciseId)}»?`, detail: `Sale de ${day.name}. Puedes deshacerlo justo después.`, action: 'Quitar' })
      .then((ok) => {
        // The list may have changed while asking: remove that very exercise, wherever it is now.
        const now = ok ? day.exercises.indexOf(asked) : -1;
        if (now >= 0) removeExerciseAt(ctx, routine.id, day, now);
      });
  } else if (action === 'rt-day-remove') {
    const day = selectedDay(routine, state);
    if (day) void removeDayAsk(ctx, routine.id, day.id);
  } else if (action === 'rt-day-edit') {
    const day = selectedDay(routine, state);
    if (day) openDaySheet(ctx, routine.id, day.id);
  } else if (action === 'rt-toggle' || action === 'rt-sets' || action === 'rt-sides' || action === 'rt-timed' || action === 'rt-side-order' || action === 'rt-rest') {
    const day = selectedDay(routine, state);
    const index = Number(button.dataset.index);
    const exercise = day?.exercises[index];
    if (!day || !exercise) return true;
    if (action === 'rt-toggle') {
      const closing = openRow?.dayId === day.id && openRow.exerciseId === exercise.exerciseId;
      openRow = closing ? undefined : { dayId: day.id, exerciseId: exercise.exerciseId };
      ctx.rerender();
      const row = document.querySelectorAll<HTMLElement>('.rt-ex-row')[index];
      row?.querySelector<HTMLElement>('.rt-ex')?.focus({ preventScroll: true });
      const quick = row?.querySelector<HTMLElement>('.rt-quick');
      if (quick) animate(quick, [{ opacity: 0, transform: 'translateY(-4px)' }, { opacity: 1, transform: 'none' }], { duration: 220 });
      return true;
    }
    if (action === 'rt-sets') {
      const sets = Math.min(MAX_SETS, Math.max(MIN_SETS, exercise.sets + Number(button.dataset.step)));
      if (sets === exercise.sets) return true;
      updateExercise(ctx.data, routine.id, day.id, index, { sets });
    } else if (action === 'rt-sides') {
      setUnilateral(ctx.data, exercise.exerciseId, !isUnilateral(ctx.data.exercises[exercise.exerciseId], exercise.notes));
    } else if (action === 'rt-timed') {
      setTimed(ctx.data, exercise, !isTimed(ctx.data.exercises[exercise.exerciseId]));
    } else if (action === 'rt-side-order') {
      const def = ctx.data.exercises[exercise.exerciseId];
      if (!def) return true;
      if (button.dataset.order === 'block') def.sideOrder = 'block'; else delete def.sideOrder;
    } else {
      const restSeconds = Number(button.dataset.rest);
      if (restSeconds === exercise.restSeconds) return true;
      updateExercise(ctx.data, routine.id, day.id, index, { restSeconds });
    }
    saveEdit(ctx);
    // The list was redrawn: keep the focus on the same control.
    const selector = action === 'rt-sets' ? `[data-action="rt-sets"][data-step="${button.dataset.step}"]`
      : action === 'rt-sides' || action === 'rt-timed' ? `[data-action="${action}"]`
      : action === 'rt-side-order' ? `[data-action="rt-side-order"][data-order="${button.dataset.order}"]` : `[data-action="rt-rest"][data-rest="${button.dataset.rest}"]`;
    const again = document.querySelector<HTMLElement>(`.rt-ex-row.is-open ${selector}`);
    (again && !(again as HTMLButtonElement).disabled ? again : document.querySelector<HTMLElement>('.rt-ex-row.is-open .ex-stepper button:not(:disabled)'))?.focus({ preventScroll: true });
  } else if (action === 'rt-add-day') {
    askWhoMakes('day', {
      hand: () => openDaySheet(ctx, routine.id),
      app: () => openMaker(ctx.data, {
        kind: 'day', routineId: routine.id,
        keep(made, bank) {
          state.dayId = keepAsDay(ctx.data, made, bank, routine.id).id;
          saveEdit(ctx);
          closeSheet();
        },
      }),
    }, routine.name);
  } else if (action === 'rt-exercise' || action === 'rt-add-exercise') {
    const day = selectedDay(routine, state);
    if (!day) return true;
    // «Añadir ejercicios» opens the same sheet with nothing chosen yet.
    openExerciseSheet(ctx, routine.id, day.id, action === 'rt-exercise' ? Number(button.dataset.index) : undefined);
  } else {
    return false;
  }
  return true;
}

function activate(ctx: RoutinesContext, id: string): void {
  const routine = findRoutine(ctx.data, id);
  if (!routine) return;
  activateRoutine(ctx.data, id);
  ctx.persist();
  ctx.goWorkout();
  showToast('Rutina activada', routine.name, { color: routine.days[0]?.color });
}

function makeRoutineForMe(ctx: RoutinesContext): void {
  const isFirst = isBlankStart(ctx.data);
  openMaker(ctx.data, {
    kind: 'routine',
    keep(days, bank) {
      const routine = keepAsRoutine(ctx.data, days, bank);
      ctx.persist();
      closeSheet();
      ctx.rerender();
      showToast('Rutina creada', routine.name, {
        color: routine.days[0].color,
        ...(!isFirst && { action: { label: 'Activar', onClick: () => activate(ctx, routine.id) } }),
      });
    },
  });
}

// From the list. By hand it is filled in the editor, already on that day; made by the app, it needs nothing else.
function addDayTo(ctx: RoutinesContext, routine: Routine): void {
  askWhoMakes('day', {
    hand() {
      closeSheet();
      const next = editRoutine(ctx.data, routine.id);
      if (next.screen === 'edit') next.dayId = addDay(next.copy.data, routine.id).id;
      openEditor(ctx, next);
    },
    app: () => openMaker(ctx.data, {
      kind: 'day', routineId: routine.id,
      keep(made, bank) {
        const day = keepAsDay(ctx.data, made, bank, routine.id);
        ctx.persist();
        closeSheet();
        ctx.rerender();
        showToast('Día añadido', `${day.name}, en ${routine.name}`, { color: day.color });
      },
    }),
  }, routine.name);
}

export function handleRoutinesClick(target: HTMLElement, ctx: RoutinesContext): boolean {
  const button = target.closest<HTMLElement>('[data-action^="rt-"]');
  if (!button) return false;
  const { action, id } = button.dataset;
  const { data, state } = ctx;

  if (action === 'rt-back' || action === 'rt-save') {
    // A name or reps still being typed count too.
    commitFocusedField(document.getElementById('app'));
    if (action === 'rt-save') ctx.save(); else ctx.leave();
    return true;
  }
  if (state.screen === 'edit' && handleEditorClick(button, ctx, state)) return true;

  if (action === 'rt-bank') {
    openBankBrowser(data);
    return true;
  }
  if (action === 'rt-make') {
    makeRoutineForMe(ctx);
    return true;
  }
  if (action === 'rt-add-day') {
    addDayTo(ctx, activeRoutine(data));
    return true;
  }
  const routine = id ? findRoutine(data, id) : undefined;
  if (action === 'rt-new') {
    askWhoMakes('routine', { app: () => makeRoutineForMe(ctx), hand: () => { closeSheet(); openEditor(ctx, editRoutine(data)); } });
  } else if (!routine) {
    return false;
  } else if (action === 'rt-edit') {
    openEditor(ctx, editRoutine(data, routine.id));
  } else if (action === 'rt-open-day') {
    openEditor(ctx, editRoutine(data, routine.id, button.dataset.day));
  } else if (action === 'rt-dup') {
    const copy = duplicateRoutine(data, routine.id);
    ctx.persist();
    openEditor(ctx, editRoutine(data, copy.id));
  } else if (action === 'rt-activate') {
    activate(ctx, routine.id);
  } else if (action === 'rt-delete') {
    const unused = !data.sessions.some((s) => s.routineId === routine.id);
    const lost = unused && routineHasDraftProgress(data, routine.id) ? ' Tienes series apuntadas hoy en esta rutina; se perderán.' : '';
    void askConfirm({
      title: `¿Borrar la rutina «${routine.name}»?`,
      detail: `Si tiene entrenos guardados se archivará y no los perderás.${lost}`,
      action: 'Borrar',
    }).then((ok) => {
      if (!ok || !findRoutine(data, routine.id)) return;
      const result = removeRoutine(data, routine.id);
      ctx.persist();
      ctx.rerender();
      showToast(result === 'archived' ? 'Rutina archivada' : 'Rutina borrada', routine.name);
    });
  } else {
    return false;
  }
  return true;
}

// The editor is a level below the list: it pushes in from the right and pops back out, as on iOS.
function openEditor(ctx: RoutinesContext, next: RoutinesState): void {
  navigate('push', (animated) => {
    resetRoutines(ctx.state, next);
    ctx.rerender(!animated);
    scrollPageTop();
  });
  ctx.opened();
}
