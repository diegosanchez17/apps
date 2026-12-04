import '@fontsource-variable/archivo/wdth.css';
import '../shared/base.css';
import './gym.css';
import { animate, pop } from '../shared/motion';
import { paintFor, paintStyle } from '../shared/color';
import { icon } from '../shared/icons';
import { escapeHtml } from '../shared/html';
import { findRecords, formatSet as formatRecord, renderProgress, showChartTip, weekStreak } from './progress';
import { showToast } from '../shared/toast';
import { createStore } from '../shared/storage';
import { registerServiceWorker } from '../shared/pwa';
import { ROUTINE, type Day, type Exercise } from './routine';

interface SetLog {
  weight: string;
  reps: string;
  done: boolean;
}

interface Session {
  id: string;
  date: string;
  dayId: string;
  entries: Record<string, SetLog[]>;
  demo?: boolean;
}

interface GymData {
  sessions: Session[];
  // One in-progress workout per day, so switching day tabs never loses what was typed.
  drafts: Record<string, Session>;
  draft?: Session | null;  // Legacy single draft, migrated into drafts.
}

const store = createStore<GymData>('gym', { sessions: [], drafts: {} });
let data = normalize(store.load());
let view: 'workout' | 'history' | 'stats' = 'workout';
let selectedDayId = initialDayId();
let restEndsAt = 0;
let restTotal = 0;
let restTimer = 0;

const app = document.getElementById('app')!;
const themeMeta = document.querySelector<HTMLMetaElement>('meta[name="theme-color"]');

const VIEWS = {
  workout: { label: 'Entreno', icon: icon('dumbbell') },
  history: { label: 'Historial', icon: icon('calendar') },
  stats: { label: 'Estadísticas', icon: icon('chart') },
};

// Side menu with the three views. It lives outside #app so re-renders never cut its slide animation.
const drawer = document.createElement('div');
drawer.className = 'drawer';
drawer.inert = true;
drawer.innerHTML = `
  <div class="drawer-backdrop" data-close></div>
  <nav class="drawer-panel" id="drawer-panel" role="dialog" aria-modal="true" aria-label="Secciones" tabindex="-1">
    <p class="drawer-title">Gimnasio</p>
    ${Object.entries(VIEWS).map(([id, item]) => `
      <button class="drawer-item" data-view="${id}">${item.icon}${item.label}</button>`).join('')}
  </nav>`;
document.body.appendChild(drawer);

function updateDrawer(): void {
  drawer.querySelectorAll<HTMLElement>('[data-view]').forEach((item) => {
    if (item.dataset.view === view) item.setAttribute('aria-current', 'page');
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
  const changed = item.dataset.view !== view;
  view = item.dataset.view as typeof view;
  if (changed) {
    render(true);
    window.scrollTo(0, 0);
  }
  closeDrawer();
});

document.addEventListener('keydown', (event) => {
  if (event.key === 'Escape' && drawer.classList.contains('open')) closeDrawer();
});

function normalize(loaded: GymData): GymData {
  // Sample sessions from the first mockup are not real training data.
  const sessions = (loaded.sessions ?? []).filter((session) => !session.demo);
  const drafts = { ...(loaded.drafts ?? {}) };
  if (loaded.draft) drafts[loaded.draft.dayId] ??= loaded.draft;
  return { sessions, drafts };
}

function hasProgress(session: Session): boolean {
  return Object.values(session.entries).flat().some((set) => set.done || set.weight || set.reps);
}

// Resume the workout in progress, if any; otherwise suggest the next day in the routine.
function initialDayId(): string {
  return Object.values(data.drafts).find(hasProgress)?.dayId ?? nextDayId();
}

function findDay(dayId: string): Day | undefined {
  return ROUTINE.find((day) => day.id === dayId);
}

function nextDayId(): string {
  const last = data.sessions.at(-1);
  const index = last ? ROUTINE.findIndex((day) => day.id === last.dayId) : -1;
  return ROUTINE[(index + 1) % ROUTINE.length].id;
}

function currentDay(): Day {
  return findDay(selectedDayId) ?? ROUTINE[0];
}

function lastSessionFor(dayId: string): Session | undefined {
  return [...data.sessions].reverse().find((session) => session.dayId === dayId);
}

function ensureDraft(): Session {
  const day = currentDay();
  const draft = data.drafts[day.id] ??= {
    id: crypto.randomUUID(),
    date: new Date().toISOString(),
    dayId: day.id,
    entries: {},
  };
  // Make sure every exercise of the day has its rows, also for drafts saved before a routine change.
  for (const exercise of day.exercises) {
    draft.entries[exercise.id] ??= Array.from({ length: exercise.sets }, () => ({ weight: '', reps: '', done: false }));
  }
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
function shouldRaiseWeight(exercise: Exercise, previous?: SetLog[]): boolean {
  const top = Number(exercise.reps.split('-').at(-1));
  return !!previous && previous.length >= exercise.sets && previous.every((set) => Number(set.reps) >= top);
}

function dayProgress(): { done: number; total: number } {
  const sets = currentDay().exercises.flatMap((exercise) => ensureDraft().entries[exercise.id]);
  return { done: sets.filter((set) => set.done).length, total: sets.length };
}

function applyDayColor(): void {
  // The history view invites to the next workout, so it takes that day's colour.
  const color = view === 'history' ? findDay(nextDayId())!.color : currentDay().color;
  const paint = paintFor(color);
  const root = document.documentElement.style;
  root.setProperty('--day', color);
  root.setProperty('--day-on', paint.on);
  root.setProperty('--day-from', paint.from);
  root.setProperty('--day-to', paint.to);
  themeMeta?.setAttribute('content', color);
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

function renderHero(): string {
  const day = currentDay();
  const { done, total } = dayProgress();
  const isToday = day.id === nextDayId();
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

function renderExercise(exercise: Exercise, position: number, sets: SetLog[], previous?: SetLog[]): string {
  const complete = sets.every((set) => set.done);
  const rows = sets.map((set, index) => {
    const prev = previous?.[index];
    const label = `serie ${index + 1} de ${escapeHtml(exercise.name)}`;
    return `
      <div class="set ${set.done ? 'done' : ''}">
        <span class="set-num">${index + 1}</span>
        <input inputmode="decimal" placeholder="${escapeHtml(prev?.weight || 'kg')}" value="${escapeHtml(set.weight)}"
               data-ex="${exercise.id}" data-set="${index}" data-field="weight" aria-label="Peso, ${label}" />
        <input inputmode="numeric" placeholder="${escapeHtml(prev?.reps || 'reps')}" value="${escapeHtml(set.reps)}"
               data-ex="${exercise.id}" data-set="${index}" data-field="reps" aria-label="Repeticiones, ${label}" />
        <button class="set-check" data-check="${exercise.id}" data-set="${index}" aria-pressed="${set.done}" aria-label="Hecha: ${label}">${icon('check')}</button>
      </div>`;
  }).join('');

  return `
    <section class="card exercise ${complete ? 'complete' : ''}" style="--i:${position + 1}">
      <div class="ex-head">
        <span class="ex-num" data-num="${String(position + 1).padStart(2, '0')}">${complete ? icon('check') : String(position + 1).padStart(2, '0')}</span>
        <div class="ex-title">
          <h3>${escapeHtml(exercise.name)}</h3>
          <p>${escapeHtml(exercise.notes ?? '')}</p>
        </div>
        <span class="ex-target">${exercise.sets} × ${escapeHtml(exercise.reps)}</span>
      </div>
      <div class="ex-tags">
        <span class="tag">${icon('timer')} ${exercise.restSeconds >= 150 ? '2-3 min' : '1-1:30 min'}</span>
        ${previous ? `<span class="tag">Última: ${escapeHtml(formatSets(previous))}</span>` : ''}
        ${shouldRaiseWeight(exercise, previous) ? `<span class="tag tag-raise">${icon('arrowUp')} Sube el peso</span>` : ''}
      </div>
      <div class="set set-head"><span></span><span>kg</span><span>reps</span><span></span></div>
      ${rows}
    </section>`;
}

function renderWorkout(): string {
  const day = currentDay();
  const draft = ensureDraft();
  const previous = lastSessionFor(day.id);
  return `
    ${renderHero()}
    <div class="exercises">
      ${day.exercises
        .map((exercise, position) => renderExercise(exercise, position, draft.entries[exercise.id], previous?.entries[exercise.id]))
        .join('')}
    </div>`;
}

function renderStats(): string {
  const streak = weekStreak(data.sessions);
  return `
    <div class="history stats-view">
      <div class="stats">
        <div class="stat" style="${paintStyle(ROUTINE[0].color)}"><b>${data.sessions.length}</b><span>entrenos en total</span></div>
        <div class="stat" style="${paintStyle(ROUTINE[2].color)}"><b>${streak}</b><span>${streak === 1 ? 'semana seguida' : 'semanas seguidas'}</span></div>
      </div>
      ${renderProgress(currentDay(), data.sessions)}
    </div>`;
}

function renderHistory(): string {
  const sessions = [...data.sessions].reverse();

  const list = sessions.length === 0
    ? `<div class="card empty">${icon('dumbbell')}Aún no hay entrenos guardados.<br>¡El primero cuenta doble!</div>`
    : sessions.map((session) => {
      const day = findDay(session.dayId);
      const items = (day?.exercises ?? [])
        .filter((exercise) => session.entries[exercise.id]?.some((set) => set.weight || set.reps))
        .map((exercise) => `<li><span>${escapeHtml(exercise.name)}</span><span>${escapeHtml(formatSets(session.entries[exercise.id]))}</span></li>`)
        .join('');
      return `
        <section class="card session" style="--c:${day?.color ?? 'var(--muted)'}">
          <div class="session-head">
            <h3><i class="dot"></i>${escapeHtml(day?.name ?? 'Día eliminado')}</h3>
            <span class="session-date">${formatDate(session.date)}</span>
          </div>
          <ul>${items}</ul>
        </section>`;
    }).join('');

  return `
    <div class="history">
      <section class="card backup">
        <h3>Copia de seguridad</h3>
        <p>Tus datos se guardan solo en este móvil. Exporta de vez en cuando.</p>
        <div class="backup-actions">
          <button class="btn" data-action="export">${icon('download')} Exportar</button>
          <button class="btn" data-action="import">${icon('upload')} Importar</button>
        </div>
      </section>
      ${list}
    </div>`;
}

interface BottomState {
  mode: 'history' | 'rest' | 'progress';
  percent: number;
  html: string;
  time?: string;
}

function formatRest(seconds: number): string {
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;
}

function bottomState(): BottomState {
  if (view !== 'workout') {
    const next = findDay(nextDayId())!;
    return {
      mode: 'history',
      percent: 0,
      html: `<div class="progress"><strong>Próximo: ${escapeHtml(next.name)}</strong>${escapeHtml(next.focus)}</div>
             <button class="btn-finish" data-action="train-next">Entrenar</button>`,
    };
  }

  const { done, total } = dayProgress();
  const rest = Math.max(0, Math.ceil((restEndsAt - Date.now()) / 1000));
  if (rest > 0) {
    const time = formatRest(rest);
    return {
      mode: 'rest',
      percent: (1 - rest / restTotal) * 100,
      time,
      html: `<div class="progress"><span class="rest-time">${time}</span><br>Descanso</div>
             <button class="btn-ghost" data-action="rest-add">+15 s</button>
             <button class="btn-ghost" data-action="rest-skip">Saltar</button>`,
    };
  }
  return {
    mode: 'progress',
    percent: total ? (done / total) * 100 : 0,
    html: `<div class="progress"><strong>${escapeHtml(currentDay().name)}</strong><span class="series-count">${done}/${total} series</span></div>
           <button class="btn-finish" data-action="finish" ${done === 0 ? 'disabled' : ''}>Terminar</button>`,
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
  footer.classList.toggle('no-bar', state.mode === 'history');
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
  } else if (state.mode === 'progress') {
    const { done, total } = dayProgress();
    inner.querySelector('.series-count')!.textContent = `${done}/${total} series`;
    inner.querySelector<HTMLButtonElement>('[data-action="finish"]')!.disabled = done === 0;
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
  applyDayColor();
  const suggested = nextDayId();
  const dayTabs = ROUTINE.map((day) => `
    <button class="day-tab ${day.id === selectedDayId ? 'active' : ''}" style="--c:${day.color}" data-day="${day.id}"
            aria-pressed="${day.id === selectedDayId}">
      ${day.id === suggested ? '<span class="today-badge">Hoy</span>' : ''}
      <strong>${escapeHtml(day.shortName)}</strong>
    </button>`).join('');

  const content = { workout: renderWorkout, history: renderHistory, stats: renderStats }[view]();
  updateDrawer();

  // The title opens the side menu with the three views; the current one is named on the right.
  app.innerHTML = `
    <header class="top">
      <div class="top-inner">
        <div class="top-row">
          <h1><button class="menu-btn" data-action="menu" aria-label="Abrir menú" aria-haspopup="dialog"
                      aria-expanded="false" aria-controls="drawer-panel">${icon('menu')}Gimnasio</button></h1>
          <span class="view-name">${VIEWS[view].label}</span>
        </div>
        ${view !== 'history' ? `<div class="days">${dayTabs}</div>` : ''}
      </div>
    </header>
    <main class="container ${animateEntry ? 'enter' : ''}">${content}</main>
    <footer class="bottom" id="bottom">
      <div class="bar"><div id="bar-fill"></div></div>
      <div class="bottom-inner" id="bottom-inner"></div>
    </footer>`;
  bottomMode = '';
  refreshBottom();
}

function startRest(seconds: number): void {
  restTotal = seconds;
  restEndsAt = Date.now() + seconds * 1000;
  clearInterval(restTimer);
  refreshBottom();
  restTimer = window.setInterval(() => {
    refreshBottom();
    if (Date.now() >= restEndsAt) {
      clearInterval(restTimer);
      navigator.vibrate?.([200, 100, 200]);
    }
  }, 1000);
}

function stopRest(): void {
  restEndsAt = 0;
  clearInterval(restTimer);
  refreshBottom();
}

// Ticking a set only touches its row, its card, the ring and the bottom bar: no full re-render,
// so the transitions run and the scroll position and focus stay where they are.
function toggleSet(button: HTMLElement): void {
  const exercise = currentDay().exercises.find((e) => e.id === button.dataset.check)!;
  const index = Number(button.dataset.set);
  const sets = ensureDraft().entries[exercise.id];
  const log = sets[index];
  const previous = lastSessionFor(selectedDayId)?.entries[exercise.id]?.[index];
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
  if (log.done) startRest(exercise.restSeconds);
  else refreshBottom();
}

function finishWorkout(): void {
  const day = currentDay();
  const draft = ensureDraft();
  const { done } = dayProgress();
  const dayExercises = new Set(day.exercises.map((exercise) => exercise.id));
  const entries = Object.fromEntries(Object.entries(draft.entries).filter(([id]) => dayExercises.has(id)));
  data.sessions = [...data.sessions, { ...draft, entries, date: new Date().toISOString() }];
  delete data.drafts[draft.dayId];
  selectedDayId = nextDayId();
  view = 'history';
  stopRest();
  persist();
  render(true);
  window.scrollTo(0, 0);
  showToast('Entreno guardado', `${day.name} · ${done} ${done === 1 ? 'serie' : 'series'}`, { color: day.color });

  const records = findRecords(data.sessions).filter((record) => record.sessionId === draft.id);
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

app.addEventListener('input', (event) => {
  const input = event.target as HTMLInputElement;
  const { ex, set, field } = input.dataset;
  if (!ex || set === undefined || !field) return;
  ensureDraft().entries[ex][Number(set)][field as 'weight' | 'reps'] = input.value;
  persist();
});

app.addEventListener('click', async (event) => {
  const target = (event.target as HTMLElement).closest('button');
  if (!target) return;

  if (target.dataset.action === 'menu') {
    openDrawer();
  } else if (target.dataset.action === 'train-next') {
    selectedDayId = nextDayId();
    view = 'workout';
    render(true);
    window.scrollTo(0, 0);
  } else if (target.dataset.day) {
    if (target.dataset.day === selectedDayId) return;
    selectedDayId = target.dataset.day;
    render(true);
  } else if (target.dataset.check) {
    toggleSet(target);
  } else if (target.dataset.action === 'rest-add') {
    restEndsAt += 15_000;
    restTotal += 15;
    refreshBottom();
  } else if (target.dataset.action === 'rest-skip') {
    stopRest();
  } else if (target.dataset.action === 'finish') {
    finishWorkout();
  } else if (target.dataset.action === 'export') {
    store.exportJson(data);
  } else if (target.dataset.action === 'import') {
    try {
      data = normalize(await store.importJson());
      selectedDayId = initialDayId();
      persist();
      render(true);
      showToast('Copia importada', `${data.sessions.length} entrenos`);
    } catch {
      alert('No se pudo leer el fichero.');
    }
  }
});

render();
registerServiceWorker();
