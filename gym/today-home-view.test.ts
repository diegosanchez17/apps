import { describe, expect, it } from 'vitest';
import bankData from './bank-data.json';
import { makeBankIndex, type BankExercise } from './bank';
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
const next = (html: string): string => html.slice(html.indexOf('class="hm-next"'), html.indexOf('</button>', html.indexOf('class="hm-next"')));
const list = (html: string): string => html.slice(html.indexOf('class="hm-list'));
const listed = (html: string): string[] => [...list(html).matchAll(/data-pick-day="([^"]+)"/g)].map(([, id]) => id);

describe('The home of «Entreno»', () => {
  it('starts the workout that comes next, and lists the others', () => {
    const html = home(gym([day('Uno'), day('Dos'), day('Tres')], [session('Uno', 30)]));
    expect(block(html)).toContain('data-pick-day="Dos"');
    expect(block(html)).toContain('5 ejercicios');
    expect(block(html)).toContain('Empezar');
    expect(html).toContain('O elige otro');
    expect(html).toContain('<ul class="hm-list blk">');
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

  // Left half done last night, or finished without «Terminar»: nothing was saved, so it is still the day that comes next.
  it('says so when the one that comes next was left half done, however long ago', () => {
    for (const ticked of [4, 15]) {
      const data = gym([day('Uno'), day('Dos')], [session('Uno', 96)]);
      open(data, 'Dos', ticked, 20);
      const html = home(data);
      expect(block(html)).toContain('data-pick-day="Dos"');
      expect(block(html)).toContain(`A medias, ${ticked} de 15 series`);
      expect(block(html)).toContain('Seguir');
      expect(block(html)).not.toContain('Empezar');
    }
  });

  it('never says it has been days without training over a workout that has begun', () => {
    for (const hours of [1, 20]) {
      const data = gym([day('Uno'), day('Dos')], [session('Uno', 96)]);
      expect(home(data)).toContain('sin entrenar.');
      open(data, 'Dos', 4, hours);
      expect(home(data)).not.toContain('sin entrenar.');
      expect(home(data)).toContain('¿Seguimos donde lo dejamos?');
    }
  });

  // The name shares its line with the feet of the Minimi: its size follows its longest word, so none is cut in two.
  it('sizes the name by its longest word', () => {
    expect(block(home(gym([day('Cuádriceps y femoral')])))).toMatch(/--word:10[;"]/);
    expect(block(home(gym([day('Día 1')])))).toMatch(/--word:3[;"]/);
  });

  it('leaves one forgotten days ago in the list, with what it had', () => {
    const data = gym([day('Uno'), day('Dos')]);
    open(data, 'Dos', 3, 72);
    const html = home(data);
    expect(block(html)).toContain('data-pick-day="Uno"');
    expect(list(html)).toContain('A medias, 3 de 15 series');
  });

  it('leads to the stretches of what was done today, until they are done', () => {
    const bank = makeBankIndex(bankData as BankExercise[]);
    const data = gym([day('Uno'), day('Dos')], [session('Uno', 1)]);
    const shown = (): string => block(renderHome(data, bank, NOW));
    // Its own exercises, which the bank does not know, have none.
    expect(shown()).not.toContain('data-action="stretch"');
    data.exercises['Uno-0'] = { id: 'Uno-0', name: (bankData as BankExercise[])[0].name };
    expect(shown()).toContain('data-action="stretch" data-id="Uno1"');
    expect(home(data)).not.toContain('data-action="stretch"');
    data.sessions[0].stretched = true;
    expect(shown()).not.toContain('data-action="stretch"');
    expect(shown()).toContain('Estirado');
  });

  it('ticks what was trained today and shows what was left out without a tick', () => {
    const set = { weight: '40', reps: '8', done: true };
    const html = block(home(gym([day('Uno')], [session('Uno', 1, { entries: { 'Uno-1': [{ weight: '', reps: '', done: false }], 'Uno-0': [set] } })])));
    expect([...html.matchAll(/class="hm-fig( is-done)?"><span class="hm-pic" data-figure="([^"]+)"/g)].map(([, done, id]) => [id, !!done])).toEqual([['Uno-0', true], ['Uno-1', false]]);
    expect(html).toContain('1 serie');
  });

  it('sums up what was done today and puts it last, to be done again', () => {
    const sets = Array.from({ length: 4 }, () => ({ weight: '40', reps: '8', done: true }));
    const data = gym([day('Uno'), day('Dos')], [session('Uno', 1, { day: { name: 'Uno', color: '#eab308' }, entries: { 'Uno-0': sets }, durationSeconds: 3960, coins: 2 })]);
    const html = home(data);
    expect(block(html)).toContain('Uno, hecho');
    expect(block(html)).toContain('4 series en 1 h 06 min');
    expect(block(html)).toContain('2 monedas más');
    expect(block(html)).not.toContain('data-pick-day');
    expect(next(html)).toContain('data-pick-day="Dos"');
    expect(next(html)).toContain('Siguiente · 5 ejercicios');
    expect(html).not.toContain('O elige otro');
    expect(html.match(/class="hm-list/g)).toHaveLength(1);
    expect(listed(html)).toEqual(['Dos', 'Uno']);
    expect(list(html)).toContain('Hoy');
  });

  it('marks what comes next only once today is done, also when it is the only one', () => {
    expect(home(gym([day('Uno'), day('Dos')]))).not.toContain('hm-next');
    const alone = home(gym([day('Uno')], [session('Uno', 1)]));
    expect(next(alone)).toContain('data-pick-day="Uno"');
    expect(listed(alone)).toEqual(['Uno']);
    const data = gym([day('Uno'), day('Dos')], [session('Uno', 1)]);
    open(data, 'Dos', 4, 72);
    expect(next(home(data))).toContain('A medias, 4 de 15 series');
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

describe('The warm-up on the home of «Entreno»', () => {
  const bank = makeBankIndex(bankData as BankExercise[]);
  const push = (): GymData => {
    const data = gym([{ ...day('Empuje', 1), exercises: [{ exerciseId: 'press', sets: 3, reps: '8', restSeconds: 90 }] }]);
    data.exercises.press = { id: 'press', name: 'Press banca', bankId: (bankData as BankExercise[]).find(({ primary }) => primary.includes('Pecho'))!.id };
    return data;
  };
  const html = (data: GymData, known: typeof bank | undefined): string => block(renderHome(data, known, NOW));

  it('is offered after the button that starts, with how long it takes', () => {
    const shown = html(push(), bank);
    expect(shown).toMatch(/data-action="warm" data-id="Empuje">Calentar · \d min/);
    expect(shown.indexOf('data-pick-day')).toBeLessThan(shown.indexOf('data-action="warm"'));
  });

  it('is not with a set done, without the bank, or when it knows none of the exercises', () => {
    const data = push();
    open(data, 'Empuje', 1, 1);
    expect(html(data, bank)).not.toContain('Calentar');
    expect(html(push(), undefined)).not.toContain('Calentar');
    expect(html(gym([day('Uno')]), bank)).not.toContain('Calentar');
  });
});
