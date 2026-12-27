// «Rutinas»: the list, the sheets of «Añadir día» and «Nueva rutina» and the editor, as they are drawn.
import { beforeAll, describe, expect, it, vi } from 'vitest';
import { escapeHtml } from '../shared/html';
// The figures are many files to go through: loaded here, their time does not count as the hook's.
import './bank-rows';
import { addDay, addExercise, createExerciseDef, createRoutine, migrate, setUnilateral, updateDay, type GymData } from './data';

let screen: typeof import('./routines');
let sheet: typeof import('./maker-choice-sheet');
let views: typeof import('./routine-maker-views');
beforeAll(async () => {
  // The screen listens to the back button as soon as it loads.
  vi.stubGlobal('window', { addEventListener: vi.fn() });
  vi.stubGlobal('history', { state: null });
  screen = await import('./routines');
  sheet = await import('./maker-choice-sheet');
  views = await import('./routine-maker-views');
});

// Two routines: «Fuerza», the active one, with a day of two exercises and an empty one; and «Verano».
function gym(): GymData {
  const data = migrate(undefined);
  const routine = data.routines[0];
  routine.name = 'Fuerza';
  if (!routine.days.length) addDay(data, routine.id);
  addDay(data, routine.id);
  const [first, second] = routine.days;
  updateDay(data, routine.id, first.id, { name: 'Tirón', focus: 'Espalda y <bíceps>' });
  updateDay(data, routine.id, second.id, { name: 'Libre', focus: '' });
  for (const name of ['Remo', 'Curl']) {
    addExercise(data, routine.id, first.id, { exerciseId: createExerciseDef(data, name).id, sets: 3, reps: '12-20', restSeconds: 75 });
  }
  addDay(data, createRoutine(data, 'Verano').id);
  return data;
}
const flat = (html: string): string => html.replace(/\s+/g, ' ');
const list = (data: GymData): string => flat(screen.renderRoutines({ screen: 'list' }, data));
const editor = (data: GymData): string => {
  const state = screen.editRoutine(data, data.routines[0].id);
  return flat(screen.renderRoutines(state, data));
};

describe('the list of routines', () => {
  it('says what each day of the active one trains, and how much', () => {
    const html = list(gym());
    expect(html).toContain(`${escapeHtml('Espalda y <bíceps>')}, 2 ejercicios`);
    expect(html).toMatch(/Libre<\/b><small>Sin ejercicios todavía<\/small>/);
    expect(html.match(/data-action="rt-open-day"/g)).toHaveLength(2);
  });

  it('shows the figure of the first exercise of each day', () => {
    const data = gym();
    expect(list(data)).toContain(`data-figure="${data.routines[0].days[0].exercises[0].exerciseId}"`);
  });

  // Each list ends with what is added to it: a day goes into this routine, a routine beside the others.
  it('adds a day at the end of the days, and a routine at the end of the routines', () => {
    const html = list(gym());
    const [days, others] = [...html.matchAll(/<ul class="hm-list blk".*?<\/ul>/g)].map(([ul]) => ul);
    expect(days).toMatch(/data-action="rt-open-day".*data-action="rt-add-day" aria-haspopup="dialog".*Añadir día/);
    expect(days).not.toContain('Nueva rutina');
    expect(others).toMatch(/Activar Verano.*data-action="rt-new" aria-haspopup="dialog".*Nueva rutina/);
    expect(others).not.toContain('Añadir día');
    expect(html).not.toContain('class="go"');
  });

  it('offers a new routine to someone with only one', () => {
    const data = gym();
    data.routines.pop();
    expect(list(data)).toMatch(/Otras rutinas.*data-action="rt-new"/);
  });

  it('keeps the others to activate, and the bank', () => {
    const html = list(gym());
    expect(html).toContain('Otras rutinas');
    expect(html).toContain('aria-label="Activar Verano"');
    expect(html).toContain('data-action="rt-bank"');
  });

  it('edits and copies the active one from the top bar, with its name as the title', () => {
    const data = gym();
    expect(screen.routinesTitle({ screen: 'list' }, data)).toBe('Fuerza');
    const tools = screen.activeTools(data);
    expect(tools).toContain('data-action="rt-edit"');
    expect(tools).toContain('data-action="rt-dup"');
    expect(tools).toContain('aria-label="Editar Fuerza"');
  });
});

describe('Who makes it: the person or the app', () => {
  it('for a routine, speaks of its days', () => {
    const html = sheet.makerChoiceHtml('routine');
    expect(html).toMatch(/id="sheet-title">Nueva rutina</);
    expect(html).toMatch(/data-new="hand"[\s\S]*La hago yo/);
    expect(html).toMatch(/data-new="app"[\s\S]*Que me la haga la app[\s\S]*cuántos días/);
  });

  it('for a day, says which routine it goes into', () => {
    const html = sheet.makerChoiceHtml('day', 'Fuerza <b>');
    expect(html).toMatch(/id="sheet-title">Añadir día</);
    expect(html).toContain(`En ${escapeHtml('Fuerza <b>')}`);
    expect(html).toMatch(/data-new="hand"[\s\S]*Lo hago yo/);
    expect(html).toMatch(/data-new="app"[\s\S]*Que me lo haga la app[\s\S]*músculos/);
  });
});

describe('A routine made by the app', () => {
  it('asks for the days, the time and the equipment, not for muscles', () => {
    const html = flat(views.routineAskHtml());
    expect(html.match(/data-rm-days="\d"/g)).toEqual(['2', '3', '4', '5', '6'].map((n) => `data-rm-days="${n}"`));
    expect(html).toContain('data-rm-time="40"');
    expect(html).toContain('data-rm-kit="none"');
    expect(html).not.toContain('data-rm-group');
  });

  it('shows every day it proposes, to open it, before making the routine', async () => {
    const { makeBankIndex } = await import('./bank');
    const { makeRoutine } = await import('./routine-maker');
    const bank = makeBankIndex((await import('./bank-data.json')).default as import('./bank').BankExercise[]);
    const week = makeRoutine({ days: 3, minutes: 40, kit: 'gym' }, bank, { random: () => 0, known: new Set(), hidden: new Set() });
    const html = flat(views.weekHtml(week, bank));
    expect([...html.matchAll(/data-rm-day="(\d)".*?<b>(.*?)<\/b>/g)].map(([, at, name]) => `${at} ${name}`)).toEqual(['0 Empuje', '1 Tirón', '2 Pierna']);
    expect(html).toContain(`Pecho · hombro · tríceps, ${week[0].exercises.length} ejercicios`);
    expect(html).toMatch(/3 días, unos \d+ min cada uno/);
    expect(html).toContain('Crear rutina');
    expect(html).not.toContain('Añadir a');
  });
});

describe('the editor', () => {
  it('has the name in the top bar, ready to be changed', () => {
    const data = gym();
    data.routines[0].name = 'Fuerza "A"';
    const html = screen.routineNameHtml(screen.editRoutine(data, data.routines[0].id), data);
    expect(html).toContain('data-field="routine-name"');
    expect(html).toContain(`value="${escapeHtml('Fuerza "A"')}"`);
    expect(editor(data)).not.toContain('data-field="routine-name"');
  });

  it('keeps changing and removing the day, as boxed icons beside its name', () => {
    const html = editor(gym());
    for (const action of ['rt-day-edit', 'rt-day-remove']) expect(html).toMatch(new RegExp(`class="ic" data-action="${action}"`));
    expect(html).toContain(escapeHtml('Espalda y <bíceps>'));
  });

  it('shows by what each day is dragged into another order, unless it is the only one', () => {
    const data = gym();
    expect(editor(data).match(/class="day-grip"/g)).toHaveLength(2);
    data.routines[0].days.pop();
    expect(editor(data)).not.toContain('day-grip');
  });

  it('says the sets, reps and rest of each exercise under its name', () => {
    const data = gym();
    const { days: [day], id } = data.routines[0];
    expect(editor(data)).toContain('<small>3 × 12-20, descanso 1:15</small>');
    setUnilateral(data, day.exercises[0].exerciseId, true);
    expect(id).toBeTruthy();
    expect(editor(data)).toContain('<small>3 × 12-20 por lado, descanso 1:15</small>');
  });
});
