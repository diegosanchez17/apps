// Bottom sheet for one exercise of a routine day. Four views share the sheet: the fields (series,
// reps, rest, note), the picker (own catalog and the exercise bank by muscle group; search, create, rename, hide),
// the rename prompt and the sheet of a bank exercise (photos, muscles, technique).
// «Añadir ejercicios» opens it on the picker, where several exercises can be ticked and added at once.

import { icon } from '../shared/icons';
import { escapeHtml } from '../shared/html';
import { showToast } from '../shared/toast';
import { animate, EASE_IOS, pop } from '../shared/motion';
import { paintFor } from '../shared/color';
import { formatRestLabel } from './progress';
import { askConfirm } from '../shared/confirm';
import { closeSheet, commitFocusedField, openSheet, saveEdit } from './sheet';
import type { RoutinesContext } from './routines';
import {
  BANK_GROUPS, bankForDef, bankIfLoaded, bankSheetFor, bankInGroup, closestBank, isBankEntry, loadBank, type BankExercise, type BankIndex,
} from './bank';
import { bankInfoBody, watchBankPhotos } from './bank-sheet';
import { groupStyle, mainMuscle, watchThumbs } from './bank-rows';
import {
  addExercise, createExerciseDef, exerciseName, findDay, findExerciseIndex, hasDraftProgress, isExerciseInUse, normalizeName,
  renameExercise, replaceExercise, setExerciseHidden, updateExercise,
  type ExerciseDef, type RoutineExercise,
} from './data';

export const REST_CHOICES = [60, 90, 120, 150, 180];
export const MIN_SETS = 1;
export const MAX_SETS = 10;
// Starting point for an exercise added from the picker; tweaked right after in the same sheet.
const NEW_EXERCISE = { sets: 3, reps: '8-12', restSeconds: 90 };

type View = { kind: 'fields' } | { kind: 'picker' } | { kind: 'rename'; id: string; back: 'fields' | 'picker' }
  | { kind: 'info'; bankId: string; back: 'fields' | 'picker' };

const rowButton = (index: number): HTMLElement | null =>
  document.querySelector<HTMLElement>(`[data-action="rt-toggle"][data-index="${index}"]`);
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
  let view: View = exerciseId === undefined ? { kind: 'picker' } : { kind: 'fields' };
  let query = '';
  // Muscle group shown in the picker; undefined is the person's own catalog.
  let group: string | undefined;
  let bank: BankIndex | undefined = bankIfLoaded();
  // Rest chips of the row being edited: the fixed choices plus its own value when it is not one of them.
  // Kept while the sheet is open, so picking another chip never makes the extra one vanish.
  let restOptions: number[] = [];
  // While adding: ticked rows in the order they were picked («c:» catalog entry, «b:» bank exercise).
  const selected: string[] = [];
  // Entries created from «Crear» while adding; removed on close if they were never added.
  const createdHere = new Set<string>();
  let body!: HTMLElement;
  const adding = (): boolean => exerciseId === undefined;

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
          ${infoButton(ex.exerciseId, 'ex-icon')}
          ${isCustom(ex.exerciseId) ? `<button type="button" class="ex-icon" data-ex-action="rename" data-id="${escapeHtml(ex.exerciseId)}" aria-label="Renombrar ${name}">${icon('edit')}</button>` : ''}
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
      </label>`;
  }

  // Technique sheet of a catalog entry (its bank exercise, else the closest one), once the bank has loaded.
  const bankOf = (exerciseId: string): BankExercise | undefined => {
    const def = data.exercises[exerciseId];
    return bank && def ? bankSheetFor(def, bank) : undefined;
  };

  function infoButton(exerciseId: string, className: string, bankId = bankOf(exerciseId)?.id): string {
    const exercise = bankId ? bank?.byId.get(bankId) : undefined;
    if (!exercise) return '';
    return `<button type="button" class="${className}" data-ex-action="info" data-bank="${escapeHtml(exercise.id)}"
              aria-label="Cómo se hace: ${escapeHtml(exercise.name)}">${icon('info')}</button>`;
  }

  // Catalog entry standing for each bank exercise (visible ones first), so the bank never lists a duplicate.
  function catalogLinks(): Map<string, ExerciseDef> {
    const links = new Map<string, ExerciseDef>();
    if (!bank) return links;
    const defs = Object.values(data.exercises).sort((a, b) => Number(!!a.hidden) - Number(!!b.hidden));
    for (const def of defs) {
      const linked = bankForDef(def, bank);
      if (linked && !links.has(linked.id)) links.set(linked.id, def);
    }
    // An entry named like a bank exercise stands for it too, even when linked to another one after a rename:
    // picking that bank exercise would land on this entry anyway (catalog names are unique).
    for (const def of defs) {
      const named = bank.byName.get(normalizeName(def.name));
      if (named && !links.has(named.id)) links.set(named.id, def);
    }
    return links;
  }

  // Picker filter: undefined is everything (bank and custom), else a muscle group or the custom exercises.
  const CUSTOM = 'Personalizados';
  const resultsLabel = (): string => (group ? `Ejercicios: ${group}` : 'Todos los ejercicios');
  // Entries the person created (not in the bank). Until the bank loads, every entry counts as one.
  const customs = (): ExerciseDef[] =>
    Object.values(data.exercises).filter((def) => !def.hidden && !(bank && isBankEntry(def, bank)));
  const isCustom = (exerciseId: string): boolean => {
    const def = data.exercises[exerciseId];
    return !!bank && !!def && !isBankEntry(def, bank);
  };

  // While adding, each row is a toggle with a tick circle.
  const pickAttrs = (key: string, taken: boolean): string =>
    adding() && !taken ? `data-pick="${escapeHtml(key)}" aria-pressed="${selected.includes(key)}"` : '';
  // An exercise already in the day shows its circle ticked and greyed, so every name lines up.
  const tick = (key: string, taken = false): string => !adding() ? ''
    : `<i class="ex-tick${taken ? ' is-taken' : ''}" aria-hidden="true">${taken || selected.includes(key) ? icon('check') : ''}</i>`;
  const addLabel = (): string => `Añadir ${selected.length} ${selected.length === 1 ? 'ejercicio' : 'ejercicios'}`;

  function resultsHtml(): string {
    const key = normalizeName(query);
    const exercises = day()?.exercises ?? [];
    const currentId = current()?.exerciseId;
    const links = catalogLinks();
    const state = (id: string | undefined) => {
      const isCurrent = id !== undefined && id === currentId;
      return { isCurrent, taken: id !== undefined && !isCurrent && exercises.some((e) => e.exerciseId === id) };
    };
    const tail = (taken: boolean, isCurrent: boolean): string =>
      taken ? '<small>Ya en este día</small>' : isCurrent ? icon('check') : '';

    const option = (def: ExerciseDef): string => {
      const name = escapeHtml(def.name);
      const id = escapeHtml(def.id);
      const { isCurrent, taken } = state(def.id);
      // Custom exercises no routine uses can be renamed or hidden from here; the rest via the pencil.
      const free = bank !== undefined && !isExerciseInUse(data, def.id);
      // Its muscle map is the one of the closest bank exercise, when there is one.
      const like = bankOf(def.id);
      const thumb = like ? `<span class="bb-thumb" data-bb-thumb="${escapeHtml(like.id)}" style="${groupStyle(like.group)}"></span>` : `<span class="bb-thumb">${icon('dumbbell')}</span>`;
      const meta = ['Personalizado', like ? mainMuscle(like) : ''].filter(Boolean).join(' · ');
      return `
        <li class="ex-result">
          <button type="button" class="ex-option bb-pick" data-ex-choose="${id}" data-name="${name}" ${pickAttrs(`c:${def.id}`, taken)} ${taken ? 'disabled' : ''} ${isCurrent ? 'aria-current="true"' : ''}>
            ${tick(`c:${def.id}`, taken)}${thumb}<span class="bb-text"><b>${name}</b><small>${escapeHtml(meta)}</small></span>${tail(taken, isCurrent)}
          </button>
          ${infoButton(def.id, 'ex-info')}
          ${free ? `
            <button type="button" class="ex-mini" data-ex-action="rename" data-id="${id}" aria-label="Renombrar ${name}">Renombrar</button>
            <button type="button" class="ex-mini" data-ex-action="hide" data-id="${id}" aria-label="Ocultar ${name}">Ocultar</button>` : ''}
        </li>`;
    };

    const bankOption = (exercise: BankExercise, note?: string): string => {
      const name = escapeHtml(exercise.name);
      const { isCurrent, taken } = state(links.get(exercise.id)?.id);
      const meta = [note, exercise.equipment === 'Otro' ? '' : exercise.equipment, mainMuscle(exercise)].filter(Boolean).join(' · ');
      return `
        <li class="ex-result">
          <button type="button" class="ex-option bb-pick" data-bank-choose="${escapeHtml(exercise.id)}" data-name="${name}" ${pickAttrs(`b:${exercise.id}`, taken)} ${taken ? 'disabled' : ''} ${isCurrent ? 'aria-current="true"' : ''}>
            ${tick(`b:${exercise.id}`, taken)}<span class="bb-thumb" data-bb-thumb="${escapeHtml(exercise.id)}" style="${groupStyle(exercise.group)}"></span><span class="bb-text"><b>${name}</b><small>${escapeHtml(meta)}</small></span>${tail(taken, isCurrent)}
          </button>
          ${infoButton('', 'ex-info', exercise.id)}
        </li>`;
    };

    // One list of bank exercises and custom ones, filtered by the chosen chip and the typed name.
    type Row = { name: string; html: () => string };
    const bankRows = (list: BankExercise[]): Row[] => list.map((e) => ({ name: e.name, html: () => bankOption(e) }));
    const customRows = (): Row[] => customs().map((def) => ({ name: def.name, html: () => option(def) }));
    const all: Row[] = !bank ? customRows()
      : group === CUSTOM ? customRows()
      : group ? bankRows(bankInGroup(bank, group))
      : [...bankRows(bank.list), ...customRows()];
    // With a name typed: exact match first, then names starting with it, then the rest.
    const rank = (name: string): number => {
      const n = normalizeName(name);
      return n === key ? 0 : n.startsWith(key) ? 1 : 2;
    };
    const matches = all.filter((row) => normalizeName(row.name).includes(key))
      .sort((a, b) => (key ? rank(a.name) - rank(b.name) : 0) || a.name.localeCompare(b.name, 'es'));
    // Nothing contains the typed text: the closest bank exercise goes first, so a near-duplicate is not created.
    const closest = key && bank && group !== CUSTOM && !matches.some((row) => rank(row.name) === 0) ? closestBank(query, bank) : undefined;
    const suggestion = closest && (!group || closest.group === group) && !matches.some((row) => row.name === closest.name)
      ? bankOption(closest, 'Parecido') : '';
    // Everything, nothing typed: one section per muscle group, then the person's own exercises.
    const sections = (): string => {
      const section = (title: string, list: Row[]): string =>
        list.length ? `<li class="bb-section" style="${groupStyle(title)}"><h3>${escapeHtml(title)}</h3><span>${list.length}</span></li>${list.map((row) => row.html()).join('')}` : '';
      return BANK_GROUPS.map((g) => section(g, bankRows(bankInGroup(bank!, g)))).join('') + section(CUSTOM, customRows());
    };
    const rows = !key && !group && bank ? sections() : suggestion + matches.map((row) => row.html()).join('');

    // «Crear» only for a name that is neither in the bank nor in the catalog (hidden entries come back).
    const exists = Object.values(data.exercises).some((e) => normalizeName(e.name) === key) || !!bank?.byName.has(key);
    const create = key && !exists ? `
      <li class="ex-result">
        <button type="button" class="ex-option ex-create" data-ex-create>${icon('plus')}<span>Crear "${escapeHtml(query.trim())}"</span></button>
      </li>` : '';
    const empty = create || rows ? '' : `<li class="ex-none">${
      group === CUSTOM && !key ? 'Aún no has creado ninguno: escribe un nombre arriba para crearlo.'
      : group ? `Ningún ejercicio de ${escapeHtml(group)} con ese nombre.` : 'No hay ejercicios con ese nombre.'}</li>`;
    // «Crear» goes last: with a partial name, an existing match is the likelier pick (and Enter takes the first).
    return rows + create + empty;
  }

  function groupsHtml(): string {
    if (!bank) return '';
    const total = (value: string | undefined): number => value === CUSTOM ? customs().length
      : value ? bank!.list.filter((e) => e.group === value).length : bank!.list.length + customs().length;
    const chip = (value: string | undefined, label: string): string =>
      `<button type="button" class="ex-group bb-chip" data-group="${escapeHtml(value ?? '')}" aria-pressed="${group === value}" style="${groupStyle(value)}">${escapeHtml(label)}<small>${total(value)}</small></button>`;
    return `
      <div class="ex-groups bb-chips" role="group" aria-label="Grupo muscular">
        ${chip(undefined, 'Todos')}${BANK_GROUPS.map((g) => chip(g, g)).join('')}${chip(CUSTOM, CUSTOM)}
      </div>`;
  }

  function pickerHtml(): string {
    const adding = exerciseId === undefined;
    return `
      ${head(adding ? 'Añadir ejercicios' : 'Cambiar ejercicio', !adding, adding ? 'Cancelar' : 'Listo')}
      <div class="ex-top bb-top">
        <div class="ex-search">
          ${icon('search')}
          <input type="search" data-ex-search value="${escapeHtml(query)}" placeholder="Buscar o crear" autocomplete="off"
                 autocapitalize="sentences" enterkeyhint="go" maxlength="60" aria-label="Buscar ejercicio" aria-controls="ex-results" />
        </div>
        ${groupsHtml()}
      </div>
      <ul class="ex-results" id="ex-results" aria-label="${escapeHtml(resultsLabel())}">${resultsHtml()}</ul>
      ${adding ? `
        <div class="ex-add-bar" ${selected.length ? '' : 'hidden'}>
          <button type="button" class="btn-finish ex-add-go" data-ex-action="add-selected">${addLabel()}</button>
        </div>` : ''}`;
  }

  // Sheet of a bank exercise. From the picker it can add (or swap in) the exercise; from the fields it only informs.
  function infoHtml(bankId: string, back: 'fields' | 'picker'): string {
    const exercise = bank?.byId.get(bankId);
    if (!exercise) return head('Ejercicio', true);
    const linked = catalogLinks().get(bankId)?.id;
    const isCurrent = linked !== undefined && linked === exerciseId;
    const taken = !isCurrent && linked !== undefined && (day()?.exercises ?? []).some((e) => e.exerciseId === linked);
    const key = `b:${bankId}`;
    const action = back !== 'picker' || isCurrent ? '' : taken
      ? '<p class="ex-hint bank-taken">Ya está en este día</p>'
      : exerciseId === undefined
        ? `<button type="button" class="btn-finish ex-confirm" data-ex-action="info-toggle" data-key="${escapeHtml(key)}">${selected.includes(key) ? 'Quitar de la selección' : 'Añadir a la selección'}</button>`
      : `<button type="button" class="btn-finish ex-confirm" data-bank-choose="${escapeHtml(bankId)}">${exerciseId === undefined ? 'Añadir a este día' : 'Cambiar por este ejercicio'}</button>`;
    return head(escapeHtml(exercise.name), true) + bankInfoBody(exercise, action);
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
    body.innerHTML = view.kind === 'picker' ? pickerHtml() : view.kind === 'rename' ? renameHtml(view.id)
      : view.kind === 'info' ? infoHtml(view.bankId, view.back) : fieldsHtml(ex!);
    body.classList.toggle('is-picker', view.kind === 'picker');
    body.classList.toggle('is-info', view.kind === 'info');
    watchPickerThumbs();
    if (direction) {
      const x = direction === 'forward' ? 40 : -40;
      animate(body, [{ opacity: 0, transform: `translateX(${x}px)` }, { opacity: 1, transform: 'none' }], { duration: 380, easing: EASE_IOS });
    }
  }

  function focusView(): void {
    // The picker search is not focused, so the keyboard only opens when the person taps it.
    const target = view.kind === 'rename' ? '[data-ex-rename]' : view.kind === 'fields' ? '.ex-pick' : '.ex-back';
    const element = body.querySelector<HTMLElement>(target) ?? body.closest<HTMLElement>('.sheet-panel');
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
    const options = [...body.querySelectorAll<HTMLButtonElement>('.ex-option')];
    const exact = options.find((o) => o.dataset.name !== undefined && normalizeName(o.dataset.name) === key);
    // The exact name already in this day: Enter does nothing rather than pick some other exercise.
    if (exact?.disabled) return;
    (exact ?? body.querySelector<HTMLElement>('[data-ex-create]') ?? options.find((o) => !o.disabled))?.click();
  }

  function refreshResults(): void {
    const list = body.querySelector('.ex-results');
    if (list) list.innerHTML = resultsHtml();
    watchPickerThumbs();
  }

  // Muscle maps of the rows on screen, drawn as they scroll in (the bank has hundreds).
  let thumbs: IntersectionObserver | undefined;
  function watchPickerThumbs(): void {
    thumbs?.disconnect();
    thumbs = view.kind === 'picker' ? watchThumbs(body, body.closest<HTMLElement>('.sheet-panel'), bank) : undefined;
  }

  // ---- Actions ----

  // `confirmed`: the person already agreed to lose today's sets for the exercise being replaced.
  function choose(chosen: string, confirmed = false): void {
    if (!day()) return;
    try {
      if (exerciseId === undefined) {
        addExercise(data, routineId, dayId, { exerciseId: chosen, ...NEW_EXERCISE });
      } else if (chosen !== exerciseId) {
        const at = target();
        if (at === undefined) return;
        // The draft keeps rows only for the day's exercises: replacing drops what was logged today for this one.
        if (!confirmed && hasDraftProgress(data, routineId, dayId, exerciseId)) {
          const from = exerciseId;
          void askConfirm({ title: '¿Cambiar de ejercicio?', detail: 'Tienes series apuntadas hoy en este ejercicio; se perderán.', action: 'Cambiar' })
            .then((ok) => { if (ok && body.isConnected && exerciseId === from) choose(chosen, true); });
          return;
        }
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

  // Ticks or unticks a row while adding; every copy of it (a «Parecido» suggestion too) follows.
  function toggle(key: string): void {
    const at = selected.indexOf(key);
    if (at >= 0) selected.splice(at, 1); else selected.push(key);
    const on = at < 0;
    body.querySelectorAll<HTMLElement>(`[data-pick="${CSS.escape(key)}"]`).forEach((option) => {
      option.setAttribute('aria-pressed', String(on));
      const mark = option.querySelector('.ex-tick');
      if (mark) mark.innerHTML = on ? icon('check') : '';
    });
    updateBar();
  }

  function updateBar(): void {
    const bar = body.querySelector<HTMLElement>('.ex-add-bar');
    if (!bar) return;
    bar.hidden = !selected.length;
    bar.querySelector('button')!.textContent = addLabel();
  }

  // Catalog entry for a ticked row; a bank exercise gets one (linked to it) only now, when it is added.
  function resolve(key: string): string | undefined {
    const id = key.slice(2);
    if (key.startsWith('c:')) {
      const def = data.exercises[id];
      if (def) delete def.hidden;
      return def?.id;
    }
    const exercise = bank?.byId.get(id);
    if (!exercise) return undefined;
    const existing = catalogLinks().get(id);
    if (existing) delete existing.hidden;
    return (existing ?? createExerciseDef(data, exercise.name, id)).id;
  }

  // Adds every ticked exercise in the order picked. One goes on to its fields, as before; several close the sheet.
  function addSelected(): void {
    const d = day();
    if (!d || !selected.length) return;
    const added: string[] = [];
    for (const key of selected) {
      const id = resolve(key);
      if (!id || d.exercises.some((e) => e.exerciseId === id)) continue;
      addExercise(data, routineId, dayId, { exerciseId: id, ...NEW_EXERCISE });
      added.push(id);
    }
    selected.length = 0;
    if (!added.length) { refreshResults(); updateBar(); return; }
    exerciseId = added[added.length - 1];
    restOptions = [];
    query = '';
    saveEdit(ctx);
    if (added.length === 1) { go({ kind: 'fields' }, 'back'); return; }
    closeSheet();
    showToast(`${added.length} ejercicios añadidos`, d.name, { color: d.color });
  }

  // Picks a bank exercise: the catalog entry already standing for it, or a new one linked to it.
  function chooseBank(bankId: string): void {
    const exercise = bank?.byId.get(bankId);
    if (!exercise) return;
    const existing = catalogLinks().get(bankId);
    if (existing) delete existing.hidden;
    choose((existing ?? createExerciseDef(data, exercise.name, bankId)).id);
  }

  function create(): void {
    const name = query.trim();
    if (!name) return;
    if (!adding()) {
      // Reuses an entry with the same name (also a hidden one, which comes back).
      choose(createExerciseDef(data, name).id);
      return;
    }
    // While adding, the new entry joins the list ticked; it is dropped again if the sheet closes without adding it.
    const before = new Set(Object.keys(data.exercises));
    const def = createExerciseDef(data, name);
    if (!before.has(def.id)) createdHere.add(def.id);
    query = '';
    const search = body.querySelector<HTMLInputElement>('[data-ex-search]');
    if (search) search.value = '';
    if (!selected.includes(`c:${def.id}`)) selected.push(`c:${def.id}`);
    refreshResults();
    updateBar();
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
    // A custom exercise never takes a bank name: that one is picked from the bank instead.
    const inBank = bank?.byName.get(key);
    if (inBank) {
      report(`«${inBank.name}» ya está en el banco de ejercicios: elígelo desde el buscador.`);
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

  async function hide(id: string): Promise<void> {
    const def = data.exercises[id];
    if (!def || isExerciseInUse(data, id)) return;
    if (!await askConfirm({ title: `¿Ocultar «${def.name}»?`, detail: 'Deja de salir en el catálogo. Puedes deshacerlo justo después.', action: 'Ocultar' })) return;
    if (!body.isConnected || isExerciseInUse(data, id)) return;
    setExerciseHidden(data, id, true);
    saveEdit(ctx, false);
    refreshResults();
    focusView();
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

  function setGroup(chip: HTMLElement): void {
    group = chip.dataset.group || undefined;
    body.querySelectorAll<HTMLElement>('.ex-group').forEach((item) => item.setAttribute('aria-pressed', String(item === chip)));
    chip.scrollIntoView({ block: 'nearest', inline: 'nearest' });
    body.querySelector('.ex-results')?.setAttribute('aria-label', resultsLabel());
    refreshResults();
    body.scrollTo({ top: 0 });
  }

  // The bank arrives after the first render: adds the group filter and the info buttons in place.
  function bankLoaded(index: BankIndex): void {
    bank = index;
    if (!body.isConnected) return;
    if (view.kind === 'picker') {
      body.querySelector('.ex-search')?.insertAdjacentHTML('afterend', groupsHtml());
      refreshResults();
    } else if (view.kind === 'fields') {
      // Redrawn so the name row gets its info button and loses the pencil on a bank exercise.
      const focused = body.contains(document.activeElement);
      show();
      if (focused) focusView();
    }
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

  // ---- Sheet ----

  openSheet('', {
    returnFocus: () => {
      const at = position();
      return (at === undefined ? null : rowButton(at)) ?? addButton();
    },
    // No text field takes focus on open, so the keyboard stays down until the person taps one.
    initialFocus: () => (view.kind === 'fields' ? body.querySelector<HTMLElement>('.ex-pick') : null),
    // Closing from the rename view (Listo, backdrop, Escape) saves the typed name, like every other field.
    onClose() {
      thumbs?.disconnect();
      // Entries made with «Crear» that never reached a routine do not stay in the catalog.
      const unused = [...createdHere].filter((id) => data.exercises[id] && !isExerciseInUse(data, id));
      unused.forEach((id) => delete data.exercises[id]);
      if (unused.length) ctx.persist();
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
      if (!bank) void loadBank().then(bankLoaded, () => { /* Offline before the chunk was cached: own catalog only. */ });

      watchBankPhotos(body);

      body.addEventListener('click', (event) => {
        const target = event.target as HTMLElement;
        const chip = target.closest<HTMLElement>('.ex-chip');
        if (chip) { setRest(chip); return; }
        const step = target.closest<HTMLElement>('.ex-step');
        if (step) { stepSets(step); return; }
        const pick = target.closest<HTMLElement>('[data-pick]');
        if (pick && adding()) { toggle(pick.dataset.pick!); return; }
        const choice = target.closest<HTMLElement>('[data-ex-choose]');
        if (choice) { choose(choice.dataset.exChoose!); return; }
        const bankChoice = target.closest<HTMLElement>('[data-bank-choose]');
        if (bankChoice) { chooseBank(bankChoice.dataset.bankChoose!); return; }
        const groupChip = target.closest<HTMLElement>('.ex-group');
        if (groupChip) { setGroup(groupChip); return; }
        if (target.closest('[data-ex-create]')) { create(); return; }

        const button = target.closest<HTMLElement>('[data-ex-action]');
        const action = button?.dataset.exAction;
        if (action === 'pick') {
          query = '';
          go({ kind: 'picker' }, 'forward');
        } else if (action === 'back') {
          go({ kind: view.kind === 'rename' || view.kind === 'info' ? view.back : 'fields' }, 'back');
        } else if (action === 'info') {
          go({ kind: 'info', bankId: button!.dataset.bank!, back: view.kind === 'picker' ? 'picker' : 'fields' }, 'forward');
        } else if (action === 'rename') {
          go({ kind: 'rename', id: button!.dataset.id!, back: view.kind === 'picker' ? 'picker' : 'fields' }, 'forward');
        } else if (action === 'rename-save' && view.kind === 'rename') {
          rename(view.id, view.back);
        } else if (action === 'hide') {
          void hide(button!.dataset.id!);
        } else if (action === 'add-selected') {
          addSelected();
        } else if (action === 'info-toggle' && view.kind === 'info') {
          toggle(button!.dataset.key!);
          go({ kind: 'picker' }, 'back');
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
