// "Rutinas" view: the list of routines (activate, duplicate, delete), the routine editor (days and
// their exercise list) and the generic bottom sheet used to edit a day or an exercise.

import Sortable from 'sortablejs';
import { icon } from '../shared/icons';
import { escapeHtml } from '../shared/html';
import { showToast } from '../shared/toast';
import { animate } from '../shared/motion';
import { paintFor, paintStyle } from '../shared/color';
import { formatRestLabel } from './progress';
import {
  activateRoutine, activeRoutine, addDay, createRoutine, DAY_COLORS, duplicateRoutine, exerciseName, FALLBACK_COLOR,
  findDay, findRoutine, moveDay, moveExercise, removeDay, removeRoutine, updateDay,
  type GymData, type Routine, type RoutineDay,
} from './data';

export type RoutinesState = { screen: 'list' } | { screen: 'edit'; routineId: string; dayId?: string };
type EditState = Extract<RoutinesState, { screen: 'edit' }>;

export interface RoutinesContext {
  data: GymData;
  state: RoutinesState;
  persist(): void;
  rerender(animate?: boolean): void;
  goWorkout(): void;
}

// UI state that must survive the re-renders triggered by the view itself.
let menuId: string | undefined;
let archivedOpen = false;
let tabsScroll = 0;
let sortables: Sortable[] = [];

export function setArchivedOpen(open: boolean): void {
  archivedOpen = open;
}

// Escape closes the open ⋯ menu; returns the id of the routine whose menu was open, if any.
export function closeRoutinesMenu(): string | undefined {
  const was = menuId;
  menuId = undefined;
  return was;
}

// Replaces the routines view state in place (the object is shared with main.ts).
export function resetRoutines(state: RoutinesState, next: RoutinesState = { screen: 'list' }): void {
  for (const key of Object.keys(state)) delete (state as unknown as Record<string, unknown>)[key];
  Object.assign(state, next);
  menuId = undefined;
  tabsScroll = 0;
}

// ---------- Bottom sheet ----------

export interface SheetOptions {
  // Attaches the sheet's own listeners; the body element is new on every open.
  setup?(body: HTMLElement): void;
  // Where focus goes on close when the element that opened the sheet was re-rendered away.
  returnFocus?(): HTMLElement | null | undefined;
  onClose?(): void;
}

let sheet: HTMLElement | undefined;
let sheetOptions: SheetOptions = {};
let sheetOpener: HTMLElement | null = null;

// Lives outside #app, like the drawer, so re-renders behind it never cut its animation.
function ensureSheet(): HTMLElement {
  if (sheet) return sheet;
  sheet = document.createElement('div');
  sheet.className = 'sheet';
  sheet.inert = true;
  sheet.innerHTML = `
    <div class="sheet-backdrop" data-sheet-close></div>
    <div class="sheet-panel" role="dialog" aria-modal="true" aria-labelledby="sheet-title" tabindex="-1"></div>`;
  sheet.addEventListener('click', (event) => {
    if ((event.target as HTMLElement).closest('[data-sheet-close]')) closeSheet();
  });
  document.body.appendChild(sheet);
  return sheet;
}

export const isSheetOpen = (): boolean => !!sheet?.classList.contains('open');

// Opens (or refills) the sheet with `html`, which should contain an element with id="sheet-title".
export function openSheet(html: string, options: SheetOptions = {}): HTMLElement {
  const root = ensureSheet();
  if (!isSheetOpen()) {
    const focused = document.activeElement;
    sheetOpener = focused instanceof HTMLElement && focused !== document.body ? focused : null;
  }
  sheetOptions = options;
  const panel = root.querySelector<HTMLElement>('.sheet-panel')!;
  const body = document.createElement('div');
  body.className = 'sheet-body';
  body.innerHTML = html;
  panel.replaceChildren(body);
  options.setup?.(body);

  const app = document.getElementById('app');
  if (app) app.inert = true;
  root.inert = false;
  root.classList.add('open');
  const first = body.querySelector<HTMLElement>('input, select, textarea') ?? body.querySelector<HTMLElement>('button') ?? panel;
  first.focus({ preventScroll: true });
  return body;
}

// Returns whether the sheet was open.
export function closeSheet(): boolean {
  if (!sheet || !isSheetOpen()) return false;
  // Blurring first commits a field being edited (its change event) before the sheet goes inert.
  if (sheet.contains(document.activeElement)) (document.activeElement as HTMLElement).blur();
  sheet.classList.remove('open');
  sheet.inert = true;
  const app = document.getElementById('app');
  if (app) app.inert = false;
  const options = sheetOptions;
  sheetOptions = {};
  options.onClose?.();
  const target = sheetOpener?.isConnected ? sheetOpener : options.returnFocus?.();
  target?.focus({ preventScroll: true });
  sheetOpener = null;
  return true;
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

function summary(data: GymData, routine: Routine, active: boolean): string {
  const days = `${routine.days.length} ${routine.days.length === 1 ? 'día' : 'días'}`;
  if (active) return `${days} · desde ${monthYear(routine.activatedAt ?? routine.createdAt)}`;
  const count = data.sessions.filter((s) => s.routineId === routine.id).length;
  const range = sessionRange(data, routine);
  return range ? `${range} · ${count} ${count === 1 ? 'entreno' : 'entrenos'}` : days;
}

function renderCard(data: GymData, routine: Routine, kind: 'active' | 'other' | 'archived'): string {
  const color = routine.days[0]?.color ?? FALLBACK_COLOR;
  const dots = routine.days.map((day) => `<i class="dot" style="--c:${day.color}"></i>`).join('');
  const name = escapeHtml(routine.name);
  const id = routine.id;
  const open = menuId === id;
  const edit = `<button class="btn rt-btn" data-action="rt-edit" data-id="${id}" aria-label="Editar ${name}">${icon('edit')} Editar</button>`;
  const activate = `<button class="btn rt-btn rt-activate" data-action="rt-activate" data-id="${id}" aria-label="Activar ${name}">Activar</button>`;
  const duplicate = `<button class="btn rt-btn" data-action="rt-dup" data-id="${id}" aria-label="Duplicar ${name}">${icon('copy')} Duplicar</button>`;
  const more = `<button class="btn rt-btn rt-more" data-action="rt-menu" data-id="${id}" aria-expanded="${open}" aria-controls="rt-menu-${id}" aria-label="Más acciones de ${name}">${icon('more')}</button>`;
  const menu = open ? `
      <div class="rt-menu" id="rt-menu-${id}">
        ${duplicate}
        <button class="btn rt-btn rt-danger" data-action="rt-delete" data-id="${id}" aria-label="Borrar ${name}">${icon('trash')} Borrar</button>
      </div>` : '';
  const actions = kind === 'active' ? edit + duplicate : kind === 'other' ? edit + activate + more : activate;
  return `
    <section class="card routine ${kind === 'active' ? 'is-active' : ''}" style="--c:${color}">
      <div class="rt-head">
        <h3>${name}</h3>
        ${kind === 'active' ? '<span class="rt-badge">Activa</span>' : ''}
      </div>
      <p class="rt-meta">${summary(data, routine, kind === 'active')}</p>
      <div class="rt-dots" aria-hidden="true">${dots}</div>
      <div class="rt-actions">${actions}</div>${kind === 'other' ? menu : ''}
    </section>`;
}

function renderList(data: GymData): string {
  const active = activeRoutine(data);
  const others = data.routines.filter((r) => r.id !== active.id && !r.archived);
  const archived = data.routines.filter((r) => r.id !== active.id && r.archived);
  return `
    <div class="routines">
      ${renderCard(data, active, 'active')}
      ${others.map((r) => renderCard(data, r, 'other')).join('')}
      ${archived.length ? `
        <details class="rt-archived" ${archivedOpen ? 'open' : ''}>
          <summary>Archivadas (${archived.length})${icon('chevron')}</summary>
          ${archived.map((r) => renderCard(data, r, 'archived')).join('')}
        </details>` : ''}
      <button class="btn rt-new" data-action="rt-new">${icon('plus')} Nueva rutina</button>
    </div>`;
}

// ---------- Editor ----------

const selectedDay = (routine: Routine, state: EditState): RoutineDay | undefined =>
  routine.days.find((day) => day.id === state.dayId) ?? routine.days[0];

// The active tab is painted with its own day colour (the page's --day belongs to the active routine).
function tabStyle(color: string, active: boolean): string {
  if (!active) return `--c:${color}`;
  const paint = paintFor(color);
  return `--c:${color};--day-on:${paint.on};--day-from:${paint.from};--day-to:${paint.to}`;
}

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
  const head = `
    <div class="rt-edit-head">
      <button class="rt-back-btn" data-action="rt-back" aria-label="Volver a Rutinas">${icon('back')}</button>
      <input class="rt-name" data-field="routine-name" value="${escapeHtml(routine.name)}" maxlength="60"
             autocomplete="off" enterkeyhint="done" aria-label="Nombre de la rutina" />
      <span class="rt-status" role="status">${icon('check')}Guardado</span>
    </div>`;

  if (!day) {
    return `
      <div class="routines rt-editor">
        ${head}
        <div class="card empty">${icon('calendar')}Esta rutina aún no tiene días.
          <button class="btn btn-primary empty-action" data-action="rt-add-day">${icon('plus')} Añadir día</button>
        </div>
      </div>`;
  }

  const tabs = routine.days.map((d) => {
    const active = d.id === day.id;
    const label = escapeHtml(d.shortName || d.name);
    return `
      <button class="day-tab ${active ? 'active' : ''}" style="${tabStyle(d.color, active)}" data-action="rt-day" data-day-id="${d.id}"
              ${active ? `aria-current="true" aria-label="Editar día ${escapeHtml(d.name)}"` : `aria-label="${escapeHtml(d.name)}"`}>
        <strong>${label}</strong>${active ? icon('edit') : ''}
      </button>`;
  }).join('');

  const rows = day.exercises.map((exercise, index) => `
    <li class="rt-ex-row">
      <span class="grip" aria-hidden="true">${icon('grip')}</span>
      <button class="rt-ex" data-action="rt-exercise" data-index="${index}">
        <span class="rt-ex-text">
          <b>${escapeHtml(exerciseName(data, exercise.exerciseId))}</b>
          <span>${exercise.sets} × ${escapeHtml(exercise.reps)} · ${formatRestLabel(exercise.restSeconds)}</span>
        </span>
        ${icon('chevron')}
      </button>
    </li>`).join('');

  const count = day.exercises.length;
  const meta = [day.focus, `${count} ${count === 1 ? 'ejercicio' : 'ejercicios'}`].filter(Boolean).map(escapeHtml).join(' · ');
  return `
    <div class="routines rt-editor">
      ${head}
      <div class="rt-days" aria-label="Días de la rutina">
        ${tabs}
        <button class="day-tab rt-add-day" data-action="rt-add-day" aria-label="Añadir día">${icon('plus')}</button>
      </div>
      <p class="rt-day-meta">${meta}</p>
      ${count ? `<ol class="rt-exercises" aria-label="Ejercicios de ${escapeHtml(day.name)}">${rows}</ol>` : ''}
      <button class="btn rt-new" data-action="rt-add-exercise">${icon('plus')} Añadir ejercicio</button>
    </div>`;
}

export function renderRoutines(state: RoutinesState, data: GymData): string {
  return state.screen === 'edit' ? renderEdit(data, state) : renderList(data);
}

// Shows the autosave status: the editor header pops, the sheet (if open) announces it.
function flashSaved(): void {
  const status = document.querySelector<HTMLElement>('.rt-status');
  animate(status, [{ opacity: 0.2, transform: 'translateY(3px)' }, { opacity: 1, transform: 'none' }], { duration: 260 });
  const sheetStatus = sheet?.querySelector<HTMLElement>('.sheet-status');
  if (sheetStatus) {
    sheetStatus.textContent = '';
    // Emptied first so screen readers announce it again on every save.
    setTimeout(() => { sheetStatus.textContent = 'Guardado'; }, 60);
  }
}

function save(ctx: RoutinesContext, rerender = true): void {
  ctx.persist();
  if (rerender) ctx.rerender();
  flashSaved();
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
    save(ctx, false);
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

    sortables.push(Sortable.create(tabs, {
      draggable: '[data-day-id]',
      direction: 'horizontal',
      animation: 180,
      // A short hold on touch starts the drag, so a swipe still scrolls the strip.
      delay: 150,
      delayOnTouchOnly: true,
      fallbackTolerance: 4,
      ghostClass: 'drag-ghost',
      chosenClass: 'drag-chosen',
      onEnd: (event) => {
        const from = event.oldDraggableIndex;
        const to = event.newDraggableIndex;
        if (from === undefined || to === undefined || from === to) return;
        moveDay(ctx.data, routine.id, from, to);
        // Re-render once Sortable has finished its own cleanup.
        queueMicrotask(() => save(ctx));
      },
    }));
  }

  const list = root.querySelector<HTMLElement>('.rt-exercises');
  const day = selectedDay(routine, state);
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
        queueMicrotask(() => save(ctx));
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

function openDaySheet(ctx: RoutinesContext, routineId: string, dayId: string): void {
  const day = findDay(ctx.data, routineId, dayId);
  if (!day) return;
  const colors = DAY_COLORS.includes(day.color) ? DAY_COLORS : [...DAY_COLORS, day.color];
  const chip = (color: string): string => {
    const checked = color === day.color;
    return `<button type="button" class="rt-color" role="radio" aria-checked="${checked}" tabindex="${checked ? 0 : -1}"
              style="${paintStyle(color)}" data-color="${color}" aria-label="${COLOR_NAMES[color] ?? 'Color actual'}">${icon('check')}</button>`;
  };
  const html = `
    <div class="sheet-grab" aria-hidden="true"></div>
    <div class="sheet-head">
      <h2 id="sheet-title">Editar día</h2>
      <p class="sheet-status" role="status"></p>
      <button type="button" class="btn sheet-done" data-sheet-close>Listo</button>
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
    </div>
    <button type="button" class="btn rt-btn rt-danger sheet-remove" data-sheet-action="remove-day">${icon('trash')} Quitar día</button>`;

  const setColor = (body: HTMLElement, button: HTMLElement): void => {
    const color = button.dataset.color!;
    body.querySelectorAll<HTMLElement>('.rt-color').forEach((item) => {
      const checked = item === button;
      item.setAttribute('aria-checked', String(checked));
      item.tabIndex = checked ? 0 : -1;
    });
    if (findDay(ctx.data, routineId, dayId)?.color === color) return;
    updateDay(ctx.data, routineId, dayId, { color });
    body.style.setProperty('--day', color);
    save(ctx);
  };

  openSheet(html, {
    returnFocus: activeTab,
    setup(body) {
      // Field focus rings take the colour of the day being edited.
      body.style.setProperty('--day', day.color);
      body.addEventListener('change', (event) => {
        const input = event.target as HTMLInputElement;
        const field = input.dataset.dayField;
        const current = findDay(ctx.data, routineId, dayId);
        if (!field || !current) return;
        const value = input.value.trim();
        if (field === 'name') {
          // The name is required: clearing it keeps the previous one.
          if (!value || value === current.name) { input.value = current.name; return; }
          updateDay(ctx.data, routineId, dayId, { name: value });
          body.querySelector<HTMLInputElement>('[data-day-field="shortName"]')!.placeholder = value;
        } else if (field === 'shortName') {
          if (value === (current.shortName ?? '')) return;
          updateDay(ctx.data, routineId, dayId, { shortName: value || undefined });
        } else {
          if (value === current.focus) return;
          updateDay(ctx.data, routineId, dayId, { focus: value });
        }
        input.value = value;
        save(ctx);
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
        if (color) { setColor(body, color); return; }
        if (!target.closest('[data-sheet-action="remove-day"]')) return;
        const current = findDay(ctx.data, routineId, dayId);
        if (!current) return;
        if (!confirm(`¿Quitar el día «${current.name}» de la rutina? Los entrenos ya guardados no se pierden.`)) return;
        removeDay(ctx.data, routineId, dayId);
        const state = ctx.state;
        if (state.screen === 'edit' && (state.dayId === dayId || !state.dayId)) {
          state.dayId = findRoutine(ctx.data, routineId)?.days[0]?.id;
        }
        ctx.persist();
        ctx.rerender();
        closeSheet();
        showToast('Día quitado', current.name, { color: current.color });
      });
    },
  });
}

// ---------- Clicks ----------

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
    ctx.rerender(true);
    document.querySelector<HTMLElement>(`[data-action="rt-day"][data-day-id="${CSS.escape(dayId)}"]`)?.focus({ preventScroll: true });
  } else if (action === 'rt-add-day') {
    const day = addDay(ctx.data, routine.id);
    state.dayId = day.id;
    save(ctx);
    // A new day starts with a placeholder name, so its sheet opens to name it straight away.
    openDaySheet(ctx, routine.id, day.id);
  } else if (action === 'rt-exercise' || action === 'rt-add-exercise') {
    // The exercise sheet comes with the next task.
  } else {
    return false;
  }
  return true;
}

export function handleRoutinesClick(target: HTMLElement, ctx: RoutinesContext): boolean {
  const button = target.closest<HTMLElement>('[data-action^="rt-"]');
  if (!button) return false;
  const { action, id } = button.dataset;
  const { data, state } = ctx;

  if (action === 'rt-back') {
    setScreen(ctx, { screen: 'list' });
    return true;
  }
  if (state.screen === 'edit' && handleEditorClick(button, ctx, state)) return true;

  const routine = id ? findRoutine(data, id) : undefined;
  if (action === 'rt-new') {
    const created = createRoutine(data, 'Rutina nueva');
    ctx.persist();
    setScreen(ctx, { screen: 'edit', routineId: created.id });
  } else if (!routine) {
    return false;
  } else if (action === 'rt-edit') {
    setScreen(ctx, { screen: 'edit', routineId: routine.id });
  } else if (action === 'rt-dup') {
    const copy = duplicateRoutine(data, routine.id);
    ctx.persist();
    setScreen(ctx, { screen: 'edit', routineId: copy.id });
  } else if (action === 'rt-menu') {
    menuId = menuId === routine.id ? undefined : routine.id;
    ctx.rerender();
    const selector = menuId
      ? `#rt-menu-${CSS.escape(routine.id)} button`
      : `[data-action="rt-menu"][data-id="${CSS.escape(routine.id)}"]`;
    document.querySelector<HTMLElement>(selector)?.focus();
  } else if (action === 'rt-activate') {
    activateRoutine(data, routine.id);
    menuId = undefined;
    ctx.persist();
    ctx.goWorkout();
    showToast('Rutina activada', routine.name, { color: routine.days[0]?.color });
  } else if (action === 'rt-delete') {
    if (!confirm(`¿Borrar la rutina «${routine.name}»? Si tiene entrenos guardados se archivará y no los perderás.`)) return true;
    const result = removeRoutine(data, routine.id);
    menuId = undefined;
    ctx.persist();
    ctx.rerender();
    showToast(result === 'archived' ? 'Rutina archivada' : 'Rutina borrada', routine.name);
  } else {
    return false;
  }
  return true;
}

function setScreen(ctx: RoutinesContext, next: RoutinesState): void {
  resetRoutines(ctx.state, next);
  ctx.rerender(true);
  window.scrollTo(0, 0);
}
