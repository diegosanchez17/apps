// Encaja bloques on screen. Pure: the game plus what the screen holds for a moment in, HTML out.

import { canPlace, fitStatus, FT_PIECES, FT_SIZE, FT_TARGET, type FitGame, type FitMove } from './fit';
import { done, how } from './thinking-views';

export interface FitUi {
  // Position in the tray of the piece picked with a tap, waiting for a tap on the board.
  pick?: number;
  // With the keyboard, where its corner is.
  at?: [number, number];
  // The move just made, only while it is drawn.
  move?: FitMove;
}

export const FT_HOW = 'Arrastra las piezas al tablero. Las filas y columnas llenas se borran y puntúan; varias a la vez, mucho más.';
export const FT_TAP = 'Ahora toca el tablero donde quieras ponerla.';

export const fitProgress = (game: FitGame): string => `${Math.min(game.score, FT_TARGET)} de ${FT_TARGET} puntos`;
// The seven colours of the pieces, for the effects (games.css has them as --ft-1…).
export const FT_PAINT = ['#ff5d5d', '#ff9838', '#ffd23f', '#41d67c', '#35c8f0', '#6d8bff', '#c77dff'] as const;

export function pieceHtml(piece: number): string {
  const { rows, cols, cells, color } = FT_PIECES[piece];
  return `<span class="ft-piece" style="--rows:${rows};--cols:${cols};--p:var(--ft-${color})">${cells.map(([r, c]) => `<i class="ft-block" style="grid-area:${r + 1}/${c + 1}"></i>`).join('')}</span>`;
}

function boardHtml(game: FitGame, move: FitMove | undefined): string {
  const gone = new Map(move?.cleared);
  // The cleared squares go one after another, away from the piece that filled the line.
  const [r0, c0] = move ? [Math.floor(move.cells[0] / FT_SIZE), move.cells[0] % FT_SIZE] : [0, 0];
  const cells = game.board.map((color, i) => {
    const old = gone.get(i);
    if (old) return `<i class="ft-cell"><b class="ft-block is-gone" style="--p:var(--ft-${old});--d:${Math.max(Math.abs(Math.floor(i / FT_SIZE) - r0), Math.abs((i % FT_SIZE) - c0))}"></b></i>`;
    if (!color) return '<i class="ft-cell"></i>';
    return `<i class="ft-cell"><b class="ft-block${move?.cells.includes(i) ? ' is-landed' : ''}" style="--p:var(--ft-${color})"></b></i>`;
  }).join('');
  const gain = move?.lines
    ? `<span class="ft-gain" aria-hidden="true" style="--x:${(c0 + 0.5) / FT_SIZE};--y:${(r0 + 0.5) / FT_SIZE}">+${move.points}</span>` : '';
  return `<div class="ft-board" data-ft-board role="img" aria-label="Tablero de ${FT_SIZE} por ${FT_SIZE}, ${game.board.filter(Boolean).length} casillas ocupadas">
      <div class="ft-grid">${cells}</div>${gain}
    </div>`;
}

export function renderFit(game: FitGame, ui: FitUi): string {
  const status = fitStatus(game);
  const tray = status === 'won' ? '' : `<div class="ft-tray${ui.move?.dealt ? ' is-dealt' : ''}">${game.tray.map((piece, slot) => {
    if (piece === null) return '<span class="ft-slot"></span>';
    const { rows, cols } = FT_PIECES[piece];
    const fits = canPlace(game, slot);
    return `<button type="button" class="ft-slot${ui.pick === slot ? ' is-picked' : ''}${fits ? '' : ' is-stuck'}" data-ft="${slot}" style="--i:${slot}"
      aria-pressed="${ui.pick === slot}" ${status === 'lost' ? 'disabled' : ''}
      aria-label="Pieza ${slot + 1}, ${rows} de alto por ${cols} de ancho${fits ? '' : ', ahora no cabe'}">${pieceHtml(piece)}</button>`;
  }).join('')}</div>`;
  const lines = `${game.lines} ${game.lines === 1 ? 'línea borrada' : 'líneas borradas'}`;
  const end = status === 'won' ? done('¡Encajado!', `${game.score} puntos · ${lines}`)
    : status === 'lost' ? done('Ya no cabe ninguna', `${game.score} de ${FT_TARGET} puntos · ${lines}`)
      : how(ui.pick === undefined ? FT_HOW : FT_TAP);
  return `
    <div class="th ft${status === 'lost' ? ' is-lost' : ''}">
      ${boardHtml(game, ui.move)}
      ${tray}
      ${end}
    </div>`;
}
