// Technical sheet of a bank exercise (photos, muscles, technique). The routine picker shows it as one of its
// views; the workout opens it on its own sheet from the info button of the exercise in progress.

import { escapeHtml } from '../shared/html';
import { openSheet } from './sheet';
import { bankImages, type BankExercise } from './bank';

// Everything under the sheet header. `action` is optional markup placed after the technique (an «Añadir» button).
export function bankInfoBody(exercise: BankExercise, action = ''): string {
  const name = escapeHtml(exercise.name);
  const [start, end] = bankImages(exercise);
  const list = (items: string[]): string => items.map(escapeHtml).join(', ');
  return `
    <figure class="bank-media">
      <img src="${start}" alt="${name}: posición inicial" decoding="async" crossorigin="anonymous" />
      <img src="${end}" alt="${name}: posición final" decoding="async" crossorigin="anonymous" />
    </figure>
    <p class="ex-hint bank-offline" hidden>Las fotos se verán cuando tengas conexión.</p>
    <dl class="bank-facts">
      <div><dt>Grupo</dt><dd>${escapeHtml(exercise.group)}</dd></div>
      ${exercise.equipment === 'Otro' ? '' : `<div><dt>Material</dt><dd>${escapeHtml(exercise.equipment)}</dd></div>`}
      <div><dt>Trabaja</dt><dd>${list(exercise.primary)}</dd></div>
      ${exercise.secondary.length ? `<div><dt>También</dt><dd>${list(exercise.secondary)}</dd></div>` : ''}
    </dl>
    <h3 class="bank-title">Técnica</h3>
    <ol class="bank-steps">${exercise.steps.map((step) => `<li>${escapeHtml(step)}</li>`).join('')}</ol>
    ${action}
`;
}

// A photo that cannot load (no signal and not cached yet) gives way to a short note.
export function watchBankPhotos(body: HTMLElement): void {
  body.addEventListener('error', (event) => {
    const figure = (event.target as HTMLElement).closest?.('.bank-media');
    if (!(figure instanceof HTMLElement)) return;
    figure.hidden = true;
    body.querySelector<HTMLElement>('.bank-offline')?.removeAttribute('hidden');
  }, true);
}

export function openBankSheet(exercise: BankExercise): void {
  openSheet(`
    <div class="sheet-grab" aria-hidden="true"></div>
    <div class="sheet-head">
      <div class="ex-titles"><h2 id="sheet-title">${escapeHtml(exercise.name)}</h2></div>
      <button type="button" class="btn sheet-done" data-sheet-close>Listo</button>
    </div>
    ${bankInfoBody(exercise)}`, {
    initialFocus: (body) => body.querySelector<HTMLElement>('[data-sheet-close]'),
    setup(body) {
      body.classList.add('is-info');
      watchBankPhotos(body);
    },
  });
}
