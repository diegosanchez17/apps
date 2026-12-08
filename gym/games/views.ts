// Markup of the four rest games. Pure: each takes the game plus the screen's passing UI state and returns HTML.

import { escapeHtml } from '../../shared/html';
import { icon, type IconName } from '../../shared/icons';
import { wordCells, wordsAt, type CrossWord, type CrosswordGame } from './crossword';
import { hiddenStatus, keyMarks, MAX_GUESSES, scoreGuess, WORD_LENGTH, type HiddenGame } from './hidden';
import { renderKeyboard } from './keyboard';
import { isPairsDone, PAIR_NAMES, type PairsGame } from './pairs';
import type { GameId } from './state';
import { isWordSearchDone, type Cell, type WordSearchGame } from './wordsearch';

export const GAME_INFO: Record<GameId, { name: string; icon: IconName; blurb: string }> = {
  wordsearch: { name: 'Sopa de letras', icon: 'search', blurb: '8 palabras escondidas' },
  crossword: { name: 'Mini crucigrama', icon: 'edit', blurb: 'Palabras que se cruzan' },
  hidden: { name: 'Palabra oculta', icon: 'target', blurb: '5 letras, 6 intentos' },
  pairs: { name: 'Parejas', icon: 'copy', blurb: 'Encuentra las 8 parejas' },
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
  const cells = game.grid.flatMap((row, r) => [...row].map((letter, c) =>
    `<span class="ws-cell" data-r="${r}" data-c="${c}">${letter}</span>`)).join('');
  const list = game.words.map((word, index) =>
    `<li class="${game.found.includes(index) ? 'is-found' : ''}">${word.word}</li>`).join('');
  return `
    <div class="ws" style="--n:${size}">
      <div class="ws-board" data-ws-board aria-label="Sopa de letras: toca la primera y la última letra de una palabra, o arrastra">
        <svg class="ws-marks" viewBox="0 0 ${size * 10} ${size * 10}" aria-hidden="true">${found.join('')}${preview}</svg>
        <div class="ws-grid">${cells}</div>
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
    ? `<b>${active.number} ${active.dir === 'across' ? 'horizontal' : 'vertical'}</b> ${escapeHtml(active.clue)} <span class="cw-len">(${active.word.length})</span>`
    : '';
  return `
    <div class="cw">
      <div class="cw-grid" style="--rows:${game.rows};--cols:${game.cols}">${cells.join('')}</div>
      ${finished ? done('¡Resuelto!') : `
        <div class="cw-clue">
          <button type="button" class="cw-step" data-g="cw-prev" aria-label="Pista anterior">${icon('back')}</button>
          <p aria-live="polite">${clue}</p>
          <button type="button" class="cw-step cw-next" data-g="cw-next" aria-label="Pista siguiente">${icon('back')}</button>
        </div>
        <div class="g-actions">
          <button type="button" class="btn-ghost" data-g="cw-check">Comprobar</button>
          <button type="button" class="btn-ghost" data-g="cw-reveal">Pista</button>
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
    rows.push(`<div class="hw-row ${current && ui.error ? 'is-shake' : ''} ${ui.revealRow === i ? 'is-reveal' : ''}"
      ${label ? `aria-label="${label}"` : ''}>${tiles}</div>`);
  }
  const end = status === 'won' ? done(`¡Era ${game.answer}!`, `En ${game.guesses.length} ${game.guesses.length === 1 ? 'intento' : 'intentos'}`)
    : status === 'lost' ? done(`Era ${game.answer}`, 'La próxima sale') : '';
  return `
    <div class="hw">
      <div class="hw-board">${rows.join('')}</div>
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
        <span class="pr-inner"><span class="pr-back"></span><span class="pr-front">${icon(name as IconName)}</span></span>
      </button>`;
  }).join('');
  return `
    <div class="pr">
      <div class="pr-grid">${cards}</div>
      ${isPairsDone(game) ? done(`¡8 parejas en ${game.moves} jugadas!`) : `<p class="pr-moves">${game.moves} ${game.moves === 1 ? 'jugada' : 'jugadas'}</p>`}
    </div>`;
}
