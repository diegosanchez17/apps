import '../shared/base.css';
import './gym.css';
import { createStore } from '../shared/storage';
import { registerServiceWorker } from '../shared/pwa';
import { GUIDELINES, PLANS, type Day, type Exercise, type Plan } from './routine';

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
  planId: string;
  sessions: Session[];
  draft: Session | null;
}

// Demo history so the mockup shows "last time" values. Dropped as soon as a real workout is saved.
const DEMO_SESSIONS: Session[] = PLANS[0].days.map((day, index) => ({
  id: `demo-${day.id}`,
  date: new Date(Date.now() - (7 - index * 2) * 86_400_000).toISOString(),
  dayId: day.id,
  demo: true,
  entries: Object.fromEntries(day.exercises.map((exercise, position) => {
    const top = Number(exercise.reps.split('-').at(-1));
    return [exercise.id, Array.from({ length: exercise.sets }, (_, set) => ({
      weight: String(position === 0 ? 60 : 30 - position * 4),
      // The first exercise of the first day hits the top of the range to show the "raise weight" hint.
      reps: String(index === 0 && position === 0 ? top : top - 1 - set),
      done: true,
    }))];
  })),
}));

const store = createStore<GymData>('gym', { planId: PLANS[0].id, sessions: DEMO_SESSIONS, draft: null });
let data = store.load();
let view: 'workout' | 'history' = 'workout';
let selectedDayId = data.draft?.dayId ?? nextDayId();
let showGuidelines = false;
let restEndsAt = 0;
let restTimer = 0;

const app = document.getElementById('app')!;

function currentPlan(): Plan {
  return PLANS.find((plan) => plan.id === data.planId) ?? PLANS[0];
}

function findDay(dayId: string): Day | undefined {
  return PLANS.flatMap((plan) => plan.days).find((day) => day.id === dayId);
}

function nextDayId(): string {
  const days = currentPlan().days;
  const last = data.sessions.at(-1);
  const index = last ? days.findIndex((day) => day.id === last.dayId) : -1;
  return days[(index + 1) % days.length].id;
}

function currentDay(): Day {
  return currentPlan().days.find((day) => day.id === selectedDayId) ?? currentPlan().days[0];
}

function lastSessionFor(dayId: string): Session | undefined {
  return [...data.sessions].reverse().find((session) => session.dayId === dayId);
}

function ensureDraft(): Session {
  const day = currentDay();
  if (!data.draft || data.draft.dayId !== day.id) {
    data.draft = {
      id: crypto.randomUUID(),
      date: new Date().toISOString(),
      dayId: day.id,
      entries: Object.fromEntries(day.exercises.map((exercise) => [
        exercise.id,
        Array.from({ length: exercise.sets }, () => ({ weight: '', reps: '', done: false })),
      ])),
    };
  }
  return data.draft;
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

function formatSets(sets: SetLog[]): string {
  return sets.filter((set) => set.weight || set.reps).map((set) => `${set.weight || '–'}×${set.reps || '–'}`).join('  ');
}

// Double progression: every set at the top of the rep range means it is time to add weight.
function shouldRaiseWeight(exercise: Exercise, previous?: SetLog[]): boolean {
  const top = Number(exercise.reps.split('-').at(-1));
  return !!previous && previous.length >= exercise.sets && previous.every((set) => Number(set.reps) >= top);
}

function renderExercise(exercise: Exercise, sets: SetLog[], previous?: SetLog[]): string {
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
    <section class="card">
      <div class="ex-head">
        <h2>${escapeHtml(exercise.name)}</h2>
        <span class="ex-target">${exercise.sets} × ${escapeHtml(exercise.reps)}</span>
      </div>
      <p class="ex-meta muted">${escapeHtml(exercise.notes ?? '')} · ${exercise.restSeconds === 150 ? '2-3 min' : '1-1:30 min'}</p>
      ${previous ? `<p class="ex-last muted">Última: ${escapeHtml(formatSets(previous))}</p>` : ''}
      ${shouldRaiseWeight(exercise, previous) ? '<p class="raise">↑ Tope del rango completado: sube el peso</p>' : ''}
      <div class="set set-head muted"><span></span><span>kg</span><span>reps</span><span></span></div>
      ${rows}
    </section>`;
}

function renderGuidelines(): string {
  return `
    <section class="card guidelines">
      <button class="guidelines-toggle" data-action="guidelines">
        Pautas de la rutina <span>${showGuidelines ? '▴' : '▾'}</span>
      </button>
      ${showGuidelines ? GUIDELINES.map((g) => `<p><strong>${g.title}.</strong> ${g.text}</p>`).join('') : ''}
    </section>`;
}

function renderWorkout(): string {
  const day = currentDay();
  const draft = ensureDraft();
  const previous = lastSessionFor(day.id);
  return `
    <div class="exercises">
      ${renderGuidelines()}
      ${day.exercises
        .map((exercise) => renderExercise(exercise, draft.entries[exercise.id], previous?.entries[exercise.id]))
        .join('')}
    </div>`;
}

function renderHistory(): string {
  const sessions = [...data.sessions].reverse();
  const list = sessions.length === 0
    ? '<div class="card empty muted">Aún no hay entrenos guardados.</div>'
    : sessions.map((session) => {
      const day = findDay(session.dayId);
      const items = day?.exercises
        .filter((exercise) => session.entries[exercise.id]?.some((set) => set.weight || set.reps))
        .map((exercise) => `<li><strong>${escapeHtml(exercise.name)}</strong>: ${escapeHtml(formatSets(session.entries[exercise.id]))}</li>`)
        .join('') ?? '';
      return `
        <section class="card">
          <h2>${escapeHtml(day?.name ?? '?')}${session.demo ? '<span class="demo-badge">ejemplo</span>' : ''}</h2>
          <span class="muted">${formatDate(session.date)}</span>
          <ul>${items}</ul>
        </section>`;
    }).join('');

  const planOptions = PLANS.map((plan) =>
    `<option value="${plan.id}" ${plan.id === data.planId ? 'selected' : ''}>${escapeHtml(plan.name)}</option>`).join('');

  return `
    <div class="history">
      <section class="card">
        <h2>Rutina</h2>
        <select class="plan-select" data-action="plan">${planOptions}</select>
      </section>
      <section class="card">
        <h2>Copia de seguridad</h2>
        <p class="muted" style="margin:4px 0 10px;font-size:14px">Tus datos se guardan solo en este móvil. Exporta de vez en cuando.</p>
        <div class="backup">
          <button class="btn" data-action="export">Exportar</button>
          <button class="btn" data-action="import">Importar</button>
        </div>
      </section>
      ${list}
    </div>`;
}

function renderBottom(): string {
  if (view === 'history') {
    return `<div class="progress muted"><strong>${data.sessions.filter((s) => !s.demo).length} entrenos</strong>guardados en este móvil</div>`;
  }
  const all = Object.values(ensureDraft().entries).flat();
  const done = all.filter((set) => set.done).length;
  const rest = Math.max(0, Math.ceil((restEndsAt - Date.now()) / 1000));
  const status = rest > 0
    ? `<span class="rest">Descanso ${Math.floor(rest / 60)}:${String(rest % 60).padStart(2, '0')}</span>`
    : `${done}/${all.length} series`;
  return `
    <div class="progress muted"><strong>${escapeHtml(currentDay().name)}</strong>${status}</div>
    <button class="btn btn-primary" data-action="finish" ${done === 0 ? 'disabled style="opacity:.5"' : ''}>Terminar</button>`;
}

function render(): void {
  const suggested = nextDayId();
  const dayTabs = currentPlan().days.map((day) => `
    <button class="day-tab ${day.id === selectedDayId ? 'active' : ''} ${day.id === suggested ? 'today' : ''}" data-day="${day.id}"
            ${day.id === suggested ? 'title="Toca hoy"' : ''}>
      <strong>${escapeHtml(day.letter)}</strong><small>${escapeHtml(day.shortName)}</small>
    </button>`).join('');

  app.innerHTML = `
    <header class="top">
      <div class="top-row">
        <h1>Gimnasio</h1>
        <nav class="nav">
          <button class="${view === 'workout' ? 'active' : ''}" data-view="workout">Entreno</button>
          <button class="${view === 'history' ? 'active' : ''}" data-view="history">Historial</button>
        </nav>
      </div>
      ${view === 'workout' ? `<div class="days">${dayTabs}</div><p class="days-hint muted">Toca hoy según el orden recomendado</p>` : ''}
    </header>
    <main class="container">${view === 'workout' ? renderWorkout() : renderHistory()}</main>
    <footer class="bottom"><div class="bottom-inner" id="bottom">${renderBottom()}</div></footer>`;
}

function refreshBottom(): void {
  const bottom = document.getElementById('bottom');
  if (bottom) bottom.innerHTML = renderBottom();
}

function startRest(seconds: number): void {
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

app.addEventListener('input', (event) => {
  const input = event.target as HTMLInputElement;
  const { ex, set, field } = input.dataset;
  if (!ex || set === undefined || !field) return;
  ensureDraft().entries[ex][Number(set)][field as 'weight' | 'reps'] = input.value;
  persist();
});

app.addEventListener('change', (event) => {
  const select = event.target as HTMLSelectElement;
  if (select.dataset.action !== 'plan') return;
  data.planId = select.value;
  data.draft = null;
  selectedDayId = nextDayId();
  persist();
});

app.addEventListener('click', async (event) => {
  const target = (event.target as HTMLElement).closest('button');
  if (!target) return;

  if (target.dataset.view) {
    view = target.dataset.view as typeof view;
    render();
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
  } else if (target.dataset.action === 'guidelines') {
    showGuidelines = !showGuidelines;
    render();
  } else if (target.dataset.action === 'finish') {
    data.sessions = [...data.sessions.filter((s) => !s.demo), { ...ensureDraft(), date: new Date().toISOString() }];
    data.draft = null;
    restEndsAt = 0;
    clearInterval(restTimer);
    persist();
    selectedDayId = nextDayId();
    view = 'history';
    render();
    window.scrollTo(0, 0);
  } else if (target.dataset.action === 'export') {
    store.exportJson(data);
  } else if (target.dataset.action === 'import') {
    try {
      data = await store.importJson();
      selectedDayId = data.draft?.dayId ?? nextDayId();
      persist();
      render();
    } catch {
      alert('No se pudo leer el fichero.');
    }
  }
});

render();
registerServiceWorker();
