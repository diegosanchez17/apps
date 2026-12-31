import { describe, expect, it } from 'vitest';
import type { Medal } from './achievements';
import type { RecordEvent } from './progress';
import type { MonthSummary, WorkoutSummary } from './summary';
import { finishSheetHtml, monthButton, monthFigures, monthNewsHtml, monthNote, monthSheetHtml, pickWellDone, WELL_DONE } from './summary-view';

const words = (html: string): string => html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
const record = (name: string, weight: number, reps: number): RecordEvent =>
  ({ sessionId: 's', date: '', exercise: { id: name, name }, day: { name: 'Empuje', color: '#10b981' }, point: { date: '', weight, reps }, before: { date: '', weight: weight - 2.5, reps }, mode: 'weight' });

describe('the sheet at the end of a workout', () => {
  const summary: WorkoutSummary = { name: 'Empuje', color: '#10b981', date: '', sets: 16, seconds: 3900, kilos: 6480, records: [], muscles: new Map([['Pecho', 'main']]) };
  const won = { coins: 1, medals: [], weekDone: false, gamesDone: false };
  const view = { title: '¡Bravo!', minimi: '<svg class="rig"></svg>' };

  it('says the workout, the sets, the time and the kilos', () => {
    expect(words(finishSheetHtml(summary, won, view))).toBe('¡Bravo! Empuje +1 moneda 16 series 1 h 05 min de entreno 6.480 kg movidos Compartir Listo');
  });
  it('leaves out what was not measured, and the body before the bank has loaded', () => {
    const { seconds: _, ...untimed } = summary;
    const html = finishSheetHtml({ ...untimed, kilos: 0, muscles: new Map() }, { ...won, coins: 0 }, view);
    expect(words(html)).toBe('¡Bravo! Empuje 16 series Compartir Listo');
    expect(html).not.toMatch(/muscle-body|hm-won|fin-list/);
  });
  it('names the first records with what they beat, counts the rest and shows the medals', () => {
    const records = ['Press <banca>', 'Remo', 'Curl', 'Fondos', 'Pullover'].map((name) => record(name, 62.5, 8));
    const medal: Medal = { id: 'm', group: 'fuerza', tier: 1, glyph: 'trophy', title: 'Primer récord', detail: '', need: 1, unit: '', have: 1, unlocked: true };
    const html = finishSheetHtml({ ...summary, records }, { coins: 5, medals: [medal], weekDone: true, gamesDone: true }, view);
    expect(words(html)).toContain('+5 monedas Semana completa Juegos completos');
    expect(words(html)).toContain('Récord. Antes, 60 kg × 8 62,5 kg × 8');
    expect(words(html)).toContain('Y 2 récords más');
    expect(words(html)).toContain('Primer récord Logro nuevo');
    expect(html).not.toContain('<banca>');
  });
  it('has a title for every workout, and stays in range at the edges', () => {
    expect(pickWellDone(() => 0)).toBe(WELL_DONE[0]);
    expect(pickWellDone(() => 1)).toBe(WELL_DONE.at(-1));
  });
  it('offers the stretches instead of «Listo»; the cross closes it', () => {
    const html = finishSheetHtml(summary, won, { ...view, stretch: 'Estirar · 4 min' });
    expect(words(html)).toMatch(/Compartir Estirar · 4 min$/);
    expect(html).toContain('data-sheet-close');
  });
});

describe('the sheet of the month', () => {
  const month: MonthSummary = {
    name: 'diciembre', label: 'diciembre', isNow: true, workouts: 14, seconds: 50400, kilos: 80000, records: 3,
    before: { name: 'noviembre', workouts: 12, seconds: 50400, kilos: 82000, records: 3 },
    muscles: [{ name: 'Pecho', sets: 14 }, { name: 'Gemelos', sets: 4 }], best: [record('Press banca', 80, 6)],
  };

  it('puts each figure beside the same days of the month before', () => {
    const text = words(monthSheetHtml(month));
    expect(text).toContain('Tu diciembre');
    expect(text).toContain('Entrenos 14 2 más');
    expect(text).toContain('Tiempo 14 h 00 min Igual');
    expect(text).toContain('Kilos movidos 80.000 kg 2.000 kg menos');
    expect(text).toContain('los mismos días de noviembre');
    expect(text).toContain('pecho y gemelos');
    expect(text).toContain('Press banca 80 kg × 6');
  });
  it('explains only the colours that are painted', () => {
    expect(words(monthSheetHtml(month))).toContain('Menos de 10 De 10 a 20');
    expect(monthSheetHtml(month)).not.toContain('Más de 20');
  });
  it('compares nothing the first month, nor shows muscles before the bank has loaded', () => {
    const { before: _, ...first } = month;
    const html = monthSheetHtml({ ...first, muscles: [], best: [] });
    expect(words(html)).not.toMatch(/Comparado|Músculos|marcas/);
  });
  it('says a month that is over in full', () => {
    expect(words(monthSheetHtml({ ...month, isNow: false, label: 'diciembre de 2025' }))).toContain('Comparado con tu noviembre');
  });
  it('leaves empty figures out of the picture', () => {
    expect(monthFigures({ workouts: 1, seconds: 0, kilos: 0, records: 0 })).toEqual([{ value: '1', label: 'entreno' }]);
  });
});

describe('the line that calls to the month', () => {
  const december: MonthSummary = {
    name: 'diciembre', label: 'diciembre', isNow: false, workouts: 8, seconds: 3600, kilos: 9000, records: 4,
    before: { name: 'noviembre', workouts: 6, seconds: 3600, kilos: 4575, records: 1 }, muscles: [], best: [],
  };
  const { before: earlier, ...alone } = december;

  it('tells its records and what it adds to the month before', () => {
    expect(monthNote(december)).toBe('4 récords y 4.425 kg más que en noviembre');
    expect(monthNote({ ...december, records: 0 })).toBe('4.425 kg más que en noviembre');
    expect(monthNote({ ...december, kilos: 0, before: { ...earlier!, kilos: 0, workouts: 7 }, records: 1 })).toBe('1 récord y 1 entreno más que en noviembre');
  });
  it('says so when it is only measured against the same days', () => {
    expect(monthNote({ ...december, isNow: true, isPartial: true })).toBe('4 récords y 4.425 kg más que a estas alturas de noviembre');
  });
  it('does not compare a month that adds nothing', () => {
    const less = { ...december, before: { ...earlier!, workouts: 12, kilos: 20000 } };
    expect(monthNote(less)).toBe('4 récords en 8 entrenos');
    expect(monthNote({ ...less, records: 0 })).toBe('8 entrenos y 9.000 kg movidos');
    expect(monthNote({ ...alone, records: 0, kilos: 0, workouts: 1 })).toBe('1 entreno y 1 h 00 min entrenando');
    expect(monthNote({ ...alone, records: 0, kilos: 0, seconds: 0 })).toBe('8 entrenos');
  });
  it('goes on the button of the calendar, not there without a workout, and on the notice', () => {
    expect(words(monthButton(december, '#84cc16'))).toBe('Tu diciembre 4 récords y 4.425 kg más que en noviembre');
    expect(monthButton({ ...alone, workouts: 0 }, '#84cc16')).toBe('');
    const html = monthNewsHtml({ ...december, label: 'diciembre de 2026' });
    expect(words(html)).toBe('Tu diciembre está listo 4 récords y 4.425 kg más que en noviembre');
    expect(html).toContain('aria-label="Quitar el aviso"');
  });
});
