// What to do with an exercise that has stopped going up: a lighter day or another exercise, only for today.

import { escapeHtml } from '../shared/html';
import { icon } from '../shared/icons';
import { formatSet } from './progress';
import { closeSheet, openSheet } from './sheet';
import type { Stall } from './stall';

type Way = 'lighten' | 'swap';

export const stallLabel = ({ count }: Stall): string => `${count} entrenos sin subir`;

// `lighter`: the kilos of a lighter day; none with the body's own weight.
export function stallSheetHtml(name: string, stall: Stall, lighter?: string): string {
  const { count, mode, weight } = stall;
  const isByCount = mode === 'reps' || mode === 'time';
  const stuck = mode === 'time' ? 'los mismos segundos' : mode === 'reps' ? 'las mismas repeticiones' : formatSet({ weight, reps: 0 }, mode).replace('Sin', 'sin');
  const option = (way: Way, picture: Parameters<typeof icon>[0], title: string, detail: string): string => `
      <button type="button" class="nr-option" data-way="${way}">
        <span class="nr-icon" aria-hidden="true">${icon(picture)}</span>
        <span class="li-main"><b>${title}</b><small>${detail}</small></span>${icon('chevron')}
      </button>`;
  return `
    <div class="sheet-grab" aria-hidden="true"></div>
    <div class="sheet-head">
      <h2 id="sheet-title">${stallLabel(stall)}</h2>
      <button type="button" class="sheet-x" data-sheet-close aria-label="Cerrar">${icon('close')}</button>
    </div>
    <p class="nr-where">Llevas ${count} entrenos de ${escapeHtml(name)} con ${stuck}${isByCount ? '' : ' y sin sacar más repeticiones'}. Le pasa a todo el mundo; esto suele ayudar:</p>
    <div class="nr-options">${lighter ? option('lighten', 'leaf', `Hoy con ${lighter} kg${mode === 'assisted' ? ' de ayuda' : ''}`, 'Un día suave para recuperar y volver a subir.') : ''}${
      option('swap', 'swap', 'Cambiar de ejercicio', 'Otro para los mismos músculos, solo hoy.')}
    </div>`;
}

export function openStallSheet(name: string, stall: Stall, lighter: string | undefined, run: Record<Way, () => void>): void {
  openSheet(stallSheetHtml(name, stall, lighter), {
    setup(body) {
      body.addEventListener('click', (event) => {
        const way = (event.target as HTMLElement).closest<HTMLElement>('[data-way]')?.dataset.way as Way | undefined;
        if (!way) return;
        // Choosing another exercise goes on in this same sheet.
        if (way === 'lighten') closeSheet();
        run[way]();
      });
    },
    returnFocus: () => document.querySelector<HTMLElement>('[data-action="stall"], #wk-name'),
  });
}
