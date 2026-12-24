// «Rutinas»: the list, the sheet of «Nueva rutina» and the editor, as they are drawn.
import { beforeAll, describe, expect, it, vi } from 'vitest';
import { escapeHtml } from '../shared/html';
// The figures are many files to go through: loaded here, their time does not count as the hook's.
import './bank-rows';
import { addDay, addExercise, createExerciseDef, createRoutine, migrate, setUnilateral, updateDay, type GymData } from './data';

let screen: typeof import('./routines');
let sheet: typeof import('./new-routine-sheet');
beforeAll(async () => {
  // The screen listens to the back button as soon as it loads.
  vi.stubGlobal('window', { addEventListener: vi.fn() });
  vi.stubGlobal('history', { state: null });
  screen = await import('./routines');
  sheet = await import('./new-routine-sheet');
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

  it('keeps the others to activate, the bank and one way to make a new one, which opens a sheet', () => {
    const html = list(gym());
    expect(html).toContain('Otras rutinas');
    expect(html).toContain('aria-label="Activar Verano"');
    expect(html).toContain('data-action="rt-bank"');
    expect(html).toMatch(/class="go[^"]*" data-action="rt-new" aria-haspopup="dialog"/);
    expect(html).not.toContain('data-action="rt-make"');
    expect('makerButton' in screen).toBe(false);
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

describe('«Nueva rutina»', () => {
  it('asks who makes it: the person or the app', () => {
    const html = sheet.newRoutineHtml();
    expect(html).toContain('id="sheet-title"');
    expect(html).toMatch(/data-new="hand"[\s\S]*La hago yo/);
    expect(html).toMatch(/data-new="app"[\s\S]*Que me la haga la app/);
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

  it('says the sets, reps and rest of each exercise under its name', () => {
    const data = gym();
    const { days: [day], id } = data.routines[0];
    expect(editor(data)).toContain('<small>3 × 12-20, descanso 1:15</small>');
    setUnilateral(data, day.exercises[0].exerciseId, true);
    expect(id).toBeTruthy();
    expect(editor(data)).toContain('<small>3 × 12-20 por lado, descanso 1:15</small>');
  });
});
