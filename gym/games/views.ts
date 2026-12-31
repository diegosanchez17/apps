// Markup of the rest games. Pure: each takes the game plus the screen's passing UI state and returns HTML.

import { escapeHtml } from '../../shared/html';
import { icon, type IconName } from '../../shared/icons';
import { CW_HINTS, solvedWords, wordCells, wordsAt, type CrossWord, type CrosswordGame } from './crossword';
import { hiddenStatus, keyMarks, MAX_GUESSES, scoreGuess, WORD_LENGTH, type HiddenGame } from './hidden';
import { renderKeyboard } from './keyboard';
import { art, ART_CLOTH, goldDumbbell, type ArtName } from './art';
import { isPairsDone, PAIR_NAMES, type PairsGame } from './pairs';
import { LIFT_LIVES, liftStatus, liftZone, type LiftGame } from './lift';
import { BAR_KG, isPlatesDone, PLATES_PASS, platesRight, totalOf, type PlatesGame } from './plates';
import { formatOff, stopwatchStatus, swHit, swOff, SW_TOLERANCE_MS, SW_TRIES, type StopwatchGame } from './stopwatch';
import { roundOrder, SQ_GOAL, SQ_ICONS, SQ_START, sequenceCleared, sequenceStatus, type SequenceGame } from './sequence';
import { AN_PASS, anagramIndex, anagramSolved, isAnagramDone, usedTiles, type AnagramGame } from './anagram';
import { isParkingDone, parkingMoves, PK_EXIT_ROW, PK_SIZE, type ParkingGame } from './parking';
import {
  BD_BENCH, BD_COLORS, BD_NAMES, BD_SEATS, boarded, boardingFront, boardingStatus, type BoardingGame,
} from './boarding';
import { ARCADE_RULES, scoreLabel, type ArcadeGame, type ArcadeId } from './arcade';
import { FL_COLORS, FL_NAMES, flowFilled, flowJoined, isFlowDone, isPathJoined, type FlowGame } from './flow';
import type { GameId } from './state';
import { isWordSearchDone, type Cell, type WordSearchGame } from './wordsearch';

export const GAME_INFO: Record<GameId, { name: string; icon: IconName; blurb: string }> = {
  wordsearch: { name: 'Sopa de letras', icon: 'search', blurb: '10 palabras, en todas direcciones' },
  crossword: { name: 'Mini crucigrama', icon: 'edit', blurb: 'Palabras que se cruzan, 3 pistas' },
  hidden: { name: 'Palabra oculta', icon: 'target', blurb: '5 letras, 5 intentos' },
  pairs: { name: 'Parejas', icon: 'copy', blurb: 'Encuentra las 10 parejas' },
  lift: { name: 'Levanta la barra', icon: 'dumbbell', blurb: 'Toca en la zona verde, 10 reps' },
  plates: { name: 'Cuenta los discos', icon: 'dumbbell', blurb: 'Acierta 6 de 8 barras' },
  stopwatch: { name: 'Cronómetro ciego', icon: 'timer', blurb: 'Páralo a ciegas, ±0,3 s' },
  sequence: { name: 'Secuencia', icon: 'grid', blurb: 'Repite el orden, hasta 8' },
  anagram: { name: 'Anagrama', icon: 'rows', blurb: 'Ordena las letras, 4 de 5' },
  parking: { name: 'Sal del parking', icon: 'car', blurb: 'Abre paso al coche rojo' },
  boarding: { name: 'Todos a bordo', icon: 'bus', blurb: 'Cada persona a su vehículo' },
  flow: { name: 'Conecta colores', icon: 'route', blurb: 'Une las parejas y llena el tablero' },
  lights: { name: 'Apaga los focos', icon: 'star', blurb: 'Apágalos todos, de 5 en 5' },
  slide: { name: 'Desliza y ordena', icon: 'move', blurb: 'Del 1 al 8, con un solo hueco' },
  fit: { name: 'Encaja bloques', icon: 'grid', blurb: 'Llena filas y columnas, 150 puntos' },
  nono: { name: 'Dibujo oculto', icon: 'image', blurb: 'Rellena según las pistas' },
  crowns: { name: 'Coronas', icon: 'medal', blurb: 'Una por fila, columna y color' },
  stack: { name: 'Torre de discos', icon: 'plate', blurb: 'Apila sin fallar, 12 discos' },
  merge: { name: 'Fusiona pesos', icon: 'sparkle', blurb: 'Junta discos iguales, 150 puntos' },
  rope: { name: 'Comba infinita', icon: 'rope', blurb: 'Salta a tiempo, 25 puntos' },
  sprint: { name: 'Sprint', icon: 'shoe', blurb: 'Esquiva y corre, 400 m' },
  munch: { name: 'Comecocos', icon: 'kettlebell', blurb: 'Limpia el laberinto, 120 puntos' },
};

// Each game's colour, for the picker and the steps of the day.
export const GAME_COLOR: Record<GameId, string> = {
  wordsearch: '#3d7dca',
  crossword: '#8b5cf6',
  hidden: '#f59e0b',
  pairs: '#e8559a',
  lift: '#16a34a',
  plates: '#ef4444',
  stopwatch: '#0891b2',
  sequence: '#f97316',
  anagram: '#b45309',
  parking: '#4f6b8a',
  boarding: '#0d9488',
  flow: '#65a30d',
  lights: '#4338ca',
  slide: '#059669',
  fit: '#be123c',
  nono: '#c026d3',
  crowns: '#ca8a04',
  stack: '#ea580c',
  merge: '#db2777',
  rope: '#0284c7',
  sprint: '#dc2626',
  munch: '#4f46e5',
};

const done = (title: string, detail = ''): string => `
  <div class="g-done" role="status">
    <strong>${escapeHtml(title)}</strong>${detail ? `<span>${escapeHtml(detail)}</span>` : ''}
    <button type="button" class="btn btn-finish g-again" data-g="again">Otra</button>
  </div>`;

// ---------- Sopa de letras ----------

export interface WordSearchUi { start?: Cell; preview?: Cell[]; miss?: boolean }

const center = ([r, c]: Cell): [number, number] => [c * 10 + 5, r * 10 + 5];

function capsule(cells: Cell[], className: string, color = ''): string {
  const [x1, y1] = center(cells[0]);
  const [x2, y2] = center(cells.at(-1)!);
  return `<line class="${className}" ${color ? `style="--c:${color}"` : ''} x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" />`;
}

export function wordSearchProgress(game: WordSearchGame): string {
  return `${game.found.length}/${game.words.length}`;
}

// One colour per word, light enough for the dark letters on it.
export const WS_COLORS = ['#ffd84d', '#6ee7a0', '#7cc8ff', '#ff9ec4', '#ffb26b', '#c9a7ff', '#5fe3d6', '#ff9a8f', '#d3ee6a', '#a9b8ff'];
const wsColor = (index: number): string => WS_COLORS[index % WS_COLORS.length];

export const wordBubble = (letters: string, miss = false): string =>
  letters ? `<b class="${miss ? 'is-miss' : ''}">${letters}</b>` : '<span>Desliza el dedo sobre una palabra</span>';

export function renderWordSearch(game: WordSearchGame, ui: WordSearchUi): string {
  const size = game.size;
  const found = game.found.map((index) => capsule(game.words[index].cells, 'ws-found', wsColor(index)));
  const preview = ui.preview?.length ? capsule(ui.preview, `ws-pick ${ui.miss ? 'is-miss' : ''}`) : '';
  // Letters inside a found word turn dark on its colour, so the solved ones read at a glance.
  const lit = new Set(game.found.flatMap((index) => game.words[index].cells.map(([r, c]) => `${r},${c}`)));
  const cells = game.grid.flatMap((row, r) => [...row].map((letter, c) =>
    `<span class="ws-cell ${lit.has(`${r},${c}`) ? 'is-lit' : ''}" data-r="${r}" data-c="${c}">${letter}</span>`)).join('');
  const list = game.words.map((word, index) => game.found.includes(index)
    ? `<li class="is-found" style="--c:${wsColor(index)}">${icon('check')}<span>${word.word}</span></li>`
    : `<li><span>${word.word}</span></li>`).join('');
  return `
    <div class="ws" style="--n:${size}">
      ${isWordSearchDone(game) ? '' : `<p class="ws-bubble" aria-hidden="true">${wordBubble('')}</p>`}
      <div class="ws-frame">
        <div class="ws-board" data-ws-board aria-label="Sopa de letras: toca la primera y la última letra de una palabra, o arrastra">
          <svg class="ws-marks" viewBox="0 0 ${size * 10} ${size * 10}" aria-hidden="true">${found.join('')}${preview}</svg>
          <div class="ws-grid">${cells}</div>
        </div>
      </div>
      <ul class="ws-words" aria-label="Palabras">${list}</ul>
      ${isWordSearchDone(game) ? done('¡Todas encontradas!') : ''}
    </div>`;
}

// ---------- Mini crucigrama ----------

export interface CrosswordUi { row: number; col: number; dir: 'across' | 'down'; wrong?: string[] }

export function activeWord(game: CrosswordGame, ui: CrosswordUi): CrossWord | undefined {
  const words = wordsAt(game, ui.row, ui.col);
  return words.find((word) => word.dir === ui.dir) ?? words[0];
}

export function crosswordProgress(game: CrosswordGame): string {
  const complete = game.words.filter((word) => wordCells(word).every(([r, c], i) => game.entries[`${r},${c}`] === word.word[i])).length;
  return `${complete}/${game.words.length}`;
}

export function renderCrossword(game: CrosswordGame, ui: CrosswordUi, finished: boolean): string {
  const active = activeWord(game, ui);
  const activeKeys = new Set(active ? wordCells(active).map(([r, c]) => `${r},${c}`) : []);
  const numbers = new Map(game.words.map((word) => [`${word.row},${word.col}`, word.number]));
  const wrong = new Set(ui.wrong ?? []);
  const right = new Set([...solvedWords(game)].flatMap((index) => wordCells(game.words[index]).map(([r, c]) => `${r},${c}`)));
  const cells: string[] = [];
  for (let r = 0; r < game.rows; r++) {
    for (let c = 0; c < game.cols; c++) {
      const cellKey = `${r},${c}`;
      if (!wordsAt(game, r, c).length) { cells.push('<span class="cw-void"></span>'); continue; }
      const classes = [
        'cw-cell',
        activeKeys.has(cellKey) ? 'in-word' : '',
        r === ui.row && c === ui.col && !finished ? 'is-active' : '',
        right.has(cellKey) ? 'is-right' : '',
        wrong.has(cellKey) ? 'is-wrong' : '',
        game.revealed.includes(cellKey) ? 'is-revealed' : '',
      ].join(' ');
      const number = numbers.get(cellKey);
      cells.push(`<button type="button" class="${classes}" data-cell="${cellKey}" aria-label="Casilla ${r + 1}, ${c + 1}">
        ${number ? `<small>${number}</small>` : ''}${game.entries[cellKey] ?? ''}</button>`);
    }
  }
  const clue = active
    ? `<b class="cw-dir">${active.number} ${active.dir === 'across' ? 'horizontal' : 'vertical'}</b> ${escapeHtml(active.clue)} <span class="cw-len">(${active.word.length})</span>`
    : '';
  return `
    <div class="cw">
      <div class="cw-board"><div class="cw-grid" style="--rows:${game.rows};--cols:${game.cols}">${cells.join('')}</div></div>
      ${finished ? done('¡Resuelto!') : `
        <div class="cw-clue">
          <button type="button" class="cw-step" data-g="cw-prev" aria-label="Pista anterior">${icon('back')}</button>
          <p aria-live="polite">${clue}</p>
          <button type="button" class="cw-step cw-next" data-g="cw-next" aria-label="Pista siguiente">${icon('back')}</button>
        </div>
        <div class="g-actions">
          <button type="button" class="btn-ghost" data-g="cw-check">Comprobar</button>
          <button type="button" class="btn-ghost" data-g="cw-reveal" ${game.revealed.length >= CW_HINTS ? 'disabled' : ''}>Pista · ${CW_HINTS - Math.min(CW_HINTS, game.revealed.length)}</button>
        </div>
        ${renderKeyboard({ enter: false })}`}
    </div>`;
}

// ---------- Palabra oculta ----------

// `revealRow`: the try just sent, whose tiles are turning over; the keys and the result wait for them.
export interface HiddenUi { error?: string; revealRow?: number }

// The try in progress while playing; once over, the tries it took.
export function hiddenProgress(game: HiddenGame): string {
  const used = hiddenStatus(game) === 'playing' ? game.guesses.length + 1 : game.guesses.length;
  return `${used}/${MAX_GUESSES}`;
}

export function renderHidden(game: HiddenGame, ui: HiddenUi): string {
  const status = hiddenStatus(game);
  const rows: string[] = [];
  for (let i = 0; i < MAX_GUESSES; i++) {
    const guess = game.guesses[i];
    const current = i === game.guesses.length && status === 'playing';
    const letters = guess ?? (current ? game.draft : '');
    const marks = guess ? scoreGuess(game.answer, guess) : [];
    const tiles = Array.from({ length: WORD_LENGTH }, (_, k) => {
      const letter = letters[k] ?? '';
      const mark = marks[k] ? `is-${marks[k]}` : letter ? 'is-typed' : '';
      return `<span class="hw-tile ${mark}" style="--k:${k}" data-l="${letter}">${letter}</span>`;
    }).join('');
    const label = guess ? `${guess}: ${marks.map((m) => ({ hit: 'bien', present: 'en otro sitio', miss: 'no está' })[m]).join(', ')}` : '';
    rows.push(`<div class="hw-row ${current ? 'is-current' : ''} ${current && ui.error ? 'is-shake' : ''} ${ui.revealRow === i ? 'is-reveal' : ''}"
      ${label ? `aria-label="${label}"` : ''}>${tiles}</div>`);
  }
  const turning = ui.revealRow !== undefined;
  const end = turning ? '' : status === 'won' ? done(`¡Era ${game.answer}!`, `En ${game.guesses.length} ${game.guesses.length === 1 ? 'intento' : 'intentos'}`)
    : status === 'lost' ? done(`Era ${game.answer}`, 'No cuenta para el bloque: prueba con otra palabra') : '';
  return `
    <div class="hw">
      <div class="g-board hw-frame"><div class="hw-board">${rows.join('')}</div></div>
      <p class="hw-msg" aria-live="polite">${ui.error ? escapeHtml(ui.error) : ''}</p>
      ${end || renderKeyboard({ marks: keyMarks(turning ? { ...game, guesses: game.guesses.slice(0, -1) } : game) })}
    </div>`;
}

// ---------- Parejas ----------

export function pairsProgress(game: PairsGame): string {
  return `${game.matched.length / 2}/${game.cards.length / 2}`;
}

// Each picture has a cloth of its own, always the same: another way to remember where it was.
export const pairColor = (name: string): string => ART_CLOTH[name as ArtName];

export const pairsMoves = (moves: number, streak = 0): string =>
  `<b>${moves}</b> ${moves === 1 ? 'jugada' : 'jugadas'}${streak > 1 ? ` <em>Racha ×${streak}</em>` : ''}`;

export function renderPairs(game: PairsGame): string {
  const cards = game.cards.map((name, index) => {
    const up = game.open.includes(index) || game.matched.includes(index);
    const matched = game.matched.includes(index);
    return `
      <button type="button" class="pr-card ${up ? 'is-up' : ''} ${matched ? 'is-matched' : ''}" data-card="${index}" style="--c:${pairColor(name)};--i:${index}"
              aria-label="${up ? `Carta ${index + 1}: ${PAIR_NAMES[name as ArtName]}` : `Carta ${index + 1}, boca abajo`}" ${matched ? 'aria-disabled="true"' : ''}>
        <span class="pr-inner"><span class="pr-back">${goldDumbbell()}</span><span class="pr-front">${art(name as ArtName)}</span></span>
      </button>`;
  }).join('');
  return `
    <div class="pr">
      <div class="g-board pr-board"><div class="pr-grid">${cards}</div></div>
      ${isPairsDone(game) ? done(`¡${game.cards.length / 2} parejas en ${game.moves} jugadas!`) : `<p class="pr-moves">${pairsMoves(game.moves)}</p>`}
    </div>`;
}

// ---------- Levanta la barra ----------

// The heart of the green zone, as a share of its width to each side: a tap there is a perfect rep.
export const LIFT_CORE = 0.16;

export function liftProgress(game: LiftGame): string {
  return `Rep ${Math.min(game.reps, game.zones.length)}/${game.zones.length}`;
}

// The marker's place is set by the screen every frame (--p, 0–1 across the gauge); this draws the gauge,
// its green zone, the reps and the lives.
export function renderLift(game: LiftGame, flash: '' | 'hit' | 'miss' = ''): string {
  const status = liftStatus(game);
  const zone = liftZone(game);
  const reps = Math.min(game.reps, game.zones.length);
  // Gauge: a half ring over the pivot (120, 128); p = 0 is the left end, 1 the right end.
  const at = (p: number, r: number): string => {
    const rad = ((p * 180 - 90) * Math.PI) / 180;
    return `${(120 + r * Math.sin(rad)).toFixed(2)} ${(128 - r * Math.cos(rad)).toFixed(2)}`;
  };
  const ring = (from: number, to: number, r: number): string => `M${at(from, r)} A${r} ${r} 0 0 1 ${at(to, r)}`;
  const from = Math.max(0, zone.center - zone.width / 2);
  const to = Math.min(1, zone.center + zone.width / 2);
  const plates = Array.from({ length: game.zones.length }, (_, i) =>
    `<i class="${i < reps ? 'is-on' : i === reps && status === 'playing' ? 'is-now' : ''}"></i>`).join('');
  // The lifter, seen from the front: crouched over the bar between reps, up with it on each one (games.css moves
  // the two halves). The bar gets one more plate a side every 3 reps.
  const perSide = 1 + Math.floor(reps / 3);
  const PLATES = [[36, '#e5383b'], [32, '#2f6fe0'], [27, '#f2b705'], [22, '#23a455']] as const;
  const plate = (i: number, dir: 1 | -1): string => {
    const [h, fill] = PLATES[Math.min(i, PLATES.length - 1)];
    const x = dir === 1 ? 177 + i * 8 : 56 - i * 8;
    return `<rect x="${x}" y="${90 - h / 2}" width="7" height="${h}" rx="2.2" fill="${fill}"/><rect class="lf-shine" x="${x}" y="${90 - h / 2}" width="7" height="${h}" rx="2.2"/>`;
  };
  const lifter = `
    <ellipse class="lf-shadow" cx="120" cy="128" rx="62" ry="4.500"/>
    <g class="lf-legs">
      <path class="lf-short" d="M107 86 h26 l5 20 h-14 l-4 -9 l-4 9 h-14 z"/>
      <path class="lf-skin" d="M103 104 h12 l-1 18 h-9 z M125 104 h12 l-2 18 h-9 z"/>
      <path class="lf-shoe" d="M100 121 h15 v6 h-17 q0 -4 2 -6 z M125 121 h15 q2 2 2 6 h-17 z"/>
    </g>
    <g class="lf-body">
      <path class="lf-skin" d="M116 50 h8 v9 h-8 z"/>
      <path class="lf-top-w" d="M104 59 q16 -5 32 0 l-2 30 h-28 z"/>
      <path class="lf-belt" d="M106 82 h28 v7 h-28 z"/><rect class="lf-buckle" x="116" y="82.500" width="8" height="6" rx="1.500"/>
      <circle class="lf-skin" cx="120" cy="43" r="9.500"/><path class="lf-hair" d="M110 42 q0 -11 10 -11 t10 11 q-3 -5 -10 -5 t-10 5 z"/><path class="lf-band" d="M110.600 40 q9.400 -4 18.800 0 v3 q-9.400 -4 -18.800 0 z"/>
      <path class="lf-face" d="M116 45 h.01 M124 45 h.01"/><path class="lf-mouth" d="M117.500 48.700 q2.500 1.200 5 0"/>
      <rect class="lf-steel" x="26" y="88" width="188" height="4.500" rx="2.200"/>
      <rect class="lf-collar" x="171" y="84" width="5" height="12" rx="1.500"/><rect class="lf-collar" x="64" y="84" width="5" height="12" rx="1.500"/>
      ${Array.from({ length: perSide }, (_, i) => plate(i, 1) + plate(i, -1)).join('')}
      <path class="lf-arm" d="M105 63 L95 88 M135 63 L145 88"/>
      <circle class="lf-fist" cx="94.500" cy="90" r="5"/><circle class="lf-fist" cx="145.500" cy="90" r="5"/>
    </g>`;
  const hearts = Array.from({ length: LIFT_LIVES }, (_, i) =>
    `<svg viewBox="0 0 24 24" class="${i < LIFT_LIVES - game.misses ? 'is-on' : ''}"><path d="M12 20.5s-7.5-4.6-7.5-10.2A4.3 4.3 0 0 1 12 7.6a4.3 4.3 0 0 1 7.5 2.7c0 5.6-7.5 10.2-7.5 10.2Z"/></svg>`).join('');
  const end = status === 'won' ? done('¡10 repeticiones!', game.misses ? `Con ${game.misses} ${game.misses === 1 ? 'fallo' : 'fallos'}` : 'Sin un fallo')
    : status === 'lost' ? done(`${game.reps} ${game.reps === 1 ? 'repetición' : 'repeticiones'}`, 'Tres fallos: no cuenta para el bloque') : '';
  return `
    <div class="lf ${flash ? `is-${flash}` : ''} ${status === 'won' ? 'is-won' : ''}">
      <div class="lf-top">
        <span class="lf-reps"><b>${reps}</b>/${game.zones.length}<span class="lf-plates" aria-hidden="true">${plates}</span></span>
        <span class="lf-lives" role="img" aria-label="${LIFT_LIVES - game.misses} de ${LIFT_LIVES} vidas">${hearts}</span>
      </div>
      <button type="button" class="lf-meter" data-g="lift" aria-label="Repetición ${reps} de ${game.zones.length}. Levantar: toca cuando la aguja esté en la zona verde" ${status !== 'playing' ? 'disabled' : ''}>
        <svg viewBox="-4 0 248 136" aria-hidden="true">
          <path class="lf-rim" d="${ring(0, 1, 110)}"/>
          <path class="lf-track" d="${ring(0, 1, 110)}"/>
          <path class="lf-zone" d="${ring(from, to, 110)}"/>
          <path class="lf-core" d="${ring(zone.center - zone.width * LIFT_CORE, zone.center + zone.width * LIFT_CORE, 110)}"/>
          <path class="lf-floor" d="M8 128 H232"/>
          ${lifter}
          <g class="lf-mark"><path class="lf-mark-glow" d="M120 4 V34"/><path class="lf-mark-line" d="M120 5 V33"/></g>
        </svg>
      </button>
      ${end || `<button type="button" class="btn lf-go" data-g="lift">${icon('dumbbell')} Levantar</button>
      <p class="lf-hint">Toca cuando la luz pase por el verde</p>`}
    </div>`;
}

// ---------- Cuenta los discos ----------

export interface PlatesUi { showing?: number }

export function platesProgress(game: PlatesGame): string {
  return `Barra ${Math.min(game.picks.length + 1, game.rounds.length)}/${game.rounds.length}`;
}

// Competition colours; `dark` is the edge and the shade of each.
const PLATE_LOOK: Record<string, { h: number; w: number; fill: string; dark: string; ink: string }> = {
  '25': { h: 96, w: 17, fill: '#ee3b34', dark: '#8d120f', ink: '#fff' },
  '20': { h: 90, w: 16, fill: '#2f7bf0', dark: '#10398a', ink: '#fff' },
  '15': { h: 80, w: 15, fill: '#ffc61a', dark: '#a16d00', ink: '#1a1200' },
  '10': { h: 69, w: 14.5, fill: '#2fba62', dark: '#0d6530', ink: '#fff' },
  '5': { h: 55, w: 13.5, fill: '#fbf8f0', dark: '#9d978a', ink: '#1a1a1a' },
  '2.5': { h: 45, w: 13, fill: '#e0564a', dark: '#7e1d16', ink: '#fff' },
  '1.25': { h: 38, w: 12.5, fill: '#c3cad3', dark: '#697383', ink: '#1a1a1a' },
};

const kgText = (kg: number): string => String(kg).replace('.', ',');

// A full bar: grip in the middle, the same plates on both sleeves, heaviest against the collar.
// Each plate carries its weight inside, written along it, so labels never collide or get cut.
function barbell(side: readonly number[]): string {
  const mid = 150;
  const cy = 58;
  const plates = (dir: 1 | -1): string => {
    let x = mid + dir * 46;
    return side.map((kg, i) => {
      const look = PLATE_LOOK[String(kg)];
      const left = dir === 1 ? x : x - look.w;
      x += dir * (look.w + 1.5);
      const tx = left + look.w / 2;
      const box = `x="${left}" y="${cy - look.h / 2}" width="${look.w}" height="${look.h}" rx="3.500"`;
      return `<g class="pl-load" style="--d:${dir};--i:${i}"><rect ${box} fill="${look.fill}"/><rect ${box} fill="url(#pl-shade)"/><rect ${box} fill="none" stroke="${look.dark}" stroke-width="1.200"/>
        <text x="${tx}" y="${cy}" transform="rotate(-90 ${tx} ${cy})" class="pl-kg" fill="${look.ink}">${kgText(kg)}</text></g>`;
    }).join('');
  };
  return `
    <svg class="pl-bar" viewBox="0 0 300 132" role="img" aria-label="Barra con ${side.map(kgText).join(', ')} kilos en cada lado">
      <defs>
        <linearGradient id="pl-shade" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#000" stop-opacity=".34"/><stop offset=".2" stop-color="#fff" stop-opacity=".42"/><stop offset=".36" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".5"/></linearGradient>
        <linearGradient id="pl-chrome" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#8b95a5"/><stop offset=".35" stop-color="#fff"/><stop offset=".6" stop-color="#a7b0be"/><stop offset="1" stop-color="#4e5766"/></linearGradient>
        <linearGradient id="pl-wood" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#d89a5c"/><stop offset="1" stop-color="#7a4520"/></linearGradient>
      </defs>
      <path d="M22 110 H278 L298 128 H2 Z" fill="url(#pl-wood)"/><path d="M2 128 H298 V132 H2 Z" fill="#4f2a11"/>
      <ellipse cx="${mid}" cy="113" rx="122" ry="4" fill="#000" opacity=".34"/>
      <path d="M${mid - 27} 110 V${cy + 5} M${mid + 27} 110 V${cy + 5}" class="pl-stand"/>
      <rect x="3" y="${cy - 4.500}" width="${mid - 45}" height="9" rx="3" fill="url(#pl-chrome)"/><rect x="${mid + 42}" y="${cy - 4.500}" width="${mid - 45}" height="9" rx="3" fill="url(#pl-chrome)"/>
      <rect x="${mid - 44}" y="${cy - 3}" width="88" height="6" fill="url(#pl-chrome)"/>
      <rect x="${mid - 45}" y="${cy - 11}" width="5" height="22" rx="1.800" fill="url(#pl-chrome)"/><rect x="${mid + 40}" y="${cy - 11}" width="5" height="22" rx="1.800" fill="url(#pl-chrome)"/>
      ${plates(1)}${plates(-1)}
      <text x="${mid}" y="${cy + 26}" class="pl-grip">Barra ${BAR_KG} kg</text>
    </svg>`;
}

export function renderPlates(game: PlatesGame, ui: PlatesUi): string {
  const finished = isPlatesDone(game);
  // Right after an answer the bar just answered stays a moment, marked right or wrong.
  const index = ui.showing ?? Math.min(game.picks.length, game.rounds.length - 1);
  const round = game.rounds[index];
  const answered = ui.showing !== undefined || finished ? game.picks[index] : undefined;
  const right = totalOf(round.side);
  const options = round.options.map((kg) => {
    const state = answered === undefined ? '' : kg === right ? 'is-right' : kg === answered ? 'is-wrong' : 'is-off';
    return `<button type="button" class="pl-opt ${state}" data-kg="${kg}" ${answered !== undefined ? 'disabled' : ''}>${String(kg).replace('.', ',')}<small>kg</small></button>`;
  }).join('');
  const score = platesRight(game);
  const end = finished && ui.showing === undefined
    ? (score >= Math.min(PLATES_PASS, game.rounds.length)
      ? done(`¡${score} de ${game.rounds.length} bien!`, score === game.rounds.length ? 'Ni un kilo de más' : 'Barra + discos de los dos lados')
      : done(`${score} de ${game.rounds.length}`, `Necesitas ${PLATES_PASS} para que cuente: barra + discos de los dos lados`))
    : '';
  return `
    <div class="pl">
      <div class="g-board pl-board">${barbell(round.side)}</div>
      <p class="pl-ask" aria-live="polite">${answered === undefined ? '¿Cuántos kilos hay en total?'
        : `Barra ${BAR_KG} + 2 × ${kgText((right - BAR_KG) / 2)} = <b>${kgText(right)} kg</b>`}</p>
      <div class="pl-opts" role="group" aria-label="Total">${options}</div>
      <p class="pl-dots" aria-hidden="true">${game.rounds.map((r, i) => {
        const kg = game.picks[i];
        return `<i class="${kg === undefined ? '' : kg === totalOf(r.side) ? 'is-right' : 'is-wrong'}"></i>`;
      }).join('')}</p>
      ${end}
    </div>`;
}

// ---------- Cronómetro ciego ----------

export interface StopwatchUi { running?: boolean }

export const swSeconds = (ms: number): string => (ms / 1000).toFixed(2).replace('.', ',');

// The dial is a 15-second face: the hand turns once every 15 s.
export const SW_DIAL_MS = 15_000;
export const swAngle = (ms: number): number => (ms / SW_DIAL_MS) * 360;

export function stopwatchProgress(game: StopwatchGame): string {
  const playing = stopwatchStatus(game) === 'playing';
  return `Intento ${Math.min(game.tries.length + (playing ? 1 : 0), SW_TRIES)}/${SW_TRIES}`;
}

const polar = (deg: number, r: number): [number, number] => {
  const rad = (deg * Math.PI) / 180;
  return [100 + r * Math.sin(rad), 100 - r * Math.cos(rad)];
};

const arc = (from: number, to: number, r: number): string => {
  const [a, b] = from <= to ? [from, to] : [to, from];
  const [x1, y1] = polar(a, r);
  const [x2, y2] = polar(b, r);
  return `M${x1.toFixed(2)} ${y1.toFixed(2)} A${r} ${r} 0 ${b - a > 180 ? 1 : 0} 1 ${x2.toFixed(2)} ${y2.toFixed(2)}`;
};

function dial(game: StopwatchGame, last: number | undefined): string {
  const target = game.target * 1000;
  const ticks = Array.from({ length: 60 }, (_, i) => {
    const major = i % 4 === 0;
    const [x1, y1] = polar(i * 6, major ? 74 : 79);
    const [x2, y2] = polar(i * 6, 85);
    return `<line class="sw-tick ${major ? 'is-major' : ''}" x1="${x1.toFixed(2)}" y1="${y1.toFixed(2)}" x2="${x2.toFixed(2)}" y2="${y2.toFixed(2)}"/>`;
  }).join('');
  const numbers = [...new Set([0, 3, 6, 9, 12, game.target])].map((s) => {
    const [x, y] = polar(swAngle(s * 1000), s === game.target ? 54 : 60);
    return `<text class="sw-num ${s === game.target ? 'is-target' : ''}" x="${x.toFixed(2)}" y="${y.toFixed(2)}">${s}</text>`;
  }).join('');
  // Earlier tries stay on the face as dots: where they stopped, green or red.
  const marks = game.tries.slice(0, -1).map((ms) => {
    const [x, y] = polar(swAngle(ms), 92);
    return `<circle class="sw-try ${swHit(game, ms) ? 'is-right' : 'is-wrong'}" cx="${x.toFixed(2)}" cy="${y.toFixed(2)}" r="3.2"/>`;
  }).join('');
  const zone = arc(swAngle(target - SW_TOLERANCE_MS), swAngle(target + SW_TOLERANCE_MS), 80);
  const miss = last !== undefined && !swHit(game, last) ? `<path class="sw-gap" d="${arc(swAngle(target), swAngle(last), 80)}"/>` : '';
  const hand = last !== undefined ? swAngle(last) : 0;
  return `
    <svg class="sw-svg" viewBox="-10 -10 220 220" aria-hidden="true">
      <defs>
        <linearGradient id="sw-metal" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff"/><stop offset=".3" stop-color="#93a3b3"/><stop offset=".52" stop-color="#eef4f8"/><stop offset=".78" stop-color="#5a6978"/><stop offset="1" stop-color="#c9d5df"/></linearGradient>
        <radialGradient id="sw-face" cx=".5" cy=".36" r=".75"><stop offset="0" stop-color="#0f3a48"/><stop offset="1" stop-color="#020d12"/></radialGradient>
      </defs>
      <circle cx="100" cy="100" r="108" fill="url(#sw-metal)"/><circle cx="100" cy="100" r="101" fill="#3b4855"/><circle class="sw-rim" cx="100" cy="100" r="98" fill="url(#sw-face)"/>
      ${ticks}${numbers}
      <path class="sw-zone" d="${zone}"/>
      ${miss}${marks}
      <g class="sw-hand" style="--a:${hand}deg"><path d="M98.300 118 L99.200 22 h1.600 L101.700 118 Z"/><circle cx="100" cy="100" r="6.500"/></g>
      <path class="sw-glass" d="M22 78 A82 82 0 0 1 152 32 Q92 40 22 78 Z"/>
    </svg>`;
}

// The running hand and time are moved by the screen each frame; both go blind after SW_VISIBLE_MS.
export function renderStopwatch(game: StopwatchGame, ui: StopwatchUi): string {
  const status = stopwatchStatus(game);
  const last = ui.running ? undefined : game.tries.at(-1);
  const hit = game.tries.find((ms) => swHit(game, ms));
  const end = status === 'won' ? done(`¡${swSeconds(hit!)} s!`, `A ${formatOff(swOff(game, hit!)).replace(/^[+−]/, '')} de los ${game.target} s`)
    : status === 'lost' ? done('No ha entrado', `Hay que quedarse a ±${swSeconds(SW_TOLERANCE_MS)} s para que cuente`) : '';
  const verdict = last === undefined ? '' : swHit(game, last) ? 'is-right' : 'is-wrong';
  const tries = Array.from({ length: SW_TRIES }, (_, i) => {
    const ms = game.tries[i];
    return `<i class="${ms === undefined ? '' : swHit(game, ms) ? 'is-right' : 'is-wrong'}"></i>`;
  }).join('');
  return `
    <div class="sw ${ui.running ? 'is-running' : ''} ${verdict}">
      <button type="button" class="sw-dial" data-g="sw" ${status !== 'playing' ? 'disabled' : ''}
              aria-label="${ui.running ? 'Parar el cronómetro' : 'Arrancar el cronómetro'}">
        <span class="sw-crown" aria-hidden="true"></span>
        ${dial(game, last)}
      </button>
      <p class="sw-read" aria-live="polite">
        <span class="sw-time">${last !== undefined ? swSeconds(last) : '0,00'}</span><small>s</small>
        <span class="sw-sub">${last !== undefined ? formatOff(swOff(game, last)) : `Objetivo ${game.target},00 s`}</span>
      </p>
      <p class="pl-dots sw-tries" aria-label="${game.tries.length} de ${SW_TRIES} intentos">${tries}</p>
      ${end || `<button type="button" class="btn lf-go sw-go" data-g="sw">${ui.running ? 'Parar' : game.tries.length ? 'Otra vez' : 'Empezar'}</button>
      <p class="lf-hint">${ui.running ? 'Ya no lo ves: cuenta tú y para en el verde' : `Para en ${game.target} s. A los 2 s se oculta`}</p>`}
    </div>`;
}

// ---------- Secuencia ----------

export interface SequenceUi { watching?: boolean }

export const SQ_COLORS = ['#ff4d4d', '#ffb21a', '#2fd36b', '#17c5e0', '#4b8dff', '#a56bff', '#ff5fb0', '#ff7f32', '#d9e2f2'];
const SQ_ROUNDS = SQ_GOAL - SQ_START + 1;

export function sequenceProgress(game: SequenceGame): string {
  return `Ronda ${Math.min(sequenceCleared(game) + 1, SQ_ROUNDS)}/${SQ_ROUNDS}`;
}

export function renderSequence(game: SequenceGame, ui: SequenceUi): string {
  const status = sequenceStatus(game);
  const length = roundOrder(game).length;
  const cells = SQ_ICONS.map((name, i) => `
    <button type="button" class="sq-cell" data-sq="${i}" style="--c:${SQ_COLORS[i]}" aria-label="${PAIR_NAMES[name]}"
            ${ui.watching || status !== 'playing' ? 'disabled' : ''}>${art(name)}</button>`).join('');
  const end = status === 'won' ? done(`¡Secuencia de ${SQ_GOAL}!`, 'Memoria de acero')
    : status === 'lost' ? done(sequenceCleared(game) ? `Llegaste a ${length - 1}` : 'Fallo a la primera', `Hay que llegar a ${SQ_GOAL} para que cuente`) : '';
  const say = status !== 'playing' ? '' : ui.watching ? `Mira · ${length} pasos` : 'Tu turno';
  // One pip per step of this round: they fill as you repeat it.
  const pips = status !== 'playing' ? '' : Array.from({ length }, (_, i) =>
    `<i class="${!ui.watching && i < game.input.length ? 'is-on' : ''}"></i>`).join('');
  return `
    <div class="sq ${ui.watching ? 'is-watching' : ''}">
      <div class="sq-head" aria-live="polite">${say ? `<span class="sq-say">${say}</span><span class="sq-pips" aria-label="${game.input.length} de ${length}">${pips}</span>` : ''}</div>
      <div class="g-board sq-board"><div class="sq-grid">${cells}</div></div>
      ${end}
    </div>`;
}

// ---------- Anagrama ----------

// `picks`: the tile each typed letter came from. `right`: the word just solved, on show before the next one.
export interface AnagramUi { error?: boolean; picks?: number[]; right?: number }

export function anagramProgress(game: AnagramGame): string {
  return isAnagramDone(game) ? `${anagramSolved(game)} de ${game.words.length}` : `Palabra ${anagramIndex(game) + 1}/${game.words.length}`;
}

export function renderAnagram(game: AnagramGame, ui: AnagramUi): string {
  const finished = isAnagramDone(game) && ui.right === undefined;
  const at = ui.right ?? anagramIndex(game);
  // One dot per word: solved in green, left unsolved in red at the end; while playing each one jumps to its word.
  const dots = `<p class="pl-dots an-dots">${game.words.map((_, i) => {
    const state = game.solved[i] ? 'is-right' : finished ? 'is-wrong' : '';
    const label = `Palabra ${i + 1}${game.solved[i] ? ', resuelta' : ''}`;
    return finished ? `<i class="${state}"></i>`
      : `<button type="button" class="an-dot ${state} ${i === at ? 'is-at' : ''}" data-an-go="${i}" aria-label="${label}" ${i === at ? 'aria-current="true"' : ''}><i class="${state}"></i></button>`;
  }).join('')}</p>`;
  if (finished) {
    const solved = anagramSolved(game);
    const missed = game.words.filter((_, i) => !game.solved[i]).map((w) => w.word);
    const detail = missed.length ? `${missed.length === 1 ? 'Era' : 'Eran'} ${missed.join(', ')}` : 'Todas resueltas';
    return `<div class="an">${dots}${solved >= Math.min(AN_PASS, game.words.length)
      ? done(`¡${solved} de ${game.words.length}!`, detail)
      : done(`${solved} de ${game.words.length}`, `Necesitas ${AN_PASS} para que cuente · ${detail}`)}</div>`;
  }
  const { word, shuffled } = game.words[at];
  const solvedHere = game.solved[at];
  const shown = solvedHere ? word : game.draft;
  const used = solvedHere ? [...shuffled].map(() => true) : usedTiles(shuffled, game.draft, ui.picks);
  const tiles = [...shuffled].map((letter, i) =>
    `<button type="button" class="an-tile" data-an="${i}" ${used[i] || ui.error ? 'disabled' : ''} aria-label="${letter}">${letter}</button>`).join('');
  const slots = Array.from({ length: word.length }, (_, i) => shown[i]
    ? `<button type="button" class="an-slot is-on" data-an-slot="${i}" ${ui.error || solvedHere ? 'disabled' : ''} aria-label="Quitar ${shown[i]}">${shown[i]}</button>`
    : '<span class="an-slot"></span>').join('');
  const label = ui.error ? '<span class="an-no">No es esa</span>' : solvedHere ? '<span class="an-yes">¡Resuelta!</span>' : 'Ordena las letras';
  const canEdit = !!game.draft && !ui.error && !solvedHere;
  return `
    <div class="an">
      <div class="g-board an-board">
        <div class="an-nav">
          <button type="button" class="g-icon" data-g="an-prev" aria-label="Palabra anterior">${icon('back')}</button>
          <p class="an-label" aria-live="polite">${label}</p>
          <button type="button" class="g-icon" data-g="an-next" aria-label="Palabra siguiente">${icon('chevron')}</button>
        </div>
        <div class="an-slots ${ui.error ? 'is-shake' : ''} ${solvedHere ? 'is-solved' : ''}" style="--n:${word.length}" aria-label="${shown || 'Vacío'}">${slots}</div>
      </div>
      <div class="an-tiles" style="--n:${word.length}">${tiles}</div>
      <div class="an-actions">
        <button type="button" class="btn-ghost an-icon" data-g="an-mix" ${solvedHere || ui.error ? 'disabled' : ''} aria-label="Mezclar las letras" title="Mezclar">${icon('swap')}</button>
        <button type="button" class="btn-ghost an-icon" data-g="an-back" ${canEdit ? '' : 'disabled'} aria-label="Borrar letra">${icon('backspace')}</button>
        <button type="button" class="btn-ghost an-icon an-clear" data-g="an-clear" ${canEdit ? '' : 'disabled'} aria-label="Borrar todo">${icon('trash')}</button>
        <button type="button" class="btn-ghost" data-g="an-finish">Terminar</button>
      </div>
      ${dots}
    </div>`;
}

// ---------- Sal del parking ----------

export function parkingProgress(game: ParkingGame): string {
  return `${parkingMoves(game)} mov. · mínimo ${game.min}`;
}

// Vehicles seen from above, drawn facing right on 50 units a cell (vertical ones are the same turned a quarter).
const PK_PAINT = ['#3b82f6', '#14b8a6', '#eab308', '#8b5cf6', '#22c55e', '#f59e0b', '#0ea5e9', '#64748b', '#a3e635', '#c084fc'];
const GLASS = 'fill="#cfe6f7" opacity=".92"';

function carArt(len: number, paint: string): string {
  const shade = `color-mix(in srgb, ${paint} 72%, #000)`;
  const w = len * 50;
  if (len === 2) {
    return `
      <rect x="15" y="3" width="17" height="7" rx="3" class="pk-tyre"/><rect x="68" y="3" width="17" height="7" rx="3" class="pk-tyre"/>
      <rect x="15" y="40" width="17" height="7" rx="3" class="pk-tyre"/><rect x="68" y="40" width="17" height="7" rx="3" class="pk-tyre"/>
      <rect x="4" y="6" width="92" height="38" rx="13" fill="${paint}"/>
      <rect x="31" y="11" width="36" height="28" rx="7" style="fill:${shade}"/>
      <path d="M69 11.5q9 1.5 11 13.5q-2 12-11 13.5z" ${GLASS}/>
      <path d="M29 12.5q-6 1-7.5 12.5q1.5 11.5 7.5 12.5z" ${GLASS}/>
      <rect x="91" y="10" width="4" height="7" rx="2" fill="#fff6c9"/><rect x="91" y="33" width="4" height="7" rx="2" fill="#fff6c9"/>
      <rect x="5" y="10" width="3" height="6" rx="1.5" fill="#7f1d1d"/><rect x="5" y="34" width="3" height="6" rx="1.5" fill="#7f1d1d"/>`;
  }
  // A van: cargo box behind, cab in front.
  return `
    ${[16, 66, 122].map((x) => `<rect x="${x}" y="3" width="17" height="7" rx="3" class="pk-tyre"/><rect x="${x}" y="40" width="17" height="7" rx="3" class="pk-tyre"/>`).join('')}
    <rect x="4" y="5" width="104" height="40" rx="6" fill="${paint}"/>
    <rect x="10" y="10" width="92" height="30" rx="3" style="fill:${shade}" opacity=".35"/>
    <path d="M20 10v30M38 10v30M56 10v30M74 10v30M92 10v30" style="stroke:${shade}" stroke-width="1.5" opacity=".5"/>
    <rect x="104" y="7" width="42" height="36" rx="12" fill="${paint}"/>
    <path d="M128 11q9 2 11 14q-2 12-11 14z" ${GLASS}/>
    <rect x="${w - 9}" y="11" width="4" height="7" rx="2" fill="#fff6c9"/><rect x="${w - 9}" y="32" width="4" height="7" rx="2" fill="#fff6c9"/>`;
}

// Light from above on the bodywork; the red one, the hero, has stripes and its lights on.
export function vehicleSvg(len: number, horizontal: boolean, paint: string, hero = false): string {
  const w = len * 50;
  const art = `${hero ? '<path d="M94 13L150 -8V32L94 20zM94 30L150 18V58L94 37z" class="pk-beam"/>' : ''}${carArt(len, paint)}
    ${hero ? '<path d="M10 20.500h20M10 29.500h20M38 20.500h28M38 29.500h28M81 20.500h10M81 29.500h10" stroke="#fff" stroke-width="4.500" opacity=".92"/>' : ''}
    <rect x="9" y="7.500" width="${w - 20}" height="5" rx="2.500" fill="#fff" opacity=".42"/><rect x="8" y="38" width="${w - 18}" height="5" rx="2.500" fill="#000" opacity=".2"/>`;
  return horizontal
    ? `<svg viewBox="0 0 ${w} 50" aria-hidden="true">${art}</svg>`
    : `<svg viewBox="0 0 50 ${w}" aria-hidden="true"><g transform="rotate(90 25 25)">${art}</g></svg>`;
}

export function renderParking(game: ParkingGame): string {
  const out = isParkingDone(game);
  const cars = game.cars.map((car, i) => {
    const kind = i === 0 ? 'Coche rojo' : car.len === 3 ? 'Furgoneta' : 'Coche';
    const axis = car.horizontal ? 'se mueve a izquierda y derecha' : 'se mueve arriba y abajo';
    return `<button type="button" class="pk-car ${i === 0 ? 'is-red' : car.len === 3 ? 'is-van' : ''} ${car.horizontal ? 'is-h' : 'is-v'} ${i === 0 && out ? 'is-out' : ''}"
      data-car="${i}" style="--r:${car.row};--c:${car.col};--len:${car.len}" ${out ? 'disabled' : ''}
      aria-label="${kind}, fila ${car.row + 1}, columna ${car.col + 1}, ${axis}">${vehicleSvg(car.len, car.horizontal, i === 0 ? '#f0353f' : PK_PAINT[(i - 1) % PK_PAINT.length], i === 0)}</button>`;
  }).join('');
  const moves = parkingMoves(game);
  const end = out
    ? done(moves <= game.min ? '¡Fuera, a la primera!' : '¡Fuera!',
      moves <= game.min ? `${moves} movimientos, el mínimo` : `${moves} movimientos · el mínimo era ${game.min}`)
    : `<div class="an-actions pk-actions">
        <button type="button" class="btn-ghost an-icon" data-g="pk-undo" ${moves ? '' : 'disabled'} aria-label="Deshacer">${icon('undo')}</button>
        <button type="button" class="btn-ghost an-icon" data-g="pk-reset" ${moves ? '' : 'disabled'} aria-label="Empezar de nuevo">${icon('restart')}</button>
      </div>
      <p class="ar-how th-how">Aparta los coches arrastrándolos y saca el rojo por la derecha.</p>`;
  return `
    <div class="pk">
      <div class="g-board pk-board">
        <div class="pk-lot" data-pk-lot style="--n:${PK_SIZE};--exit:${PK_EXIT_ROW}">
          ${cars}
          <span class="pk-exit" aria-hidden="true">${icon('chevron')}${icon('chevron')}</span>
        </div>
      </div>
      ${end}
    </div>`;
}

// ---------- Todos a bordo ----------

export interface BoardingUi { wrong?: number }

// People: a face under a cap, all in their colour, so it reads from far away.
export const person = (colour: number, cls = ''): string =>
  `<svg class="bd-person ${cls}" viewBox="0 0 24 32" style="--p:${BD_COLORS[colour]}" aria-hidden="true">
    <path d="M2.500 32v-7a9.500 9 0 0 1 19 0V32z" class="bd-body"/><path d="M5 24.500q2-4.500 6-5" stroke="#fff" stroke-width="1.600" stroke-linecap="round" fill="none" opacity=".5"/>
    <circle cx="12" cy="10" r="6.600" fill="#ffd8b5"/>
    <path d="M4.900 9.200a7.100 7.100 0 0 1 14.200 0z" class="bd-body"/><path d="M4 8.400h16.200q1.300.200 1.300 1.500H4z" class="bd-brim"/><path d="M8 4.900q1.500-1.500 3.600-1.700" stroke="#fff" stroke-width="1.300" stroke-linecap="round" fill="none" opacity=".6"/>
    <circle cx="9.700" cy="12" r=".95" fill="#2b1c14"/><circle cx="14.300" cy="12" r=".95" fill="#2b1c14"/><path d="M10.300 14.200q1.700 1.300 3.400 0" stroke="#a4573a" stroke-width=".9" stroke-linecap="round" fill="none"/>
  </svg>`;

// A bus from the side, facing right: four windows (a passenger in each one taken), the windscreen and two wheels.
export function busSvg(colour: number, seated: number): string {
  const paint = BD_COLORS[colour];
  const dark = `color-mix(in srgb, ${paint} 62%, #000)`;
  const light = `color-mix(in srgb, ${paint}, #fff 38%)`;
  const windows = [0, 1, 2, 3].map((k) => {
    const x = 7.500 + k * 17.500;
    const rider = k < seated
      ? `<path d="M${x + 2} 29v-2a5 4.500 0 0 1 10 0v2z" fill="${paint}"/><circle cx="${x + 7}" cy="20" r="3.800" fill="#ffd8b5"/><path d="M${x + 2.900} 19.500a4.100 4.100 0 0 1 8.200 0z" style="fill:${dark}"/>` : '';
    return `<rect x="${x}" y="13" width="14.500" height="16" rx="3" class="bd-glass"/>${rider}<path d="M${x + 2.500} 15.500l3.500 0-3.500 5z" fill="#fff" opacity=".55"/>`;
  }).join('');
  return `<svg class="bd-vehicle" viewBox="0 0 100 56" aria-hidden="true">
    <ellipse cx="50" cy="52.500" rx="46" ry="3" fill="#000" opacity=".35"/>
    <path d="M2 14q0-10 10-10h72q11 0 13 11l2 14v11q0 5-5 5H7q-5 0-5-5z" fill="${paint}"/>
    <path d="M12 4h72q9 0 12 7.500H3Q5 4 12 4z" style="fill:${light}"/>
    <path d="M2 34h97v6q0 5-5 5H7q-5 0-5-5z" style="fill:${dark}"/><path d="M2 33h97" stroke="#fff" stroke-width="1.600" opacity=".65"/>
    ${windows}
    <path d="M79 13h8q5.500 0 7.200 6l1.900 10H79z" class="bd-glass"/><path d="M82 15.500h4l-4 7z" fill="#fff" opacity=".6"/>
    <rect x="93" y="35.500" width="6" height="4.500" rx="2" fill="#fff3b0"/><rect x="2" y="35.500" width="3" height="4.500" rx="1.500" fill="#ff5d5d"/>
    ${[23, 77].map((x) => `<circle cx="${x}" cy="45" r="8" class="bd-tyre"/><circle cx="${x}" cy="45" r="3.900" class="bd-hub"/><circle cx="${x}" cy="45" r="1.300" fill="#5b6472"/>`).join('')}
  </svg>`;
}

export function boardingProgress(game: BoardingGame): string {
  return `${boarded(game)}/${game.people.length} a bordo`;
}

export function renderBoarding(game: BoardingGame, ui: BoardingUi): string {
  const status = boardingStatus(game);
  const playing = status === 'playing';
  const front = boardingFront(game);
  const bays = game.bays.map((bay, i) => {
    if (!bay) return '<div class="bd-bay is-empty"><span class="bd-p">P</span><span>Libre</span></div>';
    return `<button type="button" class="bd-bay ${ui.wrong === i ? 'is-wrong' : ''}" data-bay="${i}" style="--v:${BD_COLORS[bay.color]}" ${playing ? '' : 'disabled'}
        aria-label="Autobús ${BD_NAMES[bay.color]}, ${bay.seated} de ${BD_SEATS} sentados">
        ${busSvg(bay.color, bay.seated)}
        <span class="bd-pips" aria-hidden="true">${Array.from({ length: BD_SEATS }, (_, k) => `<i${k < bay.seated ? ' class="is-on"' : ''}></i>`).join('')}</span>
      </button>`;
  }).join('');
  const calling = playing && game.bays.includes(null) && game.garage.length > 0;
  const garage = calling ? `
    <div class="bd-garage">
      <p>Elige qué autobús entra</p>
      <div class="bd-chips">${game.garage.map((colour, i) => `<button type="button" class="bd-chip" data-call="${i}" style="--v:${BD_COLORS[colour]}" aria-label="Traer el autobús ${BD_NAMES[colour]}">${busSvg(colour, 0)}</button>`).join('')}</div>
    </div>` : '';
  const bench = Array.from({ length: BD_BENCH }, (_, k) => {
    const who = game.bench[k];
    return `<span class="bd-spot">${who === undefined ? '' : person(who)}</span>`;
  }).join('');
  const queue = game.people.slice(game.next + 1, game.next + 6).map((c) => person(c, 'is-small')).join('');
  const end = status === 'won'
    ? done('¡Todos a bordo!', `${game.people.length} personas en su vehículo`)
    : status === 'lost'
      ? done('Banco lleno', `${boarded(game)} de ${game.people.length} a bordo · fíjate en qué vehículo traes`)
      : '';
  return `
    <div class="bd">
      <div class="bd-bays">${bays}</div>
      ${garage}
      <button type="button" class="bd-bench" data-g="bd-bench" ${playing && front !== undefined && game.bench.length < BD_BENCH ? '' : 'disabled'}
        aria-label="Mandar al banco (${game.bench.length} de ${BD_BENCH})">
        <span class="bd-bench-label">Banco<small>${game.bench.length}/${BD_BENCH}</small></span><span class="bd-spots">${bench}</span>
      </button>
      ${front === undefined ? '' : `
        <div class="bd-line" aria-live="polite">
          <i class="bd-sign">${icon('chevron')}</i>
          <div class="bd-front" aria-label="Siguiente: ${BD_NAMES[front]}">${person(front)}<i class="bd-stop"></i></div>
          <div class="bd-queue">${queue}</div>
        </div>`}
      ${end || '<p class="ar-how th-how">Toca el autobús de su color. Si no está, manda a la persona al banco.</p>'}
    </div>`;
}

// ---------- Conecta colores ----------

export function flowProgress(game: FlowGame): string {
  return `${flowJoined(game)}/${game.dots.length} · ${Math.round(flowFilled(game) * 100)} %`;
}

// The board as one SVG (a unit per cell): a well per cell, lit when a pipe goes through it; the pipes, round and
// glowing; and a ball at each end, with a white ring once its pair is joined.
export function flowSvg(game: FlowGame): string {
  const n = game.size;
  const at = (cell: number) => [cell % n + 0.5, Math.floor(cell / n) + 0.5];
  const owner = new Map<number, number>();
  game.paths.forEach((p, c) => p.forEach((cell) => owner.set(cell, c)));
  const balls = game.dots.map((_, c) => `<radialGradient id="fl-b${c}" cx=".36" cy=".3" r=".8"><stop offset="0" stop-color="color-mix(in srgb, ${FL_COLORS[c]}, #fff 62%)"/><stop offset=".45" stop-color="${FL_COLORS[c]}"/><stop offset="1" stop-color="color-mix(in srgb, ${FL_COLORS[c]}, #000 42%)"/></radialGradient>`).join('');
  const tiles = Array.from({ length: n * n }, (_, cell) => {
    const c = owner.get(cell);
    const fill = c === undefined ? '' : ` style="fill:${FL_COLORS[c]}" fill-opacity=".3"`;
    return `<rect class="fl-tile" x="${cell % n + 0.04}" y="${Math.floor(cell / n) + 0.04}" width=".92" height=".92" rx=".2"${fill}/>`;
  }).join('');
  const lines = game.paths.map((p, c) => {
    if (p.length < 2) return '';
    const points = p.map((cell) => at(cell).join(',')).join(' ');
    const lit = isPathJoined(game, c);
    return `<polyline points="${points}" stroke="${FL_COLORS[c]}" stroke-opacity="${lit ? 0.42 : 0.22}" stroke-width="${lit ? 0.68 : 0.56}"/><polyline points="${points}" stroke="color-mix(in srgb, ${FL_COLORS[c]}, #000 34%)" stroke-width=".42"/><polyline points="${points}" stroke="${FL_COLORS[c]}" stroke-width=".32"/><polyline points="${points}" stroke="#fff" stroke-opacity="${lit ? 0.75 : 0.42}" stroke-width=".08" transform="translate(-.05 -.06)"/>`;
  }).join('');
  const dots = game.dots.flatMap(([a, b], c) => [a, b].map((cell) => {
    const [x, y] = at(cell);
    const joined = isPathJoined(game, c);
    return `<ellipse cx="${x}" cy="${y + 0.1}" rx=".33" ry=".32" fill="#000" opacity=".4"/><circle cx="${x}" cy="${y}" r=".34" fill="url(#fl-b${c})"${joined ? ' stroke="#fff" stroke-width=".06"' : ''}/>
      <ellipse cx="${x - 0.1}" cy="${y - 0.14}" rx=".11" ry=".07" fill="#fff" opacity=".8" transform="rotate(-32 ${x - 0.1} ${y - 0.14})"/>`;
  })).join('');
  return `<defs>${balls}</defs>${tiles}<g class="fl-lines">${lines}</g>${dots}`;
}

export function renderFlow(game: FlowGame): string {
  const pairs = game.dots.map((_, c) => FL_NAMES[c]).join(', ');
  return `
    <div class="fl">
      <div class="g-board fl-board">
        <svg class="fl-svg" data-fl-board viewBox="0 0 ${game.size} ${game.size}" role="img"
          aria-label="Tablero de ${game.size} por ${game.size} con parejas ${pairs}. Arrastra desde un punto hasta su pareja">${flowSvg(game)}</svg>
      </div>
      ${isFlowDone(game) ? done('¡Tablero lleno!', `${game.dots.length} parejas unidas`) : '<p class="ar-how th-how fl-how">Une cada color con su pareja y llena todo el tablero.</p>'}
    </div>`;
}

// ---------- Arcade: Torre de discos, Fusiona pesos, Comba infinita, Sprint, Comecocos ----------

const ARCADE_HOW: Record<ArcadeId, string> = {
  stack: 'Toca para soltar el disco encima de la torre. Lo que sobresale se cae.',
  merge: 'Arrastra para apuntar y suelta. Dos discos iguales se fusionan en uno mayor.',
  rope: 'Toca para saltar cuando el aro se cierre en los pies. Con 5 ¡JUSTO! seguidos, cada salto vale doble.',
  sprint: 'Desliza a los lados para cambiar de carril y hacia arriba para saltar los bancos.',
  munch: 'Desliza el dedo hacia donde quieras ir, sin levantarlo. Con un batido te comes tú a las almohadas.',
};

export function arcadeProgress(id: ArcadeId, best: number): string {
  // Short enough for a 320 px phone: the unit only when there is no record beside it.
  return best ? `Meta ${ARCADE_RULES[id].target} · récord ${best}` : `Meta: ${scoreLabel(id, ARCADE_RULES[id].target)}`;
}

export function renderArcade(id: ArcadeId, game: ArcadeGame, info: { best: number; record: boolean }): string {
  if (!game.over) {
    return `
      <div class="ar">
        <canvas class="ar-canvas" data-arcade="${id}" tabindex="0" role="img" aria-label="${escapeHtml(`${GAME_INFO[id].name}. ${ARCADE_HOW[id]}`)}"></canvas>
        <p class="ar-how">${escapeHtml(ARCADE_HOW[id])}</p>
      </div>`;
  }
  const target = ARCADE_RULES[id].target;
  const passed = game.score >= target;
  return `
    <div class="ar is-over">
      <div class="ar-result">
        <b>${game.score}</b><span>${escapeHtml(ARCADE_RULES[id].unit(game.score))}</span>
        ${info.record ? '<em class="ar-record">¡Nuevo récord!</em>' : info.best ? `<small>Récord: ${info.best}</small>` : ''}
      </div>
      ${done(passed ? '¡Superado!' : `Te ha faltado ${target - game.score}`, passed ? `La meta era ${scoreLabel(id, target)}` : `Necesitas ${scoreLabel(id, target)} para que cuente`)}
    </div>`;
}
