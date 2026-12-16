// What the side menu says each time it opens: the person's character with its name and something to say, and this week.

import { escapeHtml } from '../shared/html';
import { icon } from '../shared/icons';
import { DEFAULT_CHARACTER } from './character';
import { characterSvg } from './character-art';
import type { GymData, RoutineDay } from './data';
import { minimiSays } from './minimi-says';
import { weekDots } from './progress';

// The painted card at the top of the menu. `turn` goes up each time it opens, so the character does not repeat itself.
export function drawerHead(data: GymData, day?: RoutineDay, now = Date.now(), turn = 0): string {
  const name = data.characterName;
  return `
    <div class="dw-top">
      <div class="dw-text">
        ${name ? `<p class="dw-name" style="--len:${[...name].length}">${escapeHtml(name)}</p>` : ''}
        <p class="dw-says">${escapeHtml(minimiSays(data, day, now, turn))}</p>
        ${data.character && !name ? '<button type="button" class="dw-call" data-character="name">Ponle nombre</button>' : ''}
      </div>
      <button type="button" class="dw-me" data-character aria-label="${data.character || data.characterName ? 'Editar tu Minimí' : 'Crear tu Minimí'}">
        ${characterSvg(data.character ?? DEFAULT_CHARACTER, { view: '65 87 75 99', className: 'dw-guy', stature: 0.5 })}
      </button>
    </div>
    <ol class="wn-days dw-days">${weekDots(data, now)}</ol>
    ${data.character || data.characterName ? '' : `<button type="button" class="dw-create" data-character>Crea tu Minimí ${icon('chevron')}</button>`}`;
}
