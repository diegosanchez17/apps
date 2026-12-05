// Calendar dates as ISO strings (YYYY-MM-DD). All arithmetic in UTC so DST changes never skip a day.
const DAY_MS = 86_400_000;
const MONTHS = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];
const WEEKDAYS = ['dom', 'lun', 'mar', 'mié', 'jue', 'vie', 'sáb'];

function toUtc(iso: string): number {
  const [y, m, d] = iso.split('-').map(Number);
  return Date.UTC(y, m - 1, d);
}

function isIso(value: string | undefined): value is string {
  return !!value && /^\d{4}-\d{2}-\d{2}$/.test(value);
}

export function toIso(ms: number): string {
  return new Date(ms).toISOString().slice(0, 10);
}

export function todayIso(now = new Date()): string {
  return toIso(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()));
}

export function addDays(iso: string, days: number): string {
  return toIso(toUtc(iso) + days * DAY_MS);
}

export function dateRange(start: string, end: string): string[] {
  if (!isIso(start) || !isIso(end)) return [];
  const from = toUtc(start);
  const to = toUtc(end);
  const dates: string[] = [];
  for (let t = from; t <= to; t += DAY_MS) dates.push(toIso(t));
  return dates;
}

export function dayCount(start?: string, end?: string): number {
  return start && end ? dateRange(start, end).length : 0;
}

function parts(iso: string): { y: number; m: number; d: number; wd: number } {
  const date = new Date(toUtc(iso));
  return { y: date.getUTCFullYear(), m: date.getUTCMonth(), d: date.getUTCDate(), wd: date.getUTCDay() };
}

export function formatDay(iso: string): string {
  const { m, d, wd } = parts(iso);
  return `${WEEKDAYS[wd]} ${d} ${MONTHS[m]}`;
}

export function formatShort(iso: string): string {
  const { m, d } = parts(iso);
  return `${d} ${MONTHS[m]}`;
}

export function formatLong(iso: string): string {
  const { y, m, d } = parts(iso);
  return `${d} ${MONTHS[m]} ${y}`;
}

export function formatRange(start?: string, end?: string): string {
  if (!isIso(start)) return isIso(end) ? formatLong(end) : 'Sin fechas';
  if (!isIso(end) || end === start) return formatLong(start);
  const a = parts(start);
  const b = parts(end);
  if (a.y !== b.y) return `${formatLong(start)} – ${formatLong(end)}`;
  if (a.m !== b.m) return `${a.d} ${MONTHS[a.m]} – ${b.d} ${MONTHS[b.m]} ${b.y}`;
  return `${a.d}–${b.d} ${MONTHS[a.m]} ${a.y}`;
}

export function yearOf(start?: string): number | null {
  return isIso(start) ? parts(start).y : null;
}
