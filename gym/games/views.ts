// Markup of the rest games. Pure: each takes the game plus the screen's passing UI state and returns HTML.

import { escapeHtml } from '../../shared/html';
import { icon, type IconName } from '../../shared/icons';
import { CW_HINTS, wordCells, wordsAt, type CrossWord, type CrosswordGame } from './crossword';
import { hiddenStatus, keyMarks, MAX_GUESSES, scoreGuess, WORD_LENGTH, type HiddenGame } from './hidden';
import { renderKeyboard } from './keyboard';
import { isPairsDone, PAIR_NAMES, type PairsGame } from './pairs';
import { LIFT_LIVES, liftStatus, liftZone, type LiftGame } from './lift';
import { BAR_KG, isPlatesDone, PLATES_PASS, platesRight, totalOf, type PlatesGame } from './plates';
import { formatOff, stopwatchStatus, swHit, swOff, SW_TOLERANCE_MS, SW_TRIES, type StopwatchGame } from './stopwatch';
import { HL_PASS, isHigherDone, higherRight, rightCall, volume, type HigherGame, type HlCard } from './higher';
import { roundOrder, SQ_GOAL, SQ_ICONS, SQ_START, sequenceCleared, sequenceStatus, type SequenceGame } from './sequence';
import { AN_PASS, anagramIndex, anagramSolved, isAnagramDone, usedTiles, type AnagramGame } from './anagram';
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
  higher: { name: 'Más o menos', icon: 'chart', blurb: '¿Qué serie mueve más kilos?' },
  sequence: { name: 'Secuencia', icon: 'grid', blurb: 'Repite el orden, hasta 8' },
  anagram: { name: 'Anagrama', icon: 'rows', blurb: 'Ordena las letras, 4 de 5' },
};

// Each game's colour and a small picture of it, for the picker cards. Drawn for this app: shapes only take
// colours from --g (the game's colour) and the theme, so they follow light, dark and bought themes.
export const GAME_LOOK: Record<GameId, { color: string; art: string }> = {
  wordsearch: {
    color: '#3d7dca',
    art: `<svg viewBox="0 0 120 72" aria-hidden="true">
      <rect x="14" y="26" width="92" height="20" rx="10" fill="var(--g)" opacity=".28"/>
      ${['FUERZA', 'PESOSN', 'RTXLAO', ].map((row, r) => [...row].map((ch, c) =>
        `<text x="${22 + c * 15.2}" y="${19 + r * 22}" ${r === 1 && c < 5 ? 'class="on"' : ''}>${ch}</text>`).join('')).join('')}
    </svg>`,
  },
  crossword: {
    color: '#8b5cf6',
    art: `<svg viewBox="0 0 120 72" aria-hidden="true">
      ${[0, 1, 2, 3, 4].map((c) => `<rect class="tile ${c === 2 ? 'on' : ''}" x="${23 + c * 15}" y="22" width="14" height="14" rx="3"/>`).join('')}
      ${[-1, 1, 2].map((k) => `<rect class="tile" x="53" y="${22 + k * 15}" width="14" height="14" rx="3"/>`).join('')}
      <text x="30" y="33">R</text><text x="60" y="33" class="on">A</text><text x="60" y="48">M</text>
    </svg>`,
  },
  hidden: {
    color: '#f59e0b',
    art: `<svg viewBox="0 0 120 72" aria-hidden="true">
      ${['hit', 'near', 'miss', 'hit', 'empty'].map((kind, c) => `<rect class="slot ${kind}" x="${13 + c * 19.5}" y="${kind === 'empty' ? 24 : 22}" width="16" height="${kind === 'empty' ? 18 : 22}" rx="4"/>`).join('')}
      ${['B', 'R', 'A', 'Z'].map((ch, c) => `<text x="${21 + c * 19.5}" y="38" class="${c === 0 || c === 3 ? 'inv' : ''}">${ch}</text>`).join('')}
      <rect class="caret" x="72" y="50" width="16" height="3" rx="1.5"/>
    </svg>`,
  },
  pairs: {
    color: '#e8559a',
    art: `<svg viewBox="0 0 120 72" aria-hidden="true">
      <rect class="back" x="20" y="14" width="26" height="40" rx="6" transform="rotate(-10 33 34)"/>
      <rect class="face" x="47" y="10" width="26" height="40" rx="6"/>
      <g class="mark" transform="translate(60 30)"><rect x="-8" y="-1.5" width="16" height="3" rx="1"/><rect x="-10" y="-6" width="4" height="12" rx="1.5"/><rect x="6" y="-6" width="4" height="12" rx="1.5"/></g>
      <rect class="back" x="74" y="14" width="26" height="40" rx="6" transform="rotate(10 87 34)"/>
    </svg>`,
  },
  lift: {
    color: '#16a34a',
    // The game in small: the gauge with its green zone and needle, and the loaded bar in the middle.
    art: `<svg viewBox="0 0 120 72" aria-hidden="true">
      <path class="lfa-track" d="M16 62 A44 44 0 0 1 104 62"/>
      <path class="lfa-zone" d="M48.6 19.5 A44 44 0 0 1 71.4 19.5"/>
      <path class="lfa-needle" d="M80.6 32.5 L89.8 19.4"/>
      <rect class="lfa-steel" x="34" y="51.5" width="52" height="3" rx="1.5"/>
      <rect class="lfa-plate" x="40" y="42" width="5" height="22" rx="1.5"/><rect class="lfa-plate" x="46" y="45.5" width="4" height="15" rx="1.5"/>
      <rect class="lfa-plate" x="75" y="42" width="5" height="22" rx="1.5"/><rect class="lfa-plate" x="70" y="45.5" width="4" height="15" rx="1.5"/>
    </svg>`,
  },
  plates: {
    color: '#ef4444',
    art: `<svg viewBox="0 0 120 72" aria-hidden="true">
      <rect class="tile" x="8" y="34" width="104" height="4" rx="2"/>
      <rect class="mark" x="20" y="16" width="8" height="40" rx="2"/><rect class="mark" x="29" y="22" width="7" height="28" rx="2" opacity=".6"/>
      <rect class="mark" x="92" y="16" width="8" height="40" rx="2"/><rect class="mark" x="84" y="22" width="7" height="28" rx="2" opacity=".6"/>
      <text x="60" y="30" class="on">?</text><text x="60" y="58">kg</text>
    </svg>`,
  },
  stopwatch: {
    color: '#0891b2',
    art: `<svg viewBox="0 0 120 72" aria-hidden="true">
      <rect class="mark" x="55" y="4" width="10" height="6" rx="2"/>
      <circle class="tile" cx="60" cy="40" r="26"/>
      <path class="lift-arrow" d="M60 40 L60 22"/>
      <text x="60" y="58" class="on">?,??</text>
    </svg>`,
  },
  higher: {
    color: '#c026d3',
    art: `<svg viewBox="0 0 120 72" aria-hidden="true">
      <rect class="tile" x="10" y="14" width="44" height="44" rx="8"/><rect class="tile on" x="66" y="14" width="44" height="44" rx="8"/>
      <text x="32" y="34">3×8</text><text x="32" y="50">60</text>
      <text x="88" y="40" class="on">?</text>
      <path class="lift-arrow" d="M60 26 v20 M60 26 l-3 4 M60 26 l3 4"/>
    </svg>`,
  },
  sequence: {
    color: '#f97316',
    art: `<svg viewBox="0 0 120 72" aria-hidden="true">
      ${[0, 1, 2].flatMap((r) => [0, 1, 2].map((c) => `<rect class="tile ${(r === 0 && c === 1) || (r === 2 && c === 0) ? 'on' : ''}" x="${36 + c * 17}" y="${8 + r * 19}" width="14" height="16" rx="4"/>`)).join('')}
      <text x="60" y="20" class="on">1</text><text x="43" y="58" class="on">2</text>
    </svg>`,
  },
  anagram: {
    color: '#b45309',
    art: `<svg viewBox="0 0 120 72" aria-hidden="true">
      ${['R', 'A', 'B', 'R', 'A'].map((ch, c) => `<rect class="tile" x="${17 + c * 18}" y="8" width="15" height="18" rx="4"/><text x="${24.5 + c * 18}" y="21">${ch}</text>`).join('')}
      ${['B', 'A', 'R'].map((ch, c) => `<rect class="slot hit" x="${17 + c * 18}" y="40" width="15" height="18" rx="4"/><text x="${24.5 + c * 18}" y="53" class="inv">${ch}</text>`).join('')}
      ${[3, 4].map((c) => `<rect class="slot empty" x="${17 + c * 18}" y="40" width="15" height="18" rx="4"/>`).join('')}
    </svg>`,
  },
};

const done = (title: string, detail = ''): string => `
  <div class="g-done" role="status">
    <strong>${escapeHtml(title)}</strong>${detail ? `<span>${escapeHtml(detail)}</span>` : ''}
    <button type="button" class="btn btn-finish g-again" data-g="again">Otra</button>
  </div>`;

// ---------- Sopa de letras ----------

export interface WordSearchUi { start?: Cell; preview?: Cell[]; miss?: boolean }

const center = ([r, c]: Cell): [number, number] => [c * 10 + 5, r * 10 + 5];

function capsule(cells: Cell[], className: string): string {
  const [x1, y1] = center(cells[0]);
  const [x2, y2] = center(cells.at(-1)!);
  return `<line class="${className}" x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" />`;
}

export function wordSearchProgress(game: WordSearchGame): string {
  return `${game.found.length}/${game.words.length}`;
}

export function renderWordSearch(game: WordSearchGame, ui: WordSearchUi): string {
  const size = game.size;
  const found = game.found.map((index) => capsule(game.words[index].cells, 'ws-found'));
  const preview = ui.preview?.length ? capsule(ui.preview, `ws-pick ${ui.miss ? 'is-miss' : ''}`) : '';
  // Letters inside a found word take the day's colour, so the solved ones read at a glance.
  const lit = new Set(game.found.flatMap((index) => game.words[index].cells.map(([r, c]) => `${r},${c}`)));
  const cells = game.grid.flatMap((row, r) => [...row].map((letter, c) =>
    `<span class="ws-cell ${lit.has(`${r},${c}`) ? 'is-lit' : ''}" data-r="${r}" data-c="${c}">${letter}</span>`)).join('');
  const list = game.words.map((word, index) => game.found.includes(index)
    ? `<li class="is-found">${icon('check')}<span>${word.word}</span></li>`
    : `<li><span>${word.word}</span></li>`).join('');
  return `
    <div class="ws" style="--n:${size}">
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
  const cells: string[] = [];
  for (let r = 0; r < game.rows; r++) {
    for (let c = 0; c < game.cols; c++) {
      const cellKey = `${r},${c}`;
      if (!wordsAt(game, r, c).length) { cells.push('<span class="cw-void"></span>'); continue; }
      const classes = [
        'cw-cell',
        activeKeys.has(cellKey) ? 'in-word' : '',
        r === ui.row && c === ui.col && !finished ? 'is-active' : '',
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
      return `<span class="hw-tile ${mark}" style="--k:${k}">${letter}</span>`;
    }).join('');
    const label = guess ? `${guess}: ${marks.map((m) => ({ hit: 'bien', present: 'en otro sitio', miss: 'no está' })[m]).join(', ')}` : '';
    rows.push(`<div class="hw-row ${current ? 'is-current' : ''} ${current && ui.error ? 'is-shake' : ''} ${ui.revealRow === i ? 'is-reveal' : ''}"
      ${label ? `aria-label="${label}"` : ''}>${tiles}</div>`);
  }
  const end = status === 'won' ? done(`¡Era ${game.answer}!`, `En ${game.guesses.length} ${game.guesses.length === 1 ? 'intento' : 'intentos'}`)
    : status === 'lost' ? done(`Era ${game.answer}`, 'No cuenta para el bloque: prueba con otra palabra') : '';
  return `
    <div class="hw">
      <div class="g-board hw-frame"><div class="hw-board">${rows.join('')}</div></div>
      <p class="hw-msg" aria-live="polite">${ui.error ? escapeHtml(ui.error) : ''}</p>
      ${end || renderKeyboard({ marks: keyMarks(game) })}
    </div>`;
}

// ---------- Parejas ----------

export function pairsProgress(game: PairsGame): string {
  return `${game.matched.length / 2}/${game.cards.length / 2}`;
}

export function renderPairs(game: PairsGame): string {
  const cards = game.cards.map((name, index) => {
    const up = game.open.includes(index) || game.matched.includes(index);
    const matched = game.matched.includes(index);
    return `
      <button type="button" class="pr-card ${up ? 'is-up' : ''} ${matched ? 'is-matched' : ''}" data-card="${index}"
              aria-label="${up ? `Carta ${index + 1}: ${PAIR_NAMES[name] ?? name}` : `Carta ${index + 1}, boca abajo`}" ${matched ? 'aria-disabled="true"' : ''}>
        <span class="pr-inner"><span class="pr-back">${icon('dumbbell')}</span><span class="pr-front">${icon(name as IconName)}</span></span>
      </button>`;
  }).join('');
  return `
    <div class="pr">
      <div class="g-board pr-board"><div class="pr-grid">${cards}</div></div>
      ${isPairsDone(game) ? done(`¡${game.cards.length / 2} parejas en ${game.moves} jugadas!`) : `<p class="pr-moves"><b>${game.moves}</b> ${game.moves === 1 ? 'jugada' : 'jugadas'}</p>`}
    </div>`;
}

// ---------- Levanta la barra ----------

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
  const ticks = Array.from({ length: 21 }, (_, i) => {
    const p = i / 20;
    return `<path class="lf-tick ${i % 5 === 0 ? 'is-major' : ''}" d="M${at(p, 116)} L${at(p, i % 5 === 0 ? 124 : 121)}"/>`;
  }).join('');
  const from = Math.max(0, zone.center - zone.width / 2);
  const to = Math.min(1, zone.center + zone.width / 2);
  const plates = Array.from({ length: game.zones.length }, (_, i) =>
    `<i class="${i < reps ? 'is-on' : i === reps && status === 'playing' ? 'is-now' : ''}"></i>`).join('');
  // The bar itself: loaded with one more plate a side every 3 reps, held overhead once the set is done.
  const perSide = 1 + Math.floor(reps / 3);
  const plate = (i: number, dir: 1 | -1): string => {
    const h = [40, 34, 29, 25][i];
    const x = dir === 1 ? 150 + i * 8 : 83 - i * 8;
    return `<rect class="lf-plate" x="${x}" y="${108 - h / 2}" width="7" height="${h}" rx="2"/>`;
  };
  // Two arms reach up from the bottom and hold the bar: they press it up on every rep.
  // The clip keeps them inside the gauge while they move.
  const barbell = `
    <clipPath id="lf-clip"><rect x="0" y="0" width="240" height="140"/></clipPath>
    <g clip-path="url(#lf-clip)">
      <g class="lf-barbell">
        <path class="lf-arm" d="M98 112 L110 112 L95 190 L75 190 Z"/><path class="lf-arm" d="M130 112 L142 112 L165 190 L145 190 Z"/>
        <rect class="lf-steel" x="54" y="105.5" width="132" height="5" rx="2.5"/>
        <rect class="lf-collar" x="144" y="101" width="5" height="14" rx="1.5"/><rect class="lf-collar" x="91" y="101" width="5" height="14" rx="1.5"/>
        ${Array.from({ length: perSide }, (_, i) => plate(i, 1) + plate(i, -1)).join('')}
        <rect class="lf-fist" x="97" y="101" width="14" height="13" rx="5"/><rect class="lf-fist" x="129" y="101" width="14" height="13" rx="5"/>
      </g>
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
        <svg viewBox="0 0 240 140" aria-hidden="true">
          <path class="lf-track" d="${ring(0, 1, 104)}"/>
          <path class="lf-zone" d="${ring(from, to, 104)}"/>
          ${ticks}
          <path class="lf-floor" d="M28 128 H212"/>
          ${barbell}
          <g class="lf-mark"><path d="M120 10 L126 34 Q120 38 114 34 Z"/></g>
        </svg>
      </button>
      ${end || `<button type="button" class="btn lf-go" data-g="lift">${icon('dumbbell')} Levantar</button>
      <p class="lf-hint">Toca cuando la aguja pase por el verde</p>`}
    </div>`;
}

// ---------- Cuenta los discos ----------

export interface PlatesUi { showing?: number }

export function platesProgress(game: PlatesGame): string {
  return `Barra ${Math.min(game.picks.length + 1, game.rounds.length)}/${game.rounds.length}`;
}

const PLATE_LOOK: Record<string, { h: number; w: number; fill: string; ink: string }> = {
  '25': { h: 74, w: 14, fill: '#d6422b', ink: '#fff' },
  '20': { h: 70, w: 13.5, fill: '#2f6fd6', ink: '#fff' },
  '15': { h: 62, w: 13, fill: '#e8b100', ink: '#1a1a1a' },
  '10': { h: 54, w: 12.5, fill: '#2f9e5a', ink: '#fff' },
  '5': { h: 42, w: 12, fill: '#f1efe9', ink: '#1a1a1a' },
  '2.5': { h: 34, w: 11.5, fill: '#b23a2a', ink: '#fff' },
  '1.25': { h: 30, w: 11, fill: '#9aa0a6', ink: '#1a1a1a' },
};

const kgText = (kg: number): string => String(kg).replace('.', ',');

// A full bar: grip in the middle, the same plates on both sleeves, heaviest against the collar.
// Each plate carries its weight inside, written along it, so labels never collide or get cut.
function barbell(side: readonly number[]): string {
  const mid = 130;
  const cy = 44;
  const plates = (dir: 1 | -1): string => {
    let x = mid + dir * 45;
    return side.map((kg) => {
      const look = PLATE_LOOK[String(kg)];
      const left = dir === 1 ? x : x - look.w;
      x += dir * (look.w + 1.5);
      const tx = left + look.w / 2;
      return `<rect x="${left}" y="${cy - look.h / 2}" width="${look.w}" height="${look.h}" rx="2.5" fill="${look.fill}" class="pl-plate"/>
        <text x="${tx}" y="${cy}" transform="rotate(-90 ${tx} ${cy})" class="pl-kg" fill="${look.ink}">${kgText(kg)}</text>`;
    }).join('');
  };
  return `
    <svg class="pl-bar" viewBox="0 0 260 92" role="img" aria-label="Barra con ${side.map(kgText).join(', ')} kilos en cada lado">
      <rect x="4" y="${cy - 3}" width="252" height="6" rx="3" class="pl-steel"/>
      <rect x="${mid - 40 - 4}" y="${cy - 9}" width="4" height="18" rx="1.5" class="pl-collar"/>
      <rect x="${mid + 40}" y="${cy - 9}" width="4" height="18" rx="1.5" class="pl-collar"/>
      ${plates(1)}${plates(-1)}
      <text x="${mid}" y="${cy + 24}" class="pl-grip">Barra ${BAR_KG} kg</text>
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
      <p class="pl-ask">¿Cuántos kilos hay en total?</p>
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
    const [x, y] = polar(swAngle(s * 1000), 61);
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
    <svg class="sw-svg" viewBox="0 0 200 200" aria-hidden="true">
      <circle class="sw-rim" cx="100" cy="100" r="96"/>
      ${ticks}${numbers}
      <path class="sw-zone" d="${zone}"/>
      ${miss}${marks}
      <g class="sw-hand" style="--a:${hand}deg"><line x1="100" y1="112" x2="100" y2="24"/><circle cx="100" cy="100" r="5"/></g>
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

// ---------- Más o menos ----------

export interface HigherUi { showing?: number }

// «3.300», «1.237,5»: Spanish grouping also for four figures, so totals read at a glance.
const kgNumber = (kg: number): string => {
  const [whole, part] = (Math.round(kg * 100) / 100).toString().split('.');
  return whole.replace(/\B(?=(\d{3})+(?!\d))/g, '.') + (part ? `,${part}` : '');
};

export function higherProgress(game: HigherGame): string {
  const rounds = game.cards.length - 1;
  return `Serie ${Math.min(game.calls.length + 1, rounds)}/${rounds}`;
}

function hlRow(card: HlCard, open: boolean, scale: number, extra = ''): string {
  const share = open ? Math.max(0.06, volume(card) / scale) : 0;
  return `
    <div class="hl-row ${extra}" style="--w:${share.toFixed(3)}">
      <span class="hl-name">${escapeHtml(card.name)}</span>
      <span class="hl-set">${card.sets}<i>×</i>${card.reps}<i>×</i>${kgNumber(card.kg)}<small>kg</small></span>
      <span class="hl-bar"><span></span></span>
      <span class="hl-vol">${open ? `${kgNumber(volume(card))} kg` : '?'}</span>
    </div>`;
}

export function renderHigher(game: HigherGame, ui: HigherUi): string {
  const finished = isHigherDone(game);
  const rounds = game.cards.length - 1;
  const index = ui.showing ?? Math.min(game.calls.length, rounds - 1);
  const answered = ui.showing !== undefined || finished ? game.calls[index] : undefined;
  const right = rightCall(game, index);
  const [base, next] = [game.cards[index], game.cards[index + 1]];
  // Fixed on the first set (never on the hidden one, which would give the answer away): it fills 80%,
  // and the next one is always within a quarter of it, so it fits.
  const scale = volume(base) * 1.25;
  const choice = (call: 'more' | 'less', label: string) => {
    const state = answered === undefined ? '' : call === right ? 'is-right' : call === answered ? 'is-wrong' : 'is-off';
    return `<button type="button" class="pl-opt hl-opt ${state}" data-hl="${call}" ${answered !== undefined ? 'disabled' : ''}>
      <svg viewBox="0 0 24 24" aria-hidden="true"><path d="${call === 'more' ? 'M6 15l6-6 6 6' : 'M6 9l6 6 6-6'}"/></svg>${label}</button>`;
  };
  const diff = volume(next) - volume(base);
  const score = higherRight(game);
  const end = finished && ui.showing === undefined
    ? (score >= Math.min(HL_PASS, rounds)
      ? done(`¡${score} de ${rounds} bien!`, score === rounds ? 'Ni una mal' : 'Series × reps × kilos')
      : done(`${score} de ${rounds}`, `Necesitas ${HL_PASS} para que cuente`))
    : '';
  return `
    <div class="hl ${answered !== undefined ? 'is-open' : ''}">
      <div class="hl-board">
        ${hlRow(base, true, scale)}
        ${hlRow(next, answered !== undefined, scale, 'is-next')}
        <p class="hl-diff ${answered === undefined ? '' : diff > 0 ? 'is-up' : 'is-down'}" aria-live="polite">${answered === undefined
          ? 'Series × reps × kilos'
          : `${diff > 0 ? '+' : '−'}${kgNumber(Math.abs(diff))} kg`}</p>
      </div>
      <p class="pl-ask">¿La segunda mueve más o menos kilos?</p>
      <div class="pl-opts">${choice('more', 'Más')}${choice('less', 'Menos')}</div>
      <p class="pl-dots" aria-hidden="true">${game.cards.slice(1).map((_, i) => {
        const call = game.calls[i];
        return `<i class="${call === undefined ? '' : call === rightCall(game, i) ? 'is-right' : 'is-wrong'}"></i>`;
      }).join('')}</p>
      ${end}
    </div>`;
}

// ---------- Secuencia ----------

export interface SequenceUi { watching?: boolean }

const SQ_COLORS = ['#ef4444', '#f59e0b', '#16a34a', '#0891b2', '#3d7dca', '#8b5cf6', '#e8559a', '#b45309', '#64748b'];
const SQ_ROUNDS = SQ_GOAL - SQ_START + 1;

export function sequenceProgress(game: SequenceGame): string {
  return `Ronda ${Math.min(sequenceCleared(game) + 1, SQ_ROUNDS)}/${SQ_ROUNDS}`;
}

export function renderSequence(game: SequenceGame, ui: SequenceUi): string {
  const status = sequenceStatus(game);
  const length = roundOrder(game).length;
  const cells = SQ_ICONS.map((name, i) => `
    <button type="button" class="sq-cell" data-sq="${i}" style="--c:${SQ_COLORS[i]}" aria-label="${name}"
            ${ui.watching || status !== 'playing' ? 'disabled' : ''}>${icon(name as IconName)}</button>`).join('');
  const end = status === 'won' ? done(`¡Secuencia de ${SQ_GOAL}!`, 'Memoria de acero')
    : status === 'lost' ? done(sequenceCleared(game) ? `Llegaste a ${length - 1}` : 'Fallo a la primera', `Hay que llegar a ${SQ_GOAL} para que cuente`) : '';
  const say = status !== 'playing' ? '' : ui.watching ? `Mira · ${length} pasos` : 'Tu turno';
  // One pip per step of this round: they fill as you repeat it.
  const pips = status !== 'playing' ? '' : Array.from({ length }, (_, i) =>
    `<i class="${!ui.watching && i < game.input.length ? 'is-on' : ''}"></i>`).join('');
  return `
    <div class="sq ${ui.watching ? 'is-watching' : ''}">
      <div class="sq-head" aria-live="polite">${say ? `<span class="sq-say">${ui.watching ? icon('target') : ''}${say}</span><span class="sq-pips" aria-label="${game.input.length} de ${length}">${pips}</span>` : ''}</div>
      <div class="g-board sq-board"><div class="sq-grid">${cells}</div></div>
      ${end}
    </div>`;
}

// ---------- Anagrama ----------

export interface AnagramUi { error?: boolean }

export function anagramProgress(game: AnagramGame): string {
  return `Palabra ${Math.min(game.results.length + 1, game.words.length)}/${game.words.length}`;
}

export function renderAnagram(game: AnagramGame, ui: AnagramUi): string {
  const dots = `<p class="pl-dots" aria-hidden="true">${game.words.map((_, i) =>
    `<i class="${game.results[i] === undefined ? '' : game.results[i] ? 'is-right' : 'is-wrong'}"></i>`).join('')}</p>`;
  if (isAnagramDone(game)) {
    const solved = anagramSolved(game);
    const missed = game.words.filter((_, i) => !game.results[i]).map((w) => w.word);
    const detail = missed.length ? `${missed.length === 1 ? 'Era' : 'Eran'} ${missed.join(', ')}` : 'Todas a la primera';
    return `<div class="an">${dots}${solved >= Math.min(AN_PASS, game.words.length)
      ? done(`¡${solved} de ${game.words.length}!`, detail)
      : done(`${solved} de ${game.words.length}`, `Necesitas ${AN_PASS} para que cuente · ${detail}`)}</div>`;
  }
  const { word, shuffled } = game.words[anagramIndex(game)];
  const used = usedTiles(shuffled, game.draft);
  const tiles = [...shuffled].map((letter, i) =>
    `<button type="button" class="an-tile" data-an="${i}" ${used[i] || ui.error ? 'disabled' : ''} aria-label="${letter}">${letter}</button>`).join('');
  const slots = Array.from({ length: word.length }, (_, i) => `<span class="an-slot ${game.draft[i] ? 'is-on' : ''}">${game.draft[i] ?? ''}</span>`).join('');
  return `
    <div class="an">
      <div class="g-board an-board">
        <p class="an-label">${ui.error ? '<span class="an-no">No es esa</span>' : `Ordena las letras · ${word.length}`}</p>
        <div class="an-slots ${ui.error ? 'is-shake' : ''}" style="--n:${word.length}" aria-label="${game.draft || 'Vacío'}" aria-live="polite">${slots}</div>
      </div>
      <div class="an-tiles" style="--n:${word.length}">${tiles}</div>
      <div class="an-actions">
        <button type="button" class="btn-ghost" data-g="an-back" ${game.draft && !ui.error ? '' : 'disabled'}>${icon('back')} Borrar</button>
        <button type="button" class="btn-ghost" data-g="an-skip">Saltar</button>
      </div>
      ${dots}
    </div>`;
}
