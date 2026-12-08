// Full-screen rest games layer. Lives outside #app (like the side menu) so workout re-renders never touch it.
// The rest countdown stays on top; when the rest ends the header says so, but the game is never closed for you.

import './games.css';
import { animate, pop, prefersReducedMotion } from '../../shared/motion';
import { icon } from '../../shared/icons';
import { celebrate, type CelebrationStyle } from '../celebrate';
import { MASCOTS } from '../mascots';
import { isCrosswordDone, revealLetter, wordCells, wordsAt, wrongCells, type CrosswordGame } from './crossword';
import { deleteLetter, hiddenStatus, submitGuess, typeLetter, type HiddenGame } from './hidden';
import { keyFromEvent } from './keyboard';
import { flip, isPairsDone, PAIR_NAMES, type PairsGame } from './pairs';
import { createRng, randomSeed } from './random';
import { blockDone, GAME_IDS, gamesStore, hasProgress, isLocked, loadGames, saveGames, startGame, type GameId, type GamesState } from './state';
import {
  activeWord, crosswordProgress, GAME_INFO, GAME_LOOK, hiddenProgress, pairsProgress, renderCrossword, renderHidden, renderPairs,
  renderWordSearch, wordSearchProgress, type CrosswordUi, type HiddenUi, type WordSearchUi,
} from './views';
import { findWord, isWordSearchDone, lineBetween, markFound, type Cell } from './wordsearch';

export interface RestClock {
  secondsLeft(): number;
  totalSeconds(): number;
  addFifteen(): void;
  skip(): void;
}

let layer: HTMLElement | undefined;
let clock: RestClock;
let state: GamesState = { version: 1 };
let picking = false;
let opener: HTMLElement | null = null;
let headMode = '';

let wsUi: WordSearchUi = {};
let cwUi: CrosswordUi = { row: 0, col: 0, dir: 'across' };
let hwUi: HiddenUi = {};
let pairsTimer = 0;
let wrongTimer = 0;
let finishTimer = 0;
let missTimer = 0;

const isDone: Record<GameId, (game: never) => boolean> = {
  wordsearch: isWordSearchDone as (game: never) => boolean,
  crossword: isCrosswordDone as (game: never) => boolean,
  hidden: ((game: HiddenGame) => hiddenStatus(game) !== 'playing') as (game: never) => boolean,
  pairs: isPairsDone as (game: never) => boolean,
};

// A fresh game of `id` from content not shown yet (see startGame), with the memory updated.
function newGame(id: GameId): void {
  state = startGame(state, id, createRng(randomSeed()));
}

// Finished games are not kept: next time that game starts a fresh one.
function persist(): void {
  const copy: GamesState = { ...state };
  for (const id of GAME_IDS) {
    const game = copy[id];
    if (game && isDone[id](game as never)) delete copy[id];
  }
  saveGames(copy);
}

const format = (seconds: number): string => `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;

function ensureLayer(): HTMLElement {
  if (layer) return layer;
  layer = document.createElement('div');
  layer.className = 'games';
  layer.inert = true;
  layer.setAttribute('role', 'dialog');
  layer.setAttribute('aria-modal', 'true');
  layer.setAttribute('aria-labelledby', 'games-title');
  layer.tabIndex = -1;
  layer.innerHTML = `
    <header class="games-head"><div class="games-head-row"></div><div class="games-bar"><i></i></div></header>
    <div class="games-body"></div>`;
  document.body.appendChild(layer);
  layer.addEventListener('click', onClick);
  layer.addEventListener('pointerdown', onPointerDown);
  layer.addEventListener('pointermove', onPointerMove);
  layer.addEventListener('pointerup', onPointerUp);
  layer.addEventListener('pointercancel', () => { drag = undefined; });
  // On the document, so keys still arrive when a re-render took the focused button away.
  document.addEventListener('keydown', (event) => { if (isGamesOpen()) onKeyDown(event); });
  return layer;
}

window.addEventListener('popstate', () => { if (isGamesOpen()) hide(); });
// Reloaded with the games open: drop the leftover history entry so the next «back» does something.
if ((history.state as { games?: boolean } | null)?.games) history.back();

export const isGamesOpen = (): boolean => !!layer?.classList.contains('open');

export interface GamesOptions {
  // Told about every finished game, won or lost, so the open workout can count it.
  onFinished?: (id: GameId) => void;
  // The celebration bought in «Tienda», asked for on each win.
  style?: () => CelebrationStyle;
  // Games the open workout already finished: they lock until the next workout. Undefined: no workout, no block.
  completed?: () => readonly GameId[] | undefined;
}

export function openGames(restClock: RestClock, options: GamesOptions = {}): void {
  clock = restClock;
  reportFinished = options.onFinished;
  celebrationStyle = options.style;
  completedNow = options.completed ?? (() => undefined);
  const root = ensureLayer();
  if (isGamesOpen()) return;
  const focused = document.activeElement;
  opener = focused instanceof HTMLElement && focused !== document.body ? focused : null;
  state = loadGames(gamesStore.load());
  // A game this workout already finished stays closed: open on the picker instead of dealing a new one.
  picking = !state.last || isLocked(state.last, completedNow());
  if (!picking) prepare(state.last!);
  headMode = '';
  refreshGamesHeader();
  renderBody();
  document.getElementById('app')!.inert = true;
  document.documentElement.classList.add('games-open');
  root.inert = false;
  root.classList.add('open');
  root.scrollTop = 0;
  history.pushState({ games: true }, '');
  root.focus({ preventScroll: true });
}

function hide(): void {
  if (!layer || !isGamesOpen()) return;
  clearTimeout(pairsTimer);
  clearTimeout(finishTimer);
  layer.classList.remove('open');
  layer.inert = true;
  document.getElementById('app')!.inert = false;
  document.documentElement.classList.remove('games-open');
  const target = opener?.isConnected ? opener : document.querySelector<HTMLElement>('[data-action="games"]');
  target?.focus({ preventScroll: true });
  opener = null;
}

// Closing goes through history so the phone's back gesture and the ✕ end in the same place.
export function closeGames(): boolean {
  if (!isGamesOpen()) return false;
  if ((history.state as { games?: boolean } | null)?.games) history.back();
  else hide();
  return true;
}

// ---------- Header: the rest countdown ----------

export function refreshGamesHeader(): void {
  if (!layer || !clock) return;
  const left = clock.secondsLeft();
  const mode = left > 0 ? 'rest' : 'over';
  const row = layer.querySelector<HTMLElement>('.games-head-row')!;
  const close = `<button type="button" class="g-icon" data-g="close" aria-label="Cerrar juegos">${icon('close')}</button>`;
  if (mode !== headMode) {
    const wasRest = headMode === 'rest';
    headMode = mode;
    layer.classList.toggle('is-over', mode === 'over');
    row.innerHTML = mode === 'rest'
      ? `${close}
         <div class="games-time"><small>Descanso</small><b class="games-left">${format(left)}</b></div>
         <button type="button" class="btn-ghost" data-g="add">+15 s</button>
         <button type="button" class="btn-ghost" data-g="skip">Saltar</button>`
      : `${close}
         <div class="games-time"><b>¡A por la serie!</b></div>
         <button type="button" class="btn-ghost games-back" data-g="close">Volver</button>`;
    if (wasRest) animate(row, [{ opacity: 0, transform: 'translateY(-6px)' }, { opacity: 1, transform: 'none' }], { duration: 260 });
  } else if (mode === 'rest') {
    const time = row.querySelector('.games-left')!;
    if (time.textContent !== format(left)) time.textContent = format(left);
  }
  const total = clock.totalSeconds();
  const progress = mode === 'over' || !total ? 1 : 1 - left / total;
  layer.querySelector<HTMLElement>('.games-bar i')!.style.transform = `scaleX(${progress})`;
}

// ---------- Body ----------

function prepare(id: GameId): void {
  const existing = state[id];
  if (!existing || isDone[id](existing as never)) newGame(id);
  wsUi = {};
  hwUi = {};
  if (id === 'crossword') {
    const first = state.crossword!.words[0];
    cwUi = { row: first.row, col: first.col, dir: first.dir };
  }
}

function progressOf(id: GameId): string {
  switch (id) {
    case 'wordsearch': return `${wordSearchProgress(state.wordsearch!)} palabras`;
    case 'crossword': return `${crosswordProgress(state.crossword!)} palabras`;
    case 'hidden': return `Intento ${hiddenProgress(state.hidden!)}`;
    case 'pairs': return `${pairsProgress(state.pairs!)} parejas`;
  }
}

function renderGame(id: GameId): string {
  switch (id) {
    case 'wordsearch': return renderWordSearch(state.wordsearch!, wsUi);
    case 'crossword': return renderCrossword(state.crossword!, cwUi, isCrosswordDone(state.crossword!));
    case 'hidden': return renderHidden(state.hidden!, hwUi);
    case 'pairs': return renderPairs(state.pairs!);
  }
}

// In a workout's block a finished game is done for that workout: «Otra» becomes a way back to the other games.
function gameHtml(id: GameId): string {
  const html = renderGame(id);
  const completed = completedNow();
  if (!completed) return html;
  const label = blockDone([...completed, id]) ? 'Ver bloque' : 'Siguiente juego';
  return html.replace('data-g="again">Otra<', `data-g="again">${label}<`);
}

function renderBody(): void {
  const body = layer!.querySelector<HTMLElement>('.games-body')!;
  if (picking || !state.last) {
    const completed = completedNow();
    const count = completed?.length ?? 0;
    // The block of four as four steps, each in its game's colour once done.
    const steps = !completed ? '' : `<span class="games-steps" aria-hidden="true">${GAME_IDS.map((id) =>
      `<i style="--g:${GAME_LOOK[id].color}" class="${completed.includes(id) ? 'is-on' : ''}"></i>`).join('')}</span>`;
    const block = !completed ? '' : blockDone(completed)
      ? `<div class="games-block is-done" role="status">${icon('trophy')}<span><b>¡Bloque completado!</b> 2 monedas al terminar el entreno</span>${steps}</div>`
      : `<div class="games-block"><span><b>Bloque del entreno · ${count}/4</b> Completa los 4 para ganar 2 monedas</span>${steps}</div>`;
    body.innerHTML = `
      <div class="games-head-row"><h2 class="games-title" id="games-title">Juegos</h2>${MASCOTS}</div>
      ${block}
      <div class="games-pick">
        ${GAME_IDS.map((id, index) => {
          const locked = isLocked(id, completed);
          const saved = hasProgress(state, id);
          const chip = locked ? `<span class="games-chip is-done">${icon('check')} Completado</span>`
            : saved ? '<span class="games-chip">Seguir partida</span>' : '';
          return `<button type="button" class="games-card ${locked ? 'is-done' : ''}" data-pick="${id}" ${locked ? 'disabled' : ''}
            style="--g:${GAME_LOOK[id].color};--i:${index}">
            <span class="games-art">${GAME_LOOK[id].art}</span>
            <span class="games-card-text"><b>${GAME_INFO[id].name}</b><span>${GAME_INFO[id].blurb}</span></span>
            ${chip}
          </button>`;
        }).join('')}
      </div>`;
    return;
  }
  const id = state.last;
  body.innerHTML = `
    <div class="games-top">
      <div><h2 class="games-title" id="games-title">${GAME_INFO[id].name}</h2><p class="games-progress">${progressOf(id)}</p></div>
      <button type="button" class="btn-ghost games-switch" data-g="switch">Cambiar juego</button>
    </div>
    <div class="games-game" data-game="${id}">${gameHtml(id)}</div>`;
}

// Re-renders only the game (and its progress line), keeping the header and the scroll as they are.
function renderCurrent(): void {
  const id = state.last;
  if (!id || picking || !layer) return;
  const container = layer.querySelector<HTMLElement>('.games-game')!;
  // The re-render replaces the focused button; focus goes back to its twin (same key, cell or card), else the layer.
  const focused = document.activeElement as HTMLElement | null;
  const twin = focused && container.contains(focused)
    ? (['key', 'cell', 'card', 'g'] as const).map((name) => focused.dataset[name] !== undefined ? `[data-${name}="${CSS.escape(focused.dataset[name]!)}"]` : '').find(Boolean)
    : undefined;
  container.innerHTML = gameHtml(id);
  layer.querySelector('.games-progress')!.textContent = progressOf(id);
  if (twin !== undefined) (container.querySelector<HTMLElement>(twin || '_') ?? layer).focus({ preventScroll: true });
}

let reportFinished: GamesOptions['onFinished'];
let celebrationStyle: GamesOptions['style'];
let completedNow: () => readonly GameId[] | undefined = () => undefined;

function finished(id: GameId, report = true): void {
  if (report) reportFinished?.(id);
  const lost = id === 'hidden' && !!state.hidden && hiddenStatus(state.hidden) === 'lost';
  const day = getComputedStyle(document.documentElement).getPropertyValue('--day').trim() || '#ff8a5b';
  if (!lost) celebrate([day, day, '#ffb020', '#ff6b6b', '#4cc9f0'], { bursts: 3, style: celebrationStyle?.() });
  navigator.vibrate?.([30, 60, 30]);
  const message = layer?.querySelector<HTMLElement>('.g-done');
  if (message) animate(message, [{ opacity: 0, transform: 'translateY(8px) scale(.98)' }, { opacity: 1, transform: 'none' }], { duration: 360 });
  layer?.querySelector<HTMLElement>('.g-again')?.focus({ preventScroll: true });
}

function update<K extends GameId>(id: K, game: NonNullable<GamesState[K]>): void {
  const wasDone = !!state[id] && isDone[id](state[id] as never);
  state[id] = game;
  persist();
  renderCurrent();
  if (!wasDone && isDone[id](game as never)) finished(id);
}

// ---------- Clicks ----------

function onClick(event: MouseEvent): void {
  const target = event.target as HTMLElement;
  const button = target.closest<HTMLElement>('button');
  if (!button) return;
  const action = button.dataset.g;

  if (action === 'close') { closeGames(); return; }
  if (action === 'add') { clock.addFifteen(); refreshGamesHeader(); return; }
  if (action === 'skip') { clock.skip(); refreshGamesHeader(); return; }
  if (action === 'switch') { picking = true; renderBody(); return; }
  if (button.dataset.pick) {
    const id = button.dataset.pick as GameId;
    if (isLocked(id, completedNow())) return;
    state.last = id;
    picking = false;
    prepare(id);
    persist();
    renderBody();
    animate(layer!.querySelector('.games-game'), [{ opacity: 0, transform: 'translateY(8px)' }, { opacity: 1, transform: 'none' }], { duration: 300 });
    return;
  }
  const id = state.last;
  if (!id) return;
  if (action === 'again') {
    // Within a workout a finished game does not deal again: back to the block.
    if (isLocked(id, completedNow())) { picking = true; renderBody(); return; }
    newGame(id);
    prepare(id);
    persist();
    renderBody();
    return;
  }
  if (id === 'crossword') crosswordClick(button, action);
  else if (id === 'hidden' && button.dataset.key) hiddenKey(button.dataset.key);
  else if (id === 'pairs' && button.dataset.card) pairsFlip(Number(button.dataset.card));
}

function onKeyDown(event: KeyboardEvent): void {
  const id = state.last;
  if (picking || (id !== 'hidden' && id !== 'crossword')) return;
  const target = event.target instanceof Element ? event.target : null;
  if (target?.closest('button') && (event.key === 'Enter' || event.key === ' ')) return;
  const key = keyFromEvent(event);
  if (!key) return;
  event.preventDefault();
  if (id === 'hidden') hiddenKey(key);
  else crosswordKey(key);
}

// ---------- Sopa de letras: tap first and last letter, or drag ----------

let drag: { start: Cell; moved: boolean; pointer: number } | undefined;

function cellAt(x: number, y: number): Cell | undefined {
  const cell = document.elementFromPoint(x, y)?.closest<HTMLElement>('.ws-cell');
  return cell ? [Number(cell.dataset.r), Number(cell.dataset.c)] : undefined;
}

function setPreview(cells: Cell[] | undefined, miss = false): void {
  wsUi = { ...wsUi, preview: cells, miss };
  const svg = layer!.querySelector('.ws-marks');
  if (!svg) return;
  svg.querySelector('.ws-pick')?.remove();
  if (!cells?.length) return;
  const [y1, x1] = [cells[0][0] * 10 + 5, cells[0][1] * 10 + 5];
  const [y2, x2] = [cells.at(-1)![0] * 10 + 5, cells.at(-1)![1] * 10 + 5];
  svg.insertAdjacentHTML('beforeend', `<line class="ws-pick ${miss ? 'is-miss' : ''}" x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" />`);
}

function trySelection(cells: Cell[]): void {
  const game = state.wordsearch!;
  const index = findWord(game, cells);
  wsUi = {};
  if (index >= 0) {
    update('wordsearch', markFound(game, index));
    return;
  }
  setPreview(cells, true);
  const board = layer!.querySelector<HTMLElement>('.ws-board');
  if (!prefersReducedMotion()) animate(board, [{ transform: 'translateX(0)' }, { transform: 'translateX(-5px)' }, { transform: 'translateX(5px)' }, { transform: 'translateX(0)' }], { duration: 240 });
  clearTimeout(missTimer);
  // Clears only the red line: a new selection started meanwhile keeps its own.
  missTimer = window.setTimeout(() => { if (wsUi.miss) setPreview(undefined); }, 320);
}

function onPointerDown(event: PointerEvent): void {
  if (state.last !== 'wordsearch' || picking || !(event.target as HTMLElement).closest('[data-ws-board]')) return;
  const cell = cellAt(event.clientX, event.clientY);
  if (!cell || isWordSearchDone(state.wordsearch!)) return;
  event.preventDefault();
  clearTimeout(missTimer);
  if (wsUi.miss) wsUi = {};
  drag = { start: cell, moved: false, pointer: event.pointerId };
  (event.target as HTMLElement).closest<HTMLElement>('[data-ws-board]')!.setPointerCapture(event.pointerId);
  if (!wsUi.start) setPreview([cell]);
}

function onPointerMove(event: PointerEvent): void {
  if (!drag || event.pointerId !== drag.pointer) return;
  const cell = cellAt(event.clientX, event.clientY);
  if (!cell) return;
  if (cell[0] === drag.start[0] && cell[1] === drag.start[1] && !drag.moved) return;
  const line = lineBetween(drag.start, cell);
  if (!line) return;
  drag.moved = true;
  setPreview(line);
}

function onPointerUp(event: PointerEvent): void {
  if (!drag || event.pointerId !== drag.pointer) return;
  const { start, moved } = drag;
  drag = undefined;
  if (moved && wsUi.preview && wsUi.preview.length > 1) {
    trySelection(wsUi.preview);
    return;
  }
  // A tap: the first marks the start, the second (in line) closes the word.
  const first = wsUi.start;
  if (!first) {
    wsUi = { start, preview: [start] };
    setPreview([start]);
    return;
  }
  if (first[0] === start[0] && first[1] === start[1]) {
    wsUi = {};
    setPreview(undefined);
    return;
  }
  const line = lineBetween(first, start);
  if (!line) {
    wsUi = { start, preview: [start] };
    setPreview([start]);
    return;
  }
  trySelection(line);
}

// ---------- Mini crucigrama ----------

function moveTo(row: number, col: number, dir?: CrosswordUi['dir']): void {
  const words = wordsAt(state.crossword!, row, col);
  if (!words.length) return;
  const nextDir = dir && words.some((w) => w.dir === dir) ? dir : words[0].dir;
  cwUi = { row, col, dir: nextDir };
}

function crosswordClick(button: HTMLElement, action?: string): void {
  const game = state.crossword!;
  if (button.dataset.cell) {
    const [row, col] = button.dataset.cell.split(',').map(Number);
    const words = wordsAt(game, row, col);
    // Tapping the active cell again switches between across and down where two words cross.
    const same = row === cwUi.row && col === cwUi.col;
    const dir = same && words.length > 1 ? (cwUi.dir === 'across' ? 'down' : 'across') : cwUi.dir;
    moveTo(row, col, dir);
    renderCurrent();
    return;
  }
  if (button.dataset.key) { crosswordKey(button.dataset.key); return; }
  if (action === 'cw-prev' || action === 'cw-next') {
    const current = activeWord(game, cwUi);
    const index = current ? game.words.indexOf(current) : 0;
    const next = game.words[(index + (action === 'cw-next' ? 1 : game.words.length - 1)) % game.words.length];
    const empty = wordCells(next).find(([r, c]) => !game.entries[`${r},${c}`]) ?? [next.row, next.col];
    cwUi = { row: empty[0], col: empty[1], dir: next.dir };
    renderCurrent();
    return;
  }
  if (action === 'cw-check') {
    const wrong = wrongCells(game);
    cwUi = { ...cwUi, wrong };
    renderCurrent();
    clearTimeout(wrongTimer);
    wrongTimer = window.setTimeout(() => { cwUi = { ...cwUi, wrong: [] }; renderCurrent(); }, 1500);
    if (!wrong.length) {
      const status = layer!.querySelector<HTMLElement>('.cw-clue p');
      if (status) status.textContent = 'Todo bien hasta ahora';
    }
    return;
  }
  if (action === 'cw-reveal') {
    update('crossword', revealLetter(game, cwUi.row, cwUi.col));
    if (!isCrosswordDone(state.crossword!)) advance(1);
  }
}

function advance(delta: 1 | -1): void {
  const word = activeWord(state.crossword!, cwUi);
  if (!word) return;
  const cells = wordCells(word);
  const index = cells.findIndex(([r, c]) => r === cwUi.row && c === cwUi.col);
  const next = cells[index + delta];
  if (next) cwUi = { ...cwUi, row: next[0], col: next[1], dir: word.dir };
  renderCurrent();
}

function crosswordKey(key: string): void {
  const game: CrosswordGame = state.crossword!;
  if (isCrosswordDone(game)) return;
  const cellKey = `${cwUi.row},${cwUi.col}`;
  if (key === 'ENTER') return;
  if (key === 'BACK') {
    if (game.entries[cellKey]) {
      const entries = { ...game.entries };
      delete entries[cellKey];
      update('crossword', { ...game, entries });
    } else {
      advance(-1);
      const back = `${cwUi.row},${cwUi.col}`;
      if (state.crossword!.entries[back]) {
        const entries = { ...state.crossword!.entries };
        delete entries[back];
        update('crossword', { ...state.crossword!, entries });
      }
    }
    return;
  }
  update('crossword', { ...game, entries: { ...game.entries, [cellKey]: key } });
  if (!isCrosswordDone(state.crossword!)) advance(1);
}

// ---------- Palabra oculta ----------

function hiddenKey(key: string): void {
  const game = state.hidden!;
  if (hiddenStatus(game) !== 'playing') return;
  if (key === 'BACK') { hwUi = {}; update('hidden', deleteLetter(game)); return; }
  if (key !== 'ENTER') { hwUi = {}; update('hidden', typeLetter(game, key)); return; }
  const result = submitGuess(game);
  if (result.error) {
    hwUi = { error: result.error === 'short' ? 'Faltan letras' : 'No está en la lista' };
    renderCurrent();
    return;
  }
  hwUi = { revealRow: game.guesses.length };
  update('hidden', result.game);
  hwUi = {};
}

// ---------- Parejas ----------

// Cards are patched in place (not re-rendered) so the CSS flip can run from one face to the other.
function patchPairs(game: PairsGame): void {
  layer!.querySelectorAll<HTMLElement>('[data-card]').forEach((card) => {
    const index = Number(card.dataset.card);
    const up = game.open.includes(index) || game.matched.includes(index);
    const matched = game.matched.includes(index);
    card.classList.toggle('is-up', up);
    card.classList.toggle('is-matched', matched);
    card.setAttribute('aria-label', up ? `Carta ${index + 1}: ${PAIR_NAMES[game.cards[index]] ?? game.cards[index]}` : `Carta ${index + 1}, boca abajo`);
    if (matched) card.setAttribute('aria-disabled', 'true');
  });
  const moves = layer!.querySelector('.pr-moves');
  if (moves) moves.textContent = `${game.moves} ${game.moves === 1 ? 'jugada' : 'jugadas'}`;
  layer!.querySelector('.games-progress')!.textContent = progressOf('pairs');
}

function setPairs(game: PairsGame): void {
  state.pairs = game;
  persist();
  if (isPairsDone(game)) {
    patchPairs(game);
    // Let the last pair finish turning before the result slides in.
    // Counted at once, so closing the games during the last turn never loses it; only the show waits.
    reportFinished?.('pairs');
    finishTimer = window.setTimeout(() => { renderCurrent(); finished('pairs', false); }, prefersReducedMotion() ? 0 : 450);
  } else {
    patchPairs(game);
  }
}

function pairsFlip(index: number): void {
  const before = state.pairs!;
  const next: PairsGame = flip(before, index);
  if (next === before) return;
  clearTimeout(pairsTimer);
  setPairs(next);
  if (next.matched.length > before.matched.length) {
    next.matched.slice(-2).forEach((i) => pop(layer!.querySelector(`[data-card="${i}"] .pr-front`)));
  } else if (next.open.length === 2) {
    // A miss stays visible long enough to remember it, then turns back on its own.
    pairsTimer = window.setTimeout(() => {
      if (state.pairs?.open.length === 2) setPairs({ ...state.pairs, open: [] });
    }, 900);
  }
}
