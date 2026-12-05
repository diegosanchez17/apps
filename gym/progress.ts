// Estadísticas view: consistency, records, volume and how the working weight of each exercise has moved.
import { escapeHtml } from '../shared/html';
import { icon } from '../shared/icons';
import { activeRoutine, exerciseName, findDay, type GymData, type RoutineDay, type Session, type SetLog } from './data';

interface Point {
  date: string;
  weight: number;
  reps: number;
}

interface ChartPoint {
  date: string;
  value: number;
  tip: string;
}

export interface RecordEvent {
  sessionId: string;
  date: string;
  exercise: { id: string; name: string };
  day: { name: string; color: string };
  point: Point;
}

const KG = new Intl.NumberFormat('es-ES', { maximumFractionDigits: 2 });
// Volume runs into thousands: whole kilos, grouped. es-ES leaves 4-digit numbers ungrouped, so this borrows
// de-DE, which uses the same separators (1.234,5) and groups from 1.000.
const VOLUME = new Intl.NumberFormat('de-DE', { maximumFractionDigits: 0 });
const WEEKS_SHOWN = 10;
const DAY_MS = 86_400_000;

// Chart geometry in viewBox units; the SVG scales to the card width.
const WIDTH = 320;
const HEIGHT = 132;
const PAD = { top: 16, right: 16, bottom: 24, left: 44 };

// One workout per day of the active routine each week (at least 1, so an empty routine still draws a goal).
const weeklyGoal = (data: GymData): number => Math.max(1, activeRoutine(data).days.length);

// "2:30" for 150 seconds.
export function formatRestLabel(seconds: number): string {
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;
}

// The day a session was done on: the live one while it exists, else the copy saved with the session.
export function sessionDay(data: GymData, session: Session): { name: string; color: string } {
  const live = findDay(data, session.routineId, session.dayId);
  if (live) return { name: live.name, color: live.color };
  return session.day ?? { name: 'Día eliminado', color: 'var(--muted)' };
}

const hasData = (sets: SetLog[] | undefined): boolean => !!sets?.some((set) => set.weight || set.reps);

// Exercises logged in a session with their sets: the day's own exercises in routine order, then any other entries.
export function historyItems(data: GymData, session: Session): { id: string; name: string; sets: SetLog[] }[] {
  const dayIds = findDay(data, session.routineId, session.dayId)?.exercises.map((exercise) => exercise.exerciseId) ?? [];
  const ids = [...new Set([...dayIds, ...Object.keys(session.entries)])];
  return ids
    .filter((id) => hasData(session.entries[id]))
    .map((id) => ({ id, name: exerciseName(data, id), sets: session.entries[id] }));
}

function parseNumber(text: string): number {
  return Number(text.replace(',', '.'));
}

function shortDate(iso: string): string {
  return new Date(iso).toLocaleDateString('es-ES', { day: 'numeric', month: 'short' });
}

export function formatSet(point: Point): string {
  return point.reps ? `${KG.format(point.weight)} kg × ${point.reps}` : `${KG.format(point.weight)} kg`;
}

function isBetter(a: { weight: number; reps: number }, b: { weight: number; reps: number }): boolean {
  return a.weight > b.weight || (a.weight === b.weight && a.reps > b.reps);
}

function parsedSets(session: Session, exerciseId: string): { weight: number; reps: number }[] {
  return (session.entries[exerciseId] ?? [])
    .map((set) => ({ weight: parseNumber(set.weight), reps: parseNumber(set.reps) || 0 }))
    .filter((set) => set.weight > 0);
}

// The heaviest set of a session for one exercise, and the most reps done at that weight.
function topSet(session: Session, exerciseId: string): Point | undefined {
  const sets = parsedSets(session, exerciseId);
  if (sets.length === 0) return undefined;
  const top = sets.reduce((best, set) => (isBetter(set, best) ? set : best));
  return { date: session.date, ...top };
}

function topSets(exerciseId: string, sessions: Session[]): Point[] {
  return sessions.flatMap((session) => topSet(session, exerciseId) ?? []);
}

// Every time a session's top set beat all earlier ones. The first session of an exercise is the baseline, not a record.
export function findRecords(data: GymData): RecordEvent[] {
  const best = new Map<string, Point>();
  const events: RecordEvent[] = [];
  for (const session of data.sessions) {
    const day = sessionDay(data, session);
    for (const id of Object.keys(session.entries)) {
      const top = topSet(session, id);
      if (!top) continue;
      const previous = best.get(id);
      if (!previous || isBetter(top, previous)) best.set(id, top);
      if (previous && isBetter(top, previous)) {
        events.push({ sessionId: session.id, date: session.date, exercise: { id, name: exerciseName(data, id) }, day, point: top });
      }
    }
  }
  return events;
}

// Sum of weight × reps over every set of the day's exercises.
function sessionVolume(session: Session, day: RoutineDay): number {
  return day.exercises
    .flatMap((exercise) => parsedSets(session, exercise.exerciseId))
    .reduce((total, set) => total + set.weight * set.reps, 0);
}

// Volume of each session done on this day of this routine, oldest first; sessions without volume are skipped.
export function volumeSeries(data: GymData, routineId: string, day: RoutineDay): { date: string; value: number }[] {
  return data.sessions
    .filter((session) => session.routineId === routineId && session.dayId === day.id)
    .map((session) => ({ date: session.date, value: sessionVolume(session, day) }))
    .filter((point) => point.value > 0);
}

function weekStart(time: number): number {
  const date = new Date(time);
  date.setHours(0, 0, 0, 0);
  date.setDate(date.getDate() - ((date.getDay() + 6) % 7));
  return date.getTime();
}

function weeklyCounts(sessions: Session[]): Map<number, number> {
  const counts = new Map<number, number>();
  for (const session of sessions) {
    const week = weekStart(new Date(session.date).getTime());
    counts.set(week, (counts.get(week) ?? 0) + 1);
  }
  return counts;
}

// Consecutive weeks with at least one workout, ending this week (or last week, while this one is still empty).
export function weekStreak(sessions: Session[]): number {
  const counts = weeklyCounts(sessions);
  let week = weekStart(Date.now());
  if (!counts.get(week)) week = weekStart(week - DAY_MS);
  let streak = 0;
  while (counts.get(week)) {
    streak++;
    week = weekStart(week - DAY_MS);
  }
  return streak;
}

function renderDelta(first: number, last: number, format: Intl.NumberFormat = KG): string {
  const delta = last - first;
  if (delta > 0) return `<span class="pc-delta up">${icon('arrowUp')} +${format.format(delta)} kg</span>`;
  if (delta < 0) return `<span class="pc-delta">−${format.format(-delta)} kg</span>`;
  return '<span class="pc-delta">Sin cambios</span>';
}

function renderLineChart(title: string, points: ChartPoint[], format: Intl.NumberFormat = KG): string {
  const values = points.map((point) => point.value);
  const low = Math.min(...values);
  const high = Math.max(...values);
  // Breathing room above and below, so a flat line does not sit on the edge of the plot.
  const pad = high === low ? Math.max(5, high * 0.1) : (high - low) * 0.18;
  const min = Math.max(0, low - pad);
  const max = high + pad;
  const plotWidth = WIDTH - PAD.left - PAD.right;
  const plotHeight = HEIGHT - PAD.top - PAD.bottom;
  const x = (index: number): number => PAD.left + (index * plotWidth) / (points.length - 1);
  const y = (value: number): number => PAD.top + (1 - (value - min) / (max - min)) * plotHeight;

  const line = points.map((point, index) => `${index ? 'L' : 'M'}${x(index).toFixed(1)},${y(point.value).toFixed(1)}`).join('');
  const grid = [...new Set([low, high])].map((value) => `
    <line class="grid" x1="${PAD.left}" x2="${WIDTH - PAD.right}" y1="${y(value).toFixed(1)}" y2="${y(value).toFixed(1)}" />
    <text class="axis" x="${PAD.left - 6}" y="${(y(value) + 4).toFixed(1)}" text-anchor="end">${format.format(value)}</text>`).join('');
  const dots = points.map((point, index) => `
    <circle class="dot" cx="${x(index).toFixed(1)}" cy="${y(point.value).toFixed(1)}" r="4" data-tip="${escapeHtml(point.tip)}" />`).join('');
  const last = points.at(-1)!;
  const rows = points.map((point) => `<tr><td>${escapeHtml(point.tip)}</td></tr>`).join('');

  return `
    <div class="chart">
      <div class="chart-tip" hidden></div>
      <svg viewBox="0 0 ${WIDTH} ${HEIGHT}" role="img"
           aria-label="${escapeHtml(title)}: de ${format.format(points[0].value)} a ${format.format(last.value)} kg en ${points.length} entrenos">
        ${grid}
        <line class="crosshair" x1="0" x2="0" y1="${PAD.top}" y2="${HEIGHT - PAD.bottom}" />
        <path class="line" d="${line}" />
        ${dots}
        <text class="axis" x="${PAD.left}" y="${HEIGHT - 6}">${shortDate(points[0].date)}</text>
        <text class="axis" x="${WIDTH - PAD.right}" y="${HEIGHT - 6}" text-anchor="end">${shortDate(last.date)}</text>
      </svg>
      <table class="sr-only"><caption>${escapeHtml(title)}</caption>${rows}</table>
    </div>`;
}

function renderConsistency(data: GymData): string {
  const counts = weeklyCounts(data.sessions);
  const WEEKLY_GOAL = weeklyGoal(data);
  const weeks: number[] = [];
  let week = weekStart(Date.now());
  for (let i = 0; i < WEEKS_SHOWN; i++) {
    weeks.unshift(week);
    week = weekStart(week - DAY_MS);
  }
  const values = weeks.map((start) => counts.get(start) ?? 0);
  const max = Math.max(WEEKLY_GOAL, ...values);
  const left = 24;
  const right = 8;
  const bottom = HEIGHT - PAD.bottom;
  const band = (WIDTH - left - right) / WEEKS_SHOWN;
  const barWidth = band * 0.62;
  const y = (value: number): number => bottom - (value / max) * (bottom - PAD.top);

  const bars = weeks.map((start, index) => {
    const value = values[index];
    const bandX = left + index * band;
    const label = index === WEEKS_SHOWN - 1 ? 'Esta semana' : `Semana del ${shortDate(new Date(start).toISOString())}`;
    const tip = `${label} · ${value} ${value === 1 ? 'entreno' : 'entrenos'}`;
    const bar = value
      ? `<rect class="week-bar ${value >= WEEKLY_GOAL ? 'goal' : ''}" x="${(bandX + (band - barWidth) / 2).toFixed(1)}" y="${y(value).toFixed(1)}"
               width="${barWidth.toFixed(1)}" height="${(bottom - y(value)).toFixed(1)}" rx="4" />`
      : `<rect class="week-bar empty" x="${(bandX + (band - barWidth) / 2).toFixed(1)}" y="${bottom - 3}" width="${barWidth.toFixed(1)}" height="3" rx="1.5" />`;
    return `<g class="bar-hit" data-tip="${escapeHtml(tip)}">
      <rect class="hit" x="${bandX.toFixed(1)}" y="${PAD.top}" width="${band.toFixed(1)}" height="${bottom - PAD.top}" />${bar}</g>`;
  }).join('');
  const rows = weeks.map((start, index) => `<tr><td>${shortDate(new Date(start).toISOString())}</td><td>${values[index]}</td></tr>`).join('');
  const thisWeek = values.at(-1)!;
  const average = values.slice(0, -1).reduce((sum, value) => sum + value, 0) / (WEEKS_SHOWN - 1);

  return `
    <section class="card consistency">
      <div class="pc-head">
        <h3>Entrenos por semana</h3>
        <span class="pc-delta">${thisWeek}/${WEEKLY_GOAL} esta semana</span>
      </div>
      <p class="pc-hint">Media de las ${WEEKS_SHOWN - 1} semanas anteriores: ${KG.format(Math.round(average * 10) / 10)} por semana.</p>
      <div class="chart">
        <div class="chart-tip" hidden></div>
        <svg viewBox="0 0 ${WIDTH} ${HEIGHT}" role="img" aria-label="Entrenos por semana en las últimas ${WEEKS_SHOWN} semanas">
          <line class="goal-line" x1="${left}" x2="${WIDTH - right}" y1="${y(WEEKLY_GOAL)}" y2="${y(WEEKLY_GOAL)}" />
          <text class="axis" x="${left - 6}" y="${y(WEEKLY_GOAL) + 4}" text-anchor="end">${WEEKLY_GOAL}</text>
          <line class="grid" x1="${left}" x2="${WIDTH - right}" y1="${bottom}" y2="${bottom}" />
          ${bars}
          <text class="axis" x="${left}" y="${HEIGHT - 6}">${shortDate(new Date(weeks[0]).toISOString())}</text>
          <text class="axis" x="${WIDTH - right}" y="${HEIGHT - 6}" text-anchor="end">Esta semana</text>
        </svg>
        <table class="sr-only"><caption>Entrenos por semana</caption>${rows}</table>
      </div>
    </section>`;
}

function renderRecords(data: GymData): string {
  const recent = findRecords(data).reverse().slice(0, 5);
  const list = recent.length
    ? `<ul class="records-list">${recent.map((record) => `
        <li style="--c:${record.day.color}">
          <span><i class="dot"></i>${escapeHtml(record.exercise.name)}</span>
          <span><b>${formatSet(record.point)}</b> · ${shortDate(record.date)}</span>
        </li>`).join('')}</ul>`
    : '<p class="pc-hint">Aún no has batido ningún récord. Cuentan a partir del segundo entreno de cada ejercicio.</p>';
  return `
    <section class="card records">
      <div class="pc-head"><h3>Récords recientes</h3>${icon('trophy')}</div>
      ${list}
    </section>`;
}

function renderVolume(data: GymData, day: RoutineDay): string {
  const points = volumeSeries(data, activeRoutine(data).id, day)
    .map((point) => ({ ...point, tip: `${shortDate(point.date)} · ${VOLUME.format(point.value)} kg` }));
  if (points.length < 2) return '';
  const first = points[0].value;
  const last = points.at(-1)!.value;
  return `
    <section class="card progress-card">
      <div class="pc-head">
        <h3>Volumen total</h3>
        ${renderDelta(first, last, VOLUME)}
      </div>
      <p class="pc-hint">Kilos movidos en cada entreno (peso × repeticiones de todas las series). Último: ${VOLUME.format(last)} kg.</p>
      ${renderLineChart(`Volumen de ${day.name}`, points, VOLUME)}
    </section>`;
}

function renderExerciseProgress(name: string, points: Point[]): string {
  const first = points[0];
  const last = points.at(-1)!;
  const best = points.reduce((record, point) => (isBetter(point, record) ? point : record));
  const chartPoints = points.map((point) => ({ date: point.date, value: point.weight, tip: `${shortDate(point.date)} · ${formatSet(point)}` }));
  return `
    <section class="card progress-card">
      <div class="pc-head">
        <h3>${escapeHtml(name)}</h3>
        ${points.length > 1 ? renderDelta(first.weight, last.weight) : ''}
      </div>
      <dl class="pc-facts">
        <div><dt>Inicio</dt><dd>${formatSet(first)}</dd></div>
        <div><dt>Último</dt><dd>${formatSet(last)}</dd></div>
        <div><dt>Récord</dt><dd>${formatSet(best)}</dd></div>
      </dl>
      ${points.length > 1
        ? renderLineChart(name, chartPoints)
        : '<p class="pc-hint">Guarda otro entreno de este día para ver la evolución.</p>'}
    </section>`;
}

function renderDayProgress(data: GymData, day: RoutineDay): string {
  const withData: string[] = [];
  const withoutData: string[] = [];
  for (const { exerciseId } of day.exercises) {
    const name = exerciseName(data, exerciseId);
    const points = topSets(exerciseId, data.sessions);
    if (points.length) withData.push(renderExerciseProgress(name, points));
    else withoutData.push(escapeHtml(name));
  }

  const title = `<h2 class="section-title">Progreso de ${escapeHtml(day.name)}</h2>`;
  if (withData.length === 0) {
    return `${title}<div class="card empty">${icon('dumbbell')}Cuando guardes entrenos de ${escapeHtml(day.name)}
      con el peso apuntado, aquí verás cómo progresa cada ejercicio.</div>`;
  }
  const pending = withoutData.length
    ? `<p class="card pc-pending">Sin datos todavía: ${withoutData.join(', ')}.</p>`
    : '';
  return title + renderVolume(data, day) + withData.join('') + pending;
}

// Consistency and records cover the whole routine; the day tabs pick whose progress is shown below them.
export function renderProgress(data: GymData, day: RoutineDay | undefined): string {
  return renderConsistency(data) + renderRecords(data) + (day ? renderDayProgress(data, day) : '');
}

// Moves the tooltip (and, on line charts, the crosshair) to the mark nearest to the finger or the mouse.
export function showChartTip(chart: HTMLElement, clientX: number): void {
  const marks = [...chart.querySelectorAll<SVGElement>('[data-tip]')];
  const centre = (mark: SVGElement): number => {
    const box = mark.getBoundingClientRect();
    return box.left + box.width / 2;
  };
  const nearest = marks.reduce((best, mark) => (Math.abs(centre(mark) - clientX) < Math.abs(centre(best) - clientX) ? mark : best));
  marks.forEach((mark) => mark.classList.toggle('active', mark === nearest));

  const crosshair = chart.querySelector('.crosshair');
  if (crosshair) {
    crosshair.setAttribute('x1', nearest.getAttribute('cx')!);
    crosshair.setAttribute('x2', nearest.getAttribute('cx')!);
    crosshair.classList.add('on');
  }

  const tip = chart.querySelector<HTMLElement>('.chart-tip')!;
  const box = chart.getBoundingClientRect();
  tip.textContent = nearest.dataset.tip!;
  tip.hidden = false;
  const half = tip.offsetWidth / 2;
  tip.style.left = `${Math.min(Math.max(centre(nearest) - box.left, half), box.width - half)}px`;
}
