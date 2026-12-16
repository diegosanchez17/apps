// What the side menu says each time it opens: the person's character with its name and level, and this week.

import { escapeHtml } from '../shared/html';
import { icon } from '../shared/icons';
import { DEFAULT_CHARACTER } from './character';
import { characterSvg } from './character-art';
import type { GymData } from './data';
import { levelFor } from './level';
import { weekDots } from './progress';

// The painted card at the top of the menu.
export function drawerHead(data: GymData, now = Date.now()): string {
  const name = data.characterName;
  const { level, rank, done, needed } = levelFor(data.sessions.length);
  const left = needed - done;
  return `
    <div class="dw-top">
      <div class="dw-text">
        ${name ? `<p class="dw-name" style="--len:${[...name].length}">${escapeHtml(name)}</p>` : ''}
        <p class="dw-level"><b>Nivel ${level}</b> <span>${rank}</span></p>
        <div class="dw-bar" aria-hidden="true"><i style="--done:${done / needed}"></i></div>
        <p class="dw-next">${left} ${left === 1 ? 'entreno' : 'entrenos'} para el ${level + 1}</p>
        ${data.character && !name ? '<button type="button" class="dw-call" data-character="name">Ponle nombre</button>' : ''}
      </div>
      <button type="button" class="dw-me" data-character aria-label="${data.character || data.characterName ? 'Editar tu Minimí' : 'Crear tu Minimí'}">
        ${characterSvg(data.character ?? DEFAULT_CHARACTER, { view: '65 87 75 99', className: 'dw-guy', stature: 0.5 })}
      </button>
    </div>
    <ol class="wn-days dw-days">${weekDots(data, now)}</ol>
    ${data.character || data.characterName ? '' : `<button type="button" class="dw-create" data-character>Crea tu Minimí ${icon('chevron')}</button>`}`;
}
