// Progreso view: consistency, records, volume and how the working weight of each exercise has moved.
import { escapeHtml } from '../shared/html';
import { icon } from '../shared/icons';
import { paintStyle } from '../shared/color';
import { lifetimeStats } from './achievements';
import type { BankIndex } from './bank';
import { renderMuscleVolume } from './muscles';
import { activeRoutine, exerciseName, findDay, formatDuration, normalizeName, type ExerciseDef, type GymData, type RoutineDay, type Session, type SetLog } from './data';
import { isTimed } from './timed';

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
  // The best there was until then.
  before: Point;
  mode: ProgressMode;
}

const KG = new Intl.NumberFormat('es-ES', { maximumFractionDigits: 2 });
// Volume runs into thousands: whole kilos, grouped. es-ES leaves 4-digit numbers ungrouped, so this borrows
// de-DE, which uses the same separators (1.234,5) and groups from 1.000.
const VOLUME = new Intl.NumberFormat('de-DE', { maximumFractionDigits: 0 });
export const formatKilos = (kilos: number): string => `${VOLUME.format(kilos)} kg`;
const WEEKS_SHOWN = 10;
const DAY_MS = 86_400_000;

// Chart geometry in viewBox units; the SVG scales to the card width.
const WIDTH = 320;
const HEIGHT = 132;
const PAD = { top: 16, right: 16, bottom: 24, left: 44 };

// One workout per day of the active routine each week (at least 1, so an empty routine still draws a goal).
export const weeklyGoal = (data: GymData): number => Math.max(1, activeRoutine(data).days.length);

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

export const hasData = (sets: SetLog[] | undefined): boolean => !!sets?.some((set) => set.weight || set.reps);

// Exercises logged in a session with their sets: the day's own exercises in routine order, then any other entries.
export function historyItems(data: GymData, session: Session): { id: string; name: string; sets: SetLog[] }[] {
  const dayIds = findDay(data, session.routineId, session.dayId)?.exercises.map((exercise) => exercise.exerciseId) ?? [];
  const ids = [...new Set([...dayIds, ...Object.keys(session.entries)])];
  return ids
    .filter((id) => hasData(session.entries[id]))
    .map((id) => ({ id, name: exerciseName(data, id), sets: session.entries[id] }));
}

export function parseNumber(text: string): number {
  return Number(text.replace(',', '.'));
}

function shortDate(iso: string): string {
  return new Date(iso).toLocaleDateString('es-ES', { day: 'numeric', month: 'short' });
}

// How an exercise's progress is measured:
// - weight: the usual case, more kilos is better.
// - assisted: the kilos are help from the machine (assisted pull-ups, dips), so fewer is better and 0 is none.
// - reps: no set of it ever had a weight (pull-ups, push-ups with the body's own weight), so more reps is better.
// - time: held or done for a while (planks); its seconds are where the reps would be, and more is better.
export type ProgressMode = 'weight' | 'assisted' | 'reps' | 'time';

const isByCount = (mode: ProgressMode): boolean => mode === 'reps' || mode === 'time';

const ASSISTED = /asistid|assisted/;

export const isAssisted = (def: ExerciseDef | undefined): boolean =>
  !!def && (ASSISTED.test(normalizeName(def.name)) || ASSISTED.test((def.bankId ?? '').toLowerCase()));

export function progressMode(data: GymData, exerciseId: string): ProgressMode {
  if (isTimed(data.exercises[exerciseId])) return 'time';
  if (isAssisted(data.exercises[exerciseId])) return 'assisted';
  const weighted = data.sessions.some((session) => session.entries[exerciseId]?.some((set) => parseNumber(set.weight) > 0));
  return weighted ? 'weight' : 'reps';
}

export function formatSet(point: Pick<Point, 'weight' | 'reps'>, mode: ProgressMode = 'weight'): string {
  if (mode === 'time') return `${point.reps} s`;
  if (mode === 'reps') return `${point.reps} ${point.reps === 1 ? 'rep' : 'reps'}`;
  const load = mode === 'assisted'
    ? (point.weight > 0 ? `${KG.format(point.weight)} kg de ayuda` : 'Sin ayuda')
    : `${KG.format(point.weight)} kg`;
  return point.reps ? `${load} × ${point.reps}` : load;
}

// Estimated one-rep max (Epley): what the set says you could lift once. It lets 80 kg × 10 beat 85 kg × 3.
// Past 12 reps the formula overshoots, so longer sets count as 12. Rounded to half a kilo.
export function estimatedMax(weight: number, reps: number): number {
  const value = reps > 1 ? weight * (1 + Math.min(reps, 12) / 30) : weight;
  return Math.round(value * 2) / 2;
}

function isBetter(a: { weight: number; reps: number }, b: { weight: number; reps: number }, mode: ProgressMode = 'weight'): boolean {
  if (isByCount(mode)) return a.reps > b.reps;
  if (mode === 'assisted') return a.weight < b.weight || (a.weight === b.weight && a.reps > b.reps);
  const ea = estimatedMax(a.weight, a.reps);
  const eb = estimatedMax(b.weight, b.reps);
  return ea > eb || (ea === eb && a.weight > b.weight);
}

// The sets that count for an exercise's progress. Assisted ones need the help typed in (0 is fine: no help);
// with the body's own weight, any set with reps counts.
function parsedSets(session: Session, exerciseId: string, mode: ProgressMode = 'weight'): { weight: number; reps: number }[] {
  return (session.entries[exerciseId] ?? []).flatMap((set) => {
    const weight = parseNumber(set.weight);
    const reps = parseNumber(set.reps) || 0;
    if (isByCount(mode)) return reps > 0 ? [{ weight: 0, reps }] : [];
    if (mode === 'assisted') return set.weight.trim() !== '' && weight >= 0 ? [{ weight, reps }] : [];
    return weight > 0 ? [{ weight, reps }] : [];
  });
}

// The best set of a session for one exercise: the highest estimated max (or the least helped, or the most reps).
function topSet(session: Session, exerciseId: string, mode: ProgressMode): Point | undefined {
  const sets = parsedSets(session, exerciseId, mode);
  if (sets.length === 0) return undefined;
  const top = sets.reduce((best, set) => (isBetter(set, best, mode) ? set : best));
  return { date: session.date, ...top };
}

function topSets(exerciseId: string, sessions: Session[], mode: ProgressMode): Point[] {
  return sessions.flatMap((session) => topSet(session, exerciseId, mode) ?? []);
}

// The best set ever of an exercise, the same one «Progreso» calls its record.
export function recordOf(data: GymData, exerciseId: string): { point: Point; mode: ProgressMode } | undefined {
  const mode = progressMode(data, exerciseId);
  const points = topSets(exerciseId, data.sessions, mode);
  return points.length ? { point: points.reduce((best, point) => (isBetter(point, best, mode) ? point : best)), mode } : undefined;
}

// Every time a session's top set beat all earlier ones. The first session of an exercise is the baseline, not a record.
export function findRecords(data: GymData): RecordEvent[] {
  const best = new Map<string, Point>();
  const modes = new Map<string, ProgressMode>();
  const events: RecordEvent[] = [];
  for (const session of data.sessions) {
    const day = sessionDay(data, session);
    for (const id of Object.keys(session.entries)) {
      const mode = modes.get(id) ?? modes.set(id, progressMode(data, id)).get(id)!;
      const top = topSet(session, id, mode);
      if (!top) continue;
      const previous = best.get(id);
      if (!previous || isBetter(top, previous, mode)) best.set(id, top);
      if (previous && isBetter(top, previous, mode)) {
        events.push({ sessionId: session.id, date: session.date, exercise: { id, name: exerciseName(data, id) }, day, point: top, before: previous, mode });
      }
    }
  }
  return events;
}

// Sum of weight × reps over every set of the workout, also those of exercises that are not in its day (any more).
// The help of assisted exercises is not load moved, and seconds are not reps, so they stay out.
export function sessionVolume(data: GymData, session: Session): number {
  return Object.keys(session.entries)
    .filter((id) => !isAssisted(data.exercises[id]) && !isTimed(data.exercises[id]))
    .flatMap((id) => parsedSets(session, id))
    .reduce((total, set) => total + set.weight * set.reps, 0);
}

// Volume of each session done on this day of this routine, oldest first; sessions without volume are skipped.
export function volumeSeries(data: GymData, routineId: string, day: RoutineDay): { date: string; value: number }[] {
  return data.sessions
    .filter((session) => session.routineId === routineId && session.dayId === day.id)
    .map((session) => ({ date: session.date, value: sessionVolume(data, session) }))
    .filter((point) => point.value > 0);
}

export function weekStart(time: number): number {
  const date = new Date(time);
  date.setHours(0, 0, 0, 0);
  date.setDate(date.getDate() - ((date.getDay() + 6) % 7));
  return date.getTime();
}

export interface HistoryWeek {
  start: number;
  label: string;
  sessions: Session[];
  // Sum of the lengths the week's sessions saved; undefined when none saved one.
  seconds?: number;
}

function weekLabel(start: number, now: number): string {
  const thisWeek = weekStart(now);
  if (start === thisWeek) return 'Esta semana';
  if (start === weekStart(thisWeek - DAY_MS)) return 'Semana pasada';
  const date = new Date(start);
  const sameYear = date.getFullYear() === new Date(now).getFullYear();
  return `Semana del ${date.toLocaleDateString('es-ES', { day: 'numeric', month: 'short', ...(!sameYear && { year: 'numeric' }) })}`;
}

// The history, by week (Monday to Sunday), newest week and newest session first.
export function historyWeeks(sessions: Session[], now: number): HistoryWeek[] {
  const byWeek = new Map<number, Session[]>();
  for (const session of [...sessions].sort((a, b) => Date.parse(b.date) - Date.parse(a.date))) {
    const start = weekStart(new Date(session.date).getTime());
    byWeek.set(start, [...(byWeek.get(start) ?? []), session]);
  }
  return [...byWeek].map(([start, list]) => {
    const lengths = list.flatMap((session) => session.durationSeconds ?? []);
    return {
      start, label: weekLabel(start, now), sessions: list,
      ...(lengths.length > 0 && { seconds: lengths.reduce((sum, value) => sum + value, 0) }),
    };
  });
}

function weeklyCounts(sessions: Session[]): Map<number, number> {
  const counts = new Map<number, number>();
  for (const session of sessions) {
    const week = weekStart(new Date(session.date).getTime());
    counts.set(week, (counts.get(week) ?? 0) + 1);
  }
  return counts;
}

const average = (values: number[]): number | undefined =>
  values.length ? Math.round(values.reduce((sum, value) => sum + value, 0) / values.length) : undefined;

export interface WeekDay {
  color?: string;   // Colour of the day's first workout; undefined when nothing was done.
  isToday: boolean;
  isFuture: boolean;
}

// The current week (Monday to Sunday) at a glance: which days had a workout, how many, and how long.
export function thisWeek(data: GymData, now: number): { days: WeekDay[]; count: number; seconds?: number; averageSeconds?: number } {
  const start = weekStart(now);
  const next = weekStart(start + 8 * DAY_MS);
  const sessions = data.sessions
    .filter((session) => { const time = Date.parse(session.date); return time >= start && time < next; })
    .sort((a, b) => Date.parse(a.date) - Date.parse(b.date));
  const today = (new Date(now).getDay() + 6) % 7;
  const days = Array.from({ length: 7 }, (_, index): WeekDay => {
    const last = sessions.filter((session) => (new Date(session.date).getDay() + 6) % 7 === index).at(-1);
    return { ...(last && { color: sessionDay(data, last).color }), isToday: index === today, isFuture: index > today };
  });
  const lengths = sessions.flatMap((session) => session.durationSeconds ?? []);
  return {
    days, count: sessions.length,
    ...(lengths.length > 0 && { seconds: lengths.reduce((sum, value) => sum + value, 0), averageSeconds: average(lengths) }),
  };
}

export type WeekMetric = 'count' | 'seconds';

// Workouts, or seconds trained, in each of the last `weeks` weeks, oldest first, ending with this week.
// `timed` marks weeks with at least one workout that saved its length: weeks from before timing existed
// would drag a time average down.
export function weekSeries(sessions: Session[], now: number, metric: WeekMetric, weeks = WEEKS_SHOWN): { start: number; value: number; timed: boolean }[] {
  const totals = new Map<number, number>();
  const timed = new Set<number>();
  for (const session of sessions) {
    const start = weekStart(Date.parse(session.date));
    totals.set(start, (totals.get(start) ?? 0) + (metric === 'count' ? 1 : session.durationSeconds ?? 0));
    if (session.durationSeconds !== undefined) timed.add(start);
  }
  const series: { start: number; value: number; timed: boolean }[] = [];
  let week = weekStart(now);
  for (let i = 0; i < weeks; i++) {
    series.unshift({ start: week, value: totals.get(week) ?? 0, timed: timed.has(week) });
    week = weekStart(week - DAY_MS);
  }
  return series;
}

const TIMED_WINDOW = 5;

// Length of a day, from measured workouts only: the last one's time, or the average of the last five once there
// are two or more. Nothing until a workout of that day has been timed: no estimates.
export function dayTimeLabel(data: GymData, routineId: string, day: RoutineDay): string | undefined {
  const timed = data.sessions
    .filter((session) => session.routineId === routineId && session.dayId === day.id && session.durationSeconds !== undefined)
    .sort((a, b) => (a.date < b.date ? 1 : -1))
    .slice(0, TIMED_WINDOW)
    .map((session) => session.durationSeconds!);
  if (!timed.length) return undefined;
  return timed.length === 1 ? formatDuration(timed[0]) : `${formatDuration(average(timed)!)} de media`;
}

// «Hoy», «Ayer» or «Hace N días» since a day was last trained, counted in calendar days (local time).
export function lastTrainedLabel(iso: string | undefined, now: number): string {
  if (!iso) return 'Aún sin entrenar';
  const midnight = (time: number): number => { const date = new Date(time); date.setHours(0, 0, 0, 0); return date.getTime(); };
  const days = Math.round((midnight(now) - midnight(new Date(iso).getTime())) / 86_400_000);
  return days <= 0 ? 'Hoy' : days === 1 ? 'Ayer' : `Hace ${days} días`;
}

// Average length of one day's workouts in one routine, over the sessions that saved one.
export function dayAverageSeconds(data: GymData, routineId: string, dayId: string): number | undefined {
  return average(data.sessions
    .filter((session) => session.routineId === routineId && session.dayId === dayId)
    .flatMap((session) => session.durationSeconds ?? []));
}

// Consecutive weeks with at least one workout, ending this week (or last week, while this one is still empty).
export function weekStreak(sessions: Session[], now = Date.now()): number {
  const counts = weeklyCounts(sessions);
  let week = weekStart(now);
  if (!counts.get(week)) week = weekStart(week - DAY_MS);
  let streak = 0;
  while (counts.get(week)) {
    streak++;
    week = weekStart(week - DAY_MS);
  }
  return streak;
}

// The change from the first to the last value, green when it is progress: more kilos or reps, or less help.
function renderDelta(first: number, last: number, format: Intl.NumberFormat = KG, unit = 'kg', lowerIsBetter = false): string {
  const delta = last - first;
  if (delta === 0) return '<span class="pc-delta">Sin cambios</span>';
  const text = `${delta > 0 ? '+' : '−'}${format.format(Math.abs(delta))} ${unit}`;
  return (delta < 0) === lowerIsBetter
    ? `<span class="pc-delta up">${icon('arrowUp')} ${text}</span>`
    : `<span class="pc-delta">${text}</span>`;
}

function renderLineChart(title: string, points: ChartPoint[], format: Intl.NumberFormat = KG, unit = 'kg'): string {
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
           aria-label="${escapeHtml(title)}: de ${format.format(points[0].value)} a ${format.format(last.value)} ${unit} en ${points.length} entrenos">
        ${grid}
        <line class="crosshair" x1="0" x2="0" y1="${PAD.top}" y2="${HEIGHT - PAD.bottom}" />
        <path class="line" d="${line}" />
        ${dots}
        <text class="axis" x="${PAD.left}" y="${HEIGHT - 6}">${shortDate(points[0].date)}</text>
        <text class="axis" x="${WIDTH - PAD.right}" y="${HEIGHT - 6}" text-anchor="end">${shortDate(last.date)}</text>
      </svg>
      <div class="sr-only"><table><caption>${escapeHtml(title)}</caption>${rows}</table></div>
    </div>`;
}

// "2,5 h" or "40 min": the compact scale of the time chart.
const shortHours = (seconds: number): string => (seconds >= 3600 ? `${KG.format(Math.round(seconds / 360) / 10)} h` : `${Math.round(seconds / 60)} min`);

const WEEK_DAYS = ['lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado', 'domingo'];
// X for miércoles, as Spanish calendars write it, so it does not clash with martes.
const WEEK_INITIALS = ['L', 'M', 'X', 'J', 'V', 'S', 'D'];

// The seven days of this week as list items, each trained one carrying its colour. Also used by the side menu.
export function weekDots(data: GymData, now: number): string {
  return thisWeek(data, now).days.map((day, index) => {
    const state = day.color ? 'entrenado' : day.isFuture ? 'por llegar' : 'sin entreno';
    const classes = [day.color && 'is-done', day.isToday && 'is-today', day.isFuture && 'is-future'].filter(Boolean).join(' ');
    return `<li class="${classes}"${day.color ? ` style="${escapeHtml(paintStyle(day.color))}"` : ''}>
      <span aria-hidden="true">${WEEK_INITIALS[index]}</span><span class="sr-only">${WEEK_DAYS[index]}${day.isToday ? ' (hoy)' : ''}: ${state}</span></li>`;
  }).join('');
}

const plural = (count: number, one: string, many: string): string => `${count} ${count === 1 ? one : many}`;

// Workouts, hours and weeks in a row. The best run is named only when it beats the one going on.
export function renderTotals(data: GymData, now: number): string {
  const { workouts, hours, bestStreak } = lifetimeStats(data);
  const streak = weekStreak(data.sessions, now);
  const total = (value: string, label: string): string => `<li><b class="x">${value}</b> <span>${label}</span></li>`;
  return `
    <ul class="pr-totals blk" aria-label="En total">
      ${total(String(workouts), workouts === 1 ? 'entreno' : 'entrenos')}${total(`${hours} h`, 'entrenadas')}${total(`${streak} sem`, streak === 1 ? 'seguida' : 'seguidas')}
    </ul>
    ${bestStreak > streak ? `<p class="pr-note">Mejor racha: ${plural(bestStreak, 'semana', 'semanas')}</p>` : ''}`;
}

const MONTH = new Intl.DateTimeFormat('es-ES', { month: 'long' });

// The first month there is to look at, counted back from this one: 0 or less.
function firstMonth(sessions: Session[], today: Date): number {
  return sessions.reduce((back, { date }) => {
    const at = new Date(date);
    return Math.min(back, (at.getFullYear() - today.getFullYear()) * 12 + at.getMonth() - today.getMonth());
  }, 0);
}

// A month as a calendar, each trained day in the colour of its workout like the week in «Entreno», and under it whose
// colour each one is. `back`: 0 is this month, -1 the one before. `more`: trusted markup, what opens its summary.
export function renderMonth(data: GymData, back = 0, now = Date.now(), more = ''): string {
  const today = new Date(now);
  const start = new Date(today.getFullYear(), today.getMonth() + back, 1);
  const length = new Date(start.getFullYear(), start.getMonth() + 1, 0).getDate();
  const byDay = new Map<number, { name: string; color: string }[]>();
  const sessions = data.sessions
    .filter(({ date }) => { const at = new Date(date); return at.getFullYear() === start.getFullYear() && at.getMonth() === start.getMonth(); })
    .sort((a, b) => Date.parse(a.date) - Date.parse(b.date));
  for (const session of sessions) {
    const day = new Date(session.date).getDate();
    byDay.set(day, [...(byDay.get(day) ?? []), sessionDay(data, session)]);
  }
  const first = (start.getDay() + 6) % 7;
  const days = Array.from({ length }, (_, i) => {
    const workouts = byDay.get(i + 1);
    const isToday = back === 0 && i + 1 === today.getDate();
    const color = workouts?.at(-1)!.color;
    const label = `${WEEK_DAYS[(first + i) % 7]}${isToday ? ' (hoy)' : ''}${workouts ? `: ${workouts.map(({ name }) => escapeHtml(name)).join(' y ')}` : ''}`;
    return `<li class="${[color && 'is-done', isToday && 'is-today'].filter(Boolean).join(' ')}"${color ? ` style="${escapeHtml(paintStyle(color))}"` : ''}><span aria-hidden="true">${i + 1}</span><span class="sr-only">${i + 1}, ${label}</span></li>`;
  }).join('');
  const key = new Map(sessions.map((session) => { const day = sessionDay(data, session); return [`${day.color} ${day.name}`, day]; }));
  const name = MONTH.format(start);
  const step = (by: number, label: string, isOver: boolean): string =>
    `<button type="button" class="ic" data-action="month" data-by="${by}" aria-label="${label}"${isOver ? ' disabled' : ''}>${icon(by < 0 ? 'back' : 'chevron')}</button>`;
  return `
    <section class="pr blk month" aria-labelledby="pr-month">
      <div class="month-head">
        <div aria-live="polite">
          <h2 id="pr-month">${name[0].toUpperCase()}${name.slice(1)}${start.getFullYear() === today.getFullYear() ? '' : ` de ${start.getFullYear()}`}</h2>
          <p class="pr-now">${sessions.length ? plural(sessions.length, 'entreno', 'entrenos') : 'Sin entrenos'}</p>
        </div>
        ${step(-1, 'Mes anterior', back <= firstMonth(data.sessions, today))}${step(1, 'Mes siguiente', back >= 0)}
      </div>
      <div class="month-week" aria-hidden="true">${WEEK_INITIALS.map((initial) => `<span>${initial}</span>`).join('')}</div>
      <ol class="month-days" style="--from:${first + 1}">${days}</ol>
      ${key.size ? `<ul class="month-key">${[...key.values()].map((day) => `<li><i style="background:${escapeHtml(day.color)}"></i>${escapeHtml(day.name)}</li>`).join('')}</ul>` : ''}
      ${more}
    </section>`;
}

// Workouts or time trained per week, with a switch between the two.
export function renderConsistency(data: GymData, metric: WeekMetric, now = Date.now()): string {
  const series = weekSeries(data.sessions, now, metric);
  const week = thisWeek(data, now);
  const values = series.map((week) => week.value);
  const isCount = metric === 'count';
  const WEEKLY_GOAL = weeklyGoal(data);
  const format = (value: number): string => (isCount ? `${value} ${value === 1 ? 'entreno' : 'entrenos'}` : value ? formatDuration(value) : 'sin tiempo');
  const max = Math.max(isCount ? WEEKLY_GOAL : 1, ...values);
  const left = 0;
  const right = 0;
  const bottom = HEIGHT - PAD.bottom;
  const band = (WIDTH - left - right) / WEEKS_SHOWN;
  const barWidth = band * 0.8;
  const y = (value: number): number => bottom - (value / max) * (bottom - PAD.top);

  const bars = series.map(({ start, value }, index) => {
    const bandX = left + index * band;
    const label = index === WEEKS_SHOWN - 1 ? 'Esta semana' : `Semana del ${shortDate(new Date(start).toISOString())}`;
    const tip = `${label} · ${format(value)}`;
    const x = bandX + (band - barWidth) / 2;
    const isNow = index === WEEKS_SHOWN - 1;
    const bar = value
      ? `<rect class="week-bar${isNow ? ' is-now' : ''}" x="${x.toFixed(1)}" y="${y(value).toFixed(1)}" width="${barWidth.toFixed(1)}" height="${(bottom - y(value)).toFixed(1)}" rx="6" />
        ${isCount ? `<text class="week-value${isNow ? ' is-now' : ''}" x="${(x + barWidth / 2).toFixed(1)}" y="${(y(value) + 17).toFixed(1)}" text-anchor="middle">${value}</text>` : ''}`
      : `<rect class="week-bar empty" x="${x.toFixed(1)}" y="${bottom - 3}" width="${barWidth.toFixed(1)}" height="3" rx="1.5" />`;
    return `<g class="bar-hit" data-tip="${escapeHtml(tip)}">
      <rect class="hit" x="${bandX.toFixed(1)}" y="${PAD.top}" width="${band.toFixed(1)}" height="${bottom - PAD.top}" />${bar}</g>`;
  }).join('');
  const rows = series.map(({ start, value }) => `<tr><td>${shortDate(new Date(start).toISOString())}</td><td>${format(value)}</td></tr>`).join('');
  // The weeks before this one that count: since the first workout, not the ones from before starting.
  const first = data.sessions.reduce((oldest, { date }) => Math.min(oldest, Date.parse(date)), now);
  const earlier = series.slice(0, -1).filter(({ start }) => start >= weekStart(first));
  const average = earlier.reduce((sum, { value }) => sum + value, 0) / earlier.length;
  // Time is averaged only over the earlier weeks that have timed workouts.
  const timedWeeks = series.slice(0, -1).filter((week) => week.timed);
  const timeAverage = timedWeeks.length ? timedWeeks.reduce((sum, week) => sum + week.value, 0) / timedWeeks.length : 0;
  const hasTime = !isCount && Math.max(...values) > 0;
  const title = isCount ? 'Entrenos por semana' : 'Tiempo por semana';
  const hint = isCount
    ? `Objetivo: ${WEEKLY_GOAL}.${earlier.length > 1 ? ` Media de las ${earlier.length} semanas anteriores: ${KG.format(Math.round(average * 10) / 10)} por semana.`
      : earlier.length ? ` La semana pasada, ${format(average)}.` : ''}`
    : timeAverage
      ? `Media de ${timedWeeks.length === 1 ? 'la semana anterior con tiempo' : `las ${timedWeeks.length} semanas anteriores con tiempo`}: ${formatDuration(Math.round(timeAverage))} por semana.`
      : 'El tiempo se cuenta desde que guardas entrenos con la duración medida.';
  // The goal line for workouts; for time, a line at the top of the scale says what the tallest bar means.
  const reference = isCount ? WEEKLY_GOAL : max;
  const segment = (value: WeekMetric, text: string) =>
    `<button type="button" class="metric-btn" data-action="chart-metric" data-metric="${value}" aria-pressed="${metric === value}">${text}</button>`;

  return `
    <section class="pr blk consistency" aria-labelledby="pr-weeks">
      <div class="pr-head">
        <h2 id="pr-weeks">Por semana</h2>
        <div class="metric-seg" role="group" aria-label="Qué mostrar">${segment('count', 'Entrenos')}${segment('seconds', 'Tiempo')}</div>
      </div>
      <p class="pr-now"><b>${week.count} de ${WEEKLY_GOAL}</b> esta semana${week.seconds !== undefined ? `, ${formatDuration(week.seconds)}` : ''}</p>
      <div class="chart">
        <div class="chart-tip" hidden></div>
        <svg viewBox="0 0 ${WIDTH} ${HEIGHT}" role="img" aria-label="${title} en las últimas ${WEEKS_SHOWN} semanas">
          ${isCount || hasTime ? `<line class="goal-line" x1="${left}" x2="${WIDTH - right}" y1="${y(reference)}" y2="${y(reference)}" />
          ${isCount ? '' : `<text class="axis" x="${WIDTH - right}" y="${y(reference) - 6}" text-anchor="end">${shortHours(reference)}</text>`}` : ''}
          <line class="grid" x1="${left}" x2="${WIDTH - right}" y1="${bottom}" y2="${bottom}" />
          ${bars}
          <text class="axis" x="${left}" y="${HEIGHT - 6}">${shortDate(new Date(series[0].start).toISOString())}</text>
          <text class="axis" x="${WIDTH - right}" y="${HEIGHT - 6}" text-anchor="end">Esta semana</text>
        </svg>
        <div class="sr-only"><table><caption>${title}</caption>${rows}</table></div>
      </div>
      <p class="pr-note">${hint}</p>
    </section>`;
}

function renderRecords(data: GymData): string {
  const recent = findRecords(data).reverse().slice(0, 5);
  const list = recent.length
    ? `<ul class="records-list">${recent.map((record) => `
        <li style="--c:${record.day.color}">
          <span><i class="dot"></i>${escapeHtml(record.exercise.name)}</span>
          <span><b>${formatSet(record.point, record.mode)}</b><small>${shortDate(record.date)}</small></span>
        </li>`).join('')}</ul>`
    : '<p class="pr-note">Aún no has batido ningún récord. Cuentan a partir del segundo entreno de cada ejercicio.</p>';
  return `
    <section class="pr blk records" aria-labelledby="pr-records">
      <div class="pr-head"><h2 id="pr-records">Récords recientes</h2></div>
      ${list}
    </section>`;
}

// The kilos moved in the last workout of the day, how they have changed since the first one, and its usual length.
function renderVolume(data: GymData, day: RoutineDay): string {
  const routineId = activeRoutine(data).id;
  const points = volumeSeries(data, routineId, day)
    .map((point) => ({ ...point, tip: `${shortDate(point.date)} · ${VOLUME.format(point.value)} kg` }));
  const seconds = dayAverageSeconds(data, routineId, day.id);
  const length = seconds !== undefined ? `${formatDuration(seconds)} de media` : '';
  if (!points.length) return length ? `<p class="pr-note">${length}</p>` : '';
  const last = points.at(-1)!.value;
  const change = points.length > 1 ? renderDelta(points[0].value, last, VOLUME) : '';
  return `
    <section class="pr blk pr-volume">
      <h2><span class="pr-head"><b class="x">${VOLUME.format(last)} kg</b> ${change}</span> <span class="pr-what">movidos en el último ${escapeHtml(day.name)}</span></h2>
      ${points.length > 1 ? renderLineChart(`Volumen de ${day.name}`, points, VOLUME) : ''}
      <p class="pr-note">Peso × repeticiones de todas las series.${length ? ` <span class="pr-length">${length}.</span>` : ''}</p>
    </section>`;
}

function renderExerciseProgress(id: string, name: string, points: Point[], mode: ProgressMode, open: boolean, index: number, picture: string): string {
  const first = points[0];
  const last = points.at(-1)!;
  const best = points.reduce((record, point) => (isBetter(point, record, mode) ? point : record));
  const describe = (point: Point): string => formatSet(point, mode);
  // The line follows the estimated max with weights, the reps with the body's own weight, the seconds in those by time, the help in assisted ones.
  const value = (point: Point): number => (isByCount(mode) ? point.reps : mode === 'weight' ? estimatedMax(point.weight, point.reps) : point.weight);
  const unit = mode === 'time' ? 's' : mode === 'reps' ? 'reps' : mode === 'assisted' ? 'kg de ayuda' : 'kg';
  const maxNote = (point: Point): string => (mode === 'weight' && point.reps > 1 ? ` · 1RM ≈ ${KG.format(value(point))} kg` : '');
  const chartPoints = points.map((point) => ({ date: point.date, value: value(point), tip: `${shortDate(point.date)} · ${describe(point)}${maxNote(point)}` }));
  const bodyId = `exp-body-${index}`;
  // One row per exercise: the last top set and how the weight moved; tapping it unfolds the facts and the chart.
  return `
    <section class="exp${open ? ' is-expanded' : ''}">
      <button type="button" class="exp-row" data-action="toggle-exercise" data-id="${escapeHtml(id)}" aria-expanded="${open}" aria-controls="${bodyId}">
        <span class="rt-pic" aria-hidden="true"><span class="hm-pic" data-figure="${escapeHtml(id)}">${picture}</span></span>
        <span class="exp-main"><strong>${escapeHtml(name)}</strong><span class="exp-meta">${describe(last)}</span></span>
        ${points.length > 1 ? renderDelta(value(first), value(last), KG, mode === 'assisted' ? 'kg' : unit, mode === 'assisted') : ''}
        <span class="session-chevron" aria-hidden="true">${icon('chevron')}</span>
      </button>
      <div class="session-body" id="${bodyId}"><div class="exp-body">
        <dl class="pc-facts">
          <div><dt>Inicio</dt><dd>${describe(first)}</dd></div>
          <div><dt>Último</dt><dd>${describe(last)}</dd></div>
          <div><dt>Récord</dt><dd>${describe(best)}</dd></div>
        </dl>
        ${mode === 'weight' ? `<p class="pc-hint">La línea sigue tu 1RM estimado: lo que podrías levantar una vez según peso y repeticiones. Ahora ${KG.format(value(last))} kg; récord ${KG.format(value(best))} kg.</p>` : ''}
        ${points.length > 1
          ? renderLineChart(mode === 'weight' ? `1RM estimado de ${name}` : name, chartPoints, KG, unit)
          : '<p class="pc-hint">Guarda otro entreno de este día para ver la evolución.</p>'}
      </div></div>
    </section>`;
}

function renderDayProgress(data: GymData, day: RoutineDay, openExercises: Set<string>, pictureOf: (id: string) => string): string {
  const withData: string[] = [];
  const withoutData: string[] = [];
  for (const { exerciseId } of day.exercises) {
    const name = exerciseName(data, exerciseId);
    const mode = progressMode(data, exerciseId);
    const points = topSets(exerciseId, data.sessions, mode);
    if (points.length) withData.push(renderExerciseProgress(exerciseId, name, points, mode, openExercises.has(exerciseId), withData.length, pictureOf(exerciseId)));
    else withoutData.push(escapeHtml(name));
  }
  if (withData.length === 0) {
    return `${renderVolume(data, day)}<section class="hm-block"><h2 class="x">Aún no hay nada de ${escapeHtml(day.name)}</h2>
      <p class="hm-detail">Cuando guardes entrenos con el peso o las repeticiones apuntados, aquí verás cómo progresa cada ejercicio.</p></section>`;
  }
  const pending = withoutData.length ? `<p class="pr-note">Sin datos todavía: ${withoutData.join(', ')}.</p>` : '';
  return `${renderVolume(data, day)}<section class="pr" aria-labelledby="pr-exercises"><div class="pr-head"><h2 id="pr-exercises">Ejercicios</h2></div>
      <div class="exp-list blk">${withData.join('')}</div>${pending}</section>`;
}

// «General»: what covers every workout.
export const renderGeneral = (data: GymData, metric: WeekMetric, bank?: BankIndex, now = Date.now(), month = 0, more = ''): string => (data.sessions.length
  ? renderTotals(data, now) + renderMonth(data, month, now, more) + renderConsistency(data, metric, now) + renderMuscleVolume(data, bank, now) + renderRecords(data)
  : `<section class="hm-block"><h2 class="x">Aquí verás tu progreso</h2>
      <p class="hm-detail">En cuanto guardes tu primer entreno: cuántos llevas, tus semanas y tus récords.</p></section>`);

// «Por entreno»: the day buttons and, below, the progress of the chosen one.
export function renderByDay(data: GymData, day: RoutineDay | undefined, openExercises: Set<string>, pictureOf: (id: string) => string): string {
  if (!day) return `<section class="hm-block"><h2 class="x">Tu rutina aún no tiene días</h2><p class="hm-detail">Añade uno para ver aquí cómo progresa.</p></section>`;
  const tabs = activeRoutine(data).days.map((item) => `
    <button type="button" class="day-tab ${item.id === day.id ? 'active' : ''}" style="--c:${escapeHtml(item.color)}" data-day="${escapeHtml(item.id)}"
            aria-pressed="${item.id === day.id}"><strong>${escapeHtml(item.shortName ?? item.name)}</strong></button>`).join('');
  return `<div class="days rt-days" role="group" aria-label="Elige el entreno">${tabs}</div>${renderDayProgress(data, day, openExercises, pictureOf)}`;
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
