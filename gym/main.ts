import '@fontsource-variable/archivo/wdth.css';
import '@fontsource-variable/montserrat';
import '../shared/base.css';
import './gym.css';
import { animate, dragToDismiss, navigate, pop, prefersReducedMotion, type NavKind } from '../shared/motion';
import { enableSwipeRows } from './swipe';
import { celebrate, type CelebrationStyle } from './celebrate';
import { closeGames, isGamesOpen, openGames, refreshGamesHeader, type RestClock } from './games/screen';
import type { GameId } from './games/state';
import { coinsFor, recordGame, shopItem } from './shop';
import { openBuySheet, renderShop } from './shop-view';
import { paintFor, paintStyle } from '../shared/color';
import { icon } from '../shared/icons';
import { escapeHtml } from '../shared/html';
import {
  findRecords, formatRestLabel, formatSet as formatRecord, historyItems, renderProgress, sessionDay, showChartTip, weekStreak,
} from './progress';
import { showToast } from '../shared/toast';
import { createStore } from '../shared/storage';
import { registerServiceWorker } from '../shared/pwa';
import {
  closeRoutinesMenu, handleRoutinesClick, mountRoutines, renderRoutines, resetRoutines, setArchivedOpen,
  type RoutinesContext, type RoutinesState,
} from './routines';
import { closeSheet, commitFocusedField } from './sheet';
import {
  activeRoutine, draftKey, exerciseName, FALLBACK_COLOR, findDay, hasProgress, migrate, nextDayId, syncDraft,
  type GymData, type RoutineDay, type RoutineExercise, type Session, type SetLog,
} from './data';
import { applyTheme, keepScreenOn, looks, primeSound, renderSettings, restFinished, saveSettings, settings, type GymSettings } from './settings';

const store = createStore<GymData>('gym', migrate({}));
let data: GymData = migrate(store.load());
let view: 'workout' | 'history' | 'stats' | 'routines' | 'shop' | 'settings' = 'workout';
const routinesState: RoutinesState = { screen: 'list' };
let selectedDayId: string | undefined = initialDayId();
let restEndsAt = 0;
let restTotal = 0;
let restTimer = 0;

const app = document.getElementById('app')!;
const themeMeta = document.querySelector<HTMLMetaElement>('meta[name="theme-color"]');

// Each section has its own tint in the side menu, as in Mis Viajes; Entreno takes the colour of the day.
// «Progreso» holds two tabs, the summary (`stats`) and the list of workouts (`history`).
const VIEWS = {
  workout: { label: 'Entreno', icon: icon('dumbbell'), tint: 'var(--day-from)' },
  routines: { label: 'Rutinas', icon: icon('list'), tint: '#6b8fa8' },
  stats: { label: 'Progreso', icon: icon('chart'), tint: '#ff8a5b' },
  shop: { label: 'Tienda', icon: icon('coin'), tint: '#d4a017' },
  settings: { label: 'Ajustes', icon: icon('settings'), tint: 'var(--muted)' },
};

applyTheme(data);

const drawerItem = (id: string, item: { label: string; icon: string; tint: string }) => `
  <button class="drawer-item" data-view="${id}" style="--tint:${item.tint}"><span class="drawer-icon">${item.icon}</span>${item.label}</button>`;

// Side menu with the views; «Ajustes» sits apart at the bottom. It lives outside #app so re-renders never cut its slide animation.
const drawer = document.createElement('div');
drawer.className = 'drawer';
drawer.inert = true;
drawer.innerHTML = `
  <div class="drawer-backdrop" data-close></div>
  <nav class="drawer-panel" id="drawer-panel" role="dialog" aria-modal="true" aria-label="Secciones" tabindex="-1">
    ${Object.entries(VIEWS).filter(([id]) => id !== 'settings').map(([id, item]) => drawerItem(id, item)).join('')}
    <div class="drawer-foot">${drawerItem('settings', VIEWS.settings)}</div>
  </nav>`;
document.body.appendChild(drawer);

// Swipe the menu back to the left to close it, from the panel or the dimmed area beside it.
dragToDismiss({
  panel: drawer.querySelector<HTMLElement>('.drawer-panel')!,
  handle: drawer,
  backdrop: drawer.querySelector<HTMLElement>('.drawer-backdrop')!,
  axis: 'x',
  direction: -1,
  isOpen: () => drawer.classList.contains('open'),
  onDismiss: closeDrawer,
});

// The side-menu entry the current view belongs to: History is a tab of «Progreso».
const menuView = (): Exclude<typeof view, 'history'> => (view === 'history' ? 'stats' : view);

function updateDrawer(): void {
  drawer.querySelectorAll<HTMLElement>('[data-view]').forEach((item) => {
    if (item.dataset.view === menuView()) item.setAttribute('aria-current', 'page');
    else item.removeAttribute('aria-current');
  });
}

function openDrawer(): void {
  drawer.inert = false;
  drawer.classList.add('open');
  app.querySelector('.menu-btn')?.setAttribute('aria-expanded', 'true');
  drawer.querySelector<HTMLElement>('[aria-current="page"]')?.focus();
}

function closeDrawer(): void {
  drawer.classList.remove('open');
  drawer.inert = true;
  const button = app.querySelector<HTMLElement>('.menu-btn');
  button?.setAttribute('aria-expanded', 'false');
  button?.focus();
}

drawer.addEventListener('click', (event) => {
  const target = event.target as HTMLElement;
  if (target.closest('[data-close]')) {
    closeDrawer();
    return;
  }
  const item = target.closest<HTMLElement>('[data-view]');
  if (!item) return;
  // Choosing «Rutinas» again from the editor goes back to the list.
  const changed = item.dataset.view !== view || (view === 'routines' && routinesState.screen !== 'list');
  view = item.dataset.view as typeof view;
  if (changed) {
    resetRoutines(routinesState);
    render(true);
    window.scrollTo(0, 0);
  }
  closeDrawer();
});

document.addEventListener('keydown', (event) => {
  if (event.key !== 'Escape') return;
  // One layer per press, topmost first: rest games, drawer, then bottom sheet, then the ⋯ menu of a routine.
  if (isGamesOpen()) {
    closeGames();
  } else if (drawer.classList.contains('open')) {
    closeDrawer();
  } else if (closeSheet()) {
    // Closed.
  } else if (view === 'routines') {
    const menuRoutineId = closeRoutinesMenu();
    if (!menuRoutineId) return;
    render();
    app.querySelector<HTMLElement>(`[data-action="rt-menu"][data-id="${CSS.escape(menuRoutineId)}"]`)?.focus();
  }
});

// Resume the workout in progress, if any; otherwise suggest the next day in the routine.
function initialDayId(): string | undefined {
  const routine = activeRoutine(data);
  const draft = Object.values(data.drafts).find((item) => item.routineId === routine.id && hasProgress(item) && findDay(data, routine.id, item.dayId));
  return draft?.dayId ?? nextDayId(data);
}

function currentDay(): RoutineDay | undefined {
  const routine = activeRoutine(data);
  const day = findDay(data, routine.id, selectedDayId ?? '') ?? routine.days[0];
  // A stale selection (day removed, routine switched) is replaced so a tab shows as active.
  if (day && day.id !== selectedDayId) selectedDayId = day.id;
  return day;
}

// Sets of an exercise from the most recent saved session that logged it, in any routine.
function lastSetsFor(exerciseId: string): SetLog[] | undefined {
  for (let i = data.sessions.length - 1; i >= 0; i--) {
    const sets = data.sessions[i].entries[exerciseId];
    if (sets?.some((set) => set.weight || set.reps)) return sets;
  }
  return undefined;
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
  syncDraft(draft, day);
  return draft;
}

function persist(): void {
  store.save(data);
}

function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString('es-ES', { weekday: 'short', day: 'numeric', month: 'short' });
}

// "60 kg · 8/8/7" when every set used the same weight, "60×8 · 55×8" otherwise.
function formatSets(sets: SetLog[]): string {
  const filled = sets.filter((set) => set.weight || set.reps);
  const weights = new Set(filled.map((set) => set.weight));
  if (weights.size === 1 && filled[0].weight) {
    return `${filled[0].weight} kg · ${filled.map((set) => set.reps || '–').join('/')}`;
  }
  return filled.map((set) => `${set.weight || '–'}×${set.reps || '–'}`).join(' · ');
}

// Double progression: every set at the top of the rep range means it is time to add weight.
function shouldRaiseWeight(exercise: RoutineExercise, previous?: SetLog[]): boolean {
  const top = Number(exercise.reps.split('-').at(-1));
  return !!previous && previous.length >= exercise.sets && previous.every((set) => Number(set.reps) >= top);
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

const RING_RADIUS = 32;
const RING_LENGTH = 2 * Math.PI * RING_RADIUS;

function ringOffset(done: number, total: number): number {
  return RING_LENGTH * (1 - (total ? done / total : 0));
}

function renderRing(done: number, total: number): string {
  const radius = RING_RADIUS;
  const length = RING_LENGTH;
  const offset = ringOffset(done, total);
  return `
    <div class="ring" role="img" aria-label="${done} de ${total} series">
      <svg viewBox="0 0 74 74">
        <circle class="track" cx="37" cy="37" r="${radius}" />
        <circle class="value" cx="37" cy="37" r="${radius}" stroke-dasharray="${length}" stroke-dashoffset="${offset}" />
      </svg>
      <div class="ring-label"><div>${done}/${total}<small>series</small></div></div>
    </div>`;
}

function renderHero(day: RoutineDay): string {
  const { done, total } = dayProgress();
  const isToday = day.id === nextDayId(data);
  return `
    <section class="hero" style="--i:0">
      <div class="hero-row">
        <div>
          <h2>${escapeHtml(day.name)}</h2>
          <p class="hero-focus">${escapeHtml(day.focus)}</p>
          <div class="hero-chips">
            <span>${day.exercises.length} ejercicios</span>
            ${isToday ? '<span>Toca hoy</span>' : ''}
          </div>
        </div>
        ${renderRing(done, total)}
      </div>
    </section>`;
}

function renderExercise(exercise: RoutineExercise, position: number, sets: SetLog[], previous?: SetLog[]): string {
  const name = exerciseName(data, exercise.exerciseId);
  const exId = escapeHtml(exercise.exerciseId);
  const complete = sets.every((set) => set.done);
  const rows = sets.map((set, index) => {
    const prev = previous?.[index];
    const label = `serie ${index + 1} de ${escapeHtml(name)}`;
    return `
      <div class="set ${set.done ? 'done' : ''}">
        <span class="set-num">${index + 1}</span>
        <input inputmode="decimal" placeholder="${escapeHtml(prev?.weight || 'kg')}" value="${escapeHtml(set.weight)}"
               data-ex="${exId}" data-set="${index}" data-field="weight" aria-label="Peso, ${label}" />
        <input inputmode="numeric" placeholder="${escapeHtml(prev?.reps || 'reps')}" value="${escapeHtml(set.reps)}"
               data-ex="${exId}" data-set="${index}" data-field="reps" aria-label="Repeticiones, ${label}" />
        <button class="set-check" data-check="${exId}" data-set="${index}" aria-pressed="${set.done}" aria-label="Hecha: ${label}">${icon('check')}</button>
      </div>`;
  }).join('');

  return `
    <section class="card exercise ${complete ? 'complete' : ''}" style="--i:${position + 1}">
      <div class="ex-head">
        <span class="ex-num" data-num="${String(position + 1).padStart(2, '0')}">${complete ? icon('check') : String(position + 1).padStart(2, '0')}</span>
        <div class="ex-title">
          <h3>${escapeHtml(name)}</h3>
          <p>${escapeHtml(exercise.notes ?? '')}</p>
        </div>
        <span class="ex-target">${exercise.sets} × ${escapeHtml(exercise.reps)}</span>
      </div>
      <div class="ex-tags">
        <span class="tag">${icon('timer')} ${formatRestLabel(exercise.restSeconds)} min</span>
        ${previous ? `<span class="tag">Última: ${escapeHtml(formatSets(previous))}</span>` : ''}
        ${shouldRaiseWeight(exercise, previous) ? `<span class="tag tag-raise">${icon('arrowUp')} Sube el peso</span>` : ''}
      </div>
      <div class="set set-head"><span></span><span>kg</span><span>reps</span><span></span></div>
      ${rows}
    </section>`;
}

function renderWorkout(): string {
  const day = currentDay();
  const empty = `<div class="card empty">${icon('dumbbell')}Esta rutina aún no tiene ejercicios
    <button class="btn btn-primary empty-action" data-action="edit-routine">Editar rutina</button></div>`;
  if (!day) return empty;
  const draft = ensureDraft(day);
  if (day.exercises.length === 0) return renderHero(day) + empty;
  return `
    ${renderHero(day)}
    <div class="exercises">
      ${day.exercises
        .map((exercise, position) => renderExercise(exercise, position, draft.entries[exercise.exerciseId], lastSetsFor(exercise.exerciseId)))
        .join('')}
    </div>`;
}

// «Resumen | Historial» under the title of «Progreso».
function progressTabs(): string {
  const tab = (id: 'stats' | 'history', label: string): string =>
    `<button type="button" class="seg-tab" role="tab" data-action="progress-tab" data-tab="${id}" aria-selected="${view === id}">${label}</button>`;
  return `<div class="seg" role="tablist" aria-label="Progreso">${tab('stats', 'Resumen')}${tab('history', 'Historial')}</div>`;
}

function renderStats(): string {
  const streak = weekStreak(data.sessions);
  const days = activeRoutine(data).days;
  return `
    <div class="history stats-view">
      <div class="stats">
        <div class="stat" style="${escapeHtml(paintStyle(days[0]?.color ?? FALLBACK_COLOR))}"><b>${data.sessions.length}</b><span>entrenos en total</span></div>
        <div class="stat" style="${escapeHtml(paintStyle(days[2]?.color ?? FALLBACK_COLOR))}"><b>${streak}</b><span>${streak === 1 ? 'semana seguida' : 'semanas seguidas'}</span></div>
      </div>
      ${renderProgress(data, currentDay())}
    </div>`;
}

function renderHistory(): string {
  const sessions = [...data.sessions].reverse();

  const list = sessions.length === 0
    ? `<div class="card empty">${icon('dumbbell')}Aún no hay entrenos guardados.<br>¡El primero cuenta doble!</div>`
    : sessions.map((session) => {
      const day = sessionDay(data, session);
      const items = historyItems(data, session)
        .map((item) => `<li><span>${escapeHtml(item.name)}</span><span>${escapeHtml(formatSets(item.sets))}</span></li>`)
        .join('');
      // Swiping the card to the left uncovers «Borrar» behind it.
      return `
        <div class="swipe">
          <button class="swipe-action" data-action="delete-session" data-id="${escapeHtml(session.id)}"
                  aria-label="Borrar entreno: ${escapeHtml(day.name)}, ${formatDate(session.date)}">${icon('trash')}<span>Borrar</span></button>
          <section class="card session swipe-card" style="--c:${escapeHtml(day.color)}">
            <div class="session-head">
              <h3><i class="dot"></i>${escapeHtml(day.name)}</h3>
              <span class="session-date">${formatDate(session.date)}</span>
            </div>
            <ul>${items}</ul>
          </section>
        </div>`;
    }).join('');

  return `
    <div class="history">${list}</div>`;
}

interface BottomState {
  mode: 'rest' | 'progress' | 'complete';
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
      html: `<div class="progress"><span class="rest-time">${time}</span><br>Descanso</div>
             <button class="btn-ghost btn-play" data-action="games">Jugar</button>
             <button class="btn-ghost" data-action="rest-add">+15 s</button>
             <button class="btn-ghost" data-action="rest-skip">Saltar</button>`,
    };
  }
  // «Terminar» only appears once every set is ticked, so a stray tap cannot close a half-done workout.
  const complete = total > 0 && done === total;
  return {
    mode: complete ? 'complete' : 'progress',
    percent: total ? (done / total) * 100 : 0,
    html: `<div class="progress"><strong>${escapeHtml(currentDay()?.name ?? '')}</strong><span class="series-count">${done}/${total} series</span></div>
           ${complete ? '<button class="btn-finish" data-action="finish">Terminar</button>' : ''}`,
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
    bottomMode = state.mode;
    inner.innerHTML = state.html;
    if (!firstFill) animate(inner, [{ opacity: 0, transform: 'translateY(6px)' }, { opacity: 1, transform: 'none' }], { duration: 220 });
    return;
  }

  if (state.mode === 'rest') {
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

function updateRing(): void {
  const { done, total } = dayProgress();
  const value = app.querySelector<SVGCircleElement>('.ring .value');
  const label = app.querySelector('.ring-label > div');
  value?.setAttribute('stroke-dashoffset', String(ringOffset(done, total)));
  app.querySelector('.ring')?.setAttribute('aria-label', `${done} de ${total} series`);
  if (label) {
    label.innerHTML = `${done}/${total}<small>series</small>`;
    animate(label, [{ transform: 'scale(1.12)' }, { transform: 'scale(1)' }], { duration: 260 });
  }
}

function render(animateEntry = false): void {
  // A routine-name field still focused would lose its edit when the markup below replaces it.
  commitFocusedField(app);
  applyDayColor();
  const suggested = nextDayId(data);
  const days = activeRoutine(data).days;
  const dayTabs = days.map((day) => `
    <button class="day-tab ${day.id === selectedDayId ? 'active' : ''}" style="--c:${escapeHtml(day.color)}" data-day="${escapeHtml(day.id)}"
            aria-pressed="${day.id === selectedDayId}">
      ${day.id === suggested ? '<span class="today-badge">Hoy</span>' : ''}
      <strong>${escapeHtml(day.shortName ?? day.name)}</strong>
    </button>`).join('');

  const content = {
    workout: renderWorkout, history: renderHistory, stats: renderStats,
    routines: () => renderRoutines(routinesState, data),
    shop: () => renderShop(data),
    settings: () => renderSettings(data),
  }[view]();
  updateDrawer();

  // The title opens the side menu with the three views; the current one is named on the right.
  app.innerHTML = `
    <header class="top">
      <div class="top-inner">
        <div class="top-row">
          <button class="menu-btn" data-action="menu" aria-label="Abrir menú" aria-haspopup="dialog"
                  aria-expanded="false" aria-controls="drawer-panel">${icon('menu')}</button>
          <h1 class="top-title">${VIEWS[menuView()].label}</h1>
        </div>
        ${view === 'stats' || view === 'history' ? progressTabs() : ''}
        ${(view === 'workout' || view === 'stats') && days.length ? `<div class="days">${dayTabs}</div>` : ''}
      </div>
    </header>
    <main class="container ${animateEntry ? 'enter' : ''}">${content}</main>
    ${view !== 'workout' ? '' : `<footer class="bottom" id="bottom">
      <div class="bar"><div id="bar-fill"></div></div>
      <div class="bottom-inner" id="bottom-inner"></div>
    </footer>`}`;
  bottomMode = '';
  refreshBottom();
  mountRoutines(view === 'routines' ? app : null, routinesContext());
  void keepScreenOn(view === 'workout');
}

// Moves to another screen with an iOS-style transition; without View Transitions it falls back to the entry animation.
function go(kind: NavKind, change: () => void, scrollTop = true): void {
  navigate(kind, (animated) => {
    change();
    render(!animated);
    if (scrollTop) window.scrollTo(0, 0);
  });
}

function routinesContext(): RoutinesContext {
  return { data, state: routinesState, persist, rerender: render, goWorkout };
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
  const previous = lastSetsFor(exercise.exerciseId)?.[index];
  // Ticking an empty set copies last session's values: the usual "same as last time" case.
  if (!log.done && !log.weight && !log.reps && previous) {
    log.weight = previous.weight;
    log.reps = previous.reps;
  }
  log.done = !log.done;
  persist();

  const row = button.closest('.set')!;
  row.classList.toggle('done', log.done);
  button.setAttribute('aria-pressed', String(log.done));
  row.querySelector<HTMLInputElement>('[data-field="weight"]')!.value = log.weight;
  row.querySelector<HTMLInputElement>('[data-field="reps"]')!.value = log.reps;
  if (log.done) pop(button);

  const card = button.closest('.exercise')!;
  const complete = sets.every((set) => set.done);
  if (card.classList.contains('complete') !== complete) {
    card.classList.toggle('complete', complete);
    const number = card.querySelector<HTMLElement>('.ex-num')!;
    number.innerHTML = complete ? icon('check') : number.dataset.num!;
    pop(number);
  }

  updateRing();
  if (log.done) {
    primeSound();
    startRest(exercise.restSeconds);
  }
  else refreshBottom();
}

// Rest games this workout already finished, or undefined with no workout open (then nothing locks).
const gamesDone = (): GameId[] | undefined => {
  const day = currentDay();
  const draft = day && data.drafts[draftKey(activeRoutine(data).id, day.id)];
  return draft ? draft.games ?? [] : undefined;
};

const celebrationStyle = (): CelebrationStyle => looks(data).celebration as CelebrationStyle;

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

function finishWorkout(): void {
  const day = currentDay();
  if (!day) return;
  const routineId = activeRoutine(data).id;
  const draft = ensureDraft(day);
  const { done, total } = dayProgress();
  if (done < total) return;
  const dayExercises = new Set(day.exercises.map((exercise) => exercise.exerciseId));
  const entries = Object.fromEntries(Object.entries(draft.entries).filter(([id]) => dayExercises.has(id)));
  const coins = coinsFor(draft);
  data.sessions = [...data.sessions, {
    ...draft, entries, routineId, dayId: day.id, day: { name: day.name, color: day.color }, date: new Date().toISOString(), coins,
  }];
  delete data.drafts[draftKey(routineId, day.id)];
  stopRest();
  go('fade', () => {
    selectedDayId = nextDayId(data);
    view = 'history';
    persist();
  });
  // A finished workout deserves fireworks: the day's colour leads, the rest of the routine joins in.
  celebrate([day.color, day.color, ...activeRoutine(data).days.map((item) => item.color)], { style: celebrationStyle() });
  if (settings.vibrate) navigator.vibrate?.([30, 60, 30, 60, 60]);
  showToast(coins === 2 ? '¡Entreno y bloque completos!' : 'Entreno guardado', `${day.name} · ${done} ${done === 1 ? 'serie' : 'series'} · +${coins} ${coins === 1 ? 'moneda' : 'monedas'}`, { color: day.color });

  const records = findRecords(data).filter((record) => record.sessionId === draft.id);
  if (records.length) {
    const title = records.length === 1 ? '¡Nuevo récord!' : `¡${records.length} récords nuevos!`;
    const detail = records.map((record) => `${record.exercise.name} ${formatRecord(record.point)}`).join(' · ');
    showToast(title, detail, { color: day.color, icon: icon('trophy') });
  }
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
  const key = button.dataset.setting as 'vibrate' | 'sound' | 'keepAwake';
  settings[key] = !settings[key];
  saveSettings();
  button.setAttribute('aria-checked', String(settings[key]));
  if (key === 'vibrate' && settings.vibrate) navigator.vibrate?.(40);
  if (key === 'sound' && settings.sound) primeSound();
}

// Takes a session out of the history, with «Deshacer» in the toast to put it back where it was.
function deleteSession(button: HTMLElement): void {
  const index = data.sessions.findIndex((session) => session.id === button.dataset.id);
  if (index < 0) return;
  const [removed] = data.sessions.splice(index, 1);
  selectedDayId = initialDayId();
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
      [{ height: `${height}px`, opacity: 1 }, { height: '0px', opacity: 0, marginBottom: '-12px' }],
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
        selectedDayId = initialDayId();
        persist();
        render();
      },
    },
  });
}

function wipeData(): void {
  if (!confirm('¿Borrar todos los entrenos, rutinas y ejercicios de este móvil? No se puede deshacer. Si quieres conservarlos, exporta antes una copia.')) return;
  data = migrate({});
  applyTheme(data);
  selectedDayId = initialDayId();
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

// Filling a set ticks it: once the field loses focus with reps written (and a weight, unless the
// exercise had none last time), it counts as done and the rest timer starts, as if ✓ had been tapped.
// It runs on «change», not while typing, so moving from kg to reps does not tick a half-filled set.
app.addEventListener('change', (event) => {
  const input = event.target as HTMLInputElement;
  const { ex, set } = input.dataset;
  if (!ex || set === undefined || !input.dataset.field) return;
  const day = currentDay();
  const log = day && ensureDraft(day).entries[ex]?.[Number(set)];
  if (!log || log.done || !log.reps.trim()) return;
  const lastWeight = lastSetsFor(ex)?.[Number(set)]?.weight;
  if (!log.weight.trim() && lastWeight) return;
  const button = input.closest('.set')?.querySelector<HTMLElement>('.set-check');
  if (button) toggleSet(button);
});

// The archived routines <details> keeps its state across list re-renders.
app.addEventListener('toggle', (event) => {
  const details = event.target as HTMLDetailsElement;
  if (details.classList.contains('rt-archived')) setArchivedOpen(details.open);
}, true);

function goWorkout(): void {
  // The active routine changed: resume or suggest a day of the new routine, not the old selection.
  go('fade', () => {
    selectedDayId = initialDayId();
    view = 'workout';
  });
}

app.addEventListener('click', async (event) => {
  const target = (event.target as HTMLElement).closest('button');
  if (!target) return;

  if (view === 'routines' && handleRoutinesClick(target, routinesContext())) return;

  if (target.dataset.action === 'edit-routine') {
    go('push', () => {
      resetRoutines(routinesState, { screen: 'edit', routineId: activeRoutine(data).id });
      view = 'routines';
    });
  } else if (target.dataset.action === 'progress-tab') {
    const tab = target.dataset.tab === 'history' ? 'history' : 'stats';
    if (tab !== view) { view = tab; render(); }
  } else if (target.dataset.action === 'menu') {
    openDrawer();
  } else if (target.dataset.action === 'shop-buy') {
    openBuySheet(data, target.dataset.id!, (item) => {
      persist();
      // A choice kept from before (say, after restoring an older backup) applies again as soon as it is owned.
      applyTheme(data);
      render();
      showToast('¡Es tuyo!', `${item.name} · ya puedes usarlo`, { icon: icon('coin') });
    });
  } else if (target.dataset.action === 'shop-try') {
    tryItem(target.dataset.id!);
  } else if (target.dataset.action === 'shop-use') {
    const palette = shopItem(target.dataset.id!)?.kind === 'palette';
    go('push', () => {
      resetRoutines(routinesState);
      view = palette ? 'routines' : 'settings';
    });
  } else if (target.dataset.day) {
    if (target.dataset.day === selectedDayId) return;
    // Days are siblings: the new one slides in from the side of its tab.
    const days = activeRoutine(data).days;
    const from = days.findIndex((day) => day.id === selectedDayId);
    const to = days.findIndex((day) => day.id === target.dataset.day);
    const dayId = target.dataset.day;
    go(to > from ? 'next' : 'prev', () => { selectedDayId = dayId; }, false);
  } else if (target.dataset.check) {
    toggleSet(target);
  } else if (target.dataset.action === 'rest-add') {
    addRest();
  } else if (target.dataset.action === 'games') {
    openGames(restClock, { onFinished: countGame, style: celebrationStyle, completed: gamesDone });
  } else if (target.dataset.action === 'rest-skip') {
    stopRest();
  } else if (target.dataset.action === 'delete-session') {
    deleteSession(target);
  } else if (target.dataset.action === 'finish') {
    finishWorkout();
  } else if (target.dataset.setting) {
    toggleSetting(target);
  } else if (target.dataset.action === 'wipe') {
    wipeData();
  } else if (target.dataset.action === 'export') {
    store.exportJson(data);
  } else if (target.dataset.action === 'import') {
    try {
      data = migrate(await store.importJson());
      applyTheme(data);
      selectedDayId = initialDayId();
      persist();
      render(true);
      showToast('Copia importada', `${data.sessions.length} entrenos`);
    } catch {
      alert('No se pudo leer el fichero.');
    }
  }
});

enableSwipeRows(app, '.swipe', '.swipe-card');
render();
registerServiceWorker();

// The opening screen (index.html) animates on its own; once it has faded, take it out of the page.
const splash = document.getElementById('splash');
if (splash) {
  splash.addEventListener('animationend', (event) => { if (event.target === splash) splash.remove(); });
  window.setTimeout(() => splash.remove(), 3500);
}
