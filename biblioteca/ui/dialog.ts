// One dialog for everything that needs a form. It returns the focus to where it was.
import { iconButton } from './icons';

export interface OpenDialog { element: HTMLDialogElement; body: HTMLElement; close(): void }

export function openDialog(title: string, html: string, options: { wide?: boolean; className?: string; onClose?: () => void } = {}): OpenDialog {
  const element = document.createElement('dialog');
  element.className = `sheet ${options.wide ? 'is-wide' : ''} ${options.className ?? ''}`;
  element.setAttribute('aria-labelledby', 'sheet-title');
  element.innerHTML = `<div class="sheet-in"><div class="sheet-head"><h2 id="sheet-title">${title}</h2>${iconButton('close', 'Cerrar', 'data-close')}</div><div class="sheet-body">${html}</div></div>`;
  document.body.append(element);
  let pressedOutside = false;
  element.addEventListener('pointerdown', (event) => { pressedOutside = event.target === element; });
  element.addEventListener('click', (event) => {
    // Selecting text and letting go outside must not close a form.
    if ((event.target === element && pressedOutside) || (event.target as Element).closest('[data-close]')) element.close();
  });
  element.addEventListener('close', () => {
    options.onClose?.();
    // The closing transition is 160 ms; the element leaves after it.
    setTimeout(() => element.remove(), 200);
  });
  element.showModal();
  return { element, body: element.querySelector<HTMLElement>('.sheet-body')!, close: () => element.close() };
}
