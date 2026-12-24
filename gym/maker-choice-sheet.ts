// The sheet of «Nueva rutina» and the one of «Añadir día»: who makes it, the person or the app (routine-maker-sheet.ts).
// A routine is a set of days and a day goes into one routine, so each is asked for in its own place and says its own thing.

import { escapeHtml } from '../shared/html';
import { icon } from '../shared/icons';
import { openSheet } from './sheet';

type Maker = 'hand' | 'app';
type What = 'routine' | 'day';

const WORDS: Record<What, { title: string; hand: [string, string]; app: [string, string] }> = {
  routine: {
    title: 'Nueva rutina',
    hand: ['La hago yo', 'Añades los días uno a uno.'],
    app: ['Que me la haga la app', 'Dices cuántos días entrenas y te los propone todos.'],
  },
  day: {
    title: 'Añadir día',
    hand: ['Lo hago yo', 'Eliges los ejercicios uno a uno.'],
    app: ['Que me lo haga la app', 'Dices qué músculos y cuánto tiempo tienes.'],
  },
};

const option = (maker: Maker, picture: Parameters<typeof icon>[0], [title, detail]: [string, string]): string => `
      <button type="button" class="nr-option" data-new="${maker}">
        <span class="nr-icon" aria-hidden="true">${icon(picture)}</span>
        <span class="li-main"><b>${title}</b><small>${detail}</small></span>${icon('chevron')}
      </button>`;

// `routineName`: the one the day goes into.
export const makerChoiceHtml = (what: What, routineName?: string): string => `
    <div class="sheet-grab" aria-hidden="true"></div>
    <div class="sheet-head">
      <h2 id="sheet-title">${WORDS[what].title}</h2>
      <button type="button" class="sheet-x" data-sheet-close aria-label="Cerrar">${icon('close')}</button>
    </div>
    ${routineName ? `<p class="nr-where">En ${escapeHtml(routineName)}</p>` : ''}
    <div class="nr-options">${option('hand', 'edit', WORDS[what].hand)}${option('app', 'wand', WORDS[what].app)}
    </div>`;

// What follows opens in the same sheet, or closes it.
export function askWhoMakes(what: What, make: Record<Maker, () => void>, routineName?: string): void {
  openSheet(makerChoiceHtml(what, routineName), {
    setup(body) {
      body.addEventListener('click', (event) => {
        const maker = (event.target as HTMLElement).closest<HTMLElement>('[data-new]')?.dataset.new;
        if (maker === 'app' || maker === 'hand') make[maker]();
      });
    },
  });
}
