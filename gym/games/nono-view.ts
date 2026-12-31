// Dibujo oculto on screen: glossy tiles on a dark board, with a tab of clues at the head of each row and column.
// Solved, every tile turns over from the last one touched and shows its piece of the finished drawing (nono-art.ts).
// Drawing with the finger only patches the board (syncNono), so the tiles can move; the rest is markup like views.ts.

import { escapeHtml } from '../../shared/html';
import { icon } from '../../shared/icons';
import { nonoArt } from './nono-art';
import { clueSure, colClues, colDone, colOver, isNonoDone, nonoFilled, nonoTarget, rowClues, rowDone, rowOver, type NonoGame, type NonoTool } from './nono';

export const nonoProgress = (game: NonoGame): string => `${nonoFilled(game)}/${nonoTarget(game)} casillas`;

// From the last tile touched to the drawing filling the board (games.css: nn-turn, nn-picture-in, nn-wait).
export const NN_REVEAL_MS = 1250;

const cellLabel = (game: NonoGame, i: number): string =>
  `Fila ${Math.floor(i / game.size) + 1}, columna ${i % game.size + 1}, ${['vacía', 'rellena', 'tachada'][game.marks[i]]}`;
const cellClass = (mark: number): string => `nn-cell${mark === 1 ? ' is-fill' : mark === 2 ? ' is-cross' : ''}`;
const clueClass = (kind: 'col' | 'row', done: boolean, over: boolean): string => `nn-clue is-${kind}${done ? ' is-done' : over ? ' is-over' : ''}`;
const clueHtml = (kind: 'col' | 'row', index: number, list: number[], done: boolean, over: boolean): string =>
  `<button type="button" class="${clueClass(kind, done, over)}" data-clue="${kind}${index}" data-count="${list.length}" aria-pressed="false"
    aria-label="${kind === 'row' ? 'Fila' : 'Columna'} ${index + 1}: ${(list.length ? list : [0]).join(' y ')}. Explicar">${(list.length ? list : [0]).map((v) => `<b>${v}</b>`).join('')}</button>`;

// How to read the numbers, on two lines made up for it: S filled, a dot empty.
const sample = (clue: number[], line: string, says: string): string =>
  `<li><span class="nn-eg-clue">${clue.join(' ')}</span><span class="nn-eg" aria-hidden="true">${[...line].map((mark) => `<i${mark === 'S' ? ' class="is-fill"' : ''}></i>`).join('')}</span><span>${says}</span></li>`;
const HELP = `<p>Los números esconden un dibujo: dicen cuántas casillas <b>seguidas</b> se rellenan en su fila o columna.</p>
  <ul>${sample([3], '.SSS.', '3 seguidas, donde sea')}${sample([2, 1], 'SS.S.', '2 seguidas, hueco y 1')}</ul>
  <p><b>Toca un número</b> y te explico su línea. Tacha las casillas que sepas que van vacías.</p>`;

// A clue in words.
export function clueSays(clue: readonly number[], size: number): string {
  if (!clue.length) return 'Ninguna: va toda vacía.';
  if (clue[0] === size) return `Las ${size}: va toda rellena.`;
  if (clue.length === 1) return clue[0] === 1 ? 'Una sola casilla rellena.' : `${clue[0]} casillas rellenas seguidas.`;
  if (clue.every((run) => run === 1)) return `${clue.length} casillas rellenas, con un hueco o más entre una y otra.`;
  return `${clue.map((run) => (run === 1 ? '1 suelta' : `${run} seguidas`)).join(' y luego ')}, con un hueco o más en medio.`;
}

// The line of the clue picked: what it says, and what can be filled in or crossed out from it alone.
function lineHelp(game: NonoGame, kind: 'col' | 'row', index: number): { html: string; hints: string } {
  const n = game.size;
  const clue = (kind === 'row' ? rowClues : colClues)(game)[index];
  const marks = Array.from({ length: n }, (_, k) => game.marks[kind === 'row' ? index * n + k : k * n + index]);
  const sure = clueSure(clue, n);
  const todo = sure.map((v, k) => (v === 1 && marks[k] !== 1 ? 'fill' : v === 0 && clue.length > 0 && marks[k] === 0 ? 'empty' : ''));
  const fills = todo.filter((hint) => hint === 'fill').length;
  const [done, over] = kind === 'row' ? [rowDone(game, index), rowOver(game, index)] : [colDone(game, index), colOver(game, index)];
  const next = over ? `Hay más rellenas de la cuenta en esta ${kind === 'row' ? 'fila' : 'columna'}: quita alguna.`
    : done ? 'Ya cuadra con su número.'
      : !clue.length ? 'Puedes tacharla entera.'
        : sure.every((v) => v !== undefined) ? 'Solo cabe de una forma: rellena las casillas marcadas.'
          : fills ? `Se ponga como se ponga, ${fills === 1 ? 'la casilla marcada va rellena' : 'las casillas marcadas van rellenas'}.`
            : `Puede ir en varios sitios: mira los números de las ${kind === 'row' ? 'columnas' : 'filas'} que la cruzan.`;
  return {
    html: `<p class="nn-help-line"><b>${kind === 'row' ? 'Fila' : 'Columna'} ${index + 1}</b><span class="nn-eg-clue">${(clue.length ? clue : [0]).join(' ')}</span></p><p>${clueSays(clue, n)} ${next}</p>`,
    hints: over || done ? '' : todo.map((hint) => `<b${hint === 'fill' ? ' class="is-sure"' : ''}></b>`).join(''),
  };
}

// Shows the help for the clue picked, or the general one, and its line lit on the board.
function syncHelp(root: ParentNode, game: NonoGame): void {
  const [, kind, index] = /^(row|col)(\d)$/.exec(root.querySelector<HTMLElement>('.nn-clue[aria-pressed="true"]')?.dataset.clue ?? '') ?? [];
  const help = root.querySelector<HTMLElement>('.nn-help')!;
  const line = root.querySelector<HTMLElement>('.nn-line')!;
  const { html, hints } = kind ? lineHelp(game, kind as 'row' | 'col', Number(index)) : { html: HELP, hints: '' };
  line.hidden = !kind;
  line.className = `nn-line is-${kind}`;
  line.style.setProperty('--k', index ?? '0');
  if (line.innerHTML !== hints) line.innerHTML = hints;
  // Said again by a screen reader only when it changes.
  if (help.dataset.says !== html) { help.innerHTML = html; help.dataset.says = html; }
}

// Picks a clue to explain it; the same one again leaves it.
export function pickClue(root: ParentNode, game: NonoGame, name: string): void {
  root.querySelectorAll<HTMLElement>('.nn-clue').forEach((clue) => clue.setAttribute('aria-pressed', String(clue.dataset.clue === name && clue.getAttribute('aria-pressed') !== 'true')));
  syncHelp(root, game);
}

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
        <div class="nn-field" data-nn-board>${cells}<span class="nn-line" aria-hidden="true" hidden></span></div>
      </div>
      <div class="nn-tools">
        <div class="nn-mode" role="group" aria-label="Herramienta" data-tool="${tool}">
          <button type="button" class="nn-tool" data-g="nn-fill" aria-pressed="${tool === 'fill'}"><i class="nn-swatch"></i>Rellenar</button>
          <button type="button" class="nn-tool" data-g="nn-cross" aria-pressed="${tool === 'cross'}"><i class="nn-swatch is-cross">${icon('close')}</i>Tachar</button>
        </div>
        <button type="button" class="nn-clear" data-g="nn-clear" ${game.marks.some(Boolean) ? '' : 'disabled'} aria-label="Borrar todo" title="Borrar todo">${icon('trash')}</button>
      </div>
      <div class="nn-help" role="status">${HELP}</div>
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
  syncHelp(root, game);
}

// Lights the clues of the row and the column under the finger, which covers the square itself.
export function lightNono(root: ParentNode, size: number, cell?: number): void {
  root.querySelectorAll('.nn-clue.is-lit').forEach((clue) => clue.classList.remove('is-lit'));
  if (cell === undefined) return;
  for (const name of [`row${Math.floor(cell / size)}`, `col${cell % size}`]) root.querySelector(`[data-clue="${name}"]`)?.classList.add('is-lit');
}
