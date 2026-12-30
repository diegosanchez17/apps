// The rest of an exercise, changed from the workout itself, without going to edit the routine.

import { escapeHtml } from '../shared/html';
import { icon } from '../shared/icons';
import { REST_CHOICES } from './exercise-sheet';
import { formatRestLabel } from './progress';
import { closeSheet, openSheet } from './sheet';

// `onlyToday`: the exercise is not in the routine, so there is nowhere else to keep it.
export function restSheetHtml(name: string, now: number, onlyToday: boolean): string {
  const choices = REST_CHOICES.includes(now) ? REST_CHOICES : [...REST_CHOICES, now].sort((a, b) => a - b);
  return `
    <div class="sheet-grab" aria-hidden="true"></div>
    <div class="sheet-head">
      <h2 id="sheet-title">Descanso</h2>
      <button type="button" class="sheet-x" data-sheet-close aria-label="Cerrar">${icon('close')}</button>
    </div>
    <p class="nr-where">Entre series de ${escapeHtml(name)}. ${onlyToday ? 'Solo para hoy.' : 'Se guarda en tu rutina.'}</p>
    <div class="ex-chips rest-choices" role="group" aria-label="Minutos de descanso">
      ${choices.map((seconds) => `<button type="button" class="ex-chip" data-rest="${seconds}" aria-pressed="${seconds === now}">${formatRestLabel(seconds)}</button>`).join('')}
    </div>`;
}

export function openRestSheet(name: string, now: number, onlyToday: boolean, change: (seconds: number) => void): void {
  openSheet(restSheetHtml(name, now, onlyToday), {
    initialFocus: (body) => body.querySelector<HTMLElement>('[data-rest][aria-pressed="true"]'),
    setup(body) {
      body.addEventListener('click', (event) => {
        const picked = (event.target as HTMLElement).closest<HTMLElement>('[data-rest]');
        if (!picked) return;
        closeSheet();
        if (Number(picked.dataset.rest) !== now) change(Number(picked.dataset.rest));
      });
    },
    // The label is drawn again with the new time.
    returnFocus: () => document.querySelector<HTMLElement>('[data-action="rest"]') ?? document.querySelector<HTMLElement>('#wk-name'),
  });
}
