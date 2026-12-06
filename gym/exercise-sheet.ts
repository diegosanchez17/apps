// Bottom sheet for one exercise of a routine day. Three views share the sheet: the fields (series,
// reps, rest, note), the catalog picker (search, create, rename, hide) and the rename prompt.
// «Añadir ejercicio» opens it on the picker with nothing added until an exercise is chosen.

import { icon } from '../shared/icons';
import { escapeHtml } from '../shared/html';
import { showToast } from '../shared/toast';
import { animate, EASE_IOS, pop } from '../shared/motion';
import { paintFor } from '../shared/color';
import { formatRestLabel } from './progress';
import { closeSheet, commitFocusedField, openSheet, saveEdit } from './sheet';
import type { RoutinesContext } from './routines';
import {
  addExercise, createExerciseDef, exerciseName, findDay, findExerciseIndex, findRoutine, hasDraftProgress, insertExercise, isExerciseInUse, normalizeName, removeExercise,
  renameExercise, replaceExercise, setExerciseHidden, updateExercise,
  type ExerciseDef, type RoutineExercise,
} from './data';

const REST_CHOICES = [60, 90, 120, 150, 180];
const MIN_SETS = 1;
const MAX_SETS = 10;
// Starting point for an exercise added from the picker; tweaked right after in the same sheet.
const NEW_EXERCISE = { sets: 3, reps: '8-12', restSeconds: 90 };

type View = { kind: 'fields' } | { kind: 'picker' } | { kind: 'rename'; id: string; back: 'fields' | 'picker' };

const rowButton = (index: number): HTMLElement | null =>
  document.querySelector<HTMLElement>(`[data-action="rt-exercise"][data-index="${index}"]`);
const addButton = (): HTMLElement | null => document.querySelector<HTMLElement>('[data-action="rt-add-exercise"]');

// `start` is the row index to edit, or undefined to add a new exercise.
export function openExerciseSheet(ctx: RoutinesContext, routineId: string, dayId: string, start?: number): void {
  const { data } = ctx;
  const opened = findDay(data, routineId, dayId);
  if (!opened || (start !== undefined && !opened.exercises[start])) return;
  // The row is tracked by its exercise, not by its position: an undo from a toast (or any insert) can shift
  // positions under the open sheet, and edits must still land on the exercise it shows.
  let exerciseId = start === undefined ? undefined : opened.exercises[start].exerciseId;
  // Where focus goes on close once the row is gone (it was removed from the sheet).
  let removedAt: number | undefined;
  let view: View = exerciseId === undefined ? { kind: 'picker' } : { kind: 'fields' };
  let query = '';
  // Rest chips of the row being edited: the fixed choices plus its own value when it is not one of them.
  // Kept while the sheet is open, so picking another chip never makes the extra one vanish.
  let restOptions: number[] = [];
  let body!: HTMLElement;

  const day = () => findDay(data, routineId, dayId);
  // Current position of the row, or undefined while adding or once it is no longer in the day.
  const position = (): number | undefined => {
    const d = day();
    const at = d && exerciseId !== undefined ? findExerciseIndex(d, exerciseId) : -1;
    return at < 0 ? undefined : at;
  };
  const current = (): RoutineExercise | undefined => {
    const at = position();
    return at === undefined ? undefined : day()!.exercises[at];
  };
  // Position of the row for an edit; closes the sheet if the exercise left the day meanwhile.
  const target = (): number | undefined => {
    const at = position();
    if (at === undefined && exerciseId !== undefined) closeSheet();
    return at;
  };

  // ---- Views ----

  const head = (title: string, back: boolean, done = 'Listo'): string => `
    <div class="sheet-grab" aria-hidden="true"></div>
    <div class="sheet-head">
      ${back ? `<button type="button" class="ex-back" data-ex-action="back" aria-label="Volver">${icon('back')}</button>` : ''}
      <div class="ex-titles">
        <h2 id="sheet-title">${title}</h2>
        <p class="sheet-status" role="status"></p>
      </div>
      <button type="button" class="btn sheet-done" data-sheet-close>${done}</button>
    </div>`;

  function fieldsHtml(ex: RoutineExercise): string {
    const name = escapeHtml(exerciseName(data, ex.exerciseId));
    if (!restOptions.length) {
      restOptions = REST_CHOICES.includes(ex.restSeconds) ? REST_CHOICES : [...REST_CHOICES, ex.restSeconds].sort((a, b) => a - b);
    }
    const chips = restOptions.map((seconds) => {
      const checked = seconds === ex.restSeconds;
      return `<button type="button" class="ex-chip" role="radio" aria-checked="${checked}" tabindex="${checked ? 0 : -1}"
                data-rest="${seconds}">${formatRestLabel(seconds)}</button>`;
    }).join('');
    return `
      ${head('Editar ejercicio', false)}
      <div class="field">
        <span id="ex-name-label">Ejercicio</span>
        <div class="ex-name-row">
          <button type="button" class="ex-pick" data-ex-action="pick" aria-describedby="ex-name-label" aria-label="Cambiar ejercicio: ${name}">
            <span>${name}</span>${icon('chevron')}
          </button>
          <button type="button" class="ex-icon" data-ex-action="rename" data-id="${escapeHtml(ex.exerciseId)}" aria-label="Renombrar ${name}">${icon('edit')}</button>
        </div>
      </div>
      <div class="field">
        <span id="ex-sets-label">Series</span>
        <div class="ex-stepper" role="group" aria-labelledby="ex-sets-label">
          <button type="button" class="ex-step" data-step="-1" aria-label="Una serie menos" ${ex.sets <= MIN_SETS ? 'disabled' : ''}>−</button>
          <output class="ex-sets" aria-live="polite">${ex.sets}</output>
          <button type="button" class="ex-step" data-step="1" aria-label="Una serie más" ${ex.sets >= MAX_SETS ? 'disabled' : ''}>+</button>
        </div>
      </div>
      <label class="field">
        <span>Repeticiones</span>
        <input data-ex-field="reps" value="${escapeHtml(ex.reps)}" inputmode="text" maxlength="12" autocomplete="off"
               enterkeyhint="done" placeholder="8-12" required />
      </label>
      <div class="field">
        <span id="ex-rest-label">Descanso</span>
        <div class="ex-chips" role="radiogroup" aria-labelledby="ex-rest-label">${chips}</div>
      </div>
      <label class="field">
        <span>Nota <small>opcional</small></span>
        <input data-ex-field="notes" value="${escapeHtml(ex.notes ?? '')}" maxlength="80" autocomplete="off" enterkeyhint="done"
               placeholder="Agarre, tempo, máquina…" />
      </label>
      <button type="button" class="btn rt-btn rt-danger sheet-remove" data-ex-action="remove">${icon('trash')} Quitar del día</button>`;
  }

  function resultsHtml(): string {
    const key = normalizeName(query);
    const exercises = day()?.exercises ?? [];
    const currentId = current()?.exerciseId;
    const visible = Object.values(data.exercises).filter((e) => !e.hidden).sort((a, b) => a.name.localeCompare(b.name, 'es'));
    const matches = key ? visible.filter((e) => normalizeName(e.name).includes(key)) : visible;
    const exact = visible.some((e) => normalizeName(e.name) === key);

    const option = (def: ExerciseDef): string => {
      const name = escapeHtml(def.name);
      const id = escapeHtml(def.id);
      const isCurrent = def.id === currentId;
      const taken = !isCurrent && exercises.some((e) => e.exerciseId === def.id);
      // Only exercises no routine uses can be renamed or hidden from here; the rest via the pencil.
      const free = !isExerciseInUse(data, def.id);
      return `
        <li class="ex-result">
          <button type="button" class="ex-option" data-ex-choose="${id}" ${taken ? 'disabled' : ''} ${isCurrent ? 'aria-current="true"' : ''}>
            <span>${name}</span>${taken ? '<small>Ya en este día</small>' : isCurrent ? icon('check') : ''}
          </button>
          ${free ? `
            <button type="button" class="ex-mini" data-ex-action="rename" data-id="${id}" aria-label="Renombrar ${name}">Renombrar</button>
            <button type="button" class="ex-mini" data-ex-action="hide" data-id="${id}" aria-label="Ocultar ${name}">Ocultar</button>` : ''}
        </li>`;
    };

    const create = key && !exact ? `
      <li class="ex-result">
        <button type="button" class="ex-option ex-create" data-ex-create>${icon('plus')}<span>Crear "${escapeHtml(query.trim())}"</span></button>
      </li>` : '';
    const empty = !create && matches.length === 0 ? '<li class="ex-none">No hay ejercicios en el catálogo.</li>' : '';
    // «Crear» goes last: with a partial name, an existing match is the likelier pick (and Enter takes the first).
    return matches.map(option).join('') + create + empty;
  }

  function pickerHtml(): string {
    const adding = exerciseId === undefined;
    return `
      ${head(adding ? 'Añadir ejercicio' : 'Cambiar ejercicio', !adding, adding ? 'Cancelar' : 'Listo')}
      <div class="ex-search">
        ${icon('search')}
        <input type="search" data-ex-search value="${escapeHtml(query)}" placeholder="Buscar o crear" autocomplete="off"
               autocapitalize="sentences" enterkeyhint="go" maxlength="60" aria-label="Buscar ejercicio" aria-controls="ex-results" />
      </div>
      <ul class="ex-results" id="ex-results" aria-label="Catálogo de ejercicios">${resultsHtml()}</ul>`;
  }

  function renameHtml(id: string): string {
    return `
      ${head('Renombrar ejercicio', true)}
      <label class="field">
        <span>Nombre</span>
        <input data-ex-rename value="${escapeHtml(exerciseName(data, id))}" maxlength="60" autocomplete="off" autocapitalize="sentences"
               enterkeyhint="done" required aria-describedby="ex-rename-hint" />
      </label>
      <p class="ex-hint" id="ex-rename-hint">Se cambia en todas las rutinas y en el historial</p>
      <p class="ex-error" role="alert"></p>
      <button type="button" class="btn-finish ex-confirm" data-ex-action="rename-save">Cambiar nombre</button>`;
  }

  // Draws the current view. `direction` slides it in from the side it comes from.
  function show(direction?: 'forward' | 'back'): void {
    // A field still focused (reps, note, name) saves via its change event before its markup goes away.
    commitFocusedField(body);
    const ex = current();
    if (view.kind === 'fields' && !ex) { closeSheet(); return; }
    body.innerHTML = view.kind === 'picker' ? pickerHtml() : view.kind === 'rename' ? renameHtml(view.id) : fieldsHtml(ex!);
    body.classList.toggle('is-picker', view.kind === 'picker');
    if (direction) {
      const x = direction === 'forward' ? 40 : -40;
      animate(body, [{ opacity: 0, transform: `translateX(${x}px)` }, { opacity: 1, transform: 'none' }], { duration: 380, easing: EASE_IOS });
    }
  }

  function focusView(): void {
    const target = view.kind === 'picker' ? '[data-ex-search]' : view.kind === 'rename' ? '[data-ex-rename]' : '.ex-pick';
    const element = body.querySelector<HTMLElement>(target);
    element?.focus({ preventScroll: true });
    if (element instanceof HTMLInputElement && view.kind === 'rename') element.select();
  }

  function go(next: View, direction: 'forward' | 'back'): void {
    view = next;
    show(direction);
    focusView();
  }

  function pickOnEnter(): void {
    const key = normalizeName(query);
    const options = [...body.querySelectorAll<HTMLButtonElement>('.ex-option:not(:disabled)')];
    const exact = options.find((o) => o.dataset.exChoose !== undefined && normalizeName(data.exercises[o.dataset.exChoose]?.name ?? '') === key);
    (exact ?? body.querySelector<HTMLElement>('[data-ex-create]') ?? options[0])?.click();
  }

  function refreshResults(): void {
    const list = body.querySelector('.ex-results');
    if (list) list.innerHTML = resultsHtml();
  }

  // ---- Actions ----

  function choose(chosen: string): void {
    if (!day()) return;
    try {
      if (exerciseId === undefined) {
        addExercise(data, routineId, dayId, { exerciseId: chosen, ...NEW_EXERCISE });
      } else if (chosen !== exerciseId) {
        const at = target();
        if (at === undefined) return;
        // The draft keeps rows only for the day's exercises: replacing drops what was logged today for this one.
        if (hasDraftProgress(data, routineId, dayId, exerciseId)
          && !confirm('Tienes series apuntadas hoy en este ejercicio; se perderán. ¿Cambiar de ejercicio?')) return;
        replaceExercise(data, routineId, dayId, at, chosen);
      }
      exerciseId = chosen;
    } catch {
      // Already in this day: the picker shows it disabled, so this only guards against a stale list.
      refreshResults();
      return;
    }
    restOptions = [];
    query = '';
    saveEdit(ctx);
    go({ kind: 'fields' }, 'back');
  }

  function create(): void {
    const name = query.trim();
    if (!name) return;
    // Reuses an entry with the same name (also a hidden one, which comes back).
    choose(createExerciseDef(data, name).id);
  }

  // Saves the name typed in the rename view. Returns false (and says why) when it clashes with another entry.
  function commitRename(id: string, report: (message: string) => void): boolean {
    const input = body.querySelector<HTMLInputElement>('[data-ex-rename]');
    const def = data.exercises[id];
    if (!input || !def) return true;
    const name = input.value.trim();
    // Empty or unchanged: nothing to save.
    if (!name || name === def.name) return true;
    const key = normalizeName(name);
    // Hidden entries count too: they come back with that name when it is created again.
    const clash = Object.values(data.exercises).find((e) => e.id !== id && normalizeName(e.name) === key);
    if (clash) {
      report(`Ya hay un ejercicio llamado «${clash.name}».`);
      return false;
    }
    renameExercise(data, id, name);
    saveEdit(ctx);
    return true;
  }

  function rename(id: string, back: 'fields' | 'picker'): void {
    const ok = commitRename(id, (message) => {
      body.querySelector('.ex-error')!.textContent = message;
      body.querySelector<HTMLElement>('[data-ex-rename]')?.focus();
    });
    if (ok) go({ kind: back }, 'back');
  }

  function hide(id: string): void {
    const def = data.exercises[id];
    if (!def || isExerciseInUse(data, id)) return;
    setExerciseHidden(data, id, true);
    saveEdit(ctx, false);
    refreshResults();
    body.querySelector<HTMLElement>('[data-ex-search]')?.focus();
    showToast('Ejercicio oculto', def.name, {
      icon: icon('close'),
      action: {
        label: 'Deshacer',
        onClick() {
          setExerciseHidden(data, id, false);
          saveEdit(ctx, false);
          if (body.isConnected && view.kind === 'picker') refreshResults();
        },
      },
    });
  }

  function stepSets(button: HTMLElement): void {
    const at = target();
    const ex = current();
    if (!ex || at === undefined) return;
    const sets = Math.min(MAX_SETS, Math.max(MIN_SETS, ex.sets + Number(button.dataset.step)));
    if (sets === ex.sets) return;
    updateExercise(data, routineId, dayId, at, { sets });
    saveEdit(ctx);
    const output = body.querySelector<HTMLElement>('.ex-sets')!;
    output.textContent = String(sets);
    pop(output);
    const [minus, plus] = body.querySelectorAll<HTMLButtonElement>('.ex-step');
    minus.disabled = sets <= MIN_SETS;
    plus.disabled = sets >= MAX_SETS;
    // A button that just hit its bound is disabled: keep the focus on the stepper.
    if ((button as HTMLButtonElement).disabled) (button === minus ? plus : minus).focus();
  }

  function setRest(chip: HTMLElement): void {
    const at = target();
    if (at === undefined) return;
    const restSeconds = Number(chip.dataset.rest);
    body.querySelectorAll<HTMLElement>('.ex-chip').forEach((item) => {
      const checked = item === chip;
      item.setAttribute('aria-checked', String(checked));
      item.tabIndex = checked ? 0 : -1;
    });
    if (current()?.restSeconds === restSeconds) return;
    updateExercise(data, routineId, dayId, at, { restSeconds });
    saveEdit(ctx);
  }

  function remove(): void {
    const d = day();
    const at = target();
    if (at === undefined || !d) return;
    removedAt = at;
    exerciseId = undefined;
    const removed = removeExercise(data, routineId, dayId, at);
    const name = exerciseName(data, removed.exerciseId);
    ctx.persist();
    // Re-render first, so closing returns the focus to the row that took its place (or «Añadir ejercicio»).
    ctx.rerender();
    closeSheet();
    showToast('Ejercicio quitado', name, {
      icon: icon('trash'),
      color: d.color,
      action: {
        label: 'Deshacer',
        onClick() {
          const target = day();
          if (!target) return;
          try {
            insertExercise(data, routineId, dayId, Math.min(at, target.exercises.length), removed);
          } catch {
            showToast('No se pudo deshacer', `«${name}» ya está otra vez en el día.`, { icon: icon('close'), color: '#d6422b' });
            return;
          }
          saveEdit(ctx);
          // Only when the editor behind is showing this very day; otherwise the index belongs to another list.
          const state = ctx.state;
          const shown = state.screen === 'edit' && state.routineId === routineId
            && (state.dayId ?? findRoutine(data, routineId)?.days[0]?.id) === dayId;
          if (shown) rowButton(Math.min(at, target.exercises.length - 1))?.focus({ preventScroll: true });
        },
      },
    });
  }

  // ---- Sheet ----

  openSheet('', {
    returnFocus: () => {
      const at = position() ?? removedAt;
      return (at === undefined ? null : rowButton(at)) ?? addButton();
    },
    initialFocus: () => body.querySelector<HTMLElement>(view.kind === 'picker' ? '[data-ex-search]' : '.ex-pick'),
    // Closing from the rename view (Listo, backdrop, Escape) saves the typed name, like every other field.
    onClose() {
      if (view.kind !== 'rename') return;
      commitRename(view.id, (message) => showToast('Nombre sin cambiar', message, { icon: icon('close'), color: '#d6422b' }));
    },
    setup(element) {
      body = element;
      // The sheet is painted with the colour of the day being edited, not the page's active day.
      const color = day()!.color;
      const paint = paintFor(color);
      body.style.setProperty('--day', color);
      body.style.setProperty('--day-on', paint.on);
      body.style.setProperty('--day-from', paint.from);
      body.style.setProperty('--day-to', paint.to);
      show();

      body.addEventListener('click', (event) => {
        const target = event.target as HTMLElement;
        const chip = target.closest<HTMLElement>('.ex-chip');
        if (chip) { setRest(chip); return; }
        const step = target.closest<HTMLElement>('.ex-step');
        if (step) { stepSets(step); return; }
        const choice = target.closest<HTMLElement>('[data-ex-choose]');
        if (choice) { choose(choice.dataset.exChoose!); return; }
        if (target.closest('[data-ex-create]')) { create(); return; }

        const button = target.closest<HTMLElement>('[data-ex-action]');
        const action = button?.dataset.exAction;
        if (action === 'pick') {
          query = '';
          go({ kind: 'picker' }, 'forward');
        } else if (action === 'back') {
          go({ kind: view.kind === 'rename' ? view.back : 'fields' }, 'back');
        } else if (action === 'rename') {
          go({ kind: 'rename', id: button!.dataset.id!, back: view.kind === 'picker' ? 'picker' : 'fields' }, 'forward');
        } else if (action === 'rename-save' && view.kind === 'rename') {
          rename(view.id, view.back);
        } else if (action === 'hide') {
          hide(button!.dataset.id!);
        } else if (action === 'remove') {
          remove();
        }
      });

      body.addEventListener('input', (event) => {
        const input = event.target as HTMLInputElement;
        if (input.matches('[data-ex-search]')) {
          query = input.value;
          refreshResults();
        } else if (input.matches('[data-ex-rename]')) {
          body.querySelector('.ex-error')!.textContent = '';
        }
      });

      // Fields save when they are committed (blur or Enter), never while typing.
      body.addEventListener('change', (event) => {
        const input = event.target as HTMLInputElement;
        const field = input.dataset.exField;
        if (!field) return;
        const at = target();
        const ex = current();
        if (!ex || at === undefined) return;
        const value = input.value.trim();
        if (field === 'reps') {
          // Reps are required: clearing them keeps the previous value.
          if (!value || value === ex.reps) { input.value = ex.reps; return; }
          updateExercise(data, routineId, dayId, at, { reps: value });
        } else {
          if (value === (ex.notes ?? '')) { input.value = value; return; }
          updateExercise(data, routineId, dayId, at, { notes: value || undefined });
        }
        input.value = value;
        saveEdit(ctx);
      });

      body.addEventListener('keydown', (event) => {
        const target = event.target as HTMLElement;
        if (event.key === 'Enter' && target instanceof HTMLInputElement) {
          event.preventDefault();
          if (target.matches('[data-ex-search]')) {
            // Once something is typed, Enter picks the exact match, else «Crear», else the first result.
            if (query.trim()) pickOnEnter();
          } else if (target.matches('[data-ex-rename]') && view.kind === 'rename') {
            rename(view.id, view.back);
          } else {
            target.blur();
          }
          return;
        }
        // Arrow keys move through the rest radios, as in a native radio group.
        if (!target.classList.contains('ex-chip')) return;
        const delta = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[event.key];
        if (!delta) return;
        event.preventDefault();
        const chips = [...body.querySelectorAll<HTMLElement>('.ex-chip')];
        const next = chips[(chips.indexOf(target) + delta + chips.length) % chips.length];
        next.focus();
        setRest(next);
      });
    },
  });
}
