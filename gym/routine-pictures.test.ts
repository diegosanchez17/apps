import { beforeAll, describe, expect, it, vi } from 'vitest';
import { bankSheetFor, loadBank, type BankIndex } from './bank';
import { exercisePicture } from './bank-rows';
import { createExerciseDef, createRoutine, migrate, addExercise, type GymData } from './data';
import { previewOf } from './moves';

let bank: BankIndex;
let screen: typeof import('./routines');
beforeAll(async () => {
  bank = await loadBank();
  // The screen listens to the back button as soon as it loads.
  vi.stubGlobal('window', { addEventListener: vi.fn() });
  vi.stubGlobal('history', { state: null });
  screen = await import('./routines');
});

function editorHtml(): { html: string; data: GymData } {
  const data = migrate(undefined);
  const routine = createRoutine(data, 'Fuerza');
  for (const def of [createExerciseDef(data, 'Crunch', 'Crunches'), createExerciseDef(data, 'Plancha', 'Plank')]) {
    addExercise(data, routine.id, routine.days[0].id, { exerciseId: def.id, sets: 3, reps: '12-20', restSeconds: 60 });
  }
  const state = screen.editRoutine(data, routine.id);
  return { html: screen.renderRoutines(state, data), data };
}

describe('pictures of the exercises in the routine editor', () => {
  it('shows each exercise of the day with its own picture, in order', () => {
    const { html } = editorHtml();
    const pictures = [...html.matchAll(/class="ex-thumb"[^>]*>\s*<img src="([^"]+)" alt=""/g)].map((m) => m[1]);
    expect(pictures).toEqual(['Crunches', 'Plank'].map((id) => previewOf(bank.byId.get(id)!)));
  });

  it('gives an exercise of the person’s own the closest picture, as in the workout', () => {
    const data = migrate(undefined);
    const own = createExerciseDef(data, 'Crunch de casa');
    const sheet = bankSheetFor(own, bank);
    expect(sheet).toBeDefined();
    expect(exercisePicture(own, bank)).toContain(previewOf(sheet!));
  });

  it('draws a dumbbell when there is no picture, or the bank has not loaded yet', () => {
    const data = migrate(undefined);
    const own = createExerciseDef(data, 'Zzzz qqqq');
    for (const html of [exercisePicture(own, bank), exercisePicture(own, undefined), exercisePicture(undefined, bank)]) {
      expect(html).toContain('ex-thumb-ph');
      expect(html).not.toContain('<img');
    }
  });
});
