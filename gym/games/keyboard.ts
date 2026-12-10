// On-screen Spanish keyboard for the word games: it never covers the rest countdown like the system one would.

import { icon } from '../../shared/icons';
import type { Mark } from './hidden';

const ROWS = ['QWERTYUIOP', 'ASDFGHJKLÑ', 'ZXCVBNM'];

export function renderKeyboard(options: { marks?: Record<string, Mark>; enter?: boolean } = {}): string {
  const { marks = {}, enter = true } = options;
  const key = (letter: string) => {
    const mark = marks[letter];
    return `<button type="button" class="kb-key ${mark ? `is-${mark}` : ''}" data-key="${letter}">${letter}</button>`;
  };
  const [top, middle, bottom] = ROWS.map((row) => [...row].map(key).join(''));
  return `
    <div class="kb" role="group" aria-label="Teclado">
      <div class="kb-row">${top}</div>
      <div class="kb-row">${middle}</div>
      <div class="kb-row">
        ${enter ? '<button type="button" class="kb-key kb-wide kb-enter" data-key="ENTER">Enviar</button>' : ''}
        ${bottom}
        <button type="button" class="kb-key kb-wide kb-back" data-key="BACK" aria-label="Borrar letra">${icon('backspace')}</button>
      </div>
    </div>`;
}

// Physical keyboards (desktop testing, tablets with a keyboard) map to the same keys.
export function keyFromEvent(event: KeyboardEvent): string | undefined {
  if (event.metaKey || event.ctrlKey || event.altKey) return undefined;
  if (event.key === 'Enter') return 'ENTER';
  if (event.key === 'Backspace') return 'BACK';
  const letter = event.key.toUpperCase();
  return /^[A-ZÑ]$/.test(letter) ? letter : undefined;
}
