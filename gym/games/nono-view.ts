// Dibujo oculto on screen: glossy tiles on a dark board, with a tab of clues at the head of each row and column.
// Solved, every tile turns over from the last one touched and shows its piece of the finished drawing (nono-art.ts).
// Drawing with the finger only patches the board (syncNono), so the tiles can move; the rest is markup like views.ts.

import { escapeHtml } from '../../shared/html';
import { icon } from '../../shared/icons';
import { nonoArt } from './nono-art';
import { colClues, colDone, colOver, isNonoDone, nonoFilled, nonoTarget, rowClues, rowDone, rowOver, type NonoGame, type NonoTool } from './nono';

export const nonoProgress = (game: NonoGame): string => `${nonoFilled(game)}/${nonoTarget(game)} casillas`;

// From the last tile touched to the drawing filling the board (games.css: nn-turn, nn-picture-in, nn-wait).
export const NN_REVEAL_MS = 1250;

const cellLabel = (game: NonoGame, i: number): string =>
  `Fila ${Math.floor(i / game.size) + 1}, columna ${i % game.size + 1}, ${['vacía', 'rellena', 'tachada'][game.marks[i]]}`;
const cellClass = (mark: number): string => `nn-cell${mark === 1 ? ' is-fill' : mark === 2 ? ' is-cross' : ''}`;
const clueClass = (kind: 'col' | 'row', done: boolean, over: boolean): string => `nn-clue is-${kind}${done ? ' is-done' : over ? ' is-over' : ''}`;
const clueHtml = (kind: 'col' | 'row', index: number, list: number[], done: boolean, over: boolean): string =>
  `<span class="${clueClass(kind, done, over)}" data-clue="${kind}${index}">${(list.length ? list : [0]).map((v) => `<b>${v}</b>`).join('')}</span>`;

export function renderNono(game: NonoGame, tool: NonoTool, revealFrom?: number): string {
  return isNonoDone(game) ? solvedHtml(game, revealFrom) : playingHtml(game, tool);
}

function playingHtml(game: NonoGame, tool: NonoTool): string {
  const cells = game.marks.map((mark, i) =>
    `<button type="button" class="${cellClass(mark)}" data-nn="${i}" aria-label="${cellLabel(game, i)}"><i></i>${icon('close')}</button>`).join('');
  return `
    <div class="th nn">
      <div class="nn-board" style="--n:${game.size}">
        <div class="nn-cols">${colClues(game).map((c, i) => clueHtml('col', i, c, colDone(game, i), colOver(game, i))).join('')}</div>
        <div class="nn-rows">${rowClues(game).map((c, i) => clueHtml('row', i, c, rowDone(game, i), rowOver(game, i))).join('')}</div>
        <div class="nn-field" data-nn-board>${cells}</div>
      </div>
      <div class="nn-tools">
        <div class="nn-mode" role="group" aria-label="Herramienta" data-tool="${tool}">
          <button type="button" class="nn-tool" data-g="nn-fill" aria-pressed="${tool === 'fill'}"><i class="nn-swatch"></i>Rellenar</button>
          <button type="button" class="nn-tool" data-g="nn-cross" aria-pressed="${tool === 'cross'}"><i class="nn-swatch is-cross">${icon('close')}</i>Tachar</button>
        </div>
        <button type="button" class="nn-clear" data-g="nn-clear" ${game.marks.some(Boolean) ? '' : 'disabled'} aria-label="Borrar todo" title="Borrar todo">${icon('trash')}</button>
      </div>
      <p class="ar-how th-how">Cada número son casillas seguidas que hay que rellenar en esa fila o columna. Desliza el dedo para marcar varias.</p>
    </div>`;
}

function solvedHtml(game: NonoGame, revealFrom?: number): string {
  const n = game.size;
  const art = nonoArt(game);
  // Without a drawing the filled tiles are the picture.
  const tiles = game.solution.map((v, i) => {
    const r = Math.floor(i / n);
    const c = i % n;
    const away = revealFrom === undefined ? 0 : Math.hypot(r - Math.floor(revealFrom / n), c - (revealFrom % n));
    return `<span class="nn-tile" style="--r:${r};--c:${c};--d:${away.toFixed(2)}"><i class="nn-front${v ? ' is-fill' : ''}"></i>${art ? '<i class="nn-back"></i>' : ''}</span>`;
  }).join('');
  return `
    <div class="th nn${revealFrom === undefined ? '' : ' is-revealing'}">
      <div class="nn-board is-solved" style="--n:${n}">
        <div class="nn-field" role="img" aria-label="Dibujo de ${escapeHtml(game.name)}"${art ? ` style="--pic:${escapeHtml(art)}"` : ''}>${tiles}${art ? '<i class="nn-picture"></i>' : ''}</div>
      </div>
      <div class="g-done" role="status">
        <strong>¡Es ${escapeHtml(game.name)}!</strong><span>Dibujo completo</span>
        <button type="button" class="btn btn-finish g-again" data-g="again">Otra</button>
      </div>
    </div>`;
}

// Brings the drawn board up to date with the game, touching only what changed.
export function syncNono(root: ParentNode, game: NonoGame, tool: NonoTool): void {
  root.querySelectorAll<HTMLElement>('[data-nn]').forEach((cell, i) => {
    const name = cellClass(game.marks[i]);
    if (cell.className === name) return;
    cell.className = name;
    cell.setAttribute('aria-label', cellLabel(game, i));
  });
  for (let i = 0; i < game.size; i++) {
    for (const [kind, done, over] of [['col', colDone(game, i), colOver(game, i)], ['row', rowDone(game, i), rowOver(game, i)]] as const) {
      const clue = root.querySelector<HTMLElement>(`[data-clue="${kind}${i}"]`);
      // The line under the finger keeps its light.
      if (clue) clue.className = clueClass(kind, done, over) + (clue.classList.contains('is-lit') ? ' is-lit' : '');
    }
  }
  root.querySelector<HTMLElement>('.nn-mode')!.dataset.tool = tool;
  root.querySelectorAll<HTMLElement>('.nn-tool').forEach((button) => button.setAttribute('aria-pressed', String(button.dataset.g === `nn-${tool}`)));
  root.querySelector<HTMLButtonElement>('.nn-clear')!.disabled = !game.marks.some(Boolean);
}

// Lights the clues of the row and the column under the finger, which covers the square itself.
export function lightNono(root: ParentNode, size: number, cell?: number): void {
  root.querySelectorAll('.nn-clue.is-lit').forEach((clue) => clue.classList.remove('is-lit'));
  if (cell === undefined) return;
  for (const name of [`row${Math.floor(cell / size)}`, `col${cell % size}`]) root.querySelector(`[data-clue="${name}"]`)?.classList.add('is-lit');
}
