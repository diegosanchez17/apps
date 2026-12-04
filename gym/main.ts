import '@fontsource-variable/archivo/wdth.css';
import '../shared/base.css';
import './gym.css';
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
let view: 'workout' | 'history' = 'workout';
let selectedDayId = initialDayId();
let restEndsAt = 0;
let restTotal = 0;
let restTimer = 0;

const app = document.getElementById('app')!;
const themeMeta = document.querySelector<HTMLMetaElement>('meta[name="theme-color"]');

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

function escapeHtml(text: string): string {
  return text.replace(/[&<>"']/g, (char) => `&#${char.charCodeAt(0)};`);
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
  document.documentElement.style.setProperty('--day', color);
  themeMeta?.setAttribute('content', color);
}

function renderRing(done: number, total: number): string {
  const radius = 32;
  const length = 2 * Math.PI * radius;
  const offset = length * (1 - (total ? done / total : 0));
  return `
    <div class="ring" aria-label="${done} de ${total} series">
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
    <section class="hero">
      <div class="hero-row">
        <div>
          <div class="hero-kicker">${escapeHtml(day.focus)}</div>
          <h2>${escapeHtml(day.name)}</h2>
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
    return `
      <div class="set ${set.done ? 'done' : ''}">
        <span class="set-num">${index + 1}</span>
        <input inputmode="decimal" placeholder="${escapeHtml(prev?.weight || 'kg')}" value="${escapeHtml(set.weight)}"
               data-ex="${exercise.id}" data-set="${index}" data-field="weight" aria-label="Peso serie ${index + 1}" />
        <input inputmode="numeric" placeholder="${escapeHtml(prev?.reps || 'reps')}" value="${escapeHtml(set.reps)}"
               data-ex="${exercise.id}" data-set="${index}" data-field="reps" aria-label="Repeticiones serie ${index + 1}" />
        <button class="set-check" data-check="${exercise.id}" data-set="${index}" aria-label="Serie hecha">✓</button>
      </div>`;
  }).join('');

  return `
    <section class="card exercise ${complete ? 'complete' : ''}">
      <div class="ex-head">
        <span class="ex-num">${complete ? '✓' : String(position + 1).padStart(2, '0')}</span>
        <div class="ex-title">
          <h3>${escapeHtml(exercise.name)}</h3>
          <p>${escapeHtml(exercise.notes ?? '')}</p>
        </div>
        <span class="ex-target">${exercise.sets} × ${escapeHtml(exercise.reps)}</span>
      </div>
      <div class="ex-tags">
        <span class="tag">⏱ ${exercise.restSeconds >= 150 ? '2-3 min' : '1-1:30 min'}</span>
        ${previous ? `<span class="tag">Última: ${escapeHtml(formatSets(previous))}</span>` : ''}
        ${shouldRaiseWeight(exercise, previous) ? '<span class="tag tag-raise">↑ Sube el peso</span>' : ''}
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

function renderHistory(): string {
  const weekAgo = Date.now() - 7 * 86_400_000;
  const thisWeek = data.sessions.filter((session) => new Date(session.date).getTime() >= weekAgo).length;
  const sessions = [...data.sessions].reverse();

  const list = sessions.length === 0
    ? '<div class="card empty">Aún no hay entrenos guardados.<br>¡El primero cuenta doble! 💪</div>'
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
      <div class="stats">
        <div class="stat" style="--c:${ROUTINE[0].color}"><b>${data.sessions.length}</b><span>entrenos en total</span></div>
        <div class="stat" style="--c:${ROUTINE[2].color}"><b>${thisWeek}</b><span>en los últimos 7 días</span></div>
      </div>
      <section class="card backup">
        <h3>Copia de seguridad</h3>
        <p>Tus datos se guardan solo en este móvil. Exporta de vez en cuando.</p>
        <div class="backup-actions">
          <button class="btn" data-action="export">⬇ Exportar</button>
          <button class="btn" data-action="import">⬆ Importar</button>
        </div>
      </section>
      ${list}
    </div>`;
}

function renderBottom(): string {
  if (view === 'history') {
    const next = findDay(nextDayId())!;
    return `
      <div class="bottom-inner">
        <div class="progress"><strong>Próximo: ${escapeHtml(next.name)}</strong>${escapeHtml(next.focus)}</div>
        <button class="btn-finish" data-action="train-next">Entrenar</button>
      </div>`;
  }

  const { done, total } = dayProgress();
  const rest = Math.max(0, Math.ceil((restEndsAt - Date.now()) / 1000));
  const percent = rest > 0 ? (1 - rest / restTotal) * 100 : (total ? (done / total) * 100 : 0);
  const content = rest > 0
    ? `<div class="progress"><span class="rest-time">${Math.floor(rest / 60)}:${String(rest % 60).padStart(2, '0')}</span><br>Descanso</div>
       <button class="btn-ghost" data-action="rest-add">+15 s</button>
       <button class="btn-ghost" data-action="rest-skip">Saltar</button>`
    : `<div class="progress"><strong>${escapeHtml(currentDay().name)}</strong>${done}/${total} series</div>
       <button class="btn-finish" data-action="finish" ${done === 0 ? 'disabled' : ''}>Terminar</button>`;
  return `<div class="bar"><div style="width:${percent}%"></div></div><div class="bottom-inner">${content}</div>`;
}

function render(): void {
  applyDayColor();
  const suggested = nextDayId();
  const dayTabs = ROUTINE.map((day) => `
    <button class="day-tab ${day.id === selectedDayId ? 'active' : ''}" style="--c:${day.color}" data-day="${day.id}">
      ${day.id === suggested ? '<span class="today-badge">Hoy</span>' : ''}
      <strong>${escapeHtml(day.shortName)}</strong>
    </button>`).join('');

  app.innerHTML = `
    <header class="top">
      <div class="top-inner">
        <div class="top-row">
          <div class="brand"><h1>Gimnasio</h1></div>
          <nav class="nav">
            <button class="${view === 'workout' ? 'active' : ''}" data-view="workout">Entreno</button>
            <button class="${view === 'history' ? 'active' : ''}" data-view="history">Historial</button>
          </nav>
        </div>
        ${view === 'workout' ? `<div class="days">${dayTabs}</div>` : ''}
      </div>
    </header>
    <main class="container">${view === 'workout' ? renderWorkout() : renderHistory()}</main>
    <footer class="bottom" id="bottom">${renderBottom()}</footer>`;
}

function refreshBottom(): void {
  const bottom = document.getElementById('bottom');
  if (bottom) bottom.innerHTML = renderBottom();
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

  if (target.dataset.view) {
    view = target.dataset.view as typeof view;
    render();
    window.scrollTo(0, 0);
  } else if (target.dataset.action === 'train-next') {
    selectedDayId = nextDayId();
    view = 'workout';
    render();
    window.scrollTo(0, 0);
  } else if (target.dataset.day) {
    selectedDayId = target.dataset.day;
    render();
  } else if (target.dataset.check) {
    const exercise = currentDay().exercises.find((e) => e.id === target.dataset.check)!;
    const index = Number(target.dataset.set);
    const log = ensureDraft().entries[exercise.id][index];
    const previous = lastSessionFor(selectedDayId)?.entries[exercise.id]?.[index];
    // Ticking an empty set copies last session's values: the usual "same as last time" case.
    if (!log.done && !log.weight && !log.reps && previous) {
      log.weight = previous.weight;
      log.reps = previous.reps;
    }
    log.done = !log.done;
    persist();
    render();
    if (log.done) startRest(exercise.restSeconds);
  } else if (target.dataset.action === 'rest-add') {
    restEndsAt += 15_000;
    restTotal += 15;
    refreshBottom();
  } else if (target.dataset.action === 'rest-skip') {
    stopRest();
  } else if (target.dataset.action === 'finish') {
    const draft = ensureDraft();
    const dayExercises = new Set(currentDay().exercises.map((exercise) => exercise.id));
    const entries = Object.fromEntries(Object.entries(draft.entries).filter(([id]) => dayExercises.has(id)));
    data.sessions = [...data.sessions, { ...draft, entries, date: new Date().toISOString() }];
    delete data.drafts[draft.dayId];
    selectedDayId = nextDayId();
    view = 'history';
    stopRest();
    persist();
    render();
    window.scrollTo(0, 0);
  } else if (target.dataset.action === 'export') {
    store.exportJson(data);
  } else if (target.dataset.action === 'import') {
    try {
      data = normalize(await store.importJson());
      selectedDayId = initialDayId();
      persist();
      render();
    } catch {
      alert('No se pudo leer el fichero.');
    }
  }
});

render();
registerServiceWorker();
