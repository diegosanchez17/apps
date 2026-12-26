// Full-screen rest games layer. Lives outside #app (like the side menu) so workout re-renders never touch it.
// The rest countdown stays on top; when the rest ends the header says so, but the game is never closed for you.

import './games.css';
import { animate, pop, prefersReducedMotion } from '../../shared/motion';
import { icon } from '../../shared/icons';
import { celebrate, type CelebrationStyle } from '../celebrate';
import { MASCOTS } from '../mascots';
import { pushLayerEntry } from '../swipe-nav';
import { CW_HINTS, isCrosswordDone, revealLetter, wordCells, wordsAt, wrongCells, type CrosswordGame } from './crossword';
import { deleteLetter, hiddenStatus, submitGuess, typeLetter, type HiddenGame } from './hidden';
import { keyFromEvent } from './keyboard';
import { askConfirm } from '../../shared/confirm';
import { flip, isPairsDone, PAIR_NAMES, type PairsGame } from './pairs';
import { liftStatus, liftZone, markerAt, tapLift } from './lift';
import { isPlatesDone, pickTotal } from './plates';
import { stopAt, stopwatchStatus, swHit, SW_VISIBLE_MS } from './stopwatch';
import { roundOrder, sequenceStatus, tapSequence } from './sequence';
import {
  anagramIndex, clearAnagram, deleteAnagram, finishAnagram, goToAnagram, hasFreeTile, isAnagramDone, moveAnagram, submitAnagram, typeAnagram,
  type AnagramGame,
} from './anagram';
import { carRange, isParkingDone, moveCar, resetParking, undoParking } from './parking';
import { boardingStatus, callVehicle, sendToBay, sendToBench } from './boarding';
import { flowGrab, flowStep, isFlowDone, type FlowGame } from './flow';
import { isLightsDone, resetLights, tapLight, undoLights } from './lights';
import { isSlideDone, resetSlide, slideTap } from './slide';
import { isNimDone, playNim } from './nim';
import { clearNono, isNonoDone, markNono, NN_SIZE, paintNono, strokeNono, type NonoGame, type NonoStroke, type NonoTool } from './nono';
import { clearCrowns, isCrownsDone, paintCrowns, strokeCrowns, tapCrowns, undoCrowns, type CrownsGame, type CrownsStroke } from './crowns';
import { crownsProgress, renderCrowns, syncCrowns } from './crowns-view';
import { lightNono, NN_REVEAL_MS, nonoProgress, renderNono, syncNono } from './nono-view';
import {
  lightsProgress, nimProgress, renderLights, renderNim, renderSlide, slideProgress, type NimUi,
} from './thinking-views';
import { bestScore, isArcadeDone, isArcadeId, saveBest, type ArcadeId } from './arcade';
import { mountArcade, stopArcade, type SimFactory } from './arcade-run';
import { createStack } from './stack';
import { createMerge } from './merge';
import { createRope } from './rope';
import { createSprint } from './sprint';
import { createMunch } from './munch-view';
import { createRng, randomSeed } from './random';
import { blockDone, GAME_IDS, gamesStore, hasProgress, isLocked, isWon, loadGames, saveGames, startGame, type GameId, type GamesState } from './state';
import {
  activeWord, anagramProgress, crosswordProgress, GAME_INFO, GAME_LOOK, hiddenProgress, liftProgress, pairsProgress,
  arcadeProgress, renderArcade, boardingProgress, flowProgress, flowSvg, parkingProgress, platesProgress, renderAnagram, renderBoarding, renderCrossword, renderFlow, renderParking, renderHidden, renderLift, renderPairs, renderPlates, renderSequence,
  renderStopwatch, renderWordSearch, sequenceProgress, stopwatchProgress, swAngle, swSeconds, wordSearchProgress,
  type AnagramUi, type BoardingUi, type CrosswordUi, type HiddenUi, type PlatesUi, type SequenceUi, type StopwatchUi, type WordSearchUi,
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
let plUi: PlatesUi = {};
let platesTimer = 0;
// Levanta la barra: when the current sweep started, a short freeze after each tap, and the frame loop.
let liftStart = 0;
let liftPauseUntil = 0;
let liftFlash: '' | 'hit' | 'miss' = '';
let liftFrame = 0;
let flashTimer = 0;
// Cronómetro ciego: when the running try started, and its frame loop.
let swUi: StopwatchUi = {};
let swStart = 0;
let swFrame = 0;
// Secuencia: the playback's timers, all cleared together.
let sqUi: SequenceUi = {};
let sqTimers: number[] = [];
let anUi: AnagramUi = {};
let bdUi: BoardingUi = {};
let nmUi: NimUi = {};
let nnTool: NonoTool = 'fill';
// The last square of the game just solved: its tiles turn over from there, once.
let nnReveal: number | undefined;
let boardingTimer = 0;
let anagramTimer = 0;
let pairsTimer = 0;
let wrongTimer = 0;
let finishTimer = 0;
let missTimer = 0;

const isDone: Record<GameId, (game: never) => boolean> = {
  wordsearch: isWordSearchDone as (game: never) => boolean,
  crossword: isCrosswordDone as (game: never) => boolean,
  hidden: ((game: HiddenGame) => hiddenStatus(game) !== 'playing') as (game: never) => boolean,
  pairs: isPairsDone as (game: never) => boolean,
  lift: ((game) => liftStatus(game) !== 'playing') as (game: never) => boolean,
  plates: isPlatesDone as (game: never) => boolean,
  stopwatch: ((game) => stopwatchStatus(game) !== 'playing') as (game: never) => boolean,
  sequence: ((game) => sequenceStatus(game) !== 'playing') as (game: never) => boolean,
  anagram: isAnagramDone as (game: never) => boolean,
  parking: isParkingDone as (game: never) => boolean,
  boarding: ((game) => boardingStatus(game) !== 'playing') as (game: never) => boolean,
  flow: isFlowDone as (game: never) => boolean,
  lights: isLightsDone as (game: never) => boolean,
  slide: isSlideDone as (game: never) => boolean,
  nim: isNimDone as (game: never) => boolean,
  nono: isNonoDone as (game: never) => boolean,
  crowns: isCrownsDone as (game: never) => boolean,
  stack: isArcadeDone as (game: never) => boolean,
  merge: isArcadeDone as (game: never) => boolean,
  rope: isArcadeDone as (game: never) => boolean,
  sprint: isArcadeDone as (game: never) => boolean,
  munch: isArcadeDone as (game: never) => boolean,
};

const ARCADE: Record<ArcadeId, SimFactory> = { stack: createStack, merge: createMerge, rope: createRope, sprint: createSprint, munch: createMunch };
// Whether the run just ended set a new record (shown on its result).
let arcadeRecord = false;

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
  layer.addEventListener('pointercancel', () => { drag = undefined; parkingCancel(); flowCancel(); nonoEnd(); crownsEnd(false); });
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
  // Games already passed today: they lock. Undefined: no block, all of them to play freely.
  completed?: () => readonly GameId[] | undefined;
  // The games of the block; only these can be played.
  block?: () => readonly GameId[] | undefined;
  // Opened outside a rest: with no countdown, nothing hurries.
  free?: boolean;
  onClose?: () => void;
}

export function openGames(restClock: RestClock, options: GamesOptions = {}): void {
  clock = restClock;
  reportFinished = options.onFinished;
  celebrationStyle = options.style;
  completedNow = options.completed ?? (() => undefined);
  blockNow = options.block ?? (() => undefined);
  isFree = !!options.free;
  closed = options.onClose;
  const root = ensureLayer();
  if (isGamesOpen()) return;
  const focused = document.activeElement;
  opener = focused instanceof HTMLElement && focused !== document.body ? focused : null;
  state = loadGames(gamesStore.load());
  // Always open on the picker: it shows the block, what is done and any game left half-played («Seguir partida»).
  picking = true;
  headMode = '';
  refreshGamesHeader();
  renderBody();
  document.getElementById('app')!.inert = true;
  document.documentElement.classList.add('games-open');
  root.inert = false;
  root.classList.add('open');
  root.querySelector('.games-body')!.scrollTop = 0;
  pushLayerEntry('games');
  root.focus({ preventScroll: true });
}

function hide(): void {
  if (!layer || !isGamesOpen()) return;
  clearTimeout(pairsTimer);
  clearTimeout(finishTimer);
  clearTimeout(platesTimer);
  stopLift();
  stopTimers();
  stopArcade();
  layer.classList.remove('open');
  layer.inert = true;
  document.getElementById('app')!.inert = false;
  document.documentElement.classList.remove('games-open');
  closed?.();
  const target = opener?.isConnected ? opener : document.querySelector<HTMLElement>('[data-action="games"], .pf-games');
  target?.focus({ preventScroll: true });
  opener = null;
}

// Closing goes through history (where there is an entry) so Android's «back» and the ✕ end in the same place.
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
  // Opened freely, it is only «over» if a rest ended meanwhile.
  const mode = left > 0 ? 'rest' : isFree && (headMode === '' || headMode === 'free') ? 'free' : 'over';
  const row = layer.querySelector<HTMLElement>('.games-head-row')!;
  const close = `<button type="button" class="g-icon" data-g="close" aria-label="Cerrar juegos">${icon('close')}</button>`;
  if (mode !== headMode) {
    const wasRest = headMode === 'rest';
    headMode = mode;
    layer.classList.toggle('is-over', mode === 'over');
    layer.classList.toggle('is-free', mode === 'free');
    row.innerHTML = mode === 'free' ? close : mode === 'rest'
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
  plUi = {};
  liftFlash = '';
  stopTimers();
  swUi = {};
  sqUi = {};
  anUi = {};
  nmUi = {};
  nnTool = 'fill';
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
    case 'lift': return liftProgress(state.lift!);
    case 'plates': return platesProgress(state.plates!);
    case 'stopwatch': return stopwatchProgress(state.stopwatch!);
    case 'sequence': return sequenceProgress(state.sequence!);
    case 'anagram': return anagramProgress(state.anagram!);
    case 'parking': return parkingProgress(state.parking!);
    case 'boarding': return boardingProgress(state.boarding!);
    case 'flow': return flowProgress(state.flow!);
    case 'lights': return lightsProgress(state.lights!);
    case 'slide': return slideProgress(state.slide!);
    case 'nim': return nimProgress(state.nim!);
    case 'nono': return nonoProgress(state.nono!);
    case 'crowns': return crownsProgress(state.crowns!);
    case 'stack': case 'merge': case 'rope': case 'sprint': case 'munch': return arcadeProgress(id, bestScore(id));
  }
}

function renderGame(id: GameId): string {
  switch (id) {
    case 'wordsearch': return renderWordSearch(state.wordsearch!, wsUi);
    case 'crossword': return renderCrossword(state.crossword!, cwUi, isCrosswordDone(state.crossword!));
    case 'hidden': return renderHidden(state.hidden!, hwUi);
    case 'pairs': return renderPairs(state.pairs!);
    case 'lift': return renderLift(state.lift!, liftFlash);
    case 'plates': return renderPlates(state.plates!, plUi);
    case 'stopwatch': return renderStopwatch(state.stopwatch!, swUi);
    case 'sequence': return renderSequence(state.sequence!, sqUi);
    case 'anagram': return renderAnagram(state.anagram!, anUi);
    case 'parking': return renderParking(state.parking!);
    case 'boarding': return renderBoarding(state.boarding!, bdUi);
    case 'flow': return renderFlow(state.flow!);
    case 'lights': return renderLights(state.lights!);
    case 'slide': return renderSlide(state.slide!);
    case 'nim': return renderNim(state.nim!, nmUi);
    case 'nono': return renderNono(state.nono!, nnTool, nnReveal);
    case 'crowns': return renderCrowns(state.crowns!);
    case 'stack': case 'merge': case 'rope': case 'sprint': case 'munch': return renderArcade(id, state[id]!, { best: bestScore(id), record: arcadeRecord });
  }
}

// In the block a finished game is done for the day: «Otra» becomes a way back to the other games.
function gameHtml(id: GameId): string {
  const html = renderGame(id);
  const game = state[id];
  // Not passed: nothing is counted, so the way on is another try.
  if (game && isDone[id](game as never) && !isWon(state, id)) return html.replace('data-g="again">Otra<', 'data-g="again">Reintentar<');
  const completed = completedNow();
  if (!completed) return html;
  const label = blockDone(blockNow() ?? GAME_IDS, [...completed, id]) ? 'Ver bloque' : 'Siguiente juego';
  return html.replace('data-g="again">Otra<', `data-g="again">${label}<`);
}

// Only the body scrolls (games.css): a game and the picker each start at their top.
const toTop = (): void => { layer!.querySelector('.games-body')!.scrollTop = 0; };

function renderBody(): void {
  const body = layer!.querySelector<HTMLElement>('.games-body')!;
  stopArcade();
  if (picking || !state.last) {
    const completed = completedNow();
    // Only the block's games; with none, all of them to play freely.
    const shown = (completed && blockNow()) || GAME_IDS;
    const count = shown.filter((id) => completed?.includes(id)).length;
    // The block as one step per game, each in its game's colour once done.
    const steps = !completed ? '' : `<span class="games-steps" aria-hidden="true">${shown.map((id) =>
      `<i style="--g:${GAME_LOOK[id].color}" class="${completed.includes(id) ? 'is-on' : ''}"></i>`).join('')}</span>`;
    const block = !completed ? '' : blockDone(shown, completed)
      ? `<div class="games-block is-done" role="status">${icon('trophy')}<span><b>¡Los ${shown.length} de hoy, completados!</b> Mañana hay otros</span>${steps}</div>`
      : `<div class="games-block"><span><b>Juegos de hoy · ${count}/${shown.length}</b> Superar los ${shown.length} da 1 moneda, una vez al día</span>${steps}</div>`;
    body.innerHTML = `
      <div class="games-head-row"><h2 class="games-title" id="games-title">Juegos</h2>${MASCOTS}</div>
      ${block}
      <div class="games-pick">
        ${[...shown, ...GAME_IDS.filter((id) => !shown.includes(id))].map((id, index) => {
          const offToday = !shown.includes(id);
          const done = isLocked(id, completed);
          const locked = done || offToday;
          const saved = hasProgress(state, id);
          // Today's games first; the rest show too, locked until their day comes.
          const chip = offToday ? '<span class="games-chip is-off">Otro día</span>'
            : done ? `<span class="games-chip is-done">${icon('check')} Completado</span>`
            : saved ? '<span class="games-chip">Seguir partida</span>' : '';
          return `<button type="button" class="games-card ${locked ? 'is-done' : ''} ${offToday ? 'is-off' : ''}" data-pick="${id}" ${locked ? 'disabled' : ''}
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
  if (id === 'lift') {
    // Every time the game comes on screen the sweep starts again from the left.
    liftStart = performance.now();
    liftPauseUntil = 0;
    startLift();
  } else {
    stopLift();
  }
  stopTimers();
  if (id === 'sequence') sequencePlay();
  if (isArcadeId(id)) startArcade(id);
}

// Puts the run in its canvas; when it ends, the result is saved like any finished game.
function startArcade(id: ArcadeId): void {
  const canvas = layer?.querySelector<HTMLCanvasElement>(`canvas[data-arcade="${id}"]`);
  if (!canvas) return;
  arcadeRecord = false;
  mountArcade(canvas, ARCADE[id](createRng(randomSeed())), {
    best: bestScore(id),
    label: GAME_INFO[id].blurb,
    onEnd: (score) => {
      arcadeRecord = saveBest(id, score);
      update(id, { score, over: true });
    },
  });
  canvas.focus({ preventScroll: true });
}

// Re-renders only the game (and its progress line), keeping the header and the scroll as they are.
function renderCurrent(): void {
  const id = state.last;
  if (!id || picking || !layer) return;
  const container = layer.querySelector<HTMLElement>('.games-game')!;
  // The re-render replaces the focused button; focus goes back to its twin (same key, cell or card), else the layer.
  const focused = document.activeElement as HTMLElement | null;
  const twin = focused && container.contains(focused)
    ? (['key', 'cell', 'card', 'sq', 'an', 'car', 'bay', 'call', 'lt', 'sl', 'nim', 'nn', 'cr', 'g'] as const).map((name) => focused.dataset[name] !== undefined ? `[data-${name}="${CSS.escape(focused.dataset[name]!)}"]` : '').find(Boolean)
    : undefined;
  container.innerHTML = gameHtml(id);
  layer.querySelector('.games-progress')!.textContent = progressOf(id);
  if (twin !== undefined) (container.querySelector<HTMLElement>(twin || '_') ?? layer).focus({ preventScroll: true });
}

let reportFinished: GamesOptions['onFinished'];
let celebrationStyle: GamesOptions['style'];
let isFree = false;
let closed: GamesOptions['onClose'];
let completedNow: () => readonly GameId[] | undefined = () => undefined;
let blockNow: () => readonly GameId[] | undefined = () => undefined;

// Not playable now: already passed today, or not one of today's games.
const isClosed = (id: GameId): boolean => {
  const completed = completedNow();
  const block = completed && blockNow();
  return isLocked(id, completed) || (!!block && !block.includes(id));
};

function finished(id: GameId, report = true): void {
  const lost = !isWon(state, id);
  // Only a passed game counts for the block; a failed one can be tried again.
  if (report && !lost) reportFinished?.(id);
  const day = getComputedStyle(document.documentElement).getPropertyValue('--day').trim() || '#ff8a5b';
  if (!lost) celebrate([day, day, '#ffb020', '#ff6b6b', '#4cc9f0'], { bursts: 3, style: celebrationStyle?.() });
  navigator.vibrate?.([30, 60, 30]);
  const message = layer?.querySelector<HTMLElement>('.g-done');
  if (message) {
    animate(message, [{ opacity: 0, transform: 'translateY(8px) scale(.98)' }, { opacity: 1, transform: 'none' }], { duration: 360 });
    // On a small phone the panel lands under the board: bring «Siguiente juego» into view.
    const box = message.getBoundingClientRect();
    if (box.bottom > innerHeight - 8) {
      message.scrollIntoView({ block: 'end', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
    }
  }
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
  if (action === 'switch') { picking = true; renderBody(); toTop(); return; }
  if (button.dataset.pick) {
    const id = button.dataset.pick as GameId;
    if (isClosed(id)) return;
    state.last = id;
    picking = false;
    prepare(id);
    persist();
    renderBody();
    toTop();
    animate(layer!.querySelector('.games-game'), [{ opacity: 0, transform: 'translateY(8px)' }, { opacity: 1, transform: 'none' }], { duration: 300 });
    return;
  }
  const id = state.last;
  if (!id) return;
  if (action === 'again') {
    // Within a workout a finished game does not deal again: back to the block.
    if (isClosed(id)) { picking = true; renderBody(); return; }
    newGame(id);
    prepare(id);
    persist();
    renderBody();
    return;
  }
  if (id === 'crossword') crosswordClick(button, action);
  else if (id === 'hidden' && button.dataset.key) hiddenKey(button.dataset.key);
  else if (id === 'pairs' && button.dataset.card) pairsFlip(Number(button.dataset.card));
  else if (id === 'lift' && action === 'lift') liftTap();
  else if (id === 'plates' && button.dataset.kg) platesPick(Number(button.dataset.kg));
  else if (id === 'stopwatch' && action === 'sw') swToggle();
  else if (id === 'sequence' && button.dataset.sq) sequenceTap(Number(button.dataset.sq));
  else if (id === 'anagram' && button.dataset.an) anagramTile(Number(button.dataset.an));
  else if (id === 'anagram' && action === 'an-back') anagramEdit(deleteAnagram);
  else if (id === 'anagram' && action === 'an-clear') anagramEdit(clearAnagram);
  else if (id === 'anagram' && action === 'an-prev') anagramMove((game) => moveAnagram(game, -1));
  else if (id === 'anagram' && action === 'an-next') anagramMove((game) => moveAnagram(game, 1));
  else if (id === 'anagram' && button.dataset.anGo) anagramMove((game) => goToAnagram(game, Number(button.dataset.anGo)));
  else if (id === 'anagram' && action === 'an-finish') void anagramFinish();
  else if (id === 'boarding' && button.dataset.bay) boardingBay(Number(button.dataset.bay));
  else if (id === 'boarding' && button.dataset.call && state.boarding) update('boarding', callVehicle(state.boarding, Number(button.dataset.call)));
  else if (id === 'boarding' && action === 'bd-bench' && state.boarding) update('boarding', sendToBench(state.boarding));
  else if (id === 'parking' && action === 'pk-undo' && state.parking) update('parking', undoParking(state.parking));
  else if (id === 'parking' && action === 'pk-reset' && state.parking) update('parking', resetParking(state.parking));
  else if (id === 'lights' && button.dataset.lt && state.lights) update('lights', tapLight(state.lights, Number(button.dataset.lt)));
  else if (id === 'lights' && action === 'lt-undo' && state.lights) update('lights', undoLights(state.lights));
  else if (id === 'lights' && action === 'lt-reset' && state.lights) update('lights', resetLights(state.lights));
  else if (id === 'slide' && button.dataset.sl && state.slide) update('slide', slideTap(state.slide, Number(button.dataset.sl)));
  else if (id === 'slide' && action === 'sl-reset' && state.slide) update('slide', resetSlide(state.slide));
  else if (id === 'nim' && button.dataset.nim) nimPick(button.dataset.nim);
  else if (id === 'nim' && action === 'nm-take') nimTake();
  else if (id === 'nono' && button.dataset.nn && state.nono) {
    // The finger already drew on its way down (nonoDown); a click alone comes from the keyboard or a screen reader.
    if (performance.now() - nnLifted > NN_CLICK_MS) setNono(markNono(state.nono, Number(button.dataset.nn), nnTool), Number(button.dataset.nn));
  } else if (id === 'nono' && (action === 'nn-fill' || action === 'nn-cross') && state.nono) {
    nnTool = action === 'nn-fill' ? 'fill' : 'cross';
    syncNono(layer!, state.nono, nnTool);
  } else if (id === 'nono' && action === 'nn-clear' && state.nono) setNono(clearNono(state.nono), 0);
  else if (id === 'crowns' && button.dataset.cr && state.crowns) {
    // As above: a click alone comes from the keyboard or a screen reader.
    if (performance.now() - crLifted > NN_CLICK_MS) setCrowns(tapCrowns(state.crowns, Number(button.dataset.cr)));
  } else if (id === 'crowns' && action === 'cr-undo' && state.crowns) setCrowns(undoCrowns(state.crowns));
  else if (id === 'crowns' && action === 'cr-clear' && state.crowns) setCrowns(clearCrowns(state.crowns));
}

// ---------- El último disco ----------

// A first tap picks a plate and the ones outside it; tapping the same plate again (or «Quitar») takes them.
function nimPick(value: string): void {
  const [bar, from] = value.split(':').map(Number);
  if (nmUi.pick?.bar === bar && nmUi.pick.from === from) { nimTake(); return; }
  nmUi = { pick: { bar, from } };
  renderCurrent();
}

function nimTake(): void {
  const game = state.nim;
  const pick = nmUi.pick;
  if (!game || !pick) return;
  nmUi = {};
  update('nim', playNim(game, pick.bar, game.bars[pick.bar] - pick.from, createRng(randomSeed())));
}

function onKeyDown(event: KeyboardEvent): void {
  const id = state.last;
  if (!picking && id === 'parking') {
    parkingKey(event);
    return;
  }
  if (!picking && (id === 'lift' || id === 'stopwatch') && (event.key === ' ' || event.key === 'Enter') && !event.repeat) {
    event.preventDefault();
    if (id === 'lift') liftTap();
    else swToggle();
    return;
  }
  if (!picking && id === 'anagram') {
    const key = keyFromEvent(event);
    if (!key || key === 'ENTER') return;
    event.preventDefault();
    if (key === 'BACK') anagramEdit(deleteAnagram);
    else anagramType(key);
    return;
  }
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
  if (state.last === 'parking' && !picking) {
    parkingDown(event);
    return;
  }
  if (state.last === 'flow' && !picking) {
    flowDown(event);
    return;
  }
  if (state.last === 'nono' && !picking) {
    nonoDown(event);
    return;
  }
  if (state.last === 'crowns' && !picking) {
    crownsDown(event);
    return;
  }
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
  if (pkDrag) {
    parkingDrag(event);
    return;
  }
  if (flDrag) {
    flowMove(event);
    return;
  }
  if (nnDrag) {
    nonoMove(event);
    return;
  }
  if (crDrag) {
    crownsMove(event);
    return;
  }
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
  if (pkDrag) {
    parkingDrop(event);
    return;
  }
  if (flDrag) {
    flowUp(event);
    return;
  }
  if (nnDrag) {
    if (event.pointerId === nnDrag.pointer) nonoEnd();
    return;
  }
  if (crDrag) {
    if (event.pointerId === crDrag.pointer) crownsEnd(true);
    return;
  }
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

// ---------- Sal del parking ----------
// A vehicle follows the finger along its axis, held between whatever blocks it, and drops on the nearest cell.

let pkDrag: { car: number; pointer: number; x: number; y: number; cell: number; lo: number; hi: number; el: HTMLElement; shift: number } | undefined;

function parkingDown(event: PointerEvent): void {
  const el = (event.target as HTMLElement).closest<HTMLElement>('[data-car]');
  const game = state.parking;
  if (!el || !game || isParkingDone(game) || pkDrag) return;
  const car = Number(el.dataset.car);
  const at = game.cars[car].horizontal ? game.cars[car].col : game.cars[car].row;
  const [lo, hi] = carRange(game, car);
  const lot = el.closest<HTMLElement>('[data-pk-lot]')!;
  event.preventDefault();
  el.setPointerCapture(event.pointerId);
  el.classList.add('is-dragging');
  pkDrag = { car, pointer: event.pointerId, x: event.clientX, y: event.clientY, cell: lot.clientWidth / 6, lo: lo - at, hi: hi - at, el, shift: 0 };
}

function parkingDrag(event: PointerEvent): void {
  const d = pkDrag!;
  if (event.pointerId !== d.pointer) return;
  const horizontal = state.parking!.cars[d.car].horizontal;
  const raw = horizontal ? event.clientX - d.x : event.clientY - d.y;
  d.shift = Math.max(d.lo * d.cell, Math.min(d.hi * d.cell, raw));
  d.el.style.translate = horizontal ? `${d.shift}px 0` : `0 ${d.shift}px`;
}

function parkingDrop(event: PointerEvent): void {
  const d = pkDrag!;
  if (event.pointerId !== d.pointer) return;
  pkDrag = undefined;
  const game = state.parking!;
  const car = game.cars[d.car];
  const steps = Math.round(d.shift / d.cell);
  const at = car.horizontal ? car.col : car.row;
  d.el.classList.remove('is-dragging');
  if (!steps) {
    d.el.style.translate = '';
    return;
  }
  update('parking', moveCar(game, d.car, at + steps));
  // The drop snaps to the cell: the redrawn vehicle slides the last bit from where the finger left it.
  const moved = layer?.querySelector<HTMLElement>(`[data-car="${d.car}"]`);
  const rest = d.shift - steps * d.cell;
  if (moved && rest && !prefersReducedMotion()) {
    const from = car.horizontal ? `${rest}px 0` : `0 ${rest}px`;
    animate(moved, [{ translate: from }, { translate: '0 0' }], { duration: 140 });
  }
}

function parkingCancel(): void {
  if (!pkDrag) return;
  pkDrag.el.style.translate = '';
  pkDrag.el.classList.remove('is-dragging');
  pkDrag = undefined;
}

// Keyboard: Tab to a vehicle, arrows along its axis move it one cell.
function parkingKey(event: KeyboardEvent): void {
  const el = (event.target as HTMLElement).closest?.<HTMLElement>('[data-car]');
  const game = state.parking;
  if (!el || !game) return;
  const car = game.cars[Number(el.dataset.car)];
  const delta = car.horizontal
    ? ({ ArrowLeft: -1, ArrowRight: 1 } as Record<string, number>)[event.key]
    : ({ ArrowUp: -1, ArrowDown: 1 } as Record<string, number>)[event.key];
  if (!delta) return;
  event.preventDefault();
  const at = car.horizontal ? car.col : car.row;
  const next = moveCar(game, Number(el.dataset.car), at + delta);
  if (next !== game) update('parking', next);
}

// ---------- Todos a bordo ----------

// The front person to bay `index`; the wrong colour shakes that vehicle and nothing else happens.
function boardingBay(index: number): void {
  const game = state.boarding;
  if (!game) return;
  const { game: next, error } = sendToBay(game, index);
  clearTimeout(boardingTimer);
  if (error) {
    bdUi = { wrong: index };
    renderCurrent();
    boardingTimer = window.setTimeout(() => { bdUi = {}; if (state.last === 'boarding' && !picking) renderCurrent(); }, 420);
    return;
  }
  bdUi = {};
  update('boarding', next);
}

// ---------- Conecta colores ----------
// The path follows the finger cell by cell (a fast swipe that skips cells is walked through them); only the SVG
// is redrawn while drawing, and the game is saved when the finger lifts.

let flDrag: { game: FlowGame; color: number; pointer: number; last: number; svg: SVGSVGElement } | undefined;

function flowCell(svg: SVGSVGElement, x: number, y: number, size: number): number | undefined {
  const box = svg.getBoundingClientRect();
  const c = Math.floor(((x - box.left) / box.width) * size);
  const r = Math.floor(((y - box.top) / box.height) * size);
  return r >= 0 && r < size && c >= 0 && c < size ? r * size + c : undefined;
}

function flowDraw(game: FlowGame): void {
  flDrag!.svg.innerHTML = flowSvg(game);
  layer!.querySelector('.games-progress')!.textContent = flowProgress(game);
}

function flowDown(event: PointerEvent): void {
  const svg = (event.target as Element).closest<SVGSVGElement>('[data-fl-board]');
  const game = state.flow;
  if (!svg || !game || flDrag) return;
  const cell = flowCell(svg, event.clientX, event.clientY, game.size);
  const grabbed = cell === undefined ? undefined : flowGrab(game, cell);
  if (!grabbed) return;
  event.preventDefault();
  svg.setPointerCapture(event.pointerId);
  flDrag = { game: grabbed.game, color: grabbed.color, pointer: event.pointerId, last: cell!, svg };
  flowDraw(grabbed.game);
}

function flowMove(event: PointerEvent): void {
  const d = flDrag!;
  if (event.pointerId !== d.pointer) return;
  const n = d.game.size;
  const target = flowCell(d.svg, event.clientX, event.clientY, n);
  if (target === undefined || target === d.last) return;
  let game = d.game;
  let at = d.last;
  // One cell at a time towards the finger, the longer way first.
  while (at !== target) {
    const dr = Math.floor(target / n) - Math.floor(at / n);
    const dc = (target % n) - (at % n);
    const step = Math.abs(dr) >= Math.abs(dc) ? at + Math.sign(dr) * n : at + Math.sign(dc);
    const next = flowStep(game, d.color, step);
    if (next === game && !next.paths[d.color].includes(step)) break;
    game = next;
    at = step;
  }
  d.game = game;
  d.last = at;
  flowDraw(game);
}

function flowUp(event: PointerEvent): void {
  const d = flDrag!;
  if (event.pointerId !== d.pointer) return;
  flDrag = undefined;
  update('flow', d.game);
}

function flowCancel(): void {
  if (!flDrag) return;
  const game = flDrag.game;
  flDrag = undefined;
  update('flow', game);
}

// ---------- Dibujo oculto ----------
// The finger marks every square it goes over; only what changes is patched, and the game is saved when it lifts.

let nnDrag: { stroke: NonoStroke; pointer: number; last: number; field: HTMLElement } | undefined;
// When the finger last lifted: the click it leaves behind (on iPhone, a little later) has already been drawn.
let nnLifted = -Infinity;
const NN_CLICK_MS = 700;

function gridCell(field: HTMLElement, x: number, y: number, size: number): number | undefined {
  const box = field.getBoundingClientRect();
  const c = Math.floor(((x - box.left) / box.width) * size);
  const r = Math.floor(((y - box.top) / box.height) * size);
  return r >= 0 && r < size && c >= 0 && c < size ? r * size + c : undefined;
}

// Shows the game; solved, it counts at once and the drawing comes out before the party.
function setNono(game: NonoGame, cell: number, save = true): void {
  const wasDone = !!state.nono && isNonoDone(state.nono);
  state.nono = game;
  if (wasDone || !isNonoDone(game)) {
    if (save) persist();
    syncNono(layer!, game, nnTool);
    layer!.querySelector('.games-progress')!.textContent = nonoProgress(game);
    return;
  }
  persist();
  reportFinished?.('nono');
  clearTimeout(finishTimer);
  if (prefersReducedMotion()) {
    renderCurrent();
    finished('nono', false);
    return;
  }
  const before = layer!.querySelector('.nn-field')?.getBoundingClientRect();
  nnReveal = cell;
  renderCurrent();
  nnReveal = undefined;
  // The tiles turn where they were; then the drawing grows into the room the clues leave.
  const field = layer!.querySelector<HTMLElement>('.nn-field');
  const after = field?.getBoundingClientRect();
  if (field && before && after) {
    const from = `translate(${before.left - after.left}px, ${before.top - after.top}px) scale(${before.width / after.width})`;
    field.animate([{ transform: from }, { transform: 'none' }], { duration: 480, delay: NN_REVEAL_MS - 480, easing: 'cubic-bezier(0.77, 0, 0.175, 1)', fill: 'backwards' });
  }
  finishTimer = window.setTimeout(() => {
    if (state.last === 'nono' && !picking && state.nono && isNonoDone(state.nono)) finished('nono', false);
  }, NN_REVEAL_MS);
}

function nonoDown(event: PointerEvent): void {
  const field = (event.target as Element).closest<HTMLElement>('[data-nn-board]');
  const game = state.nono;
  if (!field || !game || nnDrag || event.button) return;
  const cell = gridCell(field, event.clientX, event.clientY, game.size);
  if (cell === undefined) return;
  field.setPointerCapture(event.pointerId);
  nnDrag = { stroke: strokeNono(game, cell, nnTool), pointer: event.pointerId, last: cell, field };
  nonoPaint(cell);
}

function nonoPaint(cell: number): void {
  const next = paintNono(state.nono!, cell, nnDrag!.stroke);
  lightNono(layer!, next.size, cell);
  if (next === state.nono) return;
  navigator.vibrate?.(4);
  if (isNonoDone(next)) nonoEnd();
  setNono(next, cell, false);
}

function nonoMove(event: PointerEvent): void {
  const d = nnDrag!;
  if (event.pointerId !== d.pointer) return;
  const n = state.nono!.size;
  const target = gridCell(d.field, event.clientX, event.clientY, n);
  if (target === undefined || target === d.last) return;
  // A fast pass skips squares: the ones on the straight line between two readings are marked too.
  const [r0, c0, r1, c1] = [Math.floor(d.last / n), d.last % n, Math.floor(target / n), target % n];
  const steps = Math.max(Math.abs(r1 - r0), Math.abs(c1 - c0));
  d.last = target;
  for (let k = 1; k <= steps && nnDrag; k++) nonoPaint(Math.round(r0 + ((r1 - r0) * k) / steps) * n + Math.round(c0 + ((c1 - c0) * k) / steps));
}

function nonoEnd(): void {
  if (!nnDrag) return;
  nnDrag = undefined;
  lightNono(layer!, NN_SIZE);
  nnLifted = performance.now();
  persist();
}

// ---------- Coronas ----------
// A tap goes round (cross, crown, empty) when it lifts; dragged, the finger crosses out what it goes over.

let crDrag: { from: number; last: number; stroke?: CrownsStroke; pointer: number; field: HTMLElement } | undefined;
let crLifted = -Infinity;

function setCrowns(game: CrownsGame, save = true): void {
  if (game === state.crowns) return;
  // The last crown: the board is drawn again, solved, and it counts.
  if (isCrownsDone(game)) { crDrag = undefined; update('crowns', game); return; }
  state.crowns = game;
  if (save) persist();
  syncCrowns(layer!, game);
  layer!.querySelector('.games-progress')!.textContent = crownsProgress(game);
}

function crownsDown(event: PointerEvent): void {
  const field = (event.target as Element).closest<HTMLElement>('[data-cr-board]');
  const game = state.crowns;
  if (!field || !game || isCrownsDone(game) || crDrag || event.button) return;
  const cell = gridCell(field, event.clientX, event.clientY, game.size);
  if (cell === undefined) return;
  field.setPointerCapture(event.pointerId);
  crDrag = { from: cell, last: cell, pointer: event.pointerId, field };
}

function crownsMove(event: PointerEvent): void {
  const d = crDrag!;
  if (event.pointerId !== d.pointer) return;
  const n = state.crowns!.size;
  const target = gridCell(d.field, event.clientX, event.clientY, n);
  if (target === undefined || target === d.last) return;
  const paint = (cell: number, first = false): void => setCrowns(paintCrowns(state.crowns!, cell, d.stroke!, first), false);
  if (!d.stroke) {
    d.stroke = strokeCrowns(state.crowns!, d.from);
    crFresh = true;
  }
  const [r0, c0, r1, c1] = [Math.floor(d.last / n), d.last % n, Math.floor(target / n), target % n];
  const steps = Math.max(Math.abs(r1 - r0), Math.abs(c1 - c0));
  for (let k = d.last === d.from && crFresh ? 0 : 1; k <= steps; k++) {
    const before = state.crowns;
    paint(Math.round(r0 + ((r1 - r0) * k) / steps) * n + Math.round(c0 + ((c1 - c0) * k) / steps), crFresh);
    if (state.crowns !== before) crFresh = false;
  }
  d.last = target;
}
// Whether the stroke has changed nothing yet: its first change opens a step of «Deshacer».
let crFresh = false;

function crownsEnd(tap: boolean): void {
  const d = crDrag;
  if (!d) return;
  crDrag = undefined;
  crLifted = performance.now();
  if (d.stroke) persist();
  else if (tap) {
    const next = tapCrowns(state.crowns!, d.from);
    navigator.vibrate?.(next.marks[d.from] === 2 ? 12 : 4);
    setCrowns(next);
  }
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
    if (game.revealed.length >= CW_HINTS) return;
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
  if (moves) moves.innerHTML = `<b>${game.moves}</b> ${game.moves === 1 ? 'jugada' : 'jugadas'}`;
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

// ---------- Levanta la barra: the marker moves with time; a tap reads where it is ----------

function liftMarker(): HTMLElement | null {
  return layer?.querySelector<HTMLElement>('.lf-mark') ?? null;
}

function liftPosition(now: number): number {
  const game = state.lift!;
  const elapsed = Math.max(0, now - Math.max(liftStart, liftPauseUntil)) / 1000;
  return markerAt(elapsed, liftZone(game).speed);
}

function stopLift(): void {
  cancelAnimationFrame(liftFrame);
  liftFrame = 0;
}

// Runs while the lift game is on screen and still playing; stops by itself otherwise.
function startLift(): void {
  stopLift();
  const tick = (now: number): void => {
    const game = state.lift;
    const marker = liftMarker();
    if (!isGamesOpen() || picking || state.last !== 'lift' || !game || liftStatus(game) !== 'playing' || !marker) {
      liftFrame = 0;
      return;
    }
    // Frozen where it was tapped until the pause ends.
    if (now >= liftPauseUntil) marker.style.setProperty('--p', String(liftPosition(now)));
    liftFrame = requestAnimationFrame(tick);
  };
  liftFrame = requestAnimationFrame(tick);
}

function liftTap(): void {
  const game = state.lift;
  const now = performance.now();
  if (!game || liftStatus(game) !== 'playing' || now < liftPauseUntil) return;
  const position = liftPosition(now);
  const next = tapLift(game, position);
  liftFlash = next.reps > game.reps ? 'hit' : 'miss';
  navigator.vibrate?.(liftFlash === 'hit' ? 20 : [40, 40, 40]);
  // The marker freezes where it was tapped for a moment, then the next rep sweeps again from the left.
  liftPauseUntil = now + 420;
  liftStart = liftPauseUntil;
  update('lift', next);
  liftMarker()?.style.setProperty('--p', String(position));
  clearTimeout(flashTimer);
  flashTimer = window.setTimeout(() => {
    liftFlash = '';
    layer?.querySelector('.lf')?.classList.remove('is-hit', 'is-miss');
  }, 420);
  if (liftStatus(next) === 'playing') startLift();
}

// ---------- Cuenta los discos ----------

function platesPick(kg: number): void {
  const game = state.plates;
  if (!game || plUi.showing !== undefined || isPlatesDone(game)) return;
  const answered = game.picks.length;
  const next = pickTotal(game, kg);
  if (next === game) return;
  const last = isPlatesDone(next);
  // The answered bar stays on screen, marked, before the next one; the last one goes straight to the result.
  plUi = last ? {} : { showing: answered };
  update('plates', next);
  if (last) return;
  clearTimeout(platesTimer);
  platesTimer = window.setTimeout(() => {
    plUi = {};
    if (state.last === 'plates' && !picking) {
      renderCurrent();
      layer?.querySelector<HTMLElement>('.pl-opt')?.focus({ preventScroll: true });
    }
  }, 900);
}

// ---------- Timers of the games below ----------

function stopTimers(): void {
  cancelAnimationFrame(swFrame);
  swFrame = 0;
  sqTimers.forEach((timer) => clearTimeout(timer));
  sqTimers = [];
  clearTimeout(anagramTimer);
}

// ---------- Cronómetro ciego ----------

function swToggle(): void {
  const game = state.stopwatch;
  if (!game || stopwatchStatus(game) !== 'playing') return;
  const now = performance.now();
  if (!swUi.running) {
    swUi = { running: true };
    swStart = now;
    renderCurrent();
    swLoop();
    return;
  }
  const ms = Math.min(now - swStart, 599_000);
  cancelAnimationFrame(swFrame);
  swFrame = 0;
  swUi = {};
  navigator.vibrate?.(swHit(game, ms) ? 20 : [40, 40, 40]);
  update('stopwatch', stopAt(game, ms));
}

// Shows the running time for SW_VISIBLE_MS, then hides it; the try goes on until «Parar».
function swLoop(): void {
  const tick = (now: number): void => {
    const time = layer?.querySelector<HTMLElement>('.sw-time');
    const hand = layer?.querySelector<SVGGElement>('.sw-hand');
    if (!swUi.running || !time || !hand || picking || state.last !== 'stopwatch' || !isGamesOpen()) { swFrame = 0; return; }
    const ms = now - swStart;
    if (ms < SW_VISIBLE_MS) {
      time.textContent = swSeconds(ms);
      hand.style.setProperty('--a', `${swAngle(ms)}deg`);
    } else if (time.textContent !== '?,??') {
      // Blind from here: the hand fades where it was and the time blurs out.
      time.textContent = '?,??';
      layer!.querySelector('.sw')?.classList.add('is-blind');
    }
    swFrame = requestAnimationFrame(tick);
  };
  swFrame = requestAnimationFrame(tick);
}

// ---------- Secuencia ----------

const lightCell = (cell: number, on: boolean, kind = 'is-lit'): void => {
  layer?.querySelector(`[data-sq="${cell}"]`)?.classList.toggle(kind, on);
};

// Plays the round's order back (each icon lights up in turn), then hands over to the player.
function sequencePlay(): void {
  const game = state.sequence;
  if (!game || sequenceStatus(game) !== 'playing') return;
  // Coming back to a half-tapped round: it plays again from the start.
  if (game.input.length) { state.sequence = { ...game, input: [] }; persist(); }
  sqUi = { watching: true };
  renderCurrent();
  const order = roundOrder(state.sequence!);
  const step = 650;
  const lit = 430;
  const lead = 650;
  order.forEach((cell, i) => {
    sqTimers.push(window.setTimeout(() => lightCell(cell, true), lead + i * step));
    sqTimers.push(window.setTimeout(() => lightCell(cell, false), lead + i * step + lit));
  });
  sqTimers.push(window.setTimeout(() => {
    sqUi = {};
    if (state.last === 'sequence' && !picking) renderCurrent();
  }, lead + order.length * step));
}

function sequenceTap(cell: number): void {
  const game = state.sequence;
  if (!game || sqUi.watching || sequenceStatus(game) !== 'playing') return;
  const expected = game.order[game.input.length];
  const next = tapSequence(game, cell);
  const cleared = next.level > game.level && sequenceStatus(next) === 'playing';
  if (cleared) sqUi = { watching: true };
  navigator.vibrate?.(next.failed ? [40, 40, 40] : 15);
  update('sequence', next);
  if (next.failed) {
    lightCell(cell, true, 'is-wrong');
    lightCell(expected, true, 'is-lit');
    return;
  }
  lightCell(cell, true);
  sqTimers.push(window.setTimeout(() => lightCell(cell, false), 220));
  if (cleared) sqTimers.push(window.setTimeout(sequencePlay, 700));
}

// ---------- Anagrama ----------

function anagramType(letter: string): void {
  const game = state.anagram;
  if (!game || isAnagramDone(game) || anUi.error) return;
  const { word, shuffled } = game.words[anagramIndex(game)];
  if (!hasFreeTile(shuffled, game.draft, letter)) return;
  const typed = typeAnagram(game, letter);
  if (typed.draft.length < word.length) { update('anagram', typed); return; }
  // Every tile placed: checked at once. Wrong shakes, then the tiles go back.
  const result = submitAnagram(typed);
  if (result.error) {
    anUi = { error: true };
    navigator.vibrate?.([40, 40, 40]);
    update('anagram', typed);
    clearTimeout(anagramTimer);
    anagramTimer = window.setTimeout(() => {
      anUi = {};
      const now = state.anagram;
      if (now && state.last === 'anagram' && !picking) update('anagram', { ...now, draft: '' });
    }, 700);
    return;
  }
  navigator.vibrate?.(20);
  update('anagram', result.game);
}

function anagramTile(index: number): void {
  const game = state.anagram;
  if (!game || isAnagramDone(game)) return;
  const letter = game.words[anagramIndex(game)].shuffled[index];
  if (letter) anagramType(letter);
}

// Retroceder (one letter) or the bin (every letter) of the word on screen.
function anagramEdit(edit: (game: AnagramGame) => AnagramGame): void {
  const game = state.anagram;
  if (!game || anUi.error) return;
  update('anagram', edit(game));
}

// «Terminar» with words still to solve: asked first, as it ends the game.
async function anagramFinish(): Promise<void> {
  const game = state.anagram;
  if (!game || isAnagramDone(game)) return;
  const left = game.solved.filter((done) => !done).length;
  const ok = await askConfirm({
    title: '¿Terminar el anagrama?',
    detail: `Te ${left === 1 ? 'queda 1 palabra' : `quedan ${left} palabras`} por resolver.`,
    action: 'Terminar',
  });
  if (ok && state.last === 'anagram' && !picking) anagramMove(finishAnagram);
}

// Another word, or «Terminar»: a pending «No es esa» is dropped with what was typed.
function anagramMove(move: (game: AnagramGame) => AnagramGame): void {
  const game = state.anagram;
  if (!game || isAnagramDone(game)) return;
  clearTimeout(anagramTimer);
  anUi = {};
  update('anagram', move(game));
}
