// In-app confirmation for destructive actions. Native confirm() is unreliable here: some webviews and installed
// web apps never show it and answer «Cancelar» on their own, so the action silently does nothing.

import { escapeHtml } from '../shared/html';
import { icon } from '../shared/icons';

export interface ConfirmOptions {
  title: string;
  detail?: string;
  // Label of the button that goes ahead, e.g. «Borrar».
  action: string;
}

let dialog: HTMLDialogElement | undefined;

function ensureDialog(): HTMLDialogElement {
  if (dialog) return dialog;
  dialog = document.createElement('dialog');
  dialog.className = 'ask';
  dialog.setAttribute('aria-labelledby', 'ask-title');
  dialog.setAttribute('aria-describedby', 'ask-detail');
  document.body.appendChild(dialog);
  return dialog;
}

// Resolves true only when the person taps the action button; the backdrop, Escape and «Cancelar» resolve false.
export function askConfirm({ title, detail, action }: ConfirmOptions): Promise<boolean> {
  const box = ensureDialog();
  if (box.open) box.close('cancel');
  box.innerHTML = `
    <form method="dialog" class="ask-card" tabindex="-1" autofocus>
      <span class="ask-icon" aria-hidden="true">${icon('trash')}</span>
      <h2 id="ask-title">${escapeHtml(title)}</h2>
      ${detail ? `<p id="ask-detail">${escapeHtml(detail)}</p>` : ''}
      <div class="ask-actions">
        <button type="submit" class="btn ask-cancel" value="cancel">Cancelar</button>
        <button type="submit" class="btn ask-go" value="ok">${escapeHtml(action)}</button>
      </div>
    </form>`;
  box.returnValue = '';
  return new Promise((resolve) => {
    const onClick = (event: MouseEvent): void => {
      // A tap on the backdrop (the dialog element itself, outside the card) cancels.
      if (event.target === box) box.close('cancel');
    };
    box.addEventListener('click', onClick);
    box.addEventListener('close', () => {
      box.removeEventListener('click', onClick);
      resolve(box.returnValue === 'ok');
    }, { once: true });
    box.showModal();
  });
}
