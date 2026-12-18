import '@fontsource-variable/archivo/wdth.css';
import '@fontsource-variable/montserrat';
import '../shared/base.css';
import './gym.css';
import { animate, navigate, pop, prefersReducedMotion, type NavKind } from '../shared/motion';
import { enableSwipeRows } from './swipe';
import { askChoice, askConfirm } from '../shared/confirm';
import { celebrate, type CelebrationStyle } from './celebrate';
import { nextPending, openExercise } from './focus';
import { formatSets, isSided, nextRow, nextWeight, previousSet, restsAfter, rowOrder, shouldRaiseWeight, type SideOrder } from './sides';
import { openSessionEditor, type SessionEditorContext } from './session-editor';
import { closeGames, isGamesOpen, openGames, refreshGamesHeader, type RestClock } from './games/screen';
import { syncBlock } from './blocks';
import type { GameId } from './games/state';
import { createRng, randomSeed } from './games/random';
import { blockPassed, coinsFor, recordGame, shopItem } from './shop';
import { medalSheet, navAvatar, renderProfile } from './profile';
import { medalsFor } from './achievements';
import { medalSvg } from './medal-art';
import { navFor, navHtml, watchKeyboard } from './nav';
import { levelFor } from './level';
import { closeCharacterEditor, isCharacterEditorOpen, openCharacterEditor } from './character-editor';
import { syncSplash } from './character-splash';
import { enableBuddies, perchHtml, restBuddyHtml } from './buddy';
import { DEFAULT_CHARACTER } from './character';
import { openEarnSheet, openItemSheet, renderShop } from './shop-view';
import { paintFor, paintStyle } from '../shared/color';
import { icon } from '../shared/icons';
import { escapeHtml } from '../shared/html';
import {
  findRecords, formatRestLabel, isAssisted, thisWeek, weeklyGoal, formatSet as formatRecord, historyItems, dayTimeLabel, historyWeeks, lastTrainedLabel, renderByDay, renderConsistency, renderGeneral, sessionDay, showChartTip, type WeekMetric,
} from './progress';
import { showToast } from '../shared/toast';
import { pickCheer, showCheer } from './cheers';
import { createStore, createSyncedStore, keepStorage } from '../shared/storage';
import { shouldNudge } from './backup';
import { registerServiceWorker } from '../shared/pwa';
import { accountInfo, loadAccount, openPasswordSheet, signOut } from './account';
import {
  closeRoutinesMenu, editRoutine, handleRoutinesClick, isRoutineChanged, mountRoutines, renderRoutines, resetRoutines, setArchivedOpen,
  type RoutinesContext, type RoutinesState,
} from './routines';
import { commitFocusedField, dismissSheet, isSheetOpen, openSheet } from './sheet';
import { editorExit } from './editor-exit';
import { saveRoutine } from './working-copy';
import { adoptBankNames, bankForDef, bankIfLoaded, bankSheetFor, loadBank, type BankExercise } from './bank';
import { openBankSheet } from './bank-sheet';
import { openBankBrowser } from './bank-browser';
import { openExerciseSheet } from './exercise-sheet';
import {
  activeRoutine, draftKey, exerciseName, lastSetsOf, FALLBACK_COLOR, findDay, formatDuration, hasProgress, keepCharacter, markSetDone, markSetUndone, migrate, nextDayId,
  MAX_NOTE_LENGTH, MAX_SETS_PER_EXERCISE, sessionDuration, setsToday, syncDraft,
  type GymData, type RoutineDay, type RoutineExercise, type Session, type SetLog,
} from './data';
import { applyTheme, keepScreenOn, looks, renderSettings, restFinished, saveSettings, settings, type GymSettings, type ToggleKey } from './settings';

const store = createSyncedStore<GymData>('gym', migrate({}));
let data: GymData = migrate(store.load());
type View = 'workout' | 'history' | 'stats' | 'days' | 'routines' | 'shop' | 'profile' | 'settings';
let view: View = 'workout';
const routinesState = { screen: 'list' } as RoutinesState;
// The day picked in «¿Qué toca?», kept on this phone until midnight so reopening the app goes straight to it.
// The medals already looked at in «Perfil»: the others wear a red dot. Only on this phone.
const medalsSeen = createSyncedStore<string[]>('gym-medals-seen', []);
const todayStore = createStore<{ routineId?: string; dayId?: string; date?: string }>('gym-today', {});
let selectedDayId: string | undefined;
// Entreno shows «¿Qué toca?» instead of a workout: nothing in progress and nothing picked today.
let picking = true;
resetDay();
// The exercise open in Entreno when it is not simply the first incomplete one: tapped by the user, or the next
// pending after finishing one. Tied to its day, so changing day by any path drops it.
let chosen: { dayId: string; exerciseId: string } | undefined;
// A pending fold-and-advance after the open exercise is completed; cancelled when the day or view changes.
let refocusTimer = 0;
let restEndsAt = 0;
let restTotal = 0;
let restTimer = 0;

const app = document.getElementById('app')!;
const themeMeta = document.querySelector<HTMLMetaElement>('meta[name="theme-color"]');

// The title of each section in the top bar; the sections themselves are the tabs of the bottom bar (nav.ts).
// «Progreso» holds three tabs, the summary (`stats`), each workout day (`days`) and the list of workouts (`history`).
const TITLES = { workout: 'Entreno', routines: 'Rutinas', stats: 'Progreso', shop: 'Tienda', profile: 'Perfil' } as const;

applyTheme(data);

const PROGRESS_TABS = { stats: 'General', days: 'Por entreno', history: 'Historial' } as const;
type ProgressTab = keyof typeof PROGRESS_TABS;
const isProgress = (id: string): id is ProgressTab => id in PROGRESS_TABS;
const viewTitle = (): string => (view === 'settings' ? 'Ajustes' : TITLES[navFor(view)]);

// Bottom tab bar. It lives outside #app so re-renders never cut its transitions; render() only marks the current tab.
const tabbar = document.createElement('nav');
tabbar.className = 'tabbar';
tabbar.setAttribute('aria-label', 'Secciones');
document.body.appendChild(tabbar);
const syncKeyboard = watchKeyboard(document.documentElement);
// Sheets, the character editor and the rest games switch #app off while they are open: the bar, outside it, follows.
new MutationObserver(() => { tabbar.inert = app.inert; }).observe(app, { attributes: true, attributeFilter: ['inert'] });
let tabbarAvatar = '';

// Marks the current tab and swaps the face when the Minimi changes; the buttons stay, so focus is never lost.
function updateTabbar(): void {
  const avatar = navAvatar(data);
  if (!tabbarAvatar) tabbar.innerHTML = navHtml(navFor(view), avatar);
  else if (avatar !== tabbarAvatar) tabbar.querySelector('.nav-face')!.outerHTML = avatar;
  tabbarAvatar = avatar;
  tabbar.querySelectorAll<HTMLElement>('[data-view]').forEach((tab) => {
    if (tab.dataset.view === navFor(view)) tab.setAttribute('aria-current', 'page');
    else tab.removeAttribute('aria-current');
  });
  syncKeyboard();
}

tabbar.addEventListener('click', (event) => {
  const item = (event.target as HTMLElement).closest<HTMLElement>('[data-view]');
  if (!item) return;
  const next = item.dataset.view as View;
  // Tapping «Rutinas» again from the editor goes back to the list; «Perfil» again from «Ajustes», back to the profile.
  const changed = next !== navFor(view) || (view === 'routines' && routinesState.screen !== 'list') || view === 'settings';
  if (!changed) return;
  leaveRoutine(() => {
    view = next;
    // Back in Entreno: the workout in progress or picked today, else the question again («Por entreno» may have moved the day).
    if (view === 'workout') resetDay();
    resetRoutines(routinesState);
    render(true);
    window.scrollTo(0, 0);
  });
});

// Kept with «Listo», also for the opening screen of the next visit.
function editCharacter(naming = false): void {
  openCharacterEditor({
    character: data.character,
    name: data.characterName,
    naming,
    onSave(character, name) {
      if (character) data.character = character;
      else delete data.character;
      if (name) data.characterName = name;
      else delete data.characterName;
      persist();
      syncSplash(data.character);
    },
    onClose() {
      if (view === 'settings' || view === 'profile') render();
      if (view === 'settings') app.querySelector<HTMLElement>('[data-action="character"]')?.focus({ preventScroll: true });
      else if (view === 'profile') app.querySelector<HTMLElement>('[data-character]')?.focus({ preventScroll: true });
    },
  });
}

document.addEventListener('keydown', (event) => {
  if (event.key !== 'Escape') return;
  // A question on top closes by itself, and only it.
  if (document.querySelector('dialog[open]')) return;
  // One layer per press, topmost first: rest games, character editor, then bottom sheet, then the ⋯ menu of a routine.
  if (isGamesOpen()) {
    closeGames();
  } else if (isCharacterEditorOpen()) {
    closeCharacterEditor();
  } else if (dismissSheet()) {
    // Closed.
  } else if (view === 'routines') {
    const menuRoutineId = closeRoutinesMenu();
    if (!menuRoutineId) return;
    render();
    app.querySelector<HTMLElement>(`[data-action="rt-menu"][data-id="${CSS.escape(menuRoutineId)}"]`)?.focus();
  }
});

// The workout to show without asking: the day picked today on this phone, else one left in progress.
function pickedToday(): string | undefined {
  const routine = activeRoutine(data);
  const saved = todayStore.load();
  const today = saved.date === new Date().toDateString() && saved.routineId === routine.id;
  if (today && findDay(data, routine.id, saved.dayId ?? '')) return saved.dayId;
  // «Cambiar entreno» today: the question stays until a day is picked, even with a workout left in progress.
  if (today && saved.dayId === undefined) return undefined;
  const draft = Object.values(data.drafts).find((item) => item.routineId === routine.id && hasProgress(item) && findDay(data, routine.id, item.dayId));
  return draft?.dayId;
}

// Entreno goes to that workout, or asks which one; the selection (also used by «Por entreno») falls back to the next day.
function resetDay(): void {
  const picked = pickedToday();
  picking = picked === undefined;
  selectedDayId = picked ?? nextDayId(data);
}

// The tapped tile grows into the workout's header (a shared-element view transition named only while zooming).
function pickDay(tile: HTMLElement): void {
  const dayId = tile.dataset.pickDay!;
  todayStore.save({ routineId: activeRoutine(data).id, dayId, date: new Date().toDateString() });
  chosen = undefined;
  window.clearTimeout(refocusTimer);
  app.querySelectorAll('.pick-day.is-zooming').forEach((other) => other.classList.remove('is-zooming'));
  tile.classList.add('is-zooming');
  go('zoom', () => { selectedDayId = dayId; picking = false; });
}

// And the header shrinks back into its tile.
function changeDay(): void {
  todayStore.save({ routineId: activeRoutine(data).id, date: new Date().toDateString() });
  window.clearTimeout(refocusTimer);
  go('zoom', () => { picking = true; });
}

// «¿Qué toca?»: one button per day of the routine, with what helps choose when the order varies.
function renderChooser(): string {
  const routine = activeRoutine(data);
  const suggested = settings.markToday ? nextDayId(data) : undefined;
  const now = Date.now();
  const buttons = routine.days.map((day, i) => {
    const last = data.sessions.filter((s) => s.routineId === routine.id && s.dayId === day.id)
      .reduce<string | undefined>((latest, s) => (!latest || s.date > latest ? s.date : latest), undefined);
    const draft = data.drafts[draftKey(routine.id, day.id)];
    const sets = day.exercises.flatMap((exercise) => draft?.entries[exercise.exerciseId] ?? []);
    const done = sets.filter((set) => set.done).length;
    const count = day.exercises.length;
    const time = dayTimeLabel(data, routine.id, day);
    const detail = count ? `${count} ${count === 1 ? 'ejercicio' : 'ejercicios'}${time ? ` · ${time}` : ''}` : 'Sin ejercicios todavía';
    // «A medias» only with a ticked set: typed-in values alone are not a workout under way.
    const when = done > 0 ? `A medias · ${done} de ${sets.length} series` : lastTrainedLabel(last, now);
    const paint = paintFor(day.color);
    // The tile of the day on screen is the one the header shrinks back into.
    return `
      <button class="pick-day ${day.id === selectedDayId ? 'is-zooming' : ''}" data-pick-day="${escapeHtml(day.id)}"
              style="--c:${escapeHtml(day.color)}; --from:${paint.from}; --on:${paint.on}; --i:${i + 1}">
        ${day.id === suggested ? '<span class="pick-day-tag">Toca hoy</span>' : ''}
        <span class="pick-day-text">
          <b>${escapeHtml(day.name)}</b>
          <span>${detail}</span>
          <span class="pick-day-when">${escapeHtml(when)}</span>
        </span>
      </button>`;
  }).join('');
  return `
    <section class="chooser">
      <h2 class="chooser-title" style="--i:0">¿Qué toca?</h2>
      <div class="chooser-list">${buttons}${perchHtml(data, now)}</div>
    </section>`;
}

function currentDay(): RoutineDay | undefined {
  const routine = activeRoutine(data);
  const day = findDay(data, routine.id, selectedDayId ?? '') ?? routine.days[0];
  // A stale selection (day removed, routine switched) is replaced so a tab shows as active.
  if (day && day.id !== selectedDayId) selectedDayId = day.id;
  return day;
}

// Last time's sets of an exercise, or, before its first workout, those of the similar one it replaced (data.ts).
const lastSetsFor = (exerciseId: string): SetLog[] | undefined => lastSetsOf(data, exerciseId)?.sets;
// The exercise whose weights are shown as a guide, when they are not this one's own.
function borrowedFrom(exerciseId: string): string | undefined {
  const from = lastSetsOf(data, exerciseId)?.from;
  return from && from !== exerciseId ? from : undefined;
}

function ensureDraft(day: RoutineDay): Session {
  const routineId = activeRoutine(data).id;
  const draft = data.drafts[draftKey(routineId, day.id)] ??= {
    id: crypto.randomUUID(),
    date: new Date().toISOString(),
    routineId,
    dayId: day.id,
    entries: {},
  };
  // Make sure every exercise of the day has its rows, also for drafts saved before a routine change.
  syncDraft(draft, day, data.exercises);
  // This workout's 6 rest games, different from one day to the next. Saved at once, so a reload keeps them.
  if (syncBlock(data, draft, createRng(randomSeed()), new Date())) persist();
  return draft;
}

// Fresh or restored data: its bank exercises take the bank names right away (else once the bank loads).
function withBankNames(fresh: GymData): GymData {
  const bank = bankIfLoaded();
  if (bank) adoptBankNames(fresh, bank);
  return fresh;
}

function persist(): void {
  store.save(data);
}

function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString('es-ES', { weekday: 'short', day: 'numeric', month: 'short' });
}

function dayProgress(): { done: number; total: number } {
  const day = currentDay();
  if (!day) return { done: 0, total: 0 };
  const draft = ensureDraft(day);
  const sets = day.exercises.flatMap((exercise) => draft.entries[exercise.exerciseId]);
  return { done: sets.filter((set) => set.done).length, total: sets.length };
}

function applyDayColor(): void {
  // The history view invites to the next workout, so it takes that day's colour.
  const routine = activeRoutine(data);
  const color = (view === 'routines' ? routine.days[0] : view === 'history' ? findDay(data, routine.id, nextDayId(data) ?? '') : currentDay())?.color ?? FALLBACK_COLOR;
  const paint = paintFor(color);
  const root = document.documentElement.style;
  root.setProperty('--day', color);
  root.setProperty('--day-on', paint.on);
  root.setProperty('--day-from', paint.from);
  root.setProperty('--day-to', paint.to);
  themeMeta?.setAttribute('content', getComputedStyle(document.documentElement).getPropertyValue('--bg').trim() || color);
}

// Where you are in the day: which exercise is open, as «Ejercicio 3 de 5».
function heroStep(day: RoutineDay): string {
  const open = openId(day);
  if (!open) return 'Todo hecho';
  return `Ejercicio ${day.exercises.findIndex((exercise) => exercise.exerciseId === open) + 1} de ${day.exercises.length}`;
}

function openId(day: RoutineDay): string | undefined {
  return openExercise(day.exercises.map((exercise) => exercise.exerciseId), ensureDraft(day).entries,
    chosen?.dayId === day.id ? chosen.exerciseId : undefined);
}

function renderHero(day: RoutineDay): string {
  const { done, total } = dayProgress();
  return `
    <section class="hero" style="--i:0">
      <div class="hero-row">
        <div class="hero-text">
          <h2>${escapeHtml(day.name)}</h2>
          <p class="hero-focus">${escapeHtml(day.focus)}</p>
        </div>
        <span class="hero-count" aria-hidden="true"><b>${done}</b>/${total}</span>
      </div>
      <div class="hero-meta">
        <span class="hero-step" aria-live="polite">${heroStep(day)}</span>
        <span class="hero-sets">${done} de ${total} series</span>
      </div>
      <div class="hero-bar" role="progressbar" aria-label="Series hechas" aria-valuemin="0" aria-valuemax="${total}" aria-valuenow="${done}"
           style="--pct:${total ? (done / total) * 100 : 0}%"><i></i></div>
    </section>`;
}

// The name of the open exercise. Once the bank has loaded it is a button that opens its «ficha técnica».
function exerciseTitle(exerciseId: string): string {
  const bank = bankIfLoaded();
  const def = data.exercises[exerciseId];
  const name = escapeHtml(exerciseName(data, exerciseId));
  const linked = bank && def ? bankSheetFor(def, bank) : undefined;
  if (!linked) return name;
  return `<button type="button" class="ex-tech" data-action="bank-info" data-bank="${escapeHtml(linked.id)}"
            aria-label="${name}. Ver ficha técnica" aria-haspopup="dialog">${name}</button>`;
}

// The bank's equipment of an exercise, once the bank has loaded.
function equipmentOf(exerciseId: string): string | undefined {
  const bank = bankIfLoaded();
  const def = data.exercises[exerciseId];
  return bank && def ? bankForDef(def, bank)?.equipment : undefined;
}

// The smallest jump that gym kit usually allows: dumbbells go in 2 kg, stacks in 5 kg, discs in 2,5 kg.
function weightStep(exerciseId: string): number {
  const equipment = equipmentOf(exerciseId);
  if (equipment === 'Mancuernas' || equipment === 'Kettlebell') return 2;
  if (equipment === 'Máquina' || equipment === 'Polea') return 5;
  return 2.5;
}

// Double progression: every set of last time at the top of the range. With weights, the weight to try now
// (less help in assisted ones); with the body's own weight, `weight` is undefined and it is time to add some.
function progression(exercise: RoutineExercise, previous: readonly SetLog[] | undefined): { weight?: string } | undefined {
  // Another exercise's sets are a guide, not a reason to go up.
  if (!previous || borrowedFrom(exercise.exerciseId) || !shouldRaiseWeight(exercise, previous)) return undefined;
  return { weight: nextWeight(previous, weightStep(exercise.exerciseId), isAssisted(data.exercises[exercise.exerciseId])) };
}

function progressionLabel(exerciseId: string, next: { weight?: string }): string {
  if (next.weight === undefined) return 'Añade lastre';
  return isAssisted(data.exercises[exerciseId]) ? `Prueba con ${next.weight} kg de ayuda` : `Prueba con ${next.weight} kg`;
}

// What ticking an empty row fills in: last time's set as it was. Going up is only suggested by the tag above the
// rows; the person types the new weight when they take it.
function copySource(exercise: RoutineExercise, sets: SetLog[], index: number): SetLog | undefined {
  return previousSet(lastSetsFor(exercise.exerciseId), sets, index);
}

// The note left on this exercise in the latest workout that has one.
function lastNoteFor(exerciseId: string): { text: string; date: string } | undefined {
  for (let i = data.sessions.length - 1; i >= 0; i--) {
    const text = data.sessions[i].notes?.[exerciseId];
    if (text) return { text, date: data.sessions[i].date };
  }
  return undefined;
}

// A row (or a pair, one-sided) can go only while the last one is empty, and one set always stays.
function canRemoveSet(sets: SetLog[], perSet: number): boolean {
  return sets.length > perSet && sets.slice(-perSet).every((set) => !set.done && !set.weight && !set.reps);
}

// A note, shown as its text once written. Tapping it (or the button, while there is none) opens the field,
// which folds back into the text when it loses focus.
function noteHtml(text: string | undefined, field: string, label: string, placeholder: string): string {
  return `
      <button type="button" class="note-view" data-action="note-open" aria-label="${label}: ${escapeHtml(text ?? '')}. Editar"${text === undefined ? ' hidden' : ''}>
        ${icon('note')}<span>${escapeHtml(text ?? '')}</span></button>
      <textarea class="ex-note" ${field} rows="2" maxlength="${MAX_NOTE_LENGTH}" placeholder="${placeholder}" aria-label="${label}" hidden>${escapeHtml(text ?? '')}</textarea>`;
}

// Under the sets: the note on the left; on the right, today's sets with − and + (this workout only).
function exerciseToolsHtml(exercise: RoutineExercise, sets: SetLog[], draft: Session): string {
  const id = exercise.exerciseId;
  const exId = escapeHtml(id);
  const name = escapeHtml(exerciseName(data, id));
  const perSet = isSided(sets) ? 2 : 1;
  const count = sets.length / perSet;
  const note = draft.notes?.[id];
  const last = lastNoteFor(id);
  const extra = draft.extraSets?.[id] ?? 0;
  return `
      <div class="ex-tools">
        <button type="button" class="ex-tool" data-action="note-open"${note === undefined ? '' : ' hidden'}>${icon('note')}Nota</button>
        <div class="ex-sets-today" role="group" aria-label="Series de hoy">
          <span class="ex-sets-count${extra ? ' is-changed' : ''}">${count} ${count === 1 ? 'serie' : 'series'}${extra ? ` <small>hoy</small>` : ''}</span>
          <button type="button" class="set-step" data-action="set-remove" data-ex-id="${exId}" ${canRemoveSet(sets, perSet) ? '' : 'disabled'}
                  aria-label="Quitar la última serie de ${name}, solo hoy">${icon('minus')}</button>
          <button type="button" class="set-step" data-action="set-add" data-ex-id="${exId}" ${count >= MAX_SETS_PER_EXERCISE ? 'disabled' : ''}
                  aria-label="Añadir una serie a ${name}, solo hoy">${icon('plus')}</button>
        </div>
      </div>
      ${noteHtml(note, `data-note="${exId}"`, `Nota de ${name}`, 'Algo para recordar la próxima vez…')}
      ${last ? `<p class="ex-last-note">${icon('note')}<span><b>${formatDate(last.date)}:</b> ${escapeHtml(last.text)}</span></p>` : ''}`;
}

function renderExercise(exercise: RoutineExercise, position: number, sets: SetLog[], previous: SetLog[] | undefined, open: boolean, draft: Session): string {
  const name = exerciseName(data, exercise.exerciseId);
  const exId = escapeHtml(exercise.exerciseId);
  const complete = sets.every((set) => set.done);
  const number = String(position + 1).padStart(2, '0');
  // Folded: one line that opens on tap. Its sets stay in the draft; only the inputs are not drawn.
  if (!open) {
    const done = sets.filter((set) => set.done).length;
    return `
    <button type="button" class="card exercise is-folded ${complete ? 'complete' : ''}" style="--i:${position + 1}"
            data-open="${exId}" aria-label="${escapeHtml(name)}, ${done} de ${sets.length} series. Abrir">
      <span class="ex-num">${complete ? icon('check') : number}</span>
      <span class="ex-fold-name">${escapeHtml(name)}</span>
      <span class="ex-fold-count">${done}/${sets.length}</span>
    </button>`;
  }
  const sided = isSided(sets);
  const next = progression(exercise, previous);
  const guide = previous ? borrowedFrom(exercise.exerciseId) : undefined;

  return `
    <section class="card exercise is-open ${complete ? 'complete' : ''}" style="--i:${position + 1}" aria-current="step">
      <div class="ex-head">
        <span class="ex-num" data-num="${number}">${complete ? icon('check') : number}</span>
        <div class="ex-title">
          <div class="ex-name">
            <h3 tabindex="-1">${exerciseTitle(exercise.exerciseId)}</h3>
            <button type="button" class="ex-edit" data-action="edit-exercise" data-ex-id="${exId}" aria-label="Editar ${escapeHtml(name)} en la rutina">${icon('edit')}</button>
          </div>
          <p>${escapeHtml(exercise.notes ?? '')}</p>
        </div>
        <div class="ex-meta">
          <span class="ex-target">${exercise.sets} × ${escapeHtml(exercise.reps)}</span>
          <span class="ex-rest" aria-label="Descanso ${formatRestLabel(exercise.restSeconds)} min">${icon('timer')} ${formatRestLabel(exercise.restSeconds)} min</span>
        </div>
      </div>
      <div class="ex-tags">${next ? `<span class="tag tag-raise">${icon('arrowUp')} ${escapeHtml(progressionLabel(exercise.exerciseId, next))}</span>` : ''}${guide ? `<span class="tag tag-guide">Pesos de ${escapeHtml(exerciseName(data, guide))}</span>` : ''}</div>
      <div class="sets ${sided ? 'is-sided' : ''}">${setRowsHtml(exercise.exerciseId, sets, previous)}</div>
      ${exerciseToolsHtml(exercise, sets, draft)}
    </section>`;
}

// The exercise as it is in the routine, edited over the workout: closing the sheet comes back to the same card.
function editExercise(exerciseId: string): void {
  const day = currentDay();
  const index = day?.exercises.findIndex((exercise) => exercise.exerciseId === exerciseId) ?? -1;
  if (!day || index < 0) return;
  openExerciseSheet({
    ...routinesContext(),
    rerender() {
      // Swapped for another one: that one stays open in its place.
      const now = currentDay()?.exercises[index];
      if (now) chosen = { dayId: day.id, exerciseId: now.exerciseId };
      render();
    },
  }, activeRoutine(data).id, day.id, index);
}

// The technique sheet, with the way to the bank and back.
const openTechnique = (exercise: BankExercise): void =>
  openBankSheet(exercise, () => openBankBrowser({ exercise, back: () => openTechnique(exercise) }));

const sideOrder = (exerciseId: string): SideOrder => data.exercises[exerciseId]?.sideOrder ?? 'alternate';

// The rows of the open exercise, in the order they are done. `data-set` is always the position in the draft.
function setRowsHtml(exerciseId: string, sets: SetLog[], previous: SetLog[] | undefined): string {
  const name = escapeHtml(exerciseName(data, exerciseId));
  const exId = escapeHtml(exerciseId);
  const sided = isSided(sets);
  const order = sideOrder(exerciseId);
  const next = nextRow(sets, order);
  const head = (title = ''): string => `<div class="set set-head"><span class="set-side">${title}</span><span>kg</span><span>reps</span><span></span></div>`;
  const rows = rowOrder(sets, order).map((index, at) => {
    const set = sets[index];
    const prev = previousSet(previous, sets, index);
    const number = sided ? Math.floor(index / 2) + 1 : index + 1;
    const right = set.side === 'R';
    const label = `serie ${number}${sided ? (right ? ' derecha' : ' izquierda') : ''} de ${name}`;
    const title = sided && order === 'block' && (at === 0 || at === sets.length / 2) ? head(right ? 'Derecha' : 'Izquierda') : '';
    return `${title}
      <div class="set ${set.done ? 'done' : ''} ${index === next ? 'next' : ''}">
        <span class="set-num">${sided && order === 'alternate' ? `${number} ${right ? 'Der' : 'Izq'}` : number}</span>
        <input inputmode="decimal" placeholder="${escapeHtml(prev?.weight || 'kg')}" value="${escapeHtml(set.weight)}"
               data-ex="${exId}" data-set="${index}" data-field="weight" aria-label="Peso, ${label}" />
        <input inputmode="numeric" placeholder="${escapeHtml(prev?.reps || 'reps')}" value="${escapeHtml(set.reps)}"
               data-ex="${exId}" data-set="${index}" data-field="reps" aria-label="Repeticiones, ${label}" />
        <button class="set-check" data-check="${exId}" data-set="${index}" aria-pressed="${set.done}" aria-label="Hecha: ${label}">${icon('check')}</button>
      </div>`;
  }).join('');
  return sided && order === 'block' ? rows : head() + rows;
}

function exercisesHtml(day: RoutineDay, draft: ReturnType<typeof ensureDraft>): string {
  const open = openId(day);
  return day.exercises
    .map((exercise, position) => renderExercise(exercise, position, draft.entries[exercise.exerciseId], lastSetsFor(exercise.exerciseId), exercise.exerciseId === open, draft))
    .join('');
}

// Redraws the list after the open exercise changes and brings the open one into view. `byTap`: the user opened it,
// so focus moves to its title (the tapped button is gone); an automatic advance leaves focus alone.
function refocusExercises(byTap = false): void {
  window.clearTimeout(refocusTimer);
  const day = currentDay();
  const list = app.querySelector<HTMLElement>('.exercises');
  if (view !== 'workout' || !day || !list) return;
  app.querySelector('main')?.classList.remove('enter');
  list.innerHTML = exercisesHtml(day, ensureDraft(day));
  updateRing();
  const card = list.querySelector<HTMLElement>('.exercise.is-open');
  if (!card) return;
  const top = app.querySelector<HTMLElement>('.top');
  if (top) document.documentElement.style.setProperty('--top-h', `${top.offsetHeight}px`);
  const still = prefersReducedMotion();
  card.scrollIntoView({ block: 'start', behavior: still ? 'auto' : 'smooth' });
  if (byTap) card.querySelector<HTMLElement>('h3')?.focus({ preventScroll: true });
  if (!still) animate(card, [{ opacity: 0.4, transform: 'translateY(6px)' }, { opacity: 1, transform: 'none' }], { duration: 280, easing: 'cubic-bezier(.2,.8,.2,1)' });
}

// Folds the finished exercise a beat after its tick, so the tick is seen. Never while a field in the list is being
// typed in: it waits for that field to lose focus, so the keyboard and the edit are not thrown away.
function scheduleRefocus(dayId: string): void {
  window.clearTimeout(refocusTimer);
  refocusTimer = window.setTimeout(() => {
    if (currentDay()?.id !== dayId) return;
    const field = document.activeElement;
    if (!(field instanceof HTMLInputElement && field.closest('.exercises'))) { refocusExercises(); return; }
    field.addEventListener('blur', () => {
      // The next field may already have focus; wait for the list to be left entirely.
      window.setTimeout(() => {
        if (document.activeElement instanceof HTMLInputElement && document.activeElement.closest('.exercises')) scheduleRefocus(dayId);
        else if (currentDay()?.id === dayId) refocusExercises();
      }, 0);
    }, { once: true });
  }, prefersReducedMotion() ? 0 : 450);
}

function renderWorkout(): string {
  if (picking && activeRoutine(data).days.length) return renderChooser();
  const day = currentDay();
  const empty = `<div class="card empty">${icon('dumbbell')}Esta rutina aún no tiene ejercicios
    <button class="btn btn-primary empty-action" data-action="edit-routine">Editar rutina</button></div>`;
  if (!day) return empty;
  const draft = ensureDraft(day);
  if (day.exercises.length === 0) return renderHero(day) + empty;
  return `
    ${renderHero(day)}
    <div class="exercises">${exercisesHtml(day, draft)}</div>
    ${finishHtml()}`;
}

// A way out of a workout left half done (a busy machine, no time): only once something is ticked and
// while «Terminar» is not there yet. Quiet on purpose: finishing everything stays the main path.
const canFinishEarly = (): boolean => { const { done, total } = dayProgress(); return done > 0 && done < total; };
const isDayComplete = (): boolean => { const { done, total } = dayProgress(); return total > 0 && done === total; };

// Under the list: «Terminar con lo hecho» while sets are left, then a big «Terminar» in the day's colour.
const finishHtml = (): string => `
    <div class="finish-early"${canFinishEarly() ? '' : ' hidden'}>
      <button type="button" class="finish-early-btn" data-action="finish-early">Terminar con lo hecho</button>
    </div>
    <div class="finish-main"${isDayComplete() ? '' : ' hidden'}>
      <button type="button" class="finish-main-btn" data-action="finish">Terminar entreno</button>
    </div>`;

async function finishEarly(): Promise<void> {
  const { done, total } = dayProgress();
  const answer = await askChoice({
    title: '¿Terminar el entreno ya?',
    detail: `Llevas ${done} de ${total} series. Se guardan solo las marcadas como hechas.`,
    icon: 'check', danger: false,
    choices: [{ label: 'Seguir', value: 'cancel' }, { label: 'Terminar', value: 'ok', tone: 'primary' }],
  });
  if (answer === 'ok') finishWorkout(true);
}

// «General | Por entreno | Historial» under the title of «Progreso».
function progressTabs(): string {
  const tabs = Object.entries(PROGRESS_TABS).map(([id, label]) =>
    `<button type="button" class="seg-tab" role="tab" data-action="progress-tab" data-tab="${id}" aria-selected="${view === id}">${label}</button>`);
  return `<div class="seg" role="tablist" aria-label="Progreso">${tabs.join('')}</div>`;
}

// Progreso remembers, while the app is open, which weekly chart is shown and which exercises are unfolded.
let chartMetric: WeekMetric = 'count';
const openExercises = new Set<string>();

const renderStats = (): string => `<div class="history stats-all">${renderGeneral(data, chartMetric, bankIfLoaded())}</div>`;
const renderDays = (): string => `<div class="history stats-day">${renderByDay(data, currentDay(), openExercises)}</div>`;

// Sessions whose exercises are unfolded in «Historial». Kept across re-renders, forgotten on reload.
const openSessions = new Set<string>();

const plural = (count: number, one: string, many: string): string => `${count} ${count === 1 ? one : many}`;

function renderSessionRow(session: Session, records: Set<string> | undefined, index: number): string {
  const day = sessionDay(data, session);
  const items = historyItems(data, session);
  const series = items.reduce((sum, item) => sum + item.sets.filter((set) => set.weight || set.reps).length, 0);
  const open = openSessions.has(session.id);
  // From the position, not the id: an imported id may hold spaces, which aria-controls would split.
  const bodyId = `session-body-${index}`;
  const date = new Date(session.date);
  const rows = items.map((item) => {
    const record = records?.has(item.id);
    const note = session.notes?.[item.id];
    return `<li${record ? ' class="is-record"' : ''}><span>${escapeHtml(item.name)}</span>
      <span>${record ? `${icon('trophy')}<span class="sr-only">Récord: </span>` : ''}${escapeHtml(formatSets(item.sets)).replace(' · Der ', '<br>Der ')}</span>
      ${note ? `<p class="session-ex-note">${escapeHtml(note)}</p>` : ''}</li>`;
  }).join('');
  const meta = [
    `<span>${plural(series, 'serie', 'series')}</span>`,
    ...(records?.size ? [`<span class="session-pr">${icon('trophy')}${records.size}<span class="sr-only"> ${records.size === 1 ? 'récord' : 'récords'}</span></span>`] : []),
  ];
  // Swiping the row to the left uncovers «Editar» and «Borrar» behind it; tapping it unfolds the exercises.
  return `
    <div class="swipe">
      <section class="session swipe-card${open ? ' is-expanded' : ''}" style="${escapeHtml(paintStyle(day.color))}">
        <button class="session-row" data-action="toggle-session" data-id="${escapeHtml(session.id)}"
                aria-expanded="${open}" aria-controls="${bodyId}">
          <span class="session-tile" aria-hidden="true">
            <small>${date.toLocaleDateString('es-ES', { weekday: 'short' }).replace('.', '')}</small><b>${date.getDate()}</b>
          </span>
          <span class="session-main">
            <strong>${escapeHtml(day.name)}</strong>
            <span class="sr-only">${formatDate(session.date)}, </span>
            <span class="session-meta">${meta.join('<i aria-hidden="true">·</i>')}</span>
          </span>
          ${session.durationSeconds !== undefined ? `<span class="session-time">${formatDuration(session.durationSeconds)}</span>` : ''}
          <span class="session-chevron" aria-hidden="true">${icon('chevron')}</span>
        </button>
        <div class="session-body" id="${bodyId}"><div>
          ${session.note ? `<p class="session-note">${icon('edit')}<span>${escapeHtml(session.note)}</span></p>` : ''}
          <ul>${rows}</ul>
        </div></div>
      </section>
      <!-- After the row, so Tab reaches the session before its actions. -->
      <div class="swipe-actions">
        <button class="swipe-action is-edit" data-action="edit-session" data-id="${escapeHtml(session.id)}" aria-haspopup="dialog"
                aria-label="Editar entreno: ${escapeHtml(day.name)}, ${formatDate(session.date)}">${icon('edit')}<span>Editar</span></button>
        <button class="swipe-action" data-action="delete-session" data-id="${escapeHtml(session.id)}"
                aria-label="Borrar entreno: ${escapeHtml(day.name)}, ${formatDate(session.date)}">${icon('trash')}<span>Borrar</span></button>
      </div>
    </div>`;
}

// For a workout done without the app: it goes into the history on its date.
const addSessionHtml = `
      <button type="button" class="finish-early-btn history-add" data-action="add-session" aria-haspopup="dialog">${icon('plus')}Añadir un entreno pasado</button>`;

const sessionEditorContext = (): SessionEditorContext => ({ data, persist, rerender: () => { resetDay(); render(); } });

function renderHistory(): string {
  if (data.sessions.length === 0) {
    return `
      <div class="history"><div class="card empty">${icon('dumbbell')}Aún no hay entrenos guardados.<br>¡El primero cuenta doble!</div>${addSessionHtml}</div>`;
  }
  const records = new Map<string, Set<string>>();
  for (const record of findRecords(data)) {
    records.set(record.sessionId, (records.get(record.sessionId) ?? new Set()).add(record.exercise.id));
  }
  let index = 0;
  const weeks = historyWeeks(data.sessions, Date.now()).map((week) => {
    const totals = [plural(week.sessions.length, 'entreno', 'entrenos'), ...(week.seconds !== undefined ? [formatDuration(week.seconds)] : [])];
    return `
      <section class="week" aria-labelledby="week-${week.start}">
        <header class="week-head"><h3 id="week-${week.start}">${escapeHtml(week.label)}</h3><span>${totals.join(' · ')}</span></header>
        <div class="week-list">${week.sessions.map((session) => renderSessionRow(session, records.get(session.id), index++)).join('')}</div>
      </section>`;
  }).join('');

  return `
    <div class="history">${addSessionHtml}${weeks}</div>`;
}

interface BottomState {
  mode: 'rest' | 'progress';
  percent: number;
  html: string;
  time?: string;
}

function bottomState(): BottomState {
  const { done, total } = dayProgress();
  const rest = Math.max(0, Math.ceil((restEndsAt - Date.now()) / 1000));
  if (rest > 0) {
    const time = formatRestLabel(rest);
    return {
      mode: 'rest',
      percent: (1 - rest / restTotal) * 100,
      time,
      // Resting is the moment to look at the bar: a big clock, its controls, and the games as a wide button.
      html: `<div class="rest-main">
               ${restBuddyHtml()}
               <div class="rest-clock"><span class="rest-time" role="timer" aria-label="Descanso">${time}</span><span class="rest-label">Descanso</span></div>
               <button class="btn-ghost rest-btn" data-action="rest-add">+15 s</button>
               <button class="btn-ghost rest-btn" data-action="rest-skip">Saltar</button>
             </div>
             <button class="btn-play" data-action="games">Jugar mientras descansas</button>`,
    };
  }
  // Outside a rest the bar stays hidden: «Terminar» lives under the list (see finishHtml).
  return {
    mode: 'progress',
    percent: total ? (done / total) * 100 : 0,
    html: `<div class="progress"><strong>${escapeHtml(currentDay()?.name ?? '')}</strong><span class="series-count">${done}/${total} series</span></div>`,
  };
}

let bottomMode = '';

// Patches the bottom bar in place so its progress bar and buttons animate instead of being rebuilt.
function refreshBottom(): void {
  const footer = document.getElementById('bottom');
  const inner = document.getElementById('bottom-inner');
  const fill = document.getElementById('bar-fill');
  if (!footer || !inner || !fill) return;

  const state = bottomState();
  fill.style.transform = `scaleX(${state.percent / 100})`;

  if (state.mode !== bottomMode) {
    const firstFill = bottomMode === '';
    const startsRest = state.mode === 'rest' && !firstFill;
    const wasHidden = bottomMode === 'progress';
    bottomMode = state.mode;
    footer.classList.toggle('is-rest', state.mode === 'rest');
    footer.classList.remove('is-ready');
    // Only there while resting, or with every set done (it holds «Terminar»): the hero already counts the sets.
    footer.classList.toggle('is-hidden', state.mode === 'progress');
    inner.innerHTML = state.html;
    // The bar rises when a rest starts: a small spring so the eye catches it.
    if (startsRest && !prefersReducedMotion()) {
      const from = wasHidden ? 'translateY(calc(100% + 24px))' : 'translateY(14px) scale(.97)';
      animate(footer, [{ transform: from }, { transform: 'none' }], { duration: 520, easing: 'cubic-bezier(.34,1.4,.64,1)' });
    }
    if (!firstFill) animate(inner, [{ opacity: 0, transform: 'translateY(6px)' }, { opacity: 1, transform: 'none' }], { duration: 220 });
    return;
  }

  if (state.mode === 'rest') {
    // The last seconds: the character gets up, ready for the next set.
    footer.classList.toggle('is-ready', restEndsAt - Date.now() <= 3000);
    const time = inner.querySelector('.rest-time');
    if (time && time.textContent !== state.time) {
      time.textContent = state.time!;
      animate(time, [{ opacity: 0.35, transform: 'translateY(-5px)' }, { opacity: 1, transform: 'none' }], { duration: 200 });
    }
  } else {
    const { done, total } = dayProgress();
    const count = inner.querySelector('.series-count');
    if (count) count.textContent = `${done}/${total} series`;
  }
}

// In the top bar during a workout: «Cambiar entreno», and the day in brief (name, sets, a progress line) that shows
// once its card has scrolled away, so where you are never leaves the screen.
// During a workout the header keeps its usual height, so its hairline never moves between screens: «Cambiar entreno»
// is the arrow of the left slot, and once the day's card scrolls away its name and count take the routine's place
// under the title, while the day's progress takes the hairline's.
const workoutDay = (): RoutineDay | undefined => (view === 'workout' && !picking ? currentDay() : undefined);

function workoutBar(): string {
  const day = workoutDay();
  if (!day) return '';
  const { done, total } = dayProgress();
  return `<div class="top-progress" aria-hidden="true" style="--pct:${total ? (done / total) * 100 : 0}%"><i></i></div>`;
}

function workoutSubtitle(routineName: string): string {
  const day = workoutDay();
  const routine = `<p class="top-routine"><span class="sr-only">Rutina activa: </span>${routineName}</p>`;
  if (!day) return routine;
  const { done, total } = dayProgress();
  return `<div class="top-sub">${routine}<p class="top-day-mini" aria-hidden="true"><span>${escapeHtml(day.name)}</span><b class="top-day-count">${done}/${total}</b></p></div>`;
}

let heroWatch: IntersectionObserver | undefined;
function watchHero(): void {
  heroWatch?.disconnect();
  const hero = app.querySelector('.hero');
  const top = app.querySelector<HTMLElement>('.top');
  top?.classList.remove('is-hero-gone');
  if (!hero || !top || !('IntersectionObserver' in window)) return;
  heroWatch = new IntersectionObserver(([entry]) => {
    // Gone once most of it has passed under the bar (its name with it), not only when the last pixel has.
    top.classList.toggle('is-hero-gone', entry.intersectionRatio < 0.5 && entry.boundingClientRect.top < top.offsetHeight);
  }, { rootMargin: `-${top.offsetHeight}px 0px 0px 0px`, threshold: [0, 0.5, 1] });
  heroWatch.observe(hero);
}

function updateRing(): void {
  const day = currentDay();
  const { done, total } = dayProgress();
  app.querySelector<HTMLElement>('.top-progress')?.style.setProperty('--pct', `${total ? (done / total) * 100 : 0}%`);
  const mini = app.querySelector('.top-day-count');
  if (mini) mini.textContent = `${done}/${total}`;
  const bar = app.querySelector<HTMLElement>('.hero-bar');
  bar?.style.setProperty('--pct', `${total ? (done / total) * 100 : 0}%`);
  bar?.setAttribute('aria-valuenow', String(done));
  const count = app.querySelector('.hero-count');
  if (count) {
    count.innerHTML = `<b>${done}</b>/${total}`;
    animate(count, [{ transform: 'scale(1.12)' }, { transform: 'scale(1)' }], { duration: 260 });
  }
  const sets = app.querySelector('.hero-sets');
  if (sets) sets.textContent = `${done} de ${total} series`;
  const step = app.querySelector('.hero-step');
  if (step && day) step.textContent = heroStep(day);
  const early = app.querySelector<HTMLElement>('.finish-early');
  if (early) early.hidden = !canFinishEarly();
  const finish = app.querySelector<HTMLElement>('.finish-main');
  if (finish && finish.hidden === isDayComplete()) {
    finish.hidden = !isDayComplete();
    // It arrives with the last tick: a short rise so the eye finds it, and into view once the list folds.
    if (!finish.hidden && !prefersReducedMotion()) {
      animate(finish, [{ opacity: 0, transform: 'translateY(8px) scale(.97)' }, { opacity: 1, transform: 'none' }], { duration: 260, easing: 'cubic-bezier(.23,1,.32,1)' });
    }
    if (!finish.hidden) window.setTimeout(() => finish.scrollIntoView({ block: 'nearest', behavior: prefersReducedMotion() ? 'auto' : 'smooth' }), 500);
  }
}

function render(animateEntry = false): void {
  // A routine-name field still focused would lose its edit when the markup below replaces it.
  commitFocusedField(app);
  applyDayColor();
  const routineName = escapeHtml(activeRoutine(data).name);

  const content = {
    workout: renderWorkout, history: renderHistory, stats: renderStats, days: renderDays,
    routines: () => renderRoutines(routinesState, routinesContext().data),
    shop: () => renderShop(data),
    profile: () => renderProfile(data, new Set(medalsSeen.load())),
    settings: () => renderSettings(data, accountInfo()),
  }[view]();
  updateTabbar();

  // The title names the section; in «Ajustes», the left slot goes back to the profile it was opened from.
  app.innerHTML = `
    <header class="top">
      <div class="top-inner">
        <div class="top-row">
          ${view === 'settings' ? `<button class="menu-btn" data-action="settings" aria-label="Volver al perfil">${icon('back')}</button>`
            : workoutDay() && activeRoutine(data).days.length > 1 ? `<button class="menu-btn change-day" data-action="change-day" aria-label="Cambiar entreno">${icon('back')}</button>`
            : isEditingRoutine() ? `<button class="rt-leave" data-action="rt-back" aria-label="Salir sin guardar">${icon('close')}</button>` : '<span></span>'}
          <div class="top-titles">
            <h1 class="top-title">${viewTitle()}</h1>
            ${view === 'workout' ? workoutSubtitle(routineName) : ''}
          </div>
          ${view === 'profile' ? `<button class="menu-btn" data-action="settings" aria-label="Ajustes">${icon('gear')}</button>`
            : isEditingRoutine() ? '<button class="btn rt-save" data-action="rt-save">Listo</button>' : '<span></span>'}
        </div>
        ${workoutBar()}
      </div>
    </header>
    <main class="container ${animateEntry ? 'enter' : ''}">${isProgress(view) ? progressTabs() : ''}${content}</main>
    ${view !== 'workout' || picking ? '' : `<footer class="bottom" id="bottom">
      <div class="bar"><div id="bar-fill"></div></div>
      <div class="bottom-inner" id="bottom-inner"></div>
    </footer>`}`;
  // Seen once drawn: the red dots stay for this visit and are gone on the next one.
  if (view === 'profile') medalsSeen.save(medalsFor(data).filter((medal) => medal.unlocked).map((medal) => medal.id));
  bottomMode = '';
  refreshBottom();
  watchHero();
  mountRoutines(view === 'routines' ? app : null, routinesContext());
  void keepScreenOn(view === 'workout');
}

// Another day in «Por entreno»: redrawn in place, with the focus back on its button.
function showStatsDay(dayId: string): void {
  selectedDayId = dayId;
  window.clearTimeout(refocusTimer);
  render();
  app.querySelector<HTMLElement>('.stats-day .day-tab.active')?.focus({ preventScroll: true });
}

// «Ajustes» opens from «Perfil» and goes back to it.
function toggleSettings(): void {
  const isOpen = view === 'settings';
  navigate(isOpen ? 'pop' : 'push', (animated) => {
    resetRoutines(routinesState);
    view = isOpen ? 'profile' : 'settings';
    render(!animated);
    window.scrollTo(0, 0);
    app.querySelector<HTMLElement>('[data-action="settings"]')?.focus({ preventScroll: true });
  });
}

// Moves to another screen with an iOS-style transition; without View Transitions it falls back to the entry animation.
function go(kind: NavKind, change: () => void, scrollTop = true): void {
  navigate(kind, (animated) => {
    change();
    render(!animated);
    if (scrollTop) window.scrollTo(0, 0);
  });
}

// ---- Editor of a routine: works on a copy until «Listo» ----

const isEditingRoutine = (): boolean => view === 'routines' && routinesState.screen === 'edit';
const editedRoutine = (): string | undefined => (routinesState.screen === 'edit' ? routinesState.routineId : undefined);
// Where to go once the editor is left; by default, back to the list.
let afterRoutine: (() => void) | undefined;
const routineExit = editorExit('routine', {
  isOpen: isEditingRoutine,
  isChanged: () => isRoutineChanged(routinesState),
  detail: () => (!data.routines.some(({ id }) => id === editedRoutine())
    ? 'La rutina no se añadirá. Para guardarla, pulsa Listo.' : 'La rutina se quedará como estaba. Para guardarlos, pulsa Listo.'),
  hide() {
    const next = afterRoutine ?? (() => go('pop', () => resetRoutines(routinesState)));
    afterRoutine = undefined;
    next();
  },
  onStay() { afterRoutine = undefined; },
});

// Anything that moves to another screen goes through here: with changes in the routine, it asks first.
function leaveRoutine(next: () => void): void {
  if (!isEditingRoutine()) { next(); return; }
  if (routineExit.isLeaving()) return;
  commitFocusedField(app);
  afterRoutine = next;
  routineExit.close();
}

function keepRoutine(): void {
  if (routinesState.screen !== 'edit' || routineExit.isLeaving()) return;
  const { copy, routineId } = routinesState;
  if (isRoutineChanged(routinesState) || !data.routines.some(({ id }) => id === routineId)) {
    saveRoutine(copy, routineId, data);
    persist();
  }
  routineExit.leave();
}

function routinesContext(): RoutinesContext {
  const copy = routinesState.screen === 'edit' ? routinesState.copy : undefined;
  return {
    data: copy?.data ?? data,
    state: routinesState,
    // What is being edited is not saved yet. A «Deshacer» tapped after «Listo» is.
    persist() { if (!copy || routinesState.screen !== 'edit' || routinesState.copy !== copy) persist(); },
    rerender: render, goWorkout, opened: routineExit.opened, leave: routineExit.close, save: keepRoutine,
  };
}

function startRest(seconds: number): void {
  restTotal = seconds;
  restEndsAt = Date.now() + seconds * 1000;
  clearInterval(restTimer);
  refreshBottom();
  restTimer = window.setInterval(() => {
    refreshBottom();
    refreshGamesHeader();
    if (Date.now() >= restEndsAt) {
      clearInterval(restTimer);
      restFinished();
    }
  }, 1000);
}

function stopRest(): void {
  restEndsAt = 0;
  clearInterval(restTimer);
  refreshBottom();
  refreshGamesHeader();
}

function addRest(): void {
  restEndsAt += 15_000;
  restTotal += 15;
  refreshBottom();
}

// What the rest games see of the rest: the same countdown and buttons as the bottom bar.
const restClock: RestClock = {
  secondsLeft: () => Math.max(0, Math.ceil((restEndsAt - Date.now()) / 1000)),
  totalSeconds: () => restTotal,
  addFifteen: addRest,
  skip: stopRest,
};

// Ticking a set only touches its row, its card, the ring and the bottom bar: no full re-render,
// so the transitions run and the scroll position and focus stay where they are.
function toggleSet(button: HTMLElement): void {
  const day = currentDay()!;
  const exercise = day.exercises.find((e) => e.exerciseId === button.dataset.check)!;
  const index = Number(button.dataset.set);
  const sets = ensureDraft(day).entries[exercise.exerciseId];
  const log = sets[index];
  const order = sideOrder(exercise.exerciseId);
  const previous = copySource(exercise, sets, index);
  // Ticking an empty set copies last session's values: the usual "same as last time" case.
  if (!log.done && !log.weight && !log.reps && previous) {
    log.weight = previous.weight;
    log.reps = previous.reps;
  }
  log.done = !log.done;
  // Un-ticking a set that still holds the values the tick copied undoes the copy too, so a stray tick
  // leaves nothing behind (the card would otherwise read «A medias · 0 de N series»).
  if (!log.done && previous && log.weight === previous.weight && log.reps === previous.reps) {
    log.weight = '';
    log.reps = '';
  }
  // The workout's length runs from the first tick to the latest one; it is never shown while training.
  if (log.done) markSetDone(ensureDraft(day), new Date()); else markSetUndone(ensureDraft(day));
  persist();

  const row = button.closest('.set')!;
  row.classList.toggle('done', log.done);
  button.setAttribute('aria-pressed', String(log.done));
  row.querySelector<HTMLInputElement>('[data-field="weight"]')!.value = log.weight;
  row.querySelector<HTMLInputElement>('[data-field="reps"]')!.value = log.reps;
  if (log.done) pop(button);

  const card = button.closest('.exercise')!;
  const next = nextRow(sets, order);
  card.querySelectorAll<HTMLElement>('.set-check').forEach((check) => check.closest('.set')!.classList.toggle('next', Number(check.dataset.set) === next));
  const complete = sets.every((set) => set.done);
  const finishedOpen = complete && log.done && card.classList.contains('is-open');
  if (card.classList.contains('complete') !== complete) {
    card.classList.toggle('complete', complete);
    const number = card.querySelector<HTMLElement>('.ex-num')!;
    number.innerHTML = complete ? icon('check') : number.dataset.num!;
    pop(number);
  }

  updateRing();
  if (log.done) {
    // Alternating sides, the rest waits for the other one.
    if (restsAfter(sets, index, order)) startRest(exercise.restSeconds); else refreshBottom();
  }
  else refreshBottom();
  // The open exercise is complete: fold it and open the next one, after a beat so the tick is seen.
  if (finishedOpen) {
    const order = day.exercises.map((item) => item.exerciseId);
    const next = nextPending(order, ensureDraft(day).entries, exercise.exerciseId);
    chosen = next ? { dayId: day.id, exerciseId: next } : undefined;
    scheduleRefocus(day.id);
  }
}

// Rest games this workout already finished, or undefined with no workout open (then nothing locks).
const gamesDone = (): GameId[] | undefined => {
  const day = currentDay();
  return day && data.drafts[draftKey(activeRoutine(data).id, day.id)] ? ensureDraft(day).games ?? [] : undefined;
};

// The 6 games of the open workout's block (see gym/blocks.ts).
const gamesBlock = (): GameId[] | undefined => {
  const day = currentDay();
  return day && data.drafts[draftKey(activeRoutine(data).id, day.id)] ? ensureDraft(day).block : undefined;
};

const celebrationStyle = (): CelebrationStyle => looks(data).celebration as CelebrationStyle;

// An item of «Tienda» in its sheet. Using a theme or celebration puts it on right there; a palette's colours are
// picked per day, so «Usar» takes you to Rutinas.
function openShopItem(id: string): void {
  openItemSheet(data, id, {
    bought(item) {
      persist();
      // A choice kept from before (say, after restoring an older backup) applies again as soon as it is owned.
      applyTheme(data);
      render();
      showToast('¡Es tuya!', `${item.name} · ya puedes usarla`, { icon: icon('coin') });
    },
    use(item) {
      if (item.kind === 'palette') {
        go('push', () => { resetRoutines(routinesState); view = 'routines'; });
        return;
      }
      if (item.kind === 'theme') settings.theme = item.id as GymSettings['theme'];
      else settings.celebration = item.id;
      saveSettings();
      applyTheme(data);
      render();
      showToast('Puesta', item.kind === 'theme' ? `Tema ${item.name}` : `${item.name} al terminar el entreno`, { icon: icon('check') });
    },
    tryIt: (item) => tryItem(item.id),
    inUse: (item) => (item.kind === 'theme' ? looks(data).theme : looks(data).celebration) === item.id,
  });
}

// «Probar» and «Escuchar» in «Tienda» play the item as it would really run.
function tryItem(id: string): void {
  const item = shopItem(id);
  if (item?.kind === 'celebration') celebrate(activeRoutine(data).days.map((day) => day.color), { bursts: 3, style: id as CelebrationStyle });
}

// A finished rest game counts for the workout on screen, if one is open; it never opens a new one.
function countGame(id: GameId): void {
  const day = currentDay();
  if (!day) return;
  recordGame(data.drafts[draftKey(activeRoutine(data).id, day.id)], id);
  persist();
}

// `early`: finishing a workout with sets still to do. Those rows are saved blank (rows keep their place,
// so one-sided pairs stay whole), and weights typed but never ticked do not count.
function finishWorkout(early = false): void {
  const day = currentDay();
  if (!day) return;
  const routineId = activeRoutine(data).id;
  const draft = ensureDraft(day);
  const { done, total } = dayProgress();
  if (early ? done === 0 : done < total) return;
  const dayExercises = new Set(day.exercises.map((exercise) => exercise.exerciseId));
  const entries = Object.fromEntries(Object.entries(draft.entries).filter(([id]) => dayExercises.has(id))
    .map(([id, sets]) => [id, early ? sets.map((set) => (set.done ? set : { ...set, weight: '', reps: '' })) : sets]));
  const durationSeconds = sessionDuration(draft);
  const saved: Session = {
    ...draft, entries, routineId, dayId: day.id, day: { name: day.name, color: day.color }, date: new Date().toISOString(),
    ...(durationSeconds !== undefined && { durationSeconds }),
  };
  const weekBefore = thisWeek(data, Date.now()).count;
  const medalsBefore = new Set(medalsFor(data).filter((medal) => medal.unlocked).map((medal) => medal.id));
  data.sessions = [...data.sessions, saved];
  // Records and the week are read with the workout already in: what it beat, and whether it is the one that reaches the goal.
  const records = findRecords(data).filter((record) => record.sessionId === saved.id);
  const goal = weeklyGoal(data);
  const weekDone = weekBefore < goal && thisWeek(data, Date.now()).count >= goal;
  const { coins, reasons } = coinsFor({ block: blockPassed(draft), records: records.length, weekDone });
  saved.coins = coins;
  delete data.drafts[draftKey(routineId, day.id)];
  chosen = undefined;
  window.clearTimeout(refocusTimer);
  stopRest();
  todayStore.save({});
  go('fade', () => {
    selectedDayId = nextDayId(data);
    picking = true;
    view = 'history';
    persist();
  });
  // A finished workout deserves fireworks: the day's colour leads, the rest of the routine joins in.
  celebrate([day.color, day.color, ...activeRoutine(data).days.map((item) => item.color)], { style: celebrationStyle() });
  navigator.vibrate?.([30, 60, 30, 60, 60]);
  const cheer = pickCheer();
  // Going up a level takes the title of the card: a toast would stay hidden behind it.
  const { level } = levelFor(data.sessions.length);
  const levelUp = level > levelFor(data.sessions.length - 1).level;
  showCheer(levelUp ? { ...cheer, title: `¡Subes al nivel ${level}!` } : cheer, day.color);
  const title = reasons.includes('week') ? '¡Semana completa!' : reasons.includes('block') ? '¡Entreno y bloque completos!' : early ? 'Entreno guardado a medias' : 'Entreno guardado';
  showToast(title, `${day.name} · ${done} ${done === 1 ? 'serie' : 'series'}${durationSeconds !== undefined ? ` · ${formatDuration(durationSeconds)}` : ''} · +${coins} ${coins === 1 ? 'moneda' : 'monedas'}`, { color: day.color });

  if (records.length) {
    const title = records.length === 1 ? '¡Nuevo récord!' : `¡${records.length} récords nuevos!`;
    const detail = records.map((record) => `${record.exercise.name} ${formatRecord(record.point, record.mode)}`).join(' · ');
    showToast(title, detail, { color: day.color, icon: icon('trophy') });
  }
  const newMedals = medalsFor(data).filter((medal) => medal.unlocked && !medalsBefore.has(medal.id));
  if (newMedals.length) {
    showToast(newMedals.length === 1 ? '¡Nuevo logro!' : `¡${newMedals.length} logros nuevos!`,
      `${newMedals.map((medal) => medal.title).join(' · ')} · míralo en tu perfil`, { icon: medalSvg(newMedals.at(-1)!, { size: 'sm', fresh: true }) });
  }
  nudgeBackup(day.color);
  void keepStorage();
}

// Touching or hovering a progress chart shows the value of the nearest session.
function scrubChart(event: PointerEvent): void {
  const chart = (event.target as Element).closest<HTMLElement>('.chart');
  if (chart) showChartTip(chart, event.clientX);
}
app.addEventListener('pointerdown', scrubChart);
app.addEventListener('pointermove', scrubChart);

app.addEventListener('change', (event) => {
  const select = event.target as HTMLSelectElement;
  const key = select.dataset.setting;
  if (key === 'theme') settings.theme = select.value as GymSettings['theme'];
  else if (key === 'celebration') settings.celebration = select.value;
  else return;
  saveSettings();
  applyTheme(data);
  applyDayColor();
});

function toggleSetting(button: HTMLElement): void {
  const key = button.dataset.setting as ToggleKey;
  settings[key] = !settings[key];
  saveSettings();
  button.setAttribute('aria-checked', String(settings[key]));
}

// Takes a session out of the history, with «Deshacer» in the toast to put it back where it was.
async function deleteSession(button: HTMLElement): Promise<void> {
  const target = data.sessions.find((session) => session.id === button.dataset.id);
  if (!target) return;
  const ok = await askConfirm({ title: '¿Borrar este entreno?', detail: `${sessionDay(data, target).name} · ${formatDate(target.date)}`, action: 'Borrar' });
  const index = data.sessions.indexOf(target);
  if (!ok || index < 0 || !button.isConnected) return;
  const [removed] = data.sessions.splice(index, 1);
  resetDay();
  persist();
  const day = sessionDay(data, removed);
  const row = button.closest<HTMLElement>('.swipe')!;
  // The row folds away, then the list re-renders without it.
  const height = row.offsetHeight;
  row.style.overflow = 'hidden';
  const done = (): void => render();
  if (prefersReducedMotion()) done();
  else {
    row.animate(
      [{ height: `${height}px`, opacity: 1 }, { height: '0px', opacity: 0 }],
      { duration: 280, easing: 'cubic-bezier(.32,.72,0,1)' },
    ).finished.then(done, done);
  }
  showToast('Entreno borrado', `${day.name} · ${formatDate(removed.date)}`, {
    icon: icon('trash'),
    color: day.color,
    action: {
      label: 'Deshacer',
      onClick: () => {
        if (data.sessions.some((session) => session.id === removed.id)) return;
        data.sessions.splice(Math.min(index, data.sessions.length), 0, removed);
        resetDay();
        persist();
        render();
      },
    },
  });
}

async function exportBackup(): Promise<void> {
  const result = await store.shareJson(data, 'Copia de Gimnasio');
  if (result === 'cancelled') return;
  settings.lastBackupAt = new Date().toISOString();
  saveSettings();
  if (view === 'settings') render();
  showToast(result === 'shared' ? 'Copia guardada' : 'Copia descargada', result === 'shared' ? 'Ya está fuera del móvil' : 'Guárdala fuera del móvil: en la nube o en el ordenador');
}

// After a workout, once a copy is due: a reminder with the button right there, at most every few days.
function nudgeBackup(color: string): void {
  if (!shouldNudge(data.sessions, settings.lastBackupAt, settings.lastNudgeAt, Date.now())) return;
  settings.lastNudgeAt = new Date().toISOString();
  saveSettings();
  showToast('Haz una copia de seguridad', 'Tus entrenos solo están en este móvil', {
    color, icon: icon('download'), action: { label: 'Guardar copia', onClick: () => { void exportBackup(); } },
  });
}

// One set more or less in this workout only. The list is redrawn in place, keeping the open exercise.
function changeSetsToday(exerciseId: string, change: 1 | -1): void {
  const day = currentDay();
  const exercise = day?.exercises.find((item) => item.exerciseId === exerciseId);
  if (!day || !exercise) return;
  const draft = ensureDraft(day);
  const before = setsToday(draft, exercise);
  const extra = (draft.extraSets?.[exerciseId] ?? 0) + change;
  if (setsToday({ extraSets: { [exerciseId]: extra } }, exercise) === before) return;
  if (change < 0 && !canRemoveSet(draft.entries[exerciseId], isSided(draft.entries[exerciseId]) ? 2 : 1)) return;
  draft.extraSets = { ...draft.extraSets, [exerciseId]: extra };
  if (extra === 0) delete draft.extraSets[exerciseId];
  if (Object.keys(draft.extraSets).length === 0) delete draft.extraSets;
  syncDraft(draft, day, data.exercises);
  persist();
  chosen = { dayId: day.id, exerciseId };
  redrawExercises(exerciseId, change > 0 ? 'set-add' : 'set-remove');
}

// Redraws the list where it is (no scrolling), then puts focus back on the tool that was used.
function redrawExercises(exerciseId: string, action: string): void {
  const day = currentDay();
  const list = app.querySelector<HTMLElement>('.exercises');
  if (!day || !list) return;
  app.querySelector('main')?.classList.remove('enter');
  list.innerHTML = exercisesHtml(day, ensureDraft(day));
  updateRing();
  refreshBottom();
  const tool = list.querySelector<HTMLButtonElement>(`[data-action="${action}"][data-ex-id="${CSS.escape(exerciseId)}"]`);
  (tool && !tool.disabled ? tool : list.querySelector<HTMLElement>('.exercise.is-open h3'))?.focus({ preventScroll: true });
}

// The note's field opens in place of its text (or of the button), and folds back when it loses focus.
function noteParts(inside: Element): { field?: HTMLTextAreaElement; view?: HTMLElement; opener?: HTMLElement } {
  const box = inside.closest('.exercise');
  return {
    field: box?.querySelector<HTMLTextAreaElement>('.ex-note') ?? undefined,
    view: box?.querySelector<HTMLElement>('.note-view') ?? undefined,
    opener: box?.querySelector<HTMLElement>('[data-action="note-open"]:not(.note-view)') ?? undefined,
  };
}

function openNote(button: HTMLElement): void {
  const { field, view, opener } = noteParts(button);
  if (!field) return;
  if (view) view.hidden = true;
  if (opener) opener.hidden = true;
  field.hidden = false;
  field.focus();
  field.setSelectionRange(field.value.length, field.value.length);
}

function closeNote(field: HTMLTextAreaElement): void {
  const { view, opener } = noteParts(field);
  const text = field.value.trim();
  field.hidden = true;
  if (view) {
    view.hidden = !text;
    view.querySelector('span')!.textContent = field.value;
  }
  if (opener) opener.hidden = Boolean(text);
}

app.addEventListener('focusout', (event) => {
  const field = event.target;
  if (field instanceof HTMLTextAreaElement && field.classList.contains('ex-note') && field.closest('.exercises')) closeNote(field);
});

async function wipeData(): Promise<void> {
  if (!await askConfirm({
    title: '¿Borrar todos los datos?',
    detail: 'Entrenos, rutinas y ejercicios de tu cuenta, también en la nube. No se puede deshacer: si quieres conservarlos, exporta antes una copia.',
    action: 'Borrar todo',
  })) return;
  data = withBankNames(migrate({}));
  syncSplash(undefined);
  applyTheme(data);
  resetDay();
  stopRest();
  persist();
  render(true);
  showToast('Datos borrados', 'La app vuelve a empezar de cero');
}

app.addEventListener('input', (event) => {
  const input = event.target as HTMLInputElement;
  const { ex, set, field } = input.dataset;
  if (!ex || set === undefined || !field) return;
  const day = currentDay();
  if (!day) return;
  ensureDraft(day).entries[ex][Number(set)][field as 'weight' | 'reps'] = input.value;
  persist();
});

// Notes are kept as they are typed, so nothing is lost if the app is closed mid-sentence.
app.addEventListener('input', (event) => {
  const field = event.target as HTMLTextAreaElement;
  const day = currentDay();
  if (!day || !(field instanceof HTMLTextAreaElement)) return;
  const draft = ensureDraft(day);
  const text = field.value.slice(0, MAX_NOTE_LENGTH);
  if (field.dataset.note) {
    draft.notes = { ...draft.notes, [field.dataset.note]: text };
    if (!text.trim()) delete draft.notes[field.dataset.note];
    if (Object.keys(draft.notes).length === 0) delete draft.notes;
  } else return;
  persist();
});

// Filling a set ticks it: once the field loses focus with reps written (and a weight, unless the
// exercise had none last time), it counts as done and the rest timer starts, as if ✓ had been tapped.
// It runs on «change», not while typing, so moving from kg to reps does not tick a half-filled set.
// A tap on ✓ while typing in a set blurs the field first, and its «change» would auto-tick the set just before
// the tap's own click unticks it. While a ✓ is being pressed the auto-tick waits: the tap decides.
let pressedCheck: HTMLElement | undefined;
app.addEventListener('pointerdown', (event) => {
  pressedCheck = (event.target as HTMLElement).closest<HTMLElement>('.set-check') ?? undefined;
}, true);
const releaseCheck = (): void => { window.setTimeout(() => { pressedCheck = undefined; }, 0); };
app.addEventListener('pointerup', releaseCheck, true);
app.addEventListener('pointercancel', releaseCheck, true);

app.addEventListener('change', (event) => {
  const input = event.target as HTMLInputElement;
  const { ex, set } = input.dataset;
  if (!ex || set === undefined || !input.dataset.field) return;
  const day = currentDay();
  const sets = day && ensureDraft(day).entries[ex];
  const log = sets?.[Number(set)];
  if (!sets || !log || log.done || !log.reps.trim()) return;
  const lastWeight = previousSet(lastSetsFor(ex), sets, Number(set))?.weight;
  if (!log.weight.trim() && lastWeight) return;
  const button = input.closest('.set')?.querySelector<HTMLElement>('.set-check');
  if (button && button !== pressedCheck) toggleSet(button);
});

// The archived routines <details> keeps its state across list re-renders.
app.addEventListener('toggle', (event) => {
  const details = event.target as HTMLDetailsElement;
  if (details.classList.contains('rt-archived')) setArchivedOpen(details.open);
}, true);

function goWorkout(): void {
  // The active routine changed: resume or suggest a day of the new routine, not the old selection.
  go('fade', () => {
    resetDay();
    view = 'workout';
  });
}

app.addEventListener('click', async (event) => {
  const target = (event.target as HTMLElement).closest('button');
  if (!target) return;

  if (view === 'routines' && handleRoutinesClick(target, routinesContext())) return;

  if (target.dataset.action === 'edit-routine') {
    go('push', () => {
      resetRoutines(routinesState, editRoutine(data, activeRoutine(data).id));
      view = 'routines';
    });
    routineExit.opened();
  } else if (target.dataset.action === 'edit-exercise') {
    editExercise(target.dataset.exId!);
  } else if (target.dataset.action === 'progress-tab') {
    const tab = target.dataset.tab!;
    if (isProgress(tab) && tab !== view) { view = tab; render(); window.scrollTo(0, 0); }
  } else if (target.dataset.action === 'settings') {
    leaveRoutine(toggleSettings);
  } else if (target.dataset.action === 'bank-info') {
    const exercise = bankIfLoaded()?.byId.get(target.dataset.bank!);
    if (exercise) openTechnique(exercise);
  } else if (target.dataset.action === 'shop-item') {
    openShopItem(target.dataset.id!);
  } else if (target.dataset.action === 'shop-earn') {
    openEarnSheet();
  } else if (target.dataset.open) {
    const day = currentDay();
    if (day) chosen = { dayId: day.id, exerciseId: target.dataset.open };
    refocusExercises(true);
  } else if (target.dataset.pickDay) {
    pickDay(target);
  } else if (target.dataset.action === 'change-day') {
    changeDay();
  } else if (target.dataset.day) {
    if (target.dataset.day === selectedDayId) return;
    showStatsDay(target.dataset.day);
  } else if (target.dataset.check) {
    toggleSet(target);
  } else if (target.dataset.action === 'rest-add') {
    addRest();
  } else if (target.dataset.action === 'games') {
    openGames(restClock, { onFinished: countGame, style: celebrationStyle, completed: gamesDone, block: gamesBlock });
  } else if (target.dataset.action === 'rest-skip') {
    stopRest();
  } else if (target.dataset.action === 'delete-session') {
    void deleteSession(target);
  } else if (target.dataset.action === 'toggle-session' || target.dataset.action === 'toggle-exercise') {
    // History sessions and «Por entreno» exercises fold the same way; each remembers its own open rows.
    const set = target.dataset.action === 'toggle-session' ? openSessions : openExercises;
    const id = target.dataset.id!;
    const open = !set.delete(id);
    if (open) set.add(id);
    target.setAttribute('aria-expanded', String(open));
    target.closest('.session, .exp')?.classList.toggle('is-expanded', open);
    // A chart tip left showing would still be there when the row reopens.
    if (!open) {
      target.closest('.exp')?.querySelectorAll<HTMLElement>('.chart-tip').forEach((tip) => { tip.hidden = true; });
      target.closest('.exp')?.querySelector('.crosshair')?.classList.remove('on');
    }
  } else if (target.dataset.action === 'chart-metric') {
    const metric = target.dataset.metric === 'seconds' ? 'seconds' : 'count';
    if (metric === chartMetric) return;
    chartMetric = metric;
    // Only the chart card is redrawn, so the page keeps its place; without the entry animation, and with
    // focus back on the switch, so keyboard and screen reader users stay where they were.
    app.querySelector('main')?.classList.remove('enter');
    target.closest('.consistency')!.outerHTML = renderConsistency(data, chartMetric);
    app.querySelector<HTMLElement>(`.consistency [data-metric="${chartMetric}"]`)?.focus();
  } else if (target.dataset.action === 'edit-session') {
    openSessionEditor(sessionEditorContext(), target.dataset.id);
  } else if (target.dataset.action === 'add-session') {
    openSessionEditor(sessionEditorContext());
  } else if (target.dataset.action === 'set-add' || target.dataset.action === 'set-remove') {
    changeSetsToday(target.dataset.exId!, target.dataset.action === 'set-add' ? 1 : -1);
  } else if (target.dataset.action === 'note-open') {
    openNote(target);
  } else if (target.dataset.action === 'finish') {
    finishWorkout();
  } else if (target.dataset.action === 'finish-early') {
    void finishEarly();
  } else if (target.dataset.setting) {
    toggleSetting(target);
  } else if (target.dataset.action === 'wipe') {
    void wipeData();
  } else if (target.dataset.action === 'logout') {
    void signOut();
  } else if (target.dataset.action === 'change-password') {
    openPasswordSheet();
  } else if (target.dataset.action === 'character') {
    editCharacter();
  } else if (target.dataset.medal) {
    const medal = medalsFor(data).find(({ id }) => id === target.dataset.medal);
    if (medal) openSheet(medalSheet(medal));
  } else if (target.dataset.character !== undefined) {
    editCharacter(target.dataset.character === 'name');
  } else if (target.dataset.action === 'export') {
    void exportBackup();
  } else if (target.dataset.action === 'import') {
    if (!await askConfirm({
      title: '¿Importar una copia?',
      detail: 'Esto sustituye todos tus datos de la cuenta, también en la nube.',
      action: 'Importar',
    })) return;
    try {
      data = withBankNames(keepCharacter(migrate(await store.importJson()), data));
      syncSplash(data.character);
      applyTheme(data);
      resetDay();
      persist();
      render(true);
      showToast('Copia importada', `${data.sessions.length} entrenos`);
    } catch {
      alert('No se pudo leer el fichero.');
    }
  }
});

enableSwipeRows(app, '.swipe', '.swipe-card');
loadAccount(() => { if (view === 'settings' && !isSheetOpen()) render(); });
enableBuddies(() => data.character ?? DEFAULT_CHARACTER, () => data.characterName);
render();
// The bank is its own chunk: once it arrives, the name of the exercise in progress opens its «ficha técnica».
void loadBank().then((bank) => {
  // Exercises of the bank take its name (ids stay, so history and records keep going).
  if (adoptBankNames(data, bank)) { persist(); render(); return; }
  // «General» was drawn without the muscles of each exercise: now it can count sets per muscle.
  if (view === 'stats' && !isSheetOpen()) { render(); return; }
  for (const title of document.querySelectorAll<HTMLElement>('.exercise.is-open h3')) {
    if (title.querySelector('.ex-tech')) continue;
    const id = title.closest('.exercise')?.querySelector<HTMLElement>('[data-check]')?.dataset.check;
    if (id) title.innerHTML = exerciseTitle(id);
  }
}, () => { /* Offline before the chunk was cached: plain names. */ });
registerServiceWorker();
// With workouts saved, ask the browser not to clear them (Safari does after 7 days without a visit).
if (data.sessions.length) void keepStorage();

// The opening screen (index.html) animates on its own; once it has faded, take it out of the page. A tap skips it.
// The drawing may have changed with an update of the app: the next opening screen gets the current one.
syncSplash(data.character);
const splash = document.getElementById('splash');
if (splash) {
  splash.addEventListener('animationend', (event) => { if (event.target === splash) splash.remove(); });
  splash.addEventListener('pointerdown', () => splash.classList.add('is-skip'), { once: true });
  window.setTimeout(() => splash.remove(), 5200);
}
