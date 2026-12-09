// In-app confirmation for destructive actions, shared by every app. Native confirm() is unreliable here: some
// webviews and installed web apps never show it and answer «Cancelar» on their own, so the action silently does nothing.

import './confirm.css';
import { escapeHtml } from './html';
import { icon, type IconName } from './icons';

export type ChoiceTone = 'cancel' | 'danger' | 'primary';

export interface Choice {
  label: string;
  value: string;
  tone?: ChoiceTone;
}

export interface ChoiceOptions {
  title: string;
  detail?: string;
  choices: Choice[];
  // The round badge on top: a bin in red by default; a neutral question uses the accent colour.
  icon?: IconName;
  danger?: boolean;
}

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

// Resolves with the value of the button tapped; the backdrop and Escape resolve null.
export function askChoice({ title, detail, choices, icon: badge = 'trash', danger = true }: ChoiceOptions): Promise<string | null> {
  const box = ensureDialog();
  if (box.open) box.close('');
  const buttons = choices.map(({ label, value, tone = 'cancel' }) =>
    `<button type="submit" class="btn ask-btn ask-${tone}" value="${escapeHtml(value)}">${escapeHtml(label)}</button>`).join('');
  box.innerHTML = `
    <form method="dialog" class="ask-card" tabindex="-1" autofocus>
      <span class="ask-icon ${danger ? 'is-danger' : ''}" aria-hidden="true">${icon(badge)}</span>
      <h2 id="ask-title">${escapeHtml(title)}</h2>
      ${detail ? `<p id="ask-detail">${escapeHtml(detail)}</p>` : ''}
      <div class="ask-actions" style="--n:${choices.length}">${buttons}</div>
    </form>`;
  box.returnValue = '';
  return new Promise((resolve) => {
    const onClick = (event: MouseEvent): void => {
      // A tap on the backdrop (the dialog element itself, outside the card) cancels.
      if (event.target === box) box.close('');
    };
    box.addEventListener('click', onClick);
    box.addEventListener('close', () => {
      box.removeEventListener('click', onClick);
      resolve(box.returnValue || null);
    }, { once: true });
    box.showModal();
  });
}

// Resolves true only when the person taps the action button; the backdrop, Escape and «Cancelar» resolve false.
export async function askConfirm({ title, detail, action }: ConfirmOptions): Promise<boolean> {
  const answer = await askChoice({
    title, detail,
    choices: [{ label: 'Cancelar', value: 'cancel' }, { label: action, value: 'ok', tone: 'danger' }],
  });
  return answer === 'ok';
}
