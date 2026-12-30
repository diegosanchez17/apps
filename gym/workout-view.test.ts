import { describe, expect, it } from 'vitest';
import type { SetLog } from './data';
import type { TodayRow } from './today';
import { exerciseHtml, stripHtml, type ExerciseView } from './workout-view';

const row = (id = 'remo', extra: Partial<TodayRow> = {}): TodayRow =>
  ({ exercise: { exerciseId: id, sets: 3, reps: '8-10', restSeconds: 150 }, extra: false, stopped: false, skipped: false, ...extra });
const set = (weight = '', reps = '', done = false, side?: 'L' | 'R'): SetLog => ({ weight, reps, done, ...(side && { side }) });
const view = (extra: Partial<ExerciseView> = {}): ExerciseView => ({
  row: row(), name: 'Remo en T', sets: [set('40', '8', true), set(), set()], previous: [set('40', '8', true), set('40', '7', true), set('40', '6', true)],
  order: 'alternate', cleared: new Set(), tags: [], canSkip: true, next: { id: 'jalon', name: 'Jalón' }, ...extra,
});
const count = (html: string, text: string): number => html.split(text).length - 1;
// Without tags, to read what is on screen.
const text = (html: string): string => html.replace(/<svg.*?<\/svg>/gs, '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();

describe('The exercise under way', () => {
  it('shows one set in big, the first still to do, with last time’s figures', () => {
    const html = exerciseHtml(view());
    expect(count(html, 'class="wk-cur"')).toBe(1);
    expect(html).toContain('Serie 2 hecha');
    expect(html).toMatch(/data-field="weight"[^>]*placeholder="40"|placeholder="40"[^>]*data-field="weight"/);
    expect(html).toMatch(/placeholder="7"/);
    expect(text(html)).toContain('40 kg × 8');
    expect(text(html)).toContain('40 kg × 6');
  });

  it('changes the rest from its own label, except once it is over for today', () => {
    expect(exerciseHtml(view())).toMatch(/<button[^>]*data-action="rest" data-ex-id="remo"/);
    expect(text(exerciseHtml(view()))).toContain('2:30 min');
    const over = exerciseHtml(view({ row: row('remo', { stopped: true }), sets: [set('40', '8', true)] }));
    expect(over).not.toContain('data-action="rest"');
    expect(text(over)).toContain('2:30 min');
  });

  it('opens its sheet or, when it is not in the bank, the last times it was done', () => {
    expect(exerciseHtml(view())).not.toContain('bank-info');
    expect(exerciseHtml(view({ sheetId: 'T_Row', hasPast: true }))).toContain('aria-label="Ficha técnica de Remo en T"');
    expect(exerciseHtml(view({ hasPast: true }))).toContain('aria-label="Últimas veces de Remo en T"');
  });

  it('opens in big the one chosen by hand; one already done only closes', () => {
    expect(exerciseHtml(view({ selected: 2 }))).toContain('Serie 3 hecha');
    const done = exerciseHtml(view({ selected: 0 }));
    expect(count(done, 'class="wk-cur"')).toBe(1);
    expect(done).toMatch(/data-action="set-close"[^>]*>.*Listo/s);
    expect(done).not.toContain('data-action="set-done"');
  });

  it('shows «–» for no weight, before and after writing it down', () => {
    const none = exerciseHtml(view({ previous: undefined, sets: [set('', '8', true), set()] }));
    expect(none).toMatch(/placeholder="–"[^>]*data-field="weight"|data-field="weight"[^>]*placeholder="–"/);
    expect(text(none)).toContain('8 reps');
    // Taken down to nothing by hand: last time's weight does not come back.
    expect(exerciseHtml(view({ cleared: new Set([1]) }))).not.toContain('placeholder="40"');
  });

  it('always says the note of the routine, and what is worth knowing today', () => {
    const html = exerciseHtml(view({ row: { ...row(), exercise: { ...row().exercise, notes: 'Por <pierna>' } }, tags: [{ kind: 'raise', text: 'Prueba con 44 kg' }] }));
    expect(html).toContain('Por &#60;pierna&#62;');
    expect(html).toContain('Prueba con 44 kg');
    expect(text(html)).toContain('3 × 8-10');
    expect(text(html)).toContain('2:30 min');
  });

  it('has its goal, its rest and what is worth knowing in labels, and its menu under the sets', () => {
    const head = (extra: Partial<ExerciseView> = {}): string => exerciseHtml(view({ tags: [{ kind: 'today', text: 'Solo hoy' }], ...extra })).split('class="blk')[0];
    expect(head().match(/class="wk-chip[ "]/g)).toHaveLength(3);
    expect(text(head())).toContain('Remo en T 3 × 8-10 Descanso, 2:30 min Solo hoy');
    expect(head()).not.toContain('data-more');
    const html = exerciseHtml(view());
    expect(html.indexOf('data-more')).toBeGreaterThan(html.indexOf('data-action="set-add"'));
  });

  it('keeps the sets together in one block, with how many there are at its foot', () => {
    const block = exerciseHtml(view()).split('class="blk')[1];
    expect(count(exerciseHtml(view()), 'class="blk')).toBe(1);
    expect(block.indexOf('data-action="set-add"')).toBeGreaterThan(block.lastIndexOf('class="wk-set'));
  });

  it('alternating sides says which one each line is, and which one the button ticks', () => {
    const sets = [set('30', '10', true, 'L'), set('', '', false, 'R'), set('', '', false, 'L'), set('', '', false, 'R')];
    const html = exerciseHtml(view({ sets, previous: undefined }));
    expect(html).toContain('Serie 1, derecha');
    expect(html).toContain('Derecha hecha');
    expect(text(html)).toContain('Izq');
    expect(count(html, 'class="wk-side"')).toBe(3);
    expect(html).not.toContain('class="wk-group"');
  });

  it('one side and then the other are two groups with their title', () => {
    const sets = [set('30', '10', true, 'L'), set('', '', false, 'R'), set('', '', false, 'L'), set('', '', false, 'R')];
    const html = exerciseHtml(view({ sets, previous: undefined, order: 'block' }));
    expect(count(html, 'class="wk-group"')).toBe(2);
    expect(html).toContain('Serie 2 hecha');
    expect(html.indexOf('Izquierda')).toBeLessThan(html.indexOf('Derecha'));
  });
});

describe('An exercise with nothing left to do', () => {
  const sets = [set('40', '8', true), set('40', '8', true)];
  it('finished, goes on to the next one or ends the workout', () => {
    const html = exerciseHtml(view({ sets }));
    expect(html).not.toContain('class="wk-cur"');
    expect(html).toMatch(/data-open="jalon"[^>]*>Siguiente: Jalón</);
    const last = exerciseHtml(view({ sets, next: undefined }));
    expect(last).toMatch(/data-action="finish"[^>]*>Terminar entreno</);
  });

  it('skipped, says so and offers to take it up again or go on', () => {
    const html = exerciseHtml(view({ row: row('remo', { stopped: true, skipped: true }), sets: [] }));
    expect(html).toContain('Hoy no lo haces');
    expect(html).toContain('data-action="today-resume"');
    expect(html).toContain('Siguiente: Jalón');
    expect(html).not.toContain('data-more');
    expect(html).not.toMatch(/class="(blk|wk-chip)/);
  });

  it('left halfway, keeps what was done and offers to take it up again', () => {
    const html = exerciseHtml(view({ row: row('remo', { stopped: true }), sets: [set('40', '8', true)] }));
    expect(text(html)).toContain('40 kg × 8');
    expect(html).toContain('data-action="today-resume"');
    expect(html).not.toContain('today-skip');
    expect(html).not.toContain('Terminar entreno');
  });

  it('has only the note left at the foot: its own button, not a menu of one', () => {
    const foot = (note?: string): string => exerciseHtml(view({ sets, note }));
    expect(foot()).not.toContain('data-more');
    expect(foot()).toMatch(/class="ic" data-action="note-open" aria-label="Añadir nota a Remo en T"/);
    expect(foot('Floja')).toContain('aria-label="Editar nota de Remo en T"');
    expect(exerciseHtml(view())).toContain('data-more');
  });
});

describe('The strip of exercises', () => {
  const rows = [row('a'), row('b'), row('c', { stopped: true, skipped: true })];
  const entries = { a: [set('1', '1', true)], b: [set('1', '1', true), set()], c: [] };
  const html = stripHtml(rows, entries, 'b', (id) => `<${id}>`, () => '<img>');
  it('marks the open one, ticks the finished one and dims the skipped one', () => {
    expect(count(html, 'aria-current="step"')).toBe(1);
    expect(html).toMatch(/data-open="b"[^>]*aria-current="step"|aria-current="step"[^>]*data-open="b"/);
    expect(count(html, 'is-done')).toBe(1);
    expect(count(html, 'is-skipped')).toBe(1);
  });
  it('says the name and how many sets, escaped', () => {
    expect(html).toContain('aria-label="&#60;b&#62;, 1 de 2 series"');
    expect(html).toContain('aria-label="&#60;c&#62;, hoy no"');
  });
  it('ends with the way to add another one, which is no longer in each exercise', () => {
    expect(count(html, 'data-action="today-add"')).toBe(1);
    expect(html.lastIndexOf('data-open')).toBeLessThan(html.indexOf('data-action="today-add"'));
    expect(html).toContain('aria-label="Añadir ejercicio, solo hoy"');
    expect(exerciseHtml(view())).not.toContain('today-add');
  });
});
