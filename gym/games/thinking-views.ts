// Markup of the four thinking games: Apaga los focos, Desliza y ordena, El último disco and Dibujo oculto.
// Pure like views.ts: the game plus the screen's passing UI state in, HTML out.

import { escapeHtml } from '../../shared/html';
import { icon } from '../../shared/icons';
import { isLightsDone, litCount, type LightsGame } from './lights';
import { isSlideDone, slideLine, SL_SIZE, type SlideGame } from './slide';
import { nimLeft, type NimGame } from './nim';
import { colClues, colDone, isNonoDone, nonoFilled, nonoTarget, rowClues, rowDone, type NonoGame } from './nono';

const done = (title: string, detail = '', again = 'Otra'): string => `
  <div class="g-done" role="status">
    <strong>${escapeHtml(title)}</strong>${detail ? `<span>${escapeHtml(detail)}</span>` : ''}
    <button type="button" class="btn btn-finish g-again" data-g="again">${again}</button>
  </div>`;

const how = (text: string): string => `<p class="ar-how th-how">${escapeHtml(text)}</p>`;

const tools = (buttons: { g: string; label: string; icon: 'undo' | 'restart' | 'trash'; disabled: boolean }[]): string => `
  <div class="an-actions th-actions">
    ${buttons.map((b) => `<button type="button" class="btn-ghost an-icon" data-g="${b.g}" ${b.disabled ? 'disabled' : ''} aria-label="${b.label}" title="${b.label}">${icon(b.icon)}</button>`).join('')}
  </div>`;

// ---------- Apaga los focos ----------

export const lightsProgress = (game: LightsGame): string => `${litCount(game)} encendidos · ${game.taps.length} toques`;

export function renderLights(game: LightsGame): string {
  const out = isLightsDone(game);
  const n = game.size;
  const cells = game.on.map((on, i) => `<button type="button" class="lt-cell ${on ? 'is-on' : ''}" data-lt="${i}" ${out ? 'disabled' : ''}
      aria-pressed="${on ? 'true' : 'false'}" aria-label="Foco fila ${Math.floor(i / n) + 1}, columna ${i % n + 1}, ${on ? 'encendido' : 'apagado'}"><i></i></button>`).join('');
  const taps = game.taps.length;
  const end = out
    ? done('¡Todo apagado!', taps <= game.par ? `${taps} toques, de maestro` : `${taps} toques · se podía en ${game.par} o menos`)
    : `${tools([
      { g: 'lt-undo', label: 'Deshacer', icon: 'undo', disabled: !taps },
      { g: 'lt-reset', label: 'Empezar de nuevo', icon: 'restart', disabled: !taps },
    ])}${how('Cada foco que tocas cambia también los de al lado. Apágalos todos.')}`;
  return `
    <div class="th lt">
      <div class="g-board lt-board"><div class="lt-grid" style="--n:${n}">${cells}</div></div>
      ${end}
    </div>`;
}

// ---------- Desliza y ordena ----------

export const slideProgress = (game: SlideGame): string => `${game.moves} mov. · mínimo ${game.min}`;

export function renderSlide(game: SlideGame): string {
  const out = isSlideDone(game);
  const cells = game.tiles.map((t, i) => {
    if (!t) return '<span class="sl-gap" aria-hidden="true"></span>';
    const movable = !out && slideLine(game, i).length > 0;
    return `<button type="button" class="sl-tile ${t === i + 1 ? 'is-home' : ''} ${movable ? 'is-movable' : ''}" data-sl="${i}" ${out ? 'disabled' : ''}
      aria-label="Disco ${t}, fila ${Math.floor(i / SL_SIZE) + 1}, columna ${i % SL_SIZE + 1}${movable ? '' : ', no se puede mover'}"><b>${t}</b></button>`;
  }).join('');
  const end = out
    ? done('¡Ordenado!', game.moves <= game.min ? `${game.moves} movimientos, el mínimo` : `${game.moves} movimientos · el mínimo era ${game.min}`)
    : `${tools([{ g: 'sl-reset', label: 'Empezar de nuevo', icon: 'restart', disabled: !game.moves }])}${how('Toca un disco en la fila o columna del hueco y se desliza. Ordénalos del 1 al 8.')}`;
  return `
    <div class="th sl">
      <div class="g-board sl-board"><div class="sl-grid">${cells}</div></div>
      ${end}
    </div>`;
}

// ---------- El último disco ----------

export interface NimUi { pick?: { bar: number; from: number } }
const NM_PAINT = ['#e5484d', '#3b82f6', '#eab308', '#22c55e'];

export const nimProgress = (game: NimGame): string => `${nimLeft(game)} discos · ${game.turns ? `turno ${game.turns + 1}` : 'empiezas tú'}`;

export function renderNim(game: NimGame, ui: NimUi): string {
  const over = !!game.result;
  const bars = game.bars.map((count, b) => {
    const picked = ui.pick?.bar === b ? ui.pick.from : undefined;
    const plates = Array.from({ length: count }, (_, k) => `<button type="button" class="nm-plate ${picked !== undefined && k >= picked ? 'is-picked' : ''}"
        data-nim="${b}:${k}" style="--p:${NM_PAINT[b]}" ${over ? 'disabled' : ''} aria-label="Barra ${b + 1}: quitar ${count - k} ${count - k === 1 ? 'disco' : 'discos'}"></button>`).join('');
    // The plates the machine just took, fading off the end of their bar.
    const gone = game.last?.bar === b ? Array.from({ length: game.last.take }, () => `<span class="nm-plate is-gone" style="--p:${NM_PAINT[b]}" aria-hidden="true"></span>`).join('') : '';
    return `<div class="nm-bar" role="group" aria-label="Barra ${b + 1}, ${count} ${count === 1 ? 'disco' : 'discos'}">
        <span class="nm-collar" aria-hidden="true"></span>${plates}${gone}<span class="nm-rod" aria-hidden="true"></span>
      </div>`;
  }).join('');
  const said = game.last ? `La máquina quitó ${game.last.take} de la barra ${game.last.bar + 1}.` : 'Empiezas tú.';
  const pickCount = ui.pick ? game.bars[ui.pick.bar] - ui.pick.from : 0;
  const end = game.result === 'won'
    ? done('¡Te llevas el último!', `Ganado en ${game.turns} turnos`)
    : game.result === 'lost'
      ? done('Gana la máquina', 'Se llevó el último disco. Pista: deja las barras «emparejadas».')
      : `<div class="nm-go">
          <button type="button" class="btn btn-finish nm-take" data-g="nm-take" ${ui.pick ? '' : 'disabled'}>
            ${ui.pick ? `Quitar ${pickCount} ${pickCount === 1 ? 'disco' : 'discos'}` : 'Elige qué quitar'}</button>
        </div>${how('Por turnos, quita los discos que quieras de una sola barra, desde fuera. Quien se lleve el último, gana.')}`;
  return `
    <div class="th nm">
      <p class="nm-said" role="status">${over ? '' : escapeHtml(said)}</p>
      <div class="g-board nm-board">${bars}</div>
      ${end}
    </div>`;
}

// ---------- Dibujo oculto ----------

export type NonoTool = 'fill' | 'cross';

export const nonoProgress = (game: NonoGame): string => `${nonoFilled(game)}/${nonoTarget(game)} casillas`;

export function renderNono(game: NonoGame, tool: NonoTool): string {
  const out = isNonoDone(game);
  const n = game.size;
  const rows = rowClues(game);
  const cols = colClues(game);
  const clue = (list: number[]) => (list.length ? list : [0]).map((v) => `<b>${v}</b>`).join('');
  const top = cols.map((c, i) => `<span class="nn-clue is-col ${colDone(game, i) ? 'is-done' : ''}">${clue(c)}</span>`).join('');
  const body = Array.from({ length: n }, (_, r) => {
    const left = `<span class="nn-clue is-row ${rowDone(game, r) ? 'is-done' : ''}">${clue(rows[r])}</span>`;
    const cells = Array.from({ length: n }, (_, c) => {
      const i = r * n + c;
      const m = game.marks[i];
      const state = m === 1 ? 'rellena' : m === 2 ? 'tachada' : 'vacía';
      return `<button type="button" class="nn-cell ${m === 1 ? 'is-fill' : m === 2 ? 'is-cross' : ''}" data-nn="${i}" ${out ? 'disabled' : ''}
        aria-label="Fila ${r + 1}, columna ${c + 1}, ${state}">${m === 2 ? icon('close') : ''}</button>`;
    }).join('');
    return left + cells;
  }).join('');
  const end = out
    ? done(`¡Es ${game.name}!`, 'Dibujo completo')
    : `<div class="nn-tools">
        <div class="nn-mode" role="group" aria-label="Herramienta">
          <button type="button" class="nn-tool" data-g="nn-fill" aria-pressed="${tool === 'fill'}"><i class="nn-swatch"></i>Rellenar</button>
          <button type="button" class="nn-tool" data-g="nn-cross" aria-pressed="${tool === 'cross'}">${icon('close')}Tachar</button>
        </div>
        <button type="button" class="btn-ghost an-icon" data-g="nn-clear" ${game.marks.some(Boolean) ? '' : 'disabled'} aria-label="Borrar todo" title="Borrar todo">${icon('trash')}</button>
      </div>${how('Los números dicen cuántas casillas seguidas hay que rellenar en cada fila y columna, en ese orden.')}`;
  return `
    <div class="th nn">
      <div class="g-board nn-board ${out ? 'is-solved' : ''}">
        <div class="nn-grid" style="--n:${n}"><span></span>${top}${body}</div>
      </div>
      ${end}
    </div>`;
}
