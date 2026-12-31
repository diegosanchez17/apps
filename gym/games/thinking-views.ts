// Markup of two of the thinking games: Apaga los focos and Desliza y ordena (the others have their own: nono-view.ts,
// crowns-view.ts, fit-view.ts).
// Pure like views.ts: the game plus the screen's passing UI state in, HTML out.

import { escapeHtml } from '../../shared/html';
import { icon } from '../../shared/icons';
import { isLightsDone, litCount, type LightsGame } from './lights';
import { isSlideDone, slideLine, SL_SIZE, type SlideGame } from './slide';

export const done = (title: string, detail = '', again = 'Otra'): string => `
  <div class="g-done" role="status">
    <strong>${escapeHtml(title)}</strong>${detail ? `<span>${escapeHtml(detail)}</span>` : ''}
    <button type="button" class="btn btn-finish g-again" data-g="again">${again}</button>
  </div>`;

export const how = (text: string): string => `<p class="ar-how th-how">${escapeHtml(text)}</p>`;

const tools = (buttons: { g: string; label: string; icon: 'undo' | 'restart' | 'trash'; disabled: boolean }[]): string => `
  <div class="an-actions th-actions">
    ${buttons.map((b) => `<button type="button" class="btn-ghost an-icon" data-g="${b.g}" ${b.disabled ? 'disabled' : ''} aria-label="${b.label}" title="${b.label}">${icon(b.icon)}</button>`).join('')}
  </div>`;

// ---------- Apaga los focos ----------

export const lightsProgress = (game: LightsGame): string => `${litCount(game)} ${litCount(game) === 1 ? 'encendido' : 'encendidos'} · ${game.taps.length} ${game.taps.length === 1 ? 'toque' : 'toques'}`;

const lightLabel = (game: LightsGame, i: number): string =>
  `Foco fila ${Math.floor(i / game.size) + 1}, columna ${(i % game.size) + 1}, ${game.on[i] ? 'encendido' : 'apagado'}`;

export function renderLights(game: LightsGame): string {
  const out = isLightsDone(game);
  const cells = game.on.map((on, i) => `<button type="button" class="lt-cell ${on ? 'is-on' : ''}" data-lt="${i}" ${out ? 'disabled' : ''}
      aria-pressed="${!!on}" aria-label="${lightLabel(game, i)}"><i></i></button>`).join('');
  const taps = game.taps.length;
  const end = out
    ? done('¡Todo apagado!', taps <= game.par ? `${taps} ${taps === 1 ? 'toque' : 'toques'}, de maestro` : `${taps} toques · se podía en ${game.par} o menos`)
    : `${tools([
      { g: 'lt-undo', label: 'Deshacer', icon: 'undo', disabled: !taps },
      { g: 'lt-reset', label: 'Empezar de nuevo', icon: 'restart', disabled: !taps },
    ])}${how('Cada foco que tocas cambia también los de al lado. Apágalos todos.')}`;
  return `
    <div class="th lt">
      <div class="g-board lt-board"><div class="lt-grid" style="--n:${game.size}">${cells}</div></div>
      ${end}
    </div>`;
}

// Brings the drawn lamps up to date, so each one fades instead of being drawn again.
export function syncLights(root: ParentNode, game: LightsGame): void {
  const out = isLightsDone(game);
  root.querySelectorAll<HTMLButtonElement>('[data-lt]').forEach((cell, i) => {
    cell.classList.toggle('is-on', !!game.on[i]);
    cell.setAttribute('aria-pressed', String(!!game.on[i]));
    cell.setAttribute('aria-label', lightLabel(game, i));
    cell.disabled = out;
  });
  root.querySelectorAll<HTMLButtonElement>('[data-g="lt-undo"], [data-g="lt-reset"]').forEach((button) => { button.disabled = !game.taps.length || out; });
}

// ---------- Desliza y ordena ----------

export const slideProgress = (game: SlideGame): string => `${game.moves} mov. · mínimo ${game.min}`;

const slideMovable = (game: SlideGame, i: number): boolean => !isSlideDone(game) && slideLine(game, i).length > 0;
const slideLabel = (game: SlideGame, i: number): string =>
  `Disco ${game.tiles[i]}, fila ${Math.floor(i / SL_SIZE) + 1}, columna ${(i % SL_SIZE) + 1}${slideMovable(game, i) ? '' : ', no se puede mover'}`;
const slideClass = (game: SlideGame, i: number): string => `sl-tile${game.tiles[i] === i + 1 ? ' is-home' : ''}${slideMovable(game, i) ? ' is-movable' : ''}`;

// The plates keep their element and only change place, so they slide.
export function renderSlide(game: SlideGame): string {
  const out = isSlideDone(game);
  const cells = Array.from({ length: SL_SIZE ** 2 - 1 }, (_, k) => {
    const i = game.tiles.indexOf(k + 1);
    return `<button type="button" class="${slideClass(game, i)}" data-sl="${i}" data-plate="${k + 1}" style="--x:${i % SL_SIZE};--y:${Math.floor(i / SL_SIZE)}" ${out ? 'disabled' : ''}
      aria-label="${slideLabel(game, i)}"><b>${k + 1}</b></button>`;
  }).join('');
  const end = out
    ? done('¡Ordenado!', game.moves <= game.min ? `${game.moves} movimientos, el mínimo` : `${game.moves} movimientos · el mínimo era ${game.min}`)
    : `${tools([{ g: 'sl-reset', label: 'Empezar de nuevo', icon: 'restart', disabled: !game.moves }])}${how('Toca o arrastra un disco hacia el hueco. Ordénalos del 1 al 8.')}`;
  return `
    <div class="th sl${out ? ' is-solved' : ''}">
      <div class="g-board sl-board"><div class="sl-grid">${Array.from({ length: SL_SIZE ** 2 - 1 }, (_, i) => `<i class="sl-spot" style="--x:${i % SL_SIZE};--y:${Math.floor(i / SL_SIZE)}">${i + 1}</i>`).join('')}${cells}</div></div>
      ${end}
    </div>`;
}

export function syncSlide(root: ParentNode, game: SlideGame): void {
  root.querySelectorAll<HTMLButtonElement>('[data-plate]').forEach((plate) => {
    const i = game.tiles.indexOf(Number(plate.dataset.plate));
    plate.className = slideClass(game, i);
    plate.dataset.sl = String(i);
    plate.style.setProperty('--x', String(i % SL_SIZE));
    plate.style.setProperty('--y', String(Math.floor(i / SL_SIZE)));
    plate.setAttribute('aria-label', slideLabel(game, i));
    plate.disabled = isSlideDone(game);
  });
  const reset = root.querySelector<HTMLButtonElement>('[data-g="sl-reset"]');
  if (reset) reset.disabled = !game.moves || isSlideDone(game);
}
