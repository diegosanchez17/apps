// Full-screen rest games layer. Lives outside #app (like the side menu) so workout re-renders never touch it.
// The rest countdown stays on top; when the rest ends the header says so, but the game is never closed for you.

import './games.css';
import { animate, EASE_OUT, pop, prefersReducedMotion } from '../../shared/motion';
import { icon } from '../../shared/icons';
import { celebrate, type CelebrationStyle } from '../celebrate';
import { pushLayerEntry } from '../swipe-nav';
import { CW_HINTS, isCrosswordDone, revealLetter, solvedWords, wordCells, wordsAt, wrongCells, type CrosswordGame } from './crossword';
import { deleteLetter, hiddenStatus, keyMarks, scoreGuess, submitGuess, typeLetter, WORD_LENGTH, type HiddenGame } from './hidden';
import { keyFromEvent } from './keyboard';
import { askConfirm } from '../../shared/confirm';
import { flip, isPairsDone, PAIR_NAMES, type PairsGame } from './pairs';
import { liftStatus, liftZone, markerAt, tapLift } from './lift';
import { isPlatesDone, pickTotal, totalOf } from './plates';
import { stopAt, stopwatchStatus, swHit, swOff, SW_VISIBLE_MS } from './stopwatch';
import { art, type ArtName } from './art';
import { coverHtml } from './covers';
import { roundOrder, sequenceStatus, SQ_START, tapSequence } from './sequence';
import {
  anagramIndex, clearAnagram, deleteAnagram, finishAnagram, goToAnagram, hasFreeTile, isAnagramDone, mixAnagram, moveAnagram, submitAnagram, takeAnagram,
  tilesOf, typeAnagram,
  type AnagramGame,
} from './anagram';
import { carRange, isParkingDone, moveCar, resetParking, undoParking } from './parking';
import { BD_COLORS, boardingStatus, callVehicle, sendToBay, sendToBench } from './boarding';
import { FL_COLORS, flowFilled, flowGrab, flowStep, isFlowDone, isPathJoined, type FlowGame } from './flow';
import { isLightsDone, resetLights, tapLight, undoLights, type LightsGame } from './lights';
import { isSlideDone, resetSlide, slideLine, slideTap, SL_SIZE, type SlideGame } from './slide';
import { FT_PIECES, FT_SIZE, fitCells, fitStatus, fullLines, placeFit, snapFit, spotsFor } from './fit';
import { fitProgress, FT_HOW, FT_PAINT, pieceHtml, renderFit, type FitUi } from './fit-view';
import { clearNono, colDone, isNonoDone, markNono, NN_SIZE, paintNono, rowDone, strokeNono, type NonoGame, type NonoStroke, type NonoTool } from './nono';
import { clearCrowns, isCrownsDone, paintCrowns, strokeCrowns, tapCrowns, undoCrowns, type CrownsGame, type CrownsStroke } from './crowns';
import { crownsProgress, renderCrowns, syncCrowns } from './crowns-view';
import { lightNono, NN_REVEAL_MS, nonoProgress, pickClue, renderNono, syncNono } from './nono-view';
import { lightsProgress, renderLights, renderSlide, slideProgress, syncLights, syncSlide } from './thinking-views';
import { ARCADE_RULES, bestScore, isArcadeDone, isArcadeId, saveBest, type ArcadeId } from './arcade';
import { mountArcade, stopArcade, type SimFactory } from './arcade-run';
import { createStack } from './stack';
import { createMerge } from './merge';
import { createRope } from './rope';
import { createSprint } from './sprint';
import { createMunch } from './munch-view';
import { createRng, randomSeed } from './random';
import { boom, clearStage, fly, glow, mountStage, ring, say, SCENE, shards, sparks, spotOf } from './stage';
import { shareOf, starsOf, WORLDS } from './worlds';
import { blockDone, GAME_IDS, gamesStore, hasProgress, isLocked, isWon, loadGames, saveGames, startGame, type GameId, type GamesState } from './state';
import {
  activeWord, anagramProgress, crosswordProgress, GAME_COLOR, GAME_INFO, hiddenProgress, liftProgress, pairsProgress,
  arcadeProgress, renderArcade, boardingProgress, flowProgress, flowSvg, parkingProgress, platesProgress, renderAnagram, renderBoarding, renderCrossword, renderFlow, renderParking, renderHidden, renderLift, renderPairs, renderPlates, renderSequence,
  renderStopwatch, renderWordSearch, sequenceProgress, stopwatchProgress, swAngle, swSeconds, wordSearchProgress,
  LIFT_CORE, SQ_COLORS, pairColor, pairsMoves, wordBubble, WS_COLORS, type AnagramUi, type BoardingUi, type CrosswordUi, type HiddenUi, type PlatesUi, type SequenceUi, type StopwatchUi, type WordSearchUi,
} from './views';
import { findWord, isWordSearchDone, lineBetween, markFound, snapLine, type Cell } from './wordsearch';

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
// How long a rep is seen before the light sweeps again (games.css, «lf-up»); perfect reps in a row.
const LIFT_PAUSE_MS = 520;
let lfStreak = 0;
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
let ftUi: FitUi = {};
let nnTool: NonoTool = 'fill';
// The last square of the game just solved: its tiles turn over from there, once.
let nnReveal: number | undefined;
let boardingTimer = 0;
let anagramTimer = 0;
let pairsTimer = 0;
// Pairs found one after another without a miss.
let prStreak = 0;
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
  fit: ((game) => fitStatus(game) !== 'playing') as (game: never) => boolean,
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
    ${SCENE}
    <header class="games-head"><div class="games-head-row"></div><div class="games-bar"><i></i></div></header>
    <div class="games-body"></div>`;
  document.body.appendChild(layer);
  mountStage(layer);
  layer.addEventListener('click', onClick);
  layer.addEventListener('pointerdown', onPointerDown);
  layer.addEventListener('pointermove', onPointerMove);
  layer.addEventListener('pointerup', onPointerUp);
  layer.addEventListener('pointercancel', dropDrags);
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
  dropDrags();
  clearStage();
  dressBar();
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
    // With no rest to count down, the picker's title goes beside the cross (games.css hides it while playing).
    row.innerHTML = mode === 'free' ? `${close}<h2 class="games-title">Juegos</h2>` : mode === 'rest'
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
  ftUi = {};
  bdUi = {};
  prStreak = 0;
  lfStreak = 0;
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
    case 'fit': return fitProgress(state.fit!);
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
    case 'fit': return renderFit(state.fit!, ftUi);
    case 'nono': return renderNono(state.nono!, nnTool, nnReveal);
    case 'crowns': return renderCrowns(state.crowns!);
    case 'stack': case 'merge': case 'rope': case 'sprint': case 'munch': return renderArcade(id, state[id]!, { best: bestScore(id), record: arcadeRecord });
  }
}

// The end panel's crest: the stars earned, a trophy where the game has no grades, nothing when it was not passed.
const STAR = '<svg viewBox="0 0 48 48"><path class="st-edge" d="M24 3.5l6.2 12.8 14 1.9-10.3 9.8 2.6 14L24 35.2 11.500 42l2.600-14L3.800 18.200l14-1.900z"/><path class="st-face" d="M24 8l4.900 10.100 11 1.500-8.100 7.700 2 11L24 33z"/><path class="st-light" d="M24 8v25l-9.800 5.300 2-11-8.100-7.700 11-1.500z"/></svg>';
function prizeHtml(id: GameId): string {
  if (!isWon(state, id)) return '<div class="g-done is-lost" role="status">';
  const stars = starsOf(state, id);
  const crest = stars === undefined ? `<span class="g-prize is-cup" aria-hidden="true">${art('trophy')}</span>`
    : `<span class="g-prize" role="img" aria-label="${stars} de 3 estrellas">${[1, 2, 3].map((n) => `<i class="g-star${n <= stars ? ' is-on' : ''}" style="--i:${n}">${STAR}</i>`).join('')}</span>`;
  return `<div class="g-done is-won" role="status">${crest}`;
}

// In the block a finished game is done for the day: «Otra» becomes a way back to the other games.
function gameHtml(id: GameId): string {
  const game = state[id];
  const over = !!game && isDone[id](game as never);
  const html = over ? renderGame(id).replace('<div class="g-done" role="status">', prizeHtml(id)) : renderGame(id);
  // Not passed: nothing is counted, so the way on is another try.
  if (over && !isWon(state, id)) return html.replace('data-g="again">Otra<', 'data-g="again">Reintentar<');
  const completed = completedNow();
  if (!completed) return html;
  const label = blockDone(blockNow() ?? GAME_IDS, [...completed, id]) ? 'Ver bloque' : 'Siguiente juego';
  return html.replace('data-g="again">Otra<', `data-g="again">${label}<`);
}

// Only the body scrolls (games.css): a game and the picker each start at their top.
const toTop = (): void => { layer!.querySelector('.games-body')!.scrollTop = 0; };

// The phone's own bar, over the app, takes the light of the stage; its colour comes back with the picker.
let barColour: string | undefined;
function dressBar(colour?: string): void {
  const meta = document.querySelector('meta[name="theme-color"]');
  if (!meta) return;
  if (colour) {
    barColour ??= meta.getAttribute('content') ?? '';
    meta.setAttribute('content', colour);
  } else if (barColour !== undefined) {
    meta.setAttribute('content', barColour);
    barColour = undefined;
  }
}

// Each game is played in a world of its own (worlds.ts), whatever the app's theme; the picker keeps the theme.
function dress(id: GameId | undefined): void {
  layer!.classList.toggle('is-playing', !!id);
  layer!.dataset.world = id ?? '';
  dressBar(id && WORLDS[id].high);
  if (!id) return;
  for (const [name, colour] of Object.entries(WORLDS[id])) layer!.style.setProperty(`--w-${name}`, colour);
}

// The line under the title and the bar that fills with the game.
function showProgress(id: GameId): void {
  layer!.querySelector('.games-progress')!.textContent = progressOf(id);
  const share = shareOf(state, id);
  if (share !== undefined) layer!.querySelector<HTMLElement>('.games-meter i')?.style.setProperty('--p', String(share));
}

function renderBody(): void {
  const body = layer!.querySelector<HTMLElement>('.games-body')!;
  stopArcade();
  // What these would tidy up is about to be drawn again.
  flDrag = undefined;
  nnDrag = undefined;
  crDrag = undefined;
  dropDrags();
  clearStage();
  dress(picking ? undefined : state.last);
  if (picking || !state.last) {
    const completed = completedNow();
    // Only the block's games; with none, all of them to play freely.
    const shown = (completed && blockNow()) || GAME_IDS;
    const count = shown.filter((id) => completed?.includes(id)).length;
    // The block as one step per game, each in its game's colour once done.
    const steps = !completed ? '' : `<span class="games-steps" aria-hidden="true">${shown.map((id) =>
      `<i style="--g:${GAME_COLOR[id]}" class="${completed.includes(id) ? 'is-on' : ''}"></i>`).join('')}</span>`;
    const block = !completed ? '' : blockDone(shown, completed)
      ? `<div class="games-block is-done" role="status">${icon('trophy')}<span><b>¡Los ${shown.length} de hoy, completados!</b> Mañana hay otros</span>${steps}</div>`
      : `<div class="games-block"><span><b>Juegos de hoy · ${count}/${shown.length}</b> Superar los ${shown.length} da 1 moneda, una vez al día</span>${steps}</div>`;
    body.innerHTML = `
      <div class="games-head-row"><h2 class="games-title" id="games-title">Juegos</h2></div>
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
            style="--g:${GAME_COLOR[id]};--i:${index}">
            <span class="games-art" style="--w-high:${WORLDS[id].high};--w-mid:${WORLDS[id].mid};--w-deep:${WORLDS[id].deep}">${coverHtml(id)}</span>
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
      <button type="button" class="games-switch" data-g="switch" aria-label="Cambiar juego" title="Cambiar juego">${icon('grid')}</button>
    </div>
    ${shareOf(state, id) === undefined ? '' : `<div class="games-meter" aria-hidden="true"><i style="--p:${shareOf(state, id)}"></i></div>`}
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
  // A new deck is dealt card by card.
  if (id === 'pairs' && !state.pairs!.moves && !state.pairs!.open.length) body.querySelector('.pr')?.classList.add('is-dealt');
  if (id === 'plates') body.querySelector('.pl')?.classList.add('is-new');
  // Left with every letter placed and not checked yet.
  if (id === 'anagram') anagramCheck();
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
    target: ARCADE_RULES[id].target,
    accent: WORLDS[id].accent,
    ink: WORLDS[id].ink,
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
    ? (['key', 'cell', 'card', 'sq', 'an', 'car', 'bay', 'call', 'lt', 'sl', 'ft', 'nn', 'cr', 'g'] as const).map((name) => focused.dataset[name] !== undefined ? `[data-${name}="${CSS.escape(focused.dataset[name]!)}"]` : '').find(Boolean)
    : undefined;
  container.innerHTML = gameHtml(id);
  showProgress(id);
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
  const day = WORLDS[id].accent;
  if (!lost) cheer();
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

// One burst per star as each one lands (games.css, «g-star»), or one big one for the trophy.
function cheer(): void {
  const stars = layer?.querySelectorAll('.g-star.is-on');
  if (!stars?.length) { boom(layer?.querySelector('.g-prize'), '#ffd23f', 1.8); return; }
  stars.forEach((star, i) => window.setTimeout(() => {
    if (!star.isConnected) return;
    boom(star, '#ffd23f', 1.1 + i * 0.35);
    navigator.vibrate?.(12 + i * 8);
  }, prefersReducedMotion() ? 0 : 260 + i * 190));
}

function update<K extends GameId>(id: K, game: NonNullable<GamesState[K]>): void {
  const wasDone = !!state[id] && isDone[id](state[id] as never);
  state[id] = game;
  persist();
  renderCurrent();
  if (!wasDone && isDone[id](game as never)) finished(id);
}

// ---------- Clicks ----------

// For the games whose last move is seen before the result: it counts at once, so closing the games meanwhile never
// loses it, and only the show waits.
function finishSoon(id: GameId, wait: number, before?: () => void): void {
  if (isWon(state, id)) reportFinished?.(id);
  clearTimeout(finishTimer);
  finishTimer = window.setTimeout(() => {
    if (state.last !== id || picking || !state[id] || !isDone[id](state[id] as never)) return;
    before?.();
    renderCurrent();
    finished(id, false);
  }, prefersReducedMotion() ? 0 : wait);
}

// Something to happen in a moment in the game on screen; dropped when it is left (stopTimers).
function later(ms: number, run: () => void): void {
  const id = state.last;
  sqTimers.push(window.setTimeout(() => { if (state.last === id && !picking && isGamesOpen()) run(); }, ms));
}

// Just above a board, where words do not cover what is being looked at.
function overBoard(selector: string): [number, number] | undefined {
  const box = layer?.querySelector(selector)?.getBoundingClientRect();
  return box && [box.left + box.width / 2, box.top - 22];
}

// A hop that runs along some tiles, one after another, with sparks from each.
function wave(tiles: (Element | null | undefined)[], color: string, step = 45): void {
  tiles.forEach((tile, i) => {
    animate(tile, [{ transform: 'none' }, { transform: 'translateY(-9px) scale(1.12)' }, { transform: 'none' }], { duration: 360, delay: i * step });
    later(i * step + 60, () => sparks(tile, color, 5, 0.7));
  });
}

function onClick(event: MouseEvent): void {
  const target = event.target as HTMLElement;
  const button = target.closest<HTMLElement>('button');
  if (!button || performance.now() - quickLifted < QUICK_CLICK_MS) return;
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
  else if (id === 'anagram' && button.dataset.anSlot) anagramTake(Number(button.dataset.anSlot));
  else if (id === 'anagram' && action === 'an-mix') anagramMix();
  else if (id === 'anagram' && action === 'an-back') anagramEdit(deleteAnagram);
  else if (id === 'anagram' && action === 'an-clear') anagramEdit(clearAnagram);
  else if (id === 'anagram' && action === 'an-prev') anagramMove((game) => moveAnagram(game, -1));
  else if (id === 'anagram' && action === 'an-next') anagramMove((game) => moveAnagram(game, 1));
  else if (id === 'anagram' && button.dataset.anGo) anagramMove((game) => goToAnagram(game, Number(button.dataset.anGo)));
  else if (id === 'anagram' && action === 'an-finish') void anagramFinish();
  else if (id === 'boarding' && button.dataset.bay) boardingBay(Number(button.dataset.bay));
  else if (id === 'boarding' && button.dataset.call && state.boarding) boardingCall(Number(button.dataset.call));
  else if (id === 'boarding' && action === 'bd-bench' && state.boarding) boardingBench();
  else if (id === 'parking' && action === 'pk-undo' && state.parking) update('parking', undoParking(state.parking));
  else if (id === 'parking' && action === 'pk-reset' && state.parking) update('parking', resetParking(state.parking));
  else if (id === 'lights' && button.dataset.lt && state.lights) setLights(tapLight(state.lights, Number(button.dataset.lt)), Number(button.dataset.lt));
  else if (id === 'lights' && action === 'lt-undo' && state.lights) setLights(undoLights(state.lights), state.lights.taps[state.lights.taps.length - 1]);
  else if (id === 'lights' && action === 'lt-reset' && state.lights) setLights(resetLights(state.lights));
  else if (id === 'slide' && button.dataset.sl && state.slide) { if (performance.now() - slLifted > 400) setSlide(slideTap(state.slide, Number(button.dataset.sl))); }
  else if (id === 'slide' && action === 'sl-reset' && state.slide) setSlide(resetSlide(state.slide));
  else if (id === 'fit' && button.dataset.ft) fitPick(Number(button.dataset.ft), event.detail === 0);
  else if (id === 'nono' && button.dataset.clue && state.nono) {
    pickClue(layer!, state.nono, button.dataset.clue);
    // On a small phone the explanation is under the fold.
    layer!.querySelector('.nn-help')!.scrollIntoView({ block: 'nearest', behavior: prefersReducedMotion() ? 'auto' : 'smooth' });
  } else if (id === 'nono' && button.dataset.nn && state.nono) {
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

// ---------- Encaja bloques ----------
// A piece is dragged from the tray, or picked with a tap and put with another on the board; with the keyboard, picked
// and moved with the arrows. The board is only patched while the piece is held, and drawn again once it is placed.

interface FitDrag {
  slot: number;
  piece: number;
  pointer: number;
  x: number;
  y: number;
  button: HTMLElement;
  // Once it moves: the piece under the finger and where it would fall.
  float?: HTMLElement;
  spot?: [number, number];
}
let ftDrag: FitDrag | undefined;
// The click a drag leaves behind on its button is not a tap.
let ftSkipClick = false;
const FT_DRAG_FROM = 5;
// How far above the finger the piece goes, so it is not covered.
const FT_ABOVE = 34;

const fitGrid = (): HTMLElement => layer!.querySelector<HTMLElement>('.ft-grid')!;

// Where the board is on screen and how far each square is from the next.
function fitBox(): { left: number; top: number; pitch: number; size: number } {
  const [first, second] = [...fitGrid().children].slice(0, 2).map((cell) => cell.getBoundingClientRect());
  return { left: first.left, top: first.top, pitch: second.left - first.left, size: first.width };
}

// Lights the squares the piece would take and the lines it would complete; without a spot, puts them out.
function fitGhost(piece?: number, spot?: [number, number]): void {
  const cells = fitGrid().children;
  for (const cell of cells) cell.classList.remove('is-ghost', 'is-ready', 'is-bad');
  if (piece === undefined || !spot) return;
  const { board } = state.fit!;
  const taken = fitCells(board, piece, ...spot);
  const { cells: shape, color } = FT_PIECES[piece];
  for (const [r, c] of shape) {
    const cell = cells[(spot[0] + r) * FT_SIZE + spot[1] + c] as HTMLElement;
    cell.style.setProperty('--p', `var(--ft-${color})`);
    cell.classList.add(taken ? 'is-ghost' : 'is-bad');
  }
  if (taken) for (const line of fullLines(board, taken)) for (const i of line) cells[i].classList.add('is-ready');
}

// The board takes the blow.
function shakeIt(el: Element | null, power = 1): void {
  if (el) animate(el, [0, -6, 5, -3, 2, 0].map((x, i) => ({ transform: `translate(${x * Math.min(2, power)}px, ${(i % 2 ? 3 : -2) * (i && i < 5 ? 1 : 0)}px)` })), { duration: 300 });
}

function fitRefuse(): void {
  animate(layer!.querySelector('.ft-board'), [{ transform: 'translateX(0)' }, { transform: 'translateX(-5px)' }, { transform: 'translateX(5px)' }, { transform: 'translateX(0)' }], { duration: 240 });
}

function fitPlace(slot: number, spot: [number, number]): void {
  const before = state.fit!;
  const { game, move } = placeFit(before, slot, ...spot, createRng(randomSeed()));
  if (!move) return;
  navigator.vibrate?.(move.lines ? [10, 40, 24] : 8);
  ftUi = { move };
  update('fit', game);
  // Drawn once: whatever draws the game again does not play the move over.
  ftUi = {};
  const cells = layer!.querySelectorAll('.ft-cell');
  if (!move.lines) { ring(cells[move.cells[0]], '#ffffff', 26, 2); return; }
  // Each square bursts in its own colour, going away from the piece like the blocks do.
  const [r0, c0] = [Math.floor(move.cells[0] / FT_SIZE), move.cells[0] % FT_SIZE];
  for (const [cell, color] of move.cleared) {
    const away = Math.max(Math.abs(Math.floor(cell / FT_SIZE) - r0), Math.abs((cell % FT_SIZE) - c0));
    window.setTimeout(() => { if (cells[cell].isConnected) shards(cells[cell], FT_PAINT[color - 1], 3, 0.8); }, away * 28);
  }
  const board = layer!.querySelector('.ft-board');
  glow(board, '#ffd9a0', 150 + move.lines * 40);
  if (move.lines < 2) return;
  const middle = spotOf(board);
  if (middle) say([middle[0], middle[1] - 70], ['¡DOBLE!', '¡TRIPLE!', '¡CUÁDRUPLE!'][move.lines - 2] ?? '¡BRUTAL!', '#ffe27a', 34 + move.lines * 4);
  shakeIt(board, move.lines);
}

function fitPick(slot: number, byKeyboard: boolean): void {
  if (ftSkipClick && !byKeyboard) return;
  const game = state.fit!;
  const piece = game.tray[slot];
  if (piece === null || fitStatus(game) !== 'playing') return;
  const spots = spotsFor(game.board, piece);
  if (!spots.length) { fitRefuse(); return; }
  ftUi = ftUi.pick === slot ? {} : { pick: slot, ...(byKeyboard && { at: spots[Math.floor(spots.length / 2)] }) };
  renderCurrent();
  if (ftUi.at) fitAim();
}

// The piece held with the keyboard: shows it and says where it is.
function fitAim(): void {
  const [row, col] = ftUi.at!;
  const piece = state.fit!.tray[ftUi.pick!]!;
  fitGhost(piece, ftUi.at);
  const says = layer!.querySelector('.th-how');
  if (!says) return;
  says.setAttribute('role', 'status');
  says.textContent = `Fila ${row + 1}, columna ${col + 1}: ${fitCells(state.fit!.board, piece, row, col) ? 'cabe' : 'no cabe'}. Flechas para moverla e Intro para ponerla.`;
}

function fitKey(event: KeyboardEvent): void {
  if (ftUi.pick === undefined || !ftUi.at) return;
  const step = ({ ArrowLeft: [0, -1], ArrowRight: [0, 1], ArrowUp: [-1, 0], ArrowDown: [1, 0] } as Record<string, [number, number]>)[event.key];
  const { rows, cols } = FT_PIECES[state.fit!.tray[ftUi.pick]!];
  if (step) {
    event.preventDefault();
    ftUi.at = [Math.max(0, Math.min(FT_SIZE - rows, ftUi.at[0] + step[0])), Math.max(0, Math.min(FT_SIZE - cols, ftUi.at[1] + step[1]))];
    fitAim();
  } else if (event.key === 'Enter' || event.key === ' ') {
    // On another piece, it picks that one.
    const other = (event.target as HTMLElement).closest?.<HTMLElement>('button');
    if (event.repeat || (other && other.dataset.ft !== String(ftUi.pick))) return;
    event.preventDefault();
    if (!fitCells(state.fit!.board, state.fit!.tray[ftUi.pick]!, ...ftUi.at)) { fitRefuse(); return; }
    fitPlace(ftUi.pick, ftUi.at);
    if (fitStatus(state.fit!) === 'playing') layer!.querySelector<HTMLElement>('[data-ft]')?.focus({ preventScroll: true });
  }
}

function fitDown(event: PointerEvent): void {
  const game = state.fit;
  if (!game || ftDrag || event.button || fitStatus(game) !== 'playing') return;
  ftSkipClick = false;
  const target = event.target as Element;
  const button = target.closest<HTMLElement>('[data-ft]');
  if (button) {
    const slot = Number(button.dataset.ft);
    button.setPointerCapture(event.pointerId);
    ftDrag = { slot, piece: game.tray[slot]!, pointer: event.pointerId, x: event.clientX, y: event.clientY, button };
  } else if (ftUi.pick !== undefined && target.closest('[data-ft-board]')) {
    // The piece goes centred on the finger.
    const piece = game.tray[ftUi.pick]!;
    const { left, top, pitch } = fitBox();
    const spot = snapFit(game.board, piece, (event.clientY - top) / pitch - FT_PIECES[piece].rows / 2, (event.clientX - left) / pitch - FT_PIECES[piece].cols / 2);
    if (spot) fitPlace(ftUi.pick, spot);
    else fitRefuse();
  }
}

function fitLift(d: FitDrag): void {
  const { size } = fitBox();
  const small = d.button.querySelector('.ft-piece')!.getBoundingClientRect();
  ftUi = {};
  layer!.querySelector('.ft-slot.is-picked')?.classList.remove('is-picked');
  layer!.querySelector('.th-how')!.textContent = FT_HOW;
  d.float = document.createElement('div');
  d.float.className = 'ft-float';
  d.float.style.setProperty('--ft-size', `${size}px`);
  d.float.innerHTML = pieceHtml(d.piece);
  layer!.append(d.float);
  d.button.classList.add('is-held');
  const piece = d.float.firstElementChild!;
  animate(piece, [{ transform: `scale(${small.width / piece.getBoundingClientRect().width})` }, { transform: 'none' }], { duration: 150 });
}

function fitMove(event: PointerEvent): void {
  const d = ftDrag!;
  if (event.pointerId !== d.pointer) return;
  if (!d.float) {
    if (Math.hypot(event.clientX - d.x, event.clientY - d.y) < FT_DRAG_FROM) return;
    fitLift(d);
  }
  const { left, top, pitch } = fitBox();
  const { rows, cols } = FT_PIECES[d.piece];
  const x = event.clientX - (cols * pitch) / 2;
  const y = event.clientY - (event.pointerType === 'mouse' ? (rows * pitch) / 2 : rows * pitch + FT_ABOVE);
  const box = layer!.getBoundingClientRect();
  d.float!.style.transform = `translate3d(${x - box.left}px, ${y - box.top}px, 0)`;
  const spot = snapFit(state.fit!.board, d.piece, (y - top) / pitch, (x - left) / pitch);
  if (spot?.join() === d.spot?.join()) return;
  d.spot = spot;
  fitGhost(d.piece, spot);
}

function fitUp(event: PointerEvent): void {
  const d = ftDrag!;
  if (event.pointerId !== d.pointer) return;
  if (!d.float) { ftDrag = undefined; return; }
  ftSkipClick = true;
  if (d.spot) {
    ftDrag = undefined;
    d.float.remove();
    fitPlace(d.slot, d.spot);
    return;
  }
  fitCancel();
}

// The piece goes back to its place in the tray.
function fitCancel(): void {
  const d = ftDrag;
  ftDrag = undefined;
  if (!d?.float) return;
  const { float, button } = d;
  fitGhost();
  const land = (): void => { float.remove(); button.classList.remove('is-held'); };
  if (prefersReducedMotion() || !button.isConnected) { land(); return; }
  const piece = float.firstElementChild!;
  const [from, to] = [piece.getBoundingClientRect(), button.querySelector('.ft-piece')!.getBoundingClientRect()];
  const back = piece.animate([
    { transform: 'none' },
    { transform: `translate(${to.left + to.width / 2 - from.left - from.width / 2}px, ${to.bottom - from.bottom}px) scale(${to.width / from.width})` },
  ], { duration: 200, easing: EASE_OUT, fill: 'forwards' });
  back.onfinish = land;
  back.oncancel = land;
}

function onKeyDown(event: KeyboardEvent): void {
  const id = state.last;
  if (!picking && id === 'parking') {
    parkingKey(event);
    return;
  }
  if (!picking && id === 'fit') {
    fitKey(event);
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

const wsTile = ([r, c]: Cell): Element | null | undefined => layer?.querySelector('.ws-grid')?.children[r * state.wordsearch!.size + c];

function setPreview(cells: Cell[] | undefined, miss = false): void {
  // A tick under the finger with every letter more or less.
  if (cells && !miss && cells.length !== wsUi.preview?.length) navigator.vibrate?.(5);
  wsUi = { ...wsUi, preview: cells, miss };
  const svg = layer!.querySelector('.ws-marks');
  if (!svg) return;
  svg.querySelector('.ws-pick')?.remove();
  layer!.querySelectorAll('.ws-cell.is-pick').forEach((cell) => cell.classList.remove('is-pick'));
  const bubble = layer!.querySelector('.ws-bubble');
  if (bubble) bubble.innerHTML = wordBubble((cells ?? []).map(([r, c]) => state.wordsearch!.grid[r][c]).join(''), miss);
  if (!cells?.length) return;
  cells.forEach((cell) => wsTile(cell)?.classList.add('is-pick'));
  const [y1, x1] = [cells[0][0] * 10 + 5, cells[0][1] * 10 + 5];
  const [y2, x2] = [cells.at(-1)![0] * 10 + 5, cells.at(-1)![1] * 10 + 5];
  svg.insertAdjacentHTML('beforeend', `<line class="ws-pick ${miss ? 'is-miss' : ''}" x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" />`);
}

function trySelection(cells: Cell[]): void {
  const game = state.wordsearch!;
  const index = findWord(game, cells);
  wsUi = {};
  if (index >= 0) {
    const color = WS_COLORS[index % WS_COLORS.length];
    navigator.vibrate?.(20);
    update('wordsearch', markFound(game, index));
    wave(cells.map(wsTile), color);
    boom(wsTile(cells[cells.length >> 1]), color, 0.8);
    pop(layer!.querySelectorAll('.ws-words li')[index]);
    return;
  }
  setPreview(cells, true);
  const board = layer!.querySelector<HTMLElement>('.ws-board');
  if (!prefersReducedMotion()) animate(board, [{ transform: 'translateX(0)' }, { transform: 'translateX(-5px)' }, { transform: 'translateX(5px)' }, { transform: 'translateX(0)' }], { duration: 240 });
  clearTimeout(missTimer);
  // Clears only the red line: a new selection started meanwhile keeps its own.
  missTimer = window.setTimeout(() => { if (wsUi.miss) setPreview(undefined); }, 320);
}

// Lets go of whatever a finger was holding: the system took the touch, or the game left the screen.
function dropDrags(): void {
  quickDown = false;
  drag = undefined;
  slDrag = undefined;
  parkingCancel();
  flowCancel();
  nonoEnd();
  crownsEnd(false);
  fitCancel();
}

// The games of split seconds answer as the finger lands, not when it lifts; the click that follows is not another tap.
let quickDown = false;
let quickLifted = -Infinity;
const QUICK_CLICK_MS = 350;

function onPointerDown(event: PointerEvent): void {
  if (!picking && event.button === 0 && (state.last === 'lift' || state.last === 'stopwatch')) {
    const button = (event.target as HTMLElement).closest<HTMLButtonElement>('[data-g="lift"], [data-g="sw"]');
    if (button && !button.disabled) {
      quickDown = true;
      if (state.last === 'lift') liftTap();
      else swToggle();
    }
    return;
  }
  if (state.last === 'parking' && !picking) {
    parkingDown(event);
    return;
  }
  if (state.last === 'slide' && !picking) {
    const plate = (event.target as HTMLElement).closest<HTMLElement>('[data-sl]');
    slDrag = plate ? { cell: Number(plate.dataset.sl), x: event.clientX, y: event.clientY, pointer: event.pointerId } : undefined;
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
  if (state.last === 'fit' && !picking) {
    fitDown(event);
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
  if (slDrag) {
    slidePull(event);
    return;
  }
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
  if (ftDrag) {
    fitMove(event);
    return;
  }
  if (!drag || event.pointerId !== drag.pointer) return;
  // The word follows the finger along the nearest direction, so a shaky diagonal is still a diagonal.
  const { size } = state.wordsearch!;
  const box = layer!.querySelector('.ws-grid')!.getBoundingClientRect();
  const pitch = box.width / size;
  const line = snapLine(drag.start, (event.clientY - box.top) / pitch - drag.start[0] - 0.5, (event.clientX - box.left) / pitch - drag.start[1] - 0.5, size);
  if (line.length < 2 && !drag.moved) return;
  drag.moved = true;
  const was = wsUi.preview;
  const [end, wasEnd] = [line[line.length - 1], was?.[was.length - 1]];
  if (was?.length === line.length && wasEnd?.[0] === end[0] && wasEnd[1] === end[1]) return;
  setPreview(line);
}

function onPointerUp(event: PointerEvent): void {
  if (quickDown) {
    quickDown = false;
    quickLifted = performance.now();
    return;
  }
  slDrag = undefined;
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
  if (ftDrag) {
    fitUp(event);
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
  const crossed = Math.round(d.shift / d.cell);
  d.shift = Math.max(d.lo * d.cell, Math.min(d.hi * d.cell, raw));
  if (Math.round(d.shift / d.cell) !== crossed) navigator.vibrate?.(5);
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
  if (isParkingDone(state.parking!)) boom(layer!.querySelector('.pk-exit'), '#ffd23f', 1.3);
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

// ---------- Apaga los focos, Desliza y ordena: patched in place, so lamps fade and plates slide ----------

function setLights(game: LightsGame, from?: number): void {
  const before = state.lights!;
  if (game === before) return;
  state.lights = game;
  persist();
  const root = layer!.querySelector<HTMLElement>('.games-game')!;
  syncLights(root, game);
  showProgress('lights');
  const lamps = root.querySelectorAll('.lt-cell');
  if (from !== undefined) {
    navigator.vibrate?.(8);
    ring(lamps[from], '#ffe07a', 74, 4);
  }
  // Each lamp that changes gives a small jump; the ones that light up throw sparks.
  game.on.forEach((on, i) => {
    if (on === before.on[i]) return;
    animate(lamps[i], [{ transform: 'scale(.84)' }, { transform: 'scale(1.07)' }, { transform: 'none' }], { duration: 260, delay: i === from ? 0 : 45 });
    if (on) sparks(lamps[i], '#ffd23f', 3, 0.45);
  });
  if (isLightsDone(game)) finishSoon('lights', 420);
}

let slDrag: { cell: number; x: number; y: number; pointer: number } | undefined;
// When a plate was last moved by dragging: the click that follows the finger's lift is not another move.
let slLifted = -Infinity;

function setSlide(game: SlideGame): void {
  const before = state.slide!;
  if (game === before) return;
  state.slide = game;
  persist();
  const root = layer!.querySelector<HTMLElement>('.games-game')!;
  syncSlide(root, game);
  showProgress('slide');
  navigator.vibrate?.(7);
  if (!game.moves) return;
  // A plate that reaches its place says so once it stops.
  game.tiles.forEach((plate, i) => {
    if (!plate || plate !== i + 1 || before.tiles[i] === plate) return;
    window.setTimeout(() => {
      const el = layer?.querySelector(`[data-plate="${plate}"].is-home`);
      if (el && state.slide?.tiles[i] === plate) { ring(el, '#6cf4bf', 62, 5); sparks(el, '#b9ffe2', 7, 0.6); }
    }, 170);
  });
  if (isSlideDone(game)) finishSoon('slide', 560);
}

// A plate can also be pulled: it goes as soon as the finger clearly heads for the gap.
function slidePull(event: PointerEvent): void {
  const d = slDrag!;
  if (event.pointerId !== d.pointer || !state.slide) return;
  const [dx, dy] = [event.clientX - d.x, event.clientY - d.y];
  if (Math.max(Math.abs(dx), Math.abs(dy)) < 14) return;
  slDrag = undefined;
  const [next] = slideLine(state.slide, d.cell).slice(-1);
  if (next === undefined) return;
  const gap = state.slide.tiles.indexOf(0);
  const sideways = Math.floor(gap / SL_SIZE) === Math.floor(d.cell / SL_SIZE);
  if (sideways !== Math.abs(dx) > Math.abs(dy) || Math.sign(sideways ? dx : dy) !== Math.sign(gap - d.cell)) return;
  slLifted = performance.now();
  setSlide(slideTap(state.slide, d.cell));
}

// ---------- Todos a bordo ----------

// Who is about to move and from where, taken before the board is drawn again.
function boardingRider(): (to: Element | null | undefined, end?: () => void) => void {
  const rider = layer!.querySelector('.bd-front .bd-person');
  const from = rider?.getBoundingClientRect();
  const copy = rider?.cloneNode(true) as Element | undefined;
  return (to, end) => {
    if (copy && from && to) fly(layer!, copy, from, to.getBoundingClientRect(), { duration: 360, lift: 70, end });
  };
}

function boardingBench(): void {
  const before = state.boarding!;
  const next = sendToBench(before);
  if (next === before) return;
  const hop = boardingRider();
  update('boarding', next);
  navigator.vibrate?.(8);
  const seat = layer!.querySelectorAll('.bd-spot')[next.bench.length - 1];
  const sitting = seat?.querySelector<SVGElement>('.bd-person');
  if (!sitting || prefersReducedMotion()) return;
  sitting.style.opacity = '0';
  hop(sitting, () => { sitting.style.opacity = ''; });
}

function boardingCall(index: number): void {
  const before = state.boarding!;
  const bay = before.bays.indexOf(null);
  const next = callVehicle(before, index);
  if (next === before) return;
  update('boarding', next);
  navigator.vibrate?.(12);
  const bus = layer!.querySelector(`[data-bay="${bay}"] .bd-vehicle`);
  if (bus) animate(bus, [{ transform: 'translateX(-190%)' }, { transform: 'translateX(5%)', offset: 0.8 }, { transform: 'none' }], { duration: 460 });
  if (next.bench.length < before.bench.length) window.setTimeout(() => { if (bus?.isConnected) boom(bus, BD_COLORS[before.garage[index]], 0.9); }, 420);
}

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
  if (next === game) return;
  bdUi = {};
  const color = BD_COLORS[game.bays[index]!.color];
  const hop = boardingRider();
  const bus = layer!.querySelector(`[data-bay="${index}"] .bd-vehicle`);
  const from = bus?.getBoundingClientRect();
  update('boarding', next);
  navigator.vibrate?.(8);
  const bay = layer!.querySelectorAll('.bd-bay')[index];
  hop(bay, () => { ring(bay, color, 56, 5); sparks(bay, color, 7, 0.6); });
  if (next.bays[index] || !bus || !from) return;
  // Full: it drives off with everyone on board.
  say(bay, '¡Lleno!', '#fff', 26);
  navigator.vibrate?.([10, 60, 20]);
  if (prefersReducedMotion()) return;
  const leaving = bus.cloneNode(true) as SVGElement;
  leaving.classList.add('games-fly');
  leaving.style.width = `${from.width}px`;
  layer!.appendChild(leaving);
  const at = (x: number): string => `translate(${x}px, ${from.top}px)`;
  const drive = leaving.animate([
    { transform: at(from.left) }, { transform: at(from.left), offset: 0.36 },
    { transform: at(from.left - 7), offset: 0.5, easing: 'cubic-bezier(.5, 0, .85, .4)' }, { transform: at(innerWidth + 30) },
  ], { duration: 980, fill: 'forwards' });
  drive.onfinish = drive.oncancel = () => leaving.remove();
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
  layer!.querySelector<HTMLElement>('.games-meter i')?.style.setProperty('--p', String(flowFilled(game)));
}

function flowBurst(d: { svg: SVGSVGElement; game: FlowGame }, color: number): void {
  const box = d.svg.getBoundingClientRect();
  const side = box.width / d.game.size;
  for (const cell of d.game.dots[color]) boom([box.left + ((cell % d.game.size) + 0.5) * side, box.top + (Math.floor(cell / d.game.size) + 0.5) * side], FL_COLORS[color], 0.85);
  navigator.vibrate?.([10, 25, 16]);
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
  const joined = !isPathJoined(d.game, d.color) && isPathJoined(game, d.color);
  if (game !== d.game && !joined) navigator.vibrate?.(3);
  d.game = game;
  d.last = at;
  flowDraw(game);
  if (joined) flowBurst(d, d.color);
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
// A row or a column that has just come right: its squares light up one after another.
function nonoCheer(before: NonoGame, game: NonoGame, cell: number): void {
  const n = game.size;
  const [r, c] = [Math.floor(cell / n), cell % n];
  const squares = layer!.querySelectorAll('.nn-cell');
  const lines: number[][] = [];
  if (!rowDone(before, r) && rowDone(game, r)) lines.push(Array.from({ length: n }, (_, k) => r * n + k));
  if (!colDone(before, c) && colDone(game, c)) lines.push(Array.from({ length: n }, (_, k) => k * n + c));
  if (!lines.length) return;
  navigator.vibrate?.([8, 25, 12]);
  for (const line of lines) line.forEach((square, k) => window.setTimeout(() => {
    if (squares[square]?.isConnected && state.nono?.marks[square] === 1) { ring(squares[square], '#86f0c2', 40, 4); sparks(squares[square], '#f7b6ff', 4, 0.5); }
  }, k * 45));
}

function setNono(game: NonoGame, cell: number, save = true): void {
  const before = state.nono;
  const wasDone = !!before && isNonoDone(before);
  state.nono = game;
  if (wasDone || !isNonoDone(game)) {
    if (save) persist();
    syncNono(layer!, game, nnTool);
    showProgress('nono');
    if (before && !wasDone) nonoCheer(before, game, cell);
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
  const flat = layer!.querySelector('.nn-field')?.getBoundingClientRect();
  nnReveal = cell;
  renderCurrent();
  nnReveal = undefined;
  // The tiles turn where they were; then the drawing grows into the room the clues leave.
  const field = layer!.querySelector<HTMLElement>('.nn-field');
  const after = field?.getBoundingClientRect();
  if (field && flat && after) {
    const from = `translate(${flat.left - after.left}px, ${flat.top - after.top}px) scale(${flat.width / after.width})`;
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
  showProgress('crowns');
  layer!.querySelectorAll('.cr-cell[data-fresh]:not(.is-wrong)').forEach((cell) => { if (cell.getAttribute('data-fresh') !== 'seen') { cell.setAttribute('data-fresh', 'seen'); boom(cell, '#ffd45e', 0.75); navigator.vibrate?.(10); } });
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
    const at = `${cwUi.row},${cwUi.col}`;
    update('crossword', revealLetter(game, cwUi.row, cwUi.col));
    glow(cwTile(at), WORLDS.crossword.accent, 70);
    if (!crosswordSolved(game)) advance(1);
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

const cwCells = (indexes: Iterable<number>): string[] =>
  [...indexes].flatMap((index) => wordCells(state.crossword!.words[index]).map(([r, c]) => `${r},${c}`));
const cwTile = (cellKey: string): Element | null | undefined => layer?.querySelector(`[data-cell="${cellKey}"]`);

// A word just completed and right turns green, and the cursor goes on to the next clue still to solve.
// Says whether there was one.
function crosswordSolved(before: CrosswordGame): boolean {
  const game = state.crossword!;
  const had = solvedWords(before);
  const now = solvedWords(game);
  const fresh = [...now].filter((index) => !had.has(index));
  if (!fresh.length) return false;
  if (!isCrosswordDone(game)) {
    const from = fresh[fresh.length - 1];
    const next = game.words.map((_, step) => (from + 1 + step) % game.words.length).find((index) => !now.has(index));
    if (next !== undefined) {
      const word = game.words[next];
      const [row, col] = wordCells(word).find(([r, c]) => !game.entries[`${r},${c}`]) ?? [word.row, word.col];
      cwUi = { row, col, dir: word.dir };
      renderCurrent();
    }
  }
  navigator.vibrate?.(20);
  fresh.forEach((index) => wave(cwCells([index]).map(cwTile), '#7df5b0'));
  return true;
}

function crosswordKey(key: string): void {
  const game: CrosswordGame = state.crossword!;
  if (isCrosswordDone(game)) return;
  const cellKey = `${cwUi.row},${cwUi.col}`;
  // Letters of a word already right stay: writing over one just moves on.
  const kept = new Set(cwCells(solvedWords(game)));
  if (key === 'ENTER') return;
  if (key === 'BACK') {
    if (game.entries[cellKey] && !kept.has(cellKey)) {
      const entries = { ...game.entries };
      delete entries[cellKey];
      update('crossword', { ...game, entries });
    } else {
      advance(-1);
      const back = `${cwUi.row},${cwUi.col}`;
      if (state.crossword!.entries[back] && !kept.has(back)) {
        const entries = { ...state.crossword!.entries };
        delete entries[back];
        update('crossword', { ...state.crossword!, entries });
      }
    }
    return;
  }
  if (!kept.has(cellKey)) update('crossword', { ...game, entries: { ...game.entries, [cellKey]: key } });
  if (!crosswordSolved(game)) advance(1);
}

// ---------- Palabra oculta ----------

// As in games.css, «hw-flip».
const HW_STEP_MS = 150;
const HW_FLIP_MS = 420;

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
  // The tiles turn over one by one; the keyboard and the result wait for the last.
  const row = game.guesses.length;
  hwUi = { revealRow: row };
  state.hidden = result.game;
  persist();
  renderCurrent();
  const over = hiddenStatus(result.game) !== 'playing';
  const calm = prefersReducedMotion();
  const tiles = [...layer!.querySelectorAll(`.hw-row:nth-child(${row + 1}) .hw-tile`)];
  scoreGuess(game.answer, game.draft).forEach((mark, k) => {
    if (mark === 'miss' || calm) return;
    later(k * HW_STEP_MS + HW_FLIP_MS / 2, () => {
      sparks(tiles[k], mark === 'hit' ? '#7df5b0' : '#ffd23f', mark === 'hit' ? 9 : 4, 0.8);
      navigator.vibrate?.(8);
    });
  });
  const wait = calm ? 0 : (WORD_LENGTH - 1) * HW_STEP_MS + HW_FLIP_MS;
  hwUi = {};
  if (over) {
    if (hiddenStatus(result.game) === 'won') later(wait - 60, () => wave(tiles, '#7df5b0', 60));
    finishSoon('hidden', wait + (hiddenStatus(result.game) === 'won' ? 620 : 250));
    return;
  }
  // In place, so a letter typed meanwhile is never lost.
  later(wait, () => {
    for (const [letter, mark] of Object.entries(keyMarks(state.hidden!))) {
      const button = layer!.querySelector(`.kb-key[data-key="${letter}"]`);
      button?.classList.remove('is-hit', 'is-present', 'is-miss');
      button?.classList.add(`is-${mark}`);
    }
  });
}

// ---------- Parejas ----------

// Cards are patched in place (not re-rendered) so the CSS flip can run from one face to the other.
function patchPairs(game: PairsGame): void {
  // A missed pair may turn back with another game already on screen.
  if (state.last !== 'pairs' || picking) return;
  layer!.querySelectorAll<HTMLElement>('[data-card]').forEach((card) => {
    const index = Number(card.dataset.card);
    const up = game.open.includes(index) || game.matched.includes(index);
    const matched = game.matched.includes(index);
    card.classList.toggle('is-up', up);
    card.classList.toggle('is-matched', matched);
    card.setAttribute('aria-label', up ? `Carta ${index + 1}: ${PAIR_NAMES[game.cards[index] as ArtName]}` : `Carta ${index + 1}, boca abajo`);
    if (matched) card.setAttribute('aria-disabled', 'true');
  });
  const moves = layer!.querySelector('.pr-moves');
  if (moves) moves.innerHTML = pairsMoves(game.moves, prStreak);
  showProgress('pairs');
}

function setPairs(game: PairsGame): void {
  state.pairs = game;
  persist();
  if (isPairsDone(game)) {
    patchPairs(game);
    // Let the last pair finish turning before the result slides in.
    // Counted at once, so closing the games during the last turn never loses it; only the show waits.
    reportFinished?.('pairs');
    finishTimer = window.setTimeout(() => { renderCurrent(); finished('pairs', false); }, prefersReducedMotion() ? 0 : 760);
  } else {
    patchPairs(game);
  }
}

function pairsFlip(index: number): void {
  const before = state.pairs!;
  const next: PairsGame = flip(before, index);
  if (next === before) return;
  clearTimeout(pairsTimer);
  const matched = next.matched.length > before.matched.length;
  if (matched) prStreak++;
  else if (next.open.length === 2) prStreak = 0;
  navigator.vibrate?.(8);
  setPairs(next);
  if (matched) {
    const color = pairColor(next.cards[index]);
    const streak = prStreak;
    // Once the second card has shown its face.
    later(prefersReducedMotion() ? 0 : 230, () => {
      navigator.vibrate?.(20);
      next.matched.slice(-2).forEach((i) => {
        const card = layer!.querySelector(`[data-card="${i}"]`);
        animate(card, [{ transform: 'none' }, { transform: 'scale(1.14) rotate(-3deg)' }, { transform: 'none' }], { duration: 380 });
        boom(card, color, 0.7);
      });
      if (streak > 1) say(overBoard('.pr-board'), `¡Racha ×${streak}!`, '#ffe27a', 28);
    });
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
  const zone = liftZone(game);
  const perfect = liftFlash === 'hit' && Math.abs(position - zone.center) <= zone.width * LIFT_CORE;
  lfStreak = perfect ? lfStreak + 1 : 0;
  navigator.vibrate?.(liftFlash === 'hit' ? 20 : [40, 40, 40]);
  // The marker freezes where it was tapped for a moment, then the next rep sweeps again from the left.
  liftPauseUntil = now + LIFT_PAUSE_MS;
  liftStart = liftPauseUntil;
  update('lift', next);
  liftMarker()?.style.setProperty('--p', String(position));
  const light = liftMarker()?.querySelector('.lf-mark-line');
  if (liftFlash === 'hit') {
    boom(light, perfect ? '#fff2a8' : '#5cee94', perfect ? 1.3 : 0.8);
    say(overBoard('.lf-meter'), perfect ? (lfStreak > 1 ? `¡PERFECTO ×${lfStreak}!` : '¡PERFECTO!') : '¡Arriba!', perfect ? '#ffe27a' : '#fff', perfect ? 32 : 26);
  } else {
    shards(light, '#ff6f78', 8);
    say(overBoard('.lf-meter'), '¡Uy!', '#ff9aa0', 28);
  }
  clearTimeout(flashTimer);
  flashTimer = window.setTimeout(() => {
    liftFlash = '';
    layer?.querySelector('.lf')?.classList.remove('is-hit', 'is-miss');
  }, LIFT_PAUSE_MS);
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
  const right = totalOf(game.rounds[answered].side);
  update('plates', next);
  const button = layer!.querySelector(`[data-kg="${kg}"]`);
  if (kg === right) {
    let streak = 0;
    while (streak <= answered && next.picks[answered - streak] === totalOf(game.rounds[answered - streak].side)) streak++;
    navigator.vibrate?.(20);
    boom(button, '#45e08c', 0.9);
    if (streak > 1) say(overBoard('.pl-board'), `¡Racha ×${streak}!`, '#ffe27a', 28);
  } else {
    navigator.vibrate?.([40, 40, 40]);
    shards(button, '#ff6f78', 8);
  }
  if (last) return;
  clearTimeout(platesTimer);
  platesTimer = window.setTimeout(() => {
    plUi = {};
    if (state.last === 'plates' && !picking) {
      renderCurrent();
      layer?.querySelector('.pl')?.classList.add('is-new');
      layer?.querySelector<HTMLElement>('.pl-opt')?.focus({ preventScroll: true });
    }
    // A wrong one stays long enough to read how it adds up.
  }, kg === right ? 850 : 2000);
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
  const hit = swHit(game, ms);
  navigator.vibrate?.(hit ? 20 : [40, 40, 40]);
  update('stopwatch', stopAt(game, ms));
  const face = layer!.querySelector('.sw-dial');
  if (hit) {
    const close = Math.abs(swOff(game, ms)) <= 80;
    boom(face, '#6be5ff', 1.5);
    say(face, close ? '¡CLAVADO!' : '¡DENTRO!', close ? '#ffe27a' : '#fff', 38);
  } else {
    ring(face, '#ff6f78', 130, 5);
    animate(face, [{ transform: 'none' }, { transform: 'translateX(-7px)' }, { transform: 'translateX(7px)' }, { transform: 'translateX(-3px)' }, { transform: 'none' }], { duration: 300 });
  }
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
  // Faster as it grows, so the last rounds have an edge.
  const step = Math.max(430, 680 - (order.length - SQ_START) * 50);
  const lit = step * 0.66;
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
    shards(layer!.querySelector(`[data-sq="${cell}"]`), '#ff6f78', 9);
    return;
  }
  lightCell(cell, true);
  ring(layer!.querySelector(`[data-sq="${cell}"]`), SQ_COLORS[cell], 74, 5);
  if (cleared) {
    say(layer!.querySelector('.sq-board'), ['¡Bien!', '¡Genial!', '¡Tremendo!', '¡Memorión!', '¡Imparable!'][Math.min(4, game.level - SQ_START)], '#ffe27a', 38);
    wave([...layer!.querySelectorAll('.sq-cell')], '#ffe27a', 28);
  }
  sqTimers.push(window.setTimeout(() => lightCell(cell, false), 220));
  if (cleared) sqTimers.push(window.setTimeout(sequencePlay, 950));
}

// ---------- Anagrama ----------

const AN_FLY_MS = 190;
const anSlot = (index: number): HTMLElement | null | undefined => layer?.querySelector<HTMLElement>(`.an-slots > :nth-child(${index + 1})`);

// A letter goes from one place to another: its target stays empty until it lands.
function anagramFly(from: Element | null | undefined, box: DOMRect | undefined, to: Element | null | undefined): void {
  if (!from || !box || !(to instanceof HTMLElement)) return;
  to.classList.add('is-landing');
  fly(layer!, from, box, to.getBoundingClientRect(), { duration: AN_FLY_MS, lift: 18, end: () => to.classList.remove('is-landing') });
}

function anagramType(letter: string, tile?: number): void {
  if (anUi.right !== undefined) anagramNext();
  const game = state.anagram;
  if (!game || isAnagramDone(game) || anUi.error) return;
  const { word, shuffled } = game.words[anagramIndex(game)];
  const place = game.draft.length;
  if (place >= word.length || !hasFreeTile(shuffled, game.draft, letter)) return;
  const typed = typeAnagram(game, letter);
  const taken = tilesOf(shuffled, game.draft, anUi.picks);
  const picks = tilesOf(shuffled, typed.draft, tile === undefined ? taken : [...taken, tile]);
  anUi = { picks };
  const from = layer!.querySelector(`[data-an="${picks[place]}"]`);
  const box = from?.getBoundingClientRect();
  update('anagram', typed);
  anagramFly(from, box, anSlot(place));
  if (typed.draft.length === word.length) anagramCheck();
}

function anagramTile(index: number): void {
  const game = state.anagram;
  if (!game || isAnagramDone(game)) return;
  const letter = game.words[anagramIndex(game)].shuffled[index];
  if (letter) anagramType(letter, index);
}

// Every tile placed: checked as soon as the last one lands. Wrong shakes and the tiles go back; right is on show
// for a moment before the next word.
function anagramCheck(): void {
  clearTimeout(anagramTimer);
  anagramTimer = window.setTimeout(() => {
    const game = state.anagram;
    if (!game || state.last !== 'anagram' || picking) return;
    const result = submitAnagram(game);
    if (result.error === 'short' || result.game === game && !result.error) return;
    if (result.error) {
      anUi = { ...anUi, error: true };
      navigator.vibrate?.([40, 40, 40]);
      renderCurrent();
      anagramTimer = window.setTimeout(() => {
        anUi = {};
        const now = state.anagram;
        if (now && state.last === 'anagram' && !picking) update('anagram', { ...now, draft: '' });
      }, 700);
      return;
    }
    navigator.vibrate?.(20);
    // It counts at once; only the show takes its time.
    state.anagram = result.game;
    persist();
    anUi = { right: game.at };
    renderCurrent();
    wave([...layer!.querySelectorAll('.an-slot')], '#7df5b0');
    pop(layer!.querySelectorAll('.an-dot i')[game.at]);
    if (isAnagramDone(result.game)) finishSoon('anagram', 900, () => { anUi = {}; });
    else anagramTimer = window.setTimeout(anagramNext, prefersReducedMotion() ? 500 : 850);
  }, prefersReducedMotion() ? 0 : AN_FLY_MS + 20);
}

// From the word on show to the next one, its tiles dealt again.
function anagramNext(): void {
  clearTimeout(anagramTimer);
  if (anUi.right === undefined || !state.anagram || isAnagramDone(state.anagram)) return;
  anUi = {};
  if (state.last !== 'anagram' || picking) return;
  renderCurrent();
  anagramDeal();
}

function anagramDeal(): void {
  layer!.querySelectorAll('.an-tile').forEach((tile, i) =>
    animate(tile, [{ transform: 'translateY(26px) rotate(8deg) scale(.8)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 260, delay: i * 26, fill: 'backwards' }));
}

// A tap on a placed letter sends it back to its tile.
function anagramTake(index: number): void {
  const game = state.anagram;
  if (!game || anUi.error || anUi.right !== undefined) return;
  const picks = tilesOf(game.words[anagramIndex(game)].shuffled, game.draft, anUi.picks);
  const from = anSlot(index);
  const box = from?.getBoundingClientRect();
  anUi = { picks: picks.filter((_, i) => i !== index) };
  update('anagram', takeAnagram(game, index));
  anagramFly(from, box, layer!.querySelector(`[data-an="${picks[index]}"]`));
}

function anagramMix(): void {
  const game = state.anagram;
  if (!game || anUi.error || anUi.right !== undefined) return;
  anUi = {};
  update('anagram', mixAnagram(createRng(randomSeed()), game));
  anagramDeal();
}

// Retroceder (one letter) or the bin (every letter) of the word on screen.
function anagramEdit(edit: (game: AnagramGame) => AnagramGame): void {
  const game = state.anagram;
  if (!game || anUi.error || anUi.right !== undefined) return;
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
  if (!isAnagramDone(state.anagram!)) anagramDeal();
}
