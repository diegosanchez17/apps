import { describe, expect, it } from 'vitest';
import { draftKey, migrate, type GymData, type RoutineDay, type Session } from './data';
import { renderHome } from './today-home-view';

const NOW = new Date(2026, 11, 24, 19, 0);
const HOUR = 3_600_000;
const ago = (hours: number): string => new Date(NOW.getTime() - hours * HOUR).toISOString();

const day = (id: string, exercises = 5): RoutineDay => ({
  id, name: id, focus: '', color: '#eab308',
  exercises: Array.from({ length: exercises }, (_, i) => ({ exerciseId: `${id}-${i}`, sets: 3, reps: '8', restSeconds: 90 })),
});
const session = (dayId: string, hours: number, extra: Partial<Session> = {}): Session => ({ id: `${dayId}${hours}`, date: ago(hours), routineId: 'r', dayId, entries: {}, ...extra });
function gym(days: RoutineDay[], sessions: Session[] = []): GymData {
  return migrate({ version: 2, routines: [{ id: 'r', name: 'R', createdAt: ago(999), days }], activeRoutineId: 'r', exercises: {}, sessions });
}
function open(data: GymData, dayId: string, ticked: number, hours: number): void {
  let left = ticked;
  const entries = Object.fromEntries(data.routines[0].days.find(({ id }) => id === dayId)!.exercises
    .map((exercise) => [exercise.exerciseId, Array.from({ length: 3 }, () => ({ weight: '', reps: left > 0 ? '8' : '', done: left-- > 0 }))]));
  data.drafts[draftKey('r', dayId)] = { ...session(dayId, hours), startedAt: ago(hours), lastSetAt: ago(hours), entries };
}
const home = (data: GymData): string => renderHome(data, undefined, NOW);
const block = (html: string): string => html.slice(html.indexOf('class="hm-block'), html.indexOf('</section>', html.indexOf('class="hm-block')));
const list = (html: string): string => html.slice(html.indexOf('class="hm-list'));

describe('The home of «Entreno»', () => {
  it('starts the workout that comes next, and lists the others', () => {
    const html = home(gym([day('Uno'), day('Dos'), day('Tres')], [session('Uno', 30)]));
    expect(block(html)).toContain('data-pick-day="Dos"');
    expect(block(html)).toContain('5 ejercicios');
    expect(block(html)).toContain('Empezar');
    expect(html).toContain('O elige otro');
    expect(list(html)).toContain('Ayer');
    expect(list(html)).toContain('Aún sin entrenar');
    expect(list(html)).not.toContain('data-pick-day="Dos"');
    expect(html).toContain('aria-label="Esta semana"');
  });

  it('goes on with the one under way, ticking what is finished', () => {
    const data = gym([day('Uno'), day('Dos')]);
    open(data, 'Dos', 6, 1);
    const html = block(home(data));
    expect(html).toContain('A medias, 6 de 15 series');
    expect(html).toContain('Seguir');
    expect(html.match(/is-done/g)).toHaveLength(2);
  });

  it('leaves one forgotten days ago in the list, with what it had', () => {
    const data = gym([day('Uno'), day('Dos')]);
    open(data, 'Dos', 3, 72);
    const html = home(data);
    expect(block(html)).toContain('data-pick-day="Uno"');
    expect(list(html)).toContain('A medias, 3 de 15 series');
  });

  it('sums up what was done today and puts it last, to be done again', () => {
    const sets = Array.from({ length: 4 }, () => ({ weight: '40', reps: '8', done: true }));
    const data = gym([day('Uno'), day('Dos')], [session('Uno', 1, { day: { name: 'Uno', color: '#eab308' }, entries: { 'Uno-0': sets }, durationSeconds: 3960, coins: 2 })]);
    const html = home(data);
    expect(block(html)).toContain('Uno, hecho');
    expect(block(html)).toContain('4 series en 1 h 06 min');
    expect(block(html)).toContain('2 monedas más');
    expect(block(html)).not.toContain('data-pick-day');
    expect(html).toContain('Lo siguiente');
    expect(list(html).indexOf('data-pick-day="Dos"')).toBeLessThan(list(html).indexOf('data-pick-day="Uno"'));
    expect(list(html)).toContain('Hoy');
  });

  it('shows five figures at most, the last one saying how many more', () => {
    const figures = (count: number): string => block(home(gym([day('Uno', count)])));
    expect(figures(5).match(/class="hm-fig[" ]/g)).toHaveLength(5);
    expect(figures(5)).not.toContain('hm-more');
    expect(figures(8).match(/class="hm-fig[" ]/g)).toHaveLength(5);
    expect(figures(8)).toMatch(/hm-more[^>]*>\+3</);
  });

  it('has no list when there is nothing else to choose, and says which days have no exercises', () => {
    expect(home(gym([day('Uno')]))).not.toContain('O elige otro');
    expect(list(home(gym([day('Uno'), day('Dos', 0)])))).toContain('Sin ejercicios todavía');
  });

  it('invites to make the first routine, by hand or by the app, and to fill an empty one', () => {
    const first = home(migrate({}));
    expect(first).toContain('Crea tu primera rutina');
    expect(first).toContain('data-action="rt-make"');
    expect(first).toContain('data-action="edit-routine"');
    expect(first).toContain('data-action="rt-bank"');
    expect(first).not.toContain('Esta semana');
    const empty = home(gym([day('Uno', 0)]));
    expect(empty).toContain('Esta rutina aún no tiene ejercicios');
    expect(empty).toContain('Editar rutina');
  });

  it('writes the names of the days as they are, never as markup', () => {
    const html = home(gym([day('<img src=x>'), day('<b>Dos</b>')]));
    expect(html).not.toContain('<img src=x>');
    expect(html).not.toContain('<b>Dos</b>');
  });
});
