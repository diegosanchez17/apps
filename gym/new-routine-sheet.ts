// The sheet of «Nueva rutina»: who makes it, the person (an empty one, to fill in) or the app (routine-maker-sheet.ts).

import { icon } from '../shared/icons';
import { closeSheet, openSheet } from './sheet';

type Maker = 'hand' | 'app';

const option = (maker: Maker, picture: Parameters<typeof icon>[0], title: string, detail: string): string => `
      <button type="button" class="nr-option" data-new="${maker}">
        <span class="nr-icon" aria-hidden="true">${icon(picture)}</span>
        <span class="li-main"><b>${title}</b><small>${detail}</small></span>${icon('chevron')}
      </button>`;

export const newRoutineHtml = (): string => `
    <div class="sheet-grab" aria-hidden="true"></div>
    <div class="sheet-head">
      <h2 id="sheet-title">Nueva rutina</h2>
      <button type="button" class="sheet-x" data-sheet-close aria-label="Cerrar">${icon('close')}</button>
    </div>
    <div class="nr-options">${option('hand', 'edit', 'La hago yo', 'Eliges los días y los ejercicios.')}${option('app', 'wand', 'Que me la haga la app', 'Dices qué quieres entrenar y cuánto tiempo tienes.')}
    </div>`;

export function openNewRoutine(make: Record<Maker, () => void>): void {
  openSheet(newRoutineHtml(), {
    setup(body) {
      body.addEventListener('click', (event) => {
        const maker = (event.target as HTMLElement).closest<HTMLElement>('[data-new]')?.dataset.new;
        // The app's own questions take the place of these in the same sheet.
        if (maker === 'app') make.app();
        if (maker === 'hand') { closeSheet(); make.hand(); }
      });
    },
  });
}
