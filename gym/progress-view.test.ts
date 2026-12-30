// «Progreso» as it is drawn: the totals, the chart by weeks and each workout day.
import { describe, expect, it } from 'vitest';
import { escapeHtml } from '../shared/html';
import { activeRoutine, migrate, type GymData, type Session } from './data';
import { renderByDay, renderConsistency, renderGeneral, renderMonth, renderTotals } from './progress';

// Local times; 10 Dec 2026 is a Thursday.
const at = (m: number, d: number, h = 10): string => new Date(2026, m - 1, d, h).toISOString();
const now = new Date(2026, 11, 10, 18).getTime();
const done = (weight: string, reps: string) => [{ weight, reps, done: true }];
function gym(...list: [date: string, dayId: string, seconds?: number, entries?: Session['entries']][]): GymData {
  const data = migrate({ sessions: [] });
  data.sessions = list.map(([date, dayId, durationSeconds, entries = {}], i) =>
    ({ id: `s${i}`, date, routineId: 'rutina-03', dayId, entries, ...(durationSeconds !== undefined && { durationSeconds }) }));
  return data;
}
const words = (html: string): string => html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();

describe('the totals', () => {
  it('says how many workouts, the hours and the weeks in a row', () => {
    const html = words(renderTotals(gym([at(12, 1), 'push', 5400], [at(12, 8), 'quads', 5400]), now));
    expect(html).toContain('2 entrenos');
    expect(html).toContain('3 h entrenadas');
    expect(html).toContain('2 sem seguidas');
    expect(words(renderTotals(gym([at(12, 8), 'quads', 60]), now))).toContain('1 entreno 0 h');
  });

  it('names the best run only when it beats the one going on', () => {
    expect(renderTotals(gym([at(12, 1), 'push'], [at(12, 8), 'push']), now)).not.toContain('Mejor racha');
    const broken = gym([at(11, 3), 'push'], [at(11, 10), 'push'], [at(11, 17), 'push'], [at(12, 8), 'push']);
    expect(words(renderTotals(broken, now))).toContain('Mejor racha: 3 semanas');
  });
});

describe('the month', () => {
  const data = gym([at(10, 30), 'push'], [at(12, 1), 'push'], [at(12, 9, 9), 'push'], [at(12, 9, 19), 'quads'], [at(12, 31, 23), 'push']);
  data.sessions.reverse();
  const cell = (html: string, day: number): string => html.match(new RegExp(`<li[^>]*><span aria-hidden="true">${day}</span>[\\s\\S]*?</li>`))?.[0] ?? '';
  const color = (id: string): string => activeRoutine(data).days.find((day) => day.id === id)!.color;

  it('paints each trained day in the colour of its workout, the last one if there were two', () => {
    const html = renderMonth(data, 0, now);
    expect(words(html)).toMatch(/^Diciembre 4 entrenos/);
    expect(html.match(/is-done/g)).toHaveLength(3);
    expect(cell(html, 1)).toContain(color('push'));
    expect(cell(html, 9)).toContain(color('quads'));
    expect(cell(html, 10)).toContain('is-today');
    expect(cell(html, 2)).not.toMatch(/is-done|style/);
  });
  it('starts on the weekday the month starts on, with all its days', () => {
    // 1 Dec 2026 is a Tuesday; 1 Nov 2026, a Sunday.
    expect(renderMonth(data, 0, now)).toContain('--from:2');
    expect(renderMonth(data, 0, now).match(/<li/g)!.length).toBeGreaterThanOrEqual(31);
    expect(renderMonth(data, -1, now)).toContain('--from:7');
    expect(cell(renderMonth(data, -1, now), 30)).not.toBe('');
    expect(cell(renderMonth(data, -1, now), 31)).toBe('');
  });
  it('goes back to the month of the first workout and no further than this one', () => {
    const steps = (html: string): boolean[] => [...html.matchAll(/data-action="month"[^>]*>/g)].map(([tag]) => !/ disabled/.test(tag));
    expect(steps(renderMonth(data, 0, now))).toEqual([true, false]);
    expect(steps(renderMonth(data, -1, now))).toEqual([true, true]);
    expect(steps(renderMonth(data, -2, now))).toEqual([false, true]);
    expect(steps(renderMonth(gym(), 0, now))).toEqual([false, false]);
  });
  it('names the year only when it is another one', () => {
    expect(words(renderMonth(data, -11, now))).toMatch(/^Enero Sin entrenos/);
    expect(words(renderMonth(data, -12, now))).toMatch(/^Diciembre de 2025/);
  });
  it('says which workout each colour is', () => {
    const names = words(renderMonth(data, 0, now).split('month-key')[1]);
    for (const id of ['push', 'quads']) expect(names).toContain(activeRoutine(data).days.find((day) => day.id === id)!.name);
    expect(renderMonth(data, -1, now)).not.toContain('month-key');
  });
});

describe('the chart by weeks', () => {
  const data = gym([at(12, 1), 'push', 3600], [at(12, 7), 'push', 4000], [at(12, 9), 'quads', 3980]);
  it('says how this week goes against the goal, and the time', () => {
    const html = words(renderConsistency(data, 'count', now));
    expect(html).toContain('2 de 4 esta semana, 2 h 13 min');
    expect(html).toContain('Objetivo: 4');
    expect(html).toContain('La semana pasada, 1 entreno.');
  });
  it('averages only the weeks since the first workout, the ones left empty included', () => {
    const since = gym([at(11, 17), 'push'], [at(11, 18), 'quads'], [at(12, 1), 'push'], [at(12, 9), 'quads']);
    expect(words(renderConsistency(since, 'count', now))).toContain('Media de las 3 semanas anteriores: 1 por semana.');
  });
  it('averages the nine weeks before this one once there are more', () => {
    const long = gym([at(3, 2), 'push'], ...Array.from({ length: 9 }, (_, i): [string, string] => [at(12, 1 - i * 7), 'push']));
    expect(words(renderConsistency(long, 'count', now))).toContain('Media de las 9 semanas anteriores: 1 por semana.');
  });
  it('has no average in the first week', () => {
    const html = words(renderConsistency(gym([at(12, 9), 'push']), 'count', now));
    expect(html).toContain('Objetivo: 4.');
    expect(html).not.toMatch(/Media|semana pasada/);
  });
  it('switches to the time, with its own average', () => {
    const html = renderConsistency(data, 'seconds', now);
    expect(html).toMatch(/data-metric="seconds" aria-pressed="true"/);
    expect(html).toMatch(/data-metric="count" aria-pressed="false"/);
    expect(words(html)).toContain('Media de la semana anterior con tiempo: 1 h');
  });
  it('leaves the time out while no workout of the week has any', () => {
    expect(words(renderConsistency(gym([at(12, 9), 'push']), 'count', now))).toMatch(/1 de 4 esta semana(?!,)/);
  });
});

describe('«General»', () => {
  it('no longer has the card of the week, which is in «Entreno»', () => {
    const html = renderGeneral(gym([at(12, 9), 'push', 3600]), 'count', undefined, now);
    expect(html).not.toContain('wn-days');
    expect(html.indexOf('pr-totals')).toBeLessThan(html.indexOf('month-days'));
    expect(html.indexOf('month-days')).toBeLessThan(html.indexOf('consistency'));
    // The totals and each section are a block of their own.
    expect(html).toContain('<ul class="pr-totals blk"');
    expect(html.match(/<section class="[^"]*"/g)?.every((tag) => /\bblk\b/.test(tag))).toBe(true);
    expect(html).toContain('Récords recientes');
  });
  it('has nothing to count before the first workout', () => {
    const html = renderGeneral(gym(), 'count', undefined, now);
    expect(html).not.toContain('<svg viewBox="0 0 320');
    expect(html).toContain('Aquí verás tu progreso');
  });
});

describe('«Por entreno»', () => {
  const data = migrate({ sessions: [] });
  const day = activeRoutine(data).days[0];
  const [exercise] = day.exercises;
  data.sessions = [1, 8].map((d, i) => ({ id: `v${d}`, date: at(12, d), routineId: activeRoutine(data).id, dayId: day.id, durationSeconds: 3960, entries: { [exercise.exerciseId]: done(String(40 + i * 5), '10') } }));

  it('leads with the kilos moved in the last one, how they changed and its average length', () => {
    const html = words(renderByDay(data, day, new Set(), () => ''));
    expect(html).toContain('450 kg');
    expect(html).toContain('+50 kg');
    expect(html).toContain(`movidos en el último ${escapeHtml(day.name)}`);
    expect(html).toContain('1 h 06 min de media');
  });
  it('has a row per exercise, with its picture, that unfolds what it did before', () => {
    const html = renderByDay(data, day, new Set([exercise.exerciseId]), (id) => `[${id}]`);
    expect(html).toContain('<section class="pr blk pr-volume">');
    expect(html).toContain('<div class="exp-list blk">');
    expect(html).toContain(`data-figure="${exercise.exerciseId}">[${exercise.exerciseId}]`);
    expect(html).toMatch(/data-action="toggle-exercise"[^>]*aria-expanded="true"/);
    for (const fact of ['Inicio', 'Último', 'Récord']) expect(html).toContain(`<dt>${fact}</dt>`);
    expect(html).toContain('Sin datos todavía');
  });
});
