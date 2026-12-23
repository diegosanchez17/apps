// «Tu frase»: the sheet where the person writes what their Minimi says.

import { escapeHtml } from '../shared/html';
import { icon } from '../shared/icons';
import { closeSheet, openSheet } from './sheet';
import { fixStatus, STATUS_IDEAS, STATUS_LENGTH } from './status';

export function openStatusSheet(status: string | undefined, onSave: (status: string | undefined) => void): void {
  let field: HTMLInputElement;
  const save = (next: string | undefined): void => {
    closeSheet();
    if (next !== status) onSave(next);
  };
  openSheet(`
    <div class="sheet-grab" aria-hidden="true"></div>
    <div class="sheet-head">
      <h2 id="sheet-title">Tu frase</h2>
      <button type="button" class="sheet-x" data-sheet-close aria-label="Cerrar">${icon('close')}</button>
    </div>
    <form class="says" novalidate>
      <div class="says-field">
        <input type="text" class="says-text" value="${escapeHtml(status ?? '')}" maxlength="${STATUS_LENGTH}" placeholder="Hoy toca pierna" aria-labelledby="sheet-title" aria-describedby="says-note" autocomplete="off" enterkeyhint="done">
        <span class="says-count" aria-hidden="true"></span>
      </div>
      <div class="says-ideas" role="group" aria-label="Ideas">${STATUS_IDEAS.map((idea) => `<button type="button" class="says-idea">${idea}</button>`).join('')}</div>
      <p class="says-note" id="says-note">La ven tus amigos en tu ficha y en la plaza, hasta que la cambies.</p>
      <div class="says-foot">
        ${status ? `<button type="button" class="icon-act" data-says-clear aria-label="Borrar la frase" title="Borrar la frase">${icon('trash')}</button>` : ''}
        <button type="submit" class="btn btn-primary says-save">Listo</button>
      </div>
    </form>`, {
    setup(body) {
      field = body.querySelector<HTMLInputElement>('.says-text')!;
      const count = (): void => { body.querySelector('.says-count')!.textContent = `${field.value.length}/${STATUS_LENGTH}`; };
      count();
      field.setSelectionRange(field.value.length, field.value.length);
      field.addEventListener('input', count);
      body.querySelector('form')!.addEventListener('submit', (event) => { event.preventDefault(); save(fixStatus(field.value)); });
      body.addEventListener('click', (event) => {
        const button = (event.target as HTMLElement).closest<HTMLElement>('.says-idea, [data-says-clear]');
        if (!button) return;
        if (button.matches('[data-says-clear]')) { save(undefined); return; }
        field.value = button.textContent!;
        count();
      });
    },
    initialFocus: () => field,
    returnFocus: () => document.querySelector<HTMLElement>('[data-action="status"]'),
    draft: { isChanged: () => fixStatus(field.value) !== status, detail: () => 'Tu frase se quedará como estaba. Para guardarla, pulsa Listo.' },
  });
}
