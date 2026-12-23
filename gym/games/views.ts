// Markup of the rest games. Pure: each takes the game plus the screen's passing UI state and returns HTML.

import { escapeHtml } from '../../shared/html';
import { icon, type IconName } from '../../shared/icons';
import { CROWN } from './crowns-view';
import { CW_HINTS, wordCells, wordsAt, type CrossWord, type CrosswordGame } from './crossword';
import { hiddenStatus, keyMarks, MAX_GUESSES, scoreGuess, WORD_LENGTH, type HiddenGame } from './hidden';
import { renderKeyboard } from './keyboard';
import { MG_TIERS } from './merge';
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
  nim: { name: 'El último disco', icon: 'trophy', blurb: 'Estrategia contra la máquina' },
  nono: { name: 'Dibujo oculto', icon: 'image', blurb: 'Rellena según las pistas' },
  crowns: { name: 'Coronas', icon: 'medal', blurb: 'Una por fila, columna y color' },
  stack: { name: 'Torre de discos', icon: 'plate', blurb: 'Apila sin fallar, 12 discos' },
  merge: { name: 'Fusiona pesos', icon: 'sparkle', blurb: 'Junta discos iguales, 150 puntos' },
  rope: { name: 'Comba infinita', icon: 'rope', blurb: 'Salta a tiempo, 25 saltos' },
  sprint: { name: 'Sprint', icon: 'shoe', blurb: 'Esquiva y corre, 400 m' },
  munch: { name: 'Comecocos', icon: 'kettlebell', blurb: 'Limpia el laberinto, 120 puntos' },
};

// Pieces of the picker art for Sal del parking and Todos a bordo: a car seen from above and a person.
function miniCar(x: number, y: number, len: number, vertical: boolean, paint: string): string {
  const tyres = [len * 0.2, len * 0.66].map((t) => `<rect x="${t}" y="-1" width="${len * 0.16}" height="2.6" rx="1" fill="#111317"/><rect x="${t}" y="9.4" width="${len * 0.16}" height="2.6" rx="1" fill="#111317"/>`).join('');
  const body = `${tyres}
    <rect x="0" y="0" width="${len}" height="11" rx="3.6" fill="${paint}"/>
    <rect x="${len * 0.3}" y="1.8" width="${len * 0.4}" height="7.4" rx="2" fill="#000" opacity=".22"/>
    <path d="M${len * 0.71} 2q${len * 0.1} .4 ${len * 0.13} 3.5q-${len * 0.03} 3.1 -${len * 0.13} 3.5z" fill="#cfe6f7"/>
    <path d="M${len * 0.28} 2.3q-${len * 0.07} .5 -${len * 0.09} 3.2q${len * 0.02} 2.7 ${len * 0.09} 3.2z" fill="#cfe6f7" opacity=".85"/>
    <rect x="${len - 1.6}" y="1.6" width="1.2" height="2" rx=".6" fill="#fff6c9"/><rect x="${len - 1.6}" y="7.4" width="1.2" height="2" rx=".6" fill="#fff6c9"/>`;
  return vertical
    ? `<g transform="translate(${x + 11} ${y}) rotate(90)">${body}</g>`
    : `<g transform="translate(${x} ${y})">${body}</g>`;
}

function stopPerson(x: number, y: number, paint: string, scale: number, outline = false): string {
  return `<g transform="translate(${x} ${y}) scale(${scale})" ${outline ? 'stroke="#fff" stroke-width="1.4" paint-order="stroke"' : ''}>
    <path d="M-5.5 20v-7a5.5 5.5 0 0 1 11 0v7z" fill="${paint}"/>
    <circle cx="0" cy="3" r="3.8" fill="${paint}"/><circle cx="0" cy="3" r="3.8" fill="#fff" opacity=".35"/>
    <circle cx="-1.2" cy="1.8" r="1.1" fill="#fff" opacity=".6"/>
  </g>`;
}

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
  parking: {
    color: '#4f6b8a',
    // A little car park seen from above: the red car on its way to the gap in the kerb, the others parked
    // across and around it, bay lines on the asphalt.
    art: `<svg viewBox="0 0 120 72" aria-hidden="true">
      <rect x="22" y="5" width="72" height="62" rx="9" fill="#2a3140"/>
      <rect x="22" y="5" width="72" height="62" rx="9" fill="none" stroke="#fff" stroke-opacity=".08" stroke-width="2"/>
      ${[38, 50, 62, 74].map((x) => `<path d="M${x} 9v5M${x} 58v5" stroke="#fff" stroke-opacity=".22" stroke-width="1.2"/>`).join('')}
      <rect x="92" y="26" width="5" height="16" fill="#2a3140"/>
      ${[0, 1, 2, 3].map((k) => `<rect x="94" y="${12 + k * 3.5}" width="3" height="3.5" fill="${k % 2 ? '#fff' : '#e5484d'}"/><rect x="94" y="${42 + k * 3.5}" width="3" height="3.5" fill="${k % 2 ? '#e5484d' : '#fff'}"/>`).join('')}
      ${miniCar(29, 29, 22, false, '#e5484d')}
      ${miniCar(58, 11, 22, true, '#eab308')}
      ${miniCar(72, 26, 33, true, '#3b82f6')}
      ${miniCar(30, 48, 22, false, '#22c55e')}
      ${miniCar(29, 10, 22, false, '#8b5cf6')}
      <path d="M100 34h12M107 29.5l5 4.5-5 4.5" stroke="#e5484d" stroke-width="2.6" fill="none" stroke-linecap="round" stroke-linejoin="round"/>
      <path d="M22 31.5h4M20 36.5h5" stroke="#fff" stroke-opacity=".5" stroke-width="1.4" stroke-linecap="round"/>
    </svg>`,
  },
  boarding: {
    color: '#0d9488',
    // A bus at its stop with riders in the windows, a person stepping on and the queue in their colours.
    art: `<svg viewBox="0 0 120 72" aria-hidden="true">
      <rect x="0" y="58" width="120" height="14" fill="#000" opacity=".1"/>
      <path d="M0 64.5h120" stroke="#fff" stroke-opacity=".55" stroke-width="1.4" stroke-dasharray="7 6"/>
      <rect x="5" y="17" width="66" height="35" rx="7" fill="#0d9488"/>
      <rect x="5" y="17" width="66" height="5" rx="2.5" fill="#fff" opacity=".22"/>
      <rect x="5" y="44" width="66" height="8" rx="3.5" fill="#064e47" opacity=".5"/>
      ${[0, 1, 2].map((k) => `<rect x="${10 + k * 13}" y="25" width="10" height="11" rx="2" fill="#d6ebfa"/>`).join('')}
      ${[0, 1].map((k) => `<circle cx="${15 + k * 13}" cy="29.5" r="2.4" fill="#0b3b36"/><path d="M${11.5 + k * 13} 36v-1.6a3.5 3.5 0 0 1 7 0V36z" fill="#0b3b36"/>`).join('')}
      <rect x="49" y="24" width="10" height="24" rx="2" fill="#d6ebfa" opacity=".85"/>
      <path d="M61 24h4.5q3.5 0 4 4v8H61z" fill="#d6ebfa"/>
      <rect x="67" y="40" width="4" height="4" rx="1.5" fill="#fff6c9"/>
      ${[17, 57].map((x) => `<circle cx="${x}" cy="53" r="6" fill="#16181d"/><circle cx="${x}" cy="53" r="2.4" fill="#9aa3b2"/>`).join('')}
      ${stopPerson(54, 29, '#0d9488', 0.9, true)}
      <path d="M77 22v36" stroke="#9aa3b2" stroke-width="1.8"/>
      <rect x="72" y="13" width="10" height="10" rx="2.5" fill="#fff"/><text x="77" y="21.2" class="on" style="font-size:8px">P</text>
      ${stopPerson(84, 38, '#e5484d', 1)}
      ${stopPerson(96, 42, '#eab308', 0.85)}
      ${stopPerson(106, 45, '#8b5cf6', 0.72)}
    </svg>`,
  },
  flow: {
    color: '#65a30d',
    // Two pairs joined by paths on a little board, one pair still apart.
    art: `<svg viewBox="0 0 120 72" aria-hidden="true">
      <rect class="tile" x="34" y="8" width="56" height="56" rx="7"/>
      <path d="M41 15h28v14h14" stroke="#e5484d" stroke-width="5" fill="none" stroke-linecap="round" stroke-linejoin="round"/>
      <path d="M41 29v28h14" stroke="#3b82f6" stroke-width="5" fill="none" stroke-linecap="round" stroke-linejoin="round"/>
      <circle cx="41" cy="15" r="5" fill="#e5484d"/><circle cx="83" cy="29" r="5" fill="#e5484d"/>
      <circle cx="41" cy="29" r="5" fill="#3b82f6"/><circle cx="55" cy="57" r="5" fill="#3b82f6"/>
      <circle cx="69" cy="43" r="5" fill="#eab308"/><circle cx="83" cy="57" r="5" fill="#eab308"/>
    </svg>`,
  },  lights: {
    color: '#4338ca',
    // A rig of spotlights at night: one tapped, the cross around it lit, the rest dark.
    art: `<svg viewBox="0 0 120 72" aria-hidden="true">
      <defs>
        <linearGradient id="lta-bg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#25206b"/><stop offset="1" stop-color="#0b0a1f"/></linearGradient>
        <radialGradient id="lta-glow"><stop offset="0" stop-color="#fde68a" stop-opacity=".85"/><stop offset="1" stop-color="#fde68a" stop-opacity="0"/></radialGradient>
        <radialGradient id="lta-on" cx=".38" cy=".35" r=".7"><stop offset="0" stop-color="#fffbeb"/><stop offset=".55" stop-color="#fde047"/><stop offset="1" stop-color="#f59e0b"/></radialGradient>
      </defs>
      <rect width="120" height="72" fill="url(#lta-bg)"/>
      <path d="M18 7h84" stroke="#6366f1" stroke-opacity=".5" stroke-width="2" stroke-linecap="round"/>
      ${[0, 1, 2, 3, 4].map((c) => `<path d="M${30 + c * 15} 7v6" stroke="#6366f1" stroke-opacity=".4" stroke-width="1.2"/>`).join('')}
      ${[0, 1, 2].flatMap((r) => [0, 1, 2, 3, 4].map((c) => {
        const x = 30 + c * 15;
        const y = 20 + r * 16;
        const lit = (r === 1 && c >= 1 && c <= 3) || (c === 2 && r !== 1) || (r === 0 && c === 4) || (r === 2 && c === 0);
        return lit
          ? `<circle cx="${x}" cy="${y}" r="11" fill="url(#lta-glow)"/><circle cx="${x}" cy="${y}" r="5.4" fill="url(#lta-on)"/>`
          : `<circle cx="${x}" cy="${y}" r="5.4" fill="#1e1b4b" stroke="#4f46e5" stroke-opacity=".55" stroke-width="1"/><circle cx="${x - 1.6}" cy="${y - 1.6}" r="1.2" fill="#fff" opacity=".12"/>`;
      })).join('')}
      <circle cx="60" cy="36" r="9" fill="none" stroke="#fff" stroke-opacity=".7" stroke-width="1.2"/>
      <circle cx="60" cy="36" r="12.5" fill="none" stroke="#fff" stroke-opacity=".25" stroke-width="1"/>
    </svg>`,
  },
  slide: {
    color: '#059669',
    // A 3×3 rack of numbered plates with one gap, the 6 sliding up into it.
    art: `<svg viewBox="0 0 120 72" aria-hidden="true">
      <defs>
        <linearGradient id="sla-bg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0b5a45"/><stop offset="1" stop-color="#03231b"/></linearGradient>
        <linearGradient id="sla-tile" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f8fafc"/><stop offset="1" stop-color="#cbd5e1"/></linearGradient>
        <linearGradient id="sla-home" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#6ee7b7"/><stop offset="1" stop-color="#10b981"/></linearGradient>
      </defs>
      <rect width="120" height="72" fill="url(#sla-bg)"/>
      <rect x="32" y="7" width="56" height="58" rx="7" fill="#000" opacity=".28"/>
      ${[1, 2, 3, 4, 5, 0, 7, 8, 6].map((t, i) => {
        const x = 35 + (i % 3) * 17.3;
        const y = 10 + Math.floor(i / 3) * 17.6 - (t === 6 ? 6 : 0);
        if (!t) return `<rect x="${x}" y="${y}" width="15.4" height="15.4" rx="3.5" fill="none" stroke="#6ee7b7" stroke-opacity=".5" stroke-width="1" stroke-dasharray="2.5 2"/>`;
        const home = t === i + 1;
        return `<rect x="${x}" y="${y + 1}" width="15.4" height="15.4" rx="3.5" fill="#000" opacity=".3"/>
          <rect x="${x}" y="${y}" width="15.4" height="15.4" rx="3.5" fill="url(#${home ? 'sla-home' : 'sla-tile'})"/>
          <text x="${x + 7.7}" y="${y + 11.2}" style="font:900 10px system-ui,sans-serif;fill:${home ? '#064e3b' : '#1e293b'}">${t}</text>`;
      }).join('')}
      <path d="M100 52V30M95.5 34.5L100 30l4.5 4.5" stroke="#6ee7b7" stroke-width="2.2" fill="none" stroke-linecap="round" stroke-linejoin="round"/>
    </svg>`,
  },
  nim: {
    color: '#be123c',
    // Three loaded bars; plates come off one from the outside, the last plate glowing as the prize.
    art: `<svg viewBox="0 0 120 72" aria-hidden="true">
      <defs>
        <linearGradient id="nma-bg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#4c0c1f"/><stop offset="1" stop-color="#14050a"/></linearGradient>
        <radialGradient id="nma-glow"><stop offset="0" stop-color="#fde68a" stop-opacity=".7"/><stop offset="1" stop-color="#fde68a" stop-opacity="0"/></radialGradient>
      </defs>
      <rect width="120" height="72" fill="url(#nma-bg)"/>
      ${([[18, '#e5484d', 5], [36, '#3b82f6', 2], [54, '#eab308', 4]] as const).map(([y, paint, n]) => `
        <path d="M10 ${y}h84" stroke="#cbd5e1" stroke-width="2.4" stroke-linecap="round"/>
        <rect x="18" y="${y - 5}" width="4" height="10" rx="1.2" fill="#94a3b8"/>
        ${Array.from({ length: n }, (_, k) => `<rect x="${24 + k * 6.4}" y="${y - 8}" width="5.2" height="16" rx="1.8" fill="${paint}"/><rect x="${24.8 + k * 6.4}" y="${y - 6.5}" width="1.3" height="13" rx=".6" fill="#fff" opacity=".28"/>`).join('')}`).join('')}
      <g transform="rotate(16 73 27)" opacity=".95"><rect x="70" y="19" width="5.2" height="16" rx="1.8" fill="#3b82f6"/></g>
      <g transform="rotate(30 86 22)" opacity=".7"><rect x="83" y="14" width="5.2" height="16" rx="1.8" fill="#3b82f6"/></g>
      <path d="M54 30q14-12 40-8" stroke="#fff" stroke-opacity=".5" stroke-width="1.2" fill="none" stroke-dasharray="2.5 2" stroke-linecap="round"/>
      <circle cx="104" cy="56" r="11" fill="url(#nma-glow)"/>
      <path d="M99 50h10v4a5 5 0 0 1-10 0z M101 59h6v2h-6z" fill="#fbbf24"/>
      <path d="M99 51.5h-2.4a2.6 2.6 0 0 0 2.4 3.6M109 51.5h2.4a2.6 2.6 0 0 1-2.4 3.6" stroke="#fbbf24" stroke-width="1.1" fill="none"/>
    </svg>`,
  },
  nono: {
    color: '#c026d3',
    // A 5×5 board with its number clues, a heart half drawn in and a cross on a sure-empty square.
    art: `<svg viewBox="0 0 120 72" aria-hidden="true">
      <defs><linearGradient id="nna-bg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#5e1a6b"/><stop offset="1" stop-color="#210a2a"/></linearGradient>
        <linearGradient id="nna-tile" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f7b6ff"/><stop offset="1" stop-color="#cf43e2"/></linearGradient></defs>
      <rect width="120" height="72" fill="url(#nna-bg)"/>
      ${(() => {
        const drawn = new Set([1, 3, 5, 6, 7, 8, 9, 10, 11, 12, 16, 17]);
        const s = 9.6;
        const x0 = 50;
        const y0 = 17;
        const cells = Array.from({ length: 25 }, (_, i) => {
          const x = x0 + (i % 5) * s;
          const y = y0 + Math.floor(i / 5) * s;
          const fill = drawn.has(i) ? '<rect x="' + (x + 0.9) + '" y="' + (y + 0.9) + '" width="' + (s - 1.8) + '" height="' + (s - 1.8) + '" rx="1.6" fill="url(#nna-tile)"/>' : '';
          const cross = i === 0 || i === 4 || i === 15 ? '<path d="M' + (x + 3) + ' ' + (y + 3) + 'l' + (s - 6) + ' ' + (s - 6) + 'm0 -' + (s - 6) + 'l-' + (s - 6) + ' ' + (s - 6) + '" stroke="#f0abfc" stroke-opacity=".55" stroke-width="1.1" stroke-linecap="round"/>' : '';
          return '<rect x="' + x + '" y="' + y + '" width="' + s + '" height="' + s + '" fill="#fff" fill-opacity=".04" stroke="#f0abfc" stroke-opacity=".25" stroke-width=".6"/>' + fill + cross;
        }).join('');
        const cols = ['2', '3', '4', '3', '2'].map((t, c) => '<text x="' + (x0 + c * s + s / 2) + '" y="' + (y0 - 3) + '" style="font:800 6px system-ui,sans-serif;fill:#f5d0fe">' + t + '</text>').join('');
        const rows = ['1 1', '5', '5', '3', '1'].map((t, r) => '<text x="' + (x0 - 7) + '" y="' + (y0 + r * s + s / 2 + 2.2) + '" style="font:800 6px system-ui,sans-serif;fill:#f5d0fe;white-space:pre;word-spacing:2px">' + t + '</text>').join('');
        return cells + cols + rows;
      })()}
    </svg>`,
  },
  crowns: {
    color: '#ca8a04',
    // The throne room: the board as an enamel floor and, on its cushion under the light, the crown still to be placed.
    art: `<svg viewBox="0 0 120 72" aria-hidden="true">
      <defs>
        <radialGradient id="cra-bg" cx=".5" cy=".3" r=".8"><stop offset="0" stop-color="#b8304f"/><stop offset=".55" stop-color="#6b152f"/><stop offset="1" stop-color="#2c0714"/></radialGradient>
        <radialGradient id="cra-glow"><stop offset="0" stop-color="#ffe9a8" stop-opacity=".85"/><stop offset=".45" stop-color="#ffd166" stop-opacity=".3"/><stop offset="1" stop-color="#ffd166" stop-opacity="0"/></radialGradient>
        <linearGradient id="cra-fade" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2c0714" stop-opacity=".5"/><stop offset=".5" stop-color="#2c0714" stop-opacity="0"/></linearGradient>
        <linearGradient id="cra-cushion" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ff5f7d"/><stop offset=".5" stop-color="#d3264a"/><stop offset="1" stop-color="#7d0f2a"/></linearGradient>
      </defs>
      <rect width="120" height="72" fill="url(#cra-bg)"/>
      <path d="${Array.from({ length: 11 }, (_, k) => `M${k * 12} 0q${k % 2 ? 2.5 : -2.5} 22 0 46`).join('')}" fill="none" stroke="#22050f" stroke-opacity=".38" stroke-width="3.5"/>
      ${(() => {
        // The floor goes away from us: straight lines that meet far behind the crown.
        const paint = ['#c42548', '#18a3b5', '#e8693a', '#2c62d6', '#1b9a5f', '#8446d0', '#c9bab4'];
        const map = ['0011122', '0331442', '5334466', '5534466'];
        const rows = [42, 47, 54, 63, 75];
        const at = (r: number, c: number): string => `${(60 + (c - 3.5) * (13 + (rows[r] - 42) * 0.42)).toFixed(1)} ${rows[r]}`;
        const quad = (r: number, c: number): string => `M${at(r, c)}L${at(r, c + 1)}L${at(r + 1, c + 1)}L${at(r + 1, c)}Z`;
        const tiles = map.map((row, r) => [...row].map((k, c) => `<path d="${quad(r, c)}" fill="${paint[Number(k)]}" stroke="#000" stroke-opacity=".25" stroke-width=".7"/><path d="M${at(r, c)}L${at(r, c + 1)}" stroke="#fff" stroke-opacity=".35" stroke-width=".6"/>`).join('')).join('');
        const wire = map.map((row, r) => [...row].map((k, c) => (row[c + 1] && row[c + 1] !== k ? `M${at(r, c + 1)}L${at(r + 1, c + 1)}` : '') + (map[r + 1] && map[r + 1][c] !== k ? `M${at(r + 1, c)}L${at(r + 1, c + 1)}` : '')).join('')).join('');
        const edge = `M${at(4, 0)}L${at(0, 0)}L${at(0, 7)}L${at(4, 7)}`;
        return `${tiles}<path d="${wire}${edge}" fill="none" stroke="#472605" stroke-width="2.2" stroke-linejoin="round" stroke-linecap="round"/><path d="${wire}${edge}" fill="none" stroke="#f2b93f" stroke-width="1.2" stroke-linejoin="round" stroke-linecap="round"/><path d="M${at(4, 0)}L${at(0, 0)}L${at(0, 7)}L${at(4, 7)}Z" fill="url(#cra-fade)"/>`;
      })()}
      <path d="M46-4H74L98 58H22Z" fill="#ffe9a8" opacity=".13"/>
      <circle cx="60" cy="27" r="34" fill="url(#cra-glow)"/>
      <ellipse cx="60" cy="60.5" rx="29" ry="4" fill="#12030a" opacity=".55"/>
      <path d="M33.5 48.5Q46 45 60 45T86.5 48.5Q84 53.5 87 59.5Q74 62.5 60 62.5T33 59.5Q36 53.5 33.5 48.5Z" fill="url(#cra-cushion)" stroke="#4b0717" stroke-width="1.3" stroke-linejoin="round"/>
      <path d="M35.5 54Q48 57 60 57T84.5 54" fill="none" stroke="#ffd166" stroke-width="1.1"/><path d="M41 49.5Q50 47.2 58 47.2" fill="none" stroke="#fff" stroke-opacity=".5" stroke-width="1.2" stroke-linecap="round"/>
      ${[[33.5, 48.5], [86.5, 48.5], [33, 59.5], [87, 59.5]].map(([x, y]) => `<path d="M${x - 1.6} ${y + 1}h3.2l1 4.6h-5.2Z" fill="#e2aa3a" stroke="#4b2505" stroke-width=".6"/><circle cx="${x}" cy="${y}" r="1.9" fill="#ffe08a" stroke="#4b2505" stroke-width=".6"/>`).join('')}
      <ellipse cx="60" cy="49.5" rx="15" ry="2.3" fill="#4b0717" opacity=".6"/>
      <g transform="translate(37.2 5.5) scale(1.9)">${CROWN}</g>
      ${[[27, 17, 1], [93, 13, 1.25], [88, 33, 0.7], [34, 36, 0.65]].map(([x, y, k]) => `<path transform="translate(${x} ${y}) scale(${k})" d="M0-5Q.7-.7 5 0 .7.7 0 5-.7.7-5 0-.7-.7 0-5Z" fill="#fff3c4"/>`).join('')}
    </svg>`,
  },
  stack: {
    color: '#ea580c',
    // Night gym like the game: a tower of glossy plates, each one trimmed a little, the cut-off piece tumbling
    // and the next plate sliding in over the top.
    art: `<svg viewBox="0 0 120 72" aria-hidden="true">
      <defs>
        <linearGradient id="sta-sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1f4a6e"/><stop offset="1" stop-color="#0b1526"/></linearGradient>
        ${[24, 40, 95, 165, 205, 265, 320].map((h, k) => `<linearGradient id="sta-p${k}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="hsl(${h} 85% 62%)"/><stop offset="1" stop-color="hsl(${h} 80% 44%)"/></linearGradient>`).join('')}
      </defs>
      <rect width="120" height="72" fill="url(#sta-sky)"/>
      ${[[12, 9], [26, 18], [97, 7], [108, 20], [88, 14]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r=".7" fill="#fff" opacity=".5"/>`).join('')}
      <rect y="63" width="120" height="9" fill="#fff" opacity=".08"/>
      <ellipse cx="59" cy="63.5" rx="28" ry="1.8" fill="#000" opacity=".35"/>
      ${[[32, 54], [34, 50], [36, 47], [37, 45], [39, 42], [40, 40]].map(([x, w], k) => {
        const y = 55 - k * 7.4;
        return `<rect x="${x}" y="${y}" width="${w}" height="6.8" rx="3.4" fill="url(#sta-p${k})"/><rect x="${x + 3}" y="${y + 1.2}" width="${w - 6}" height="1.5" rx=".75" fill="#fff" opacity=".3"/>`;
      }).join('')}
      <g transform="rotate(28 86 31)"><rect x="80" y="28" width="11" height="6.8" rx="3" fill="url(#sta-p5)"/></g>
      <path d="M90 38.5l2 2.5M84 40l-.5 3" stroke="#fff" stroke-opacity=".35" stroke-width="1" stroke-linecap="round"/>
      <rect x="64" y="10" width="40" height="6.8" rx="3.4" fill="url(#sta-p6)"/>
      <rect x="67" y="11.2" width="34" height="1.5" rx=".75" fill="#fff" opacity=".3"/>
      <path d="M107 11.5h7M109 15h6" stroke="#fff" stroke-opacity=".45" stroke-width="1.3" stroke-linecap="round"/>
      <path d="M64 17.4v2.2" stroke="#fff" stroke-opacity=".5" stroke-width="1" stroke-dasharray="1 1.4"/>
    </svg>`,
  },
  merge: {
    color: '#db2777',
    // The bucket as in the game: real plates (25, 20, 15, 5…) at the bottom, two green 10s fusing with a «+4»,
    // the next plate aiming from the top and the red danger line.
    art: `<svg viewBox="0 0 120 72" aria-hidden="true">
      <defs>
        <linearGradient id="mga-bg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#3a1830"/><stop offset="1" stop-color="#140c14"/></linearGradient>
        <radialGradient id="mga-glow"><stop offset="0" stop-color="#4ade80" stop-opacity=".75"/><stop offset="1" stop-color="#4ade80" stop-opacity="0"/></radialGradient>
        ${MG_TIERS.map((t, k) => `<radialGradient id="mga-t${k}" cx=".32" cy=".32" r=".8"><stop offset="0" stop-color="${t.color}"/><stop offset="1" stop-color="${t.dark}"/></radialGradient>`).join('')}
      </defs>
      <rect width="120" height="72" fill="url(#mga-bg)"/>
      <g transform="translate(6 3.6) scale(.9)">
      <rect x="21" y="14" width="78" height="55" rx="5" fill="#fff" opacity=".05"/>
      <path d="M21 14v50a5 5 0 0 0 5 5h68a5 5 0 0 0 5-5V14" fill="none" stroke="#fff" stroke-opacity=".28" stroke-width="2"/>
      <path d="M23 21h74" stroke="#e5484d" stroke-opacity=".8" stroke-width="1" stroke-dasharray="3 2.5"/>
      <path d="M84 15v22" stroke="#fff" stroke-opacity=".3" stroke-width=".8"/>
      <circle cx="51.5" cy="37.5" r="14" fill="url(#mga-glow)"/>
      ${([[35, 56, 12, 6], [57, 58, 10, 5], [75.5, 59.5, 8.5, 4], [90, 62, 6, 2], [72, 46, 5, 1], [45, 37, 7, 3], [58, 38, 7, 3]] as const).map(([x, y, r, k]) => `
        <circle cx="${x}" cy="${y}" r="${r}" fill="url(#mga-t${k})"/>
        <circle cx="${x}" cy="${y}" r="${r * 0.72}" fill="none" stroke="#000" stroke-opacity=".25" stroke-width="${Math.max(0.6, r * 0.08)}"/>
        <circle cx="${x}" cy="${y}" r="${r * 0.16}" fill="#1b1d22"/>
        <text x="${x}" y="${y - r * 0.42}" dominant-baseline="central" style="font:900 ${(r * 0.42).toFixed(1)}px system-ui,sans-serif;fill:${MG_TIERS[k].ink}">${String(MG_TIERS[k].kg).replace('.', ',')}</text>`).join('')}
      ${([[51.5, 26.5, 1.2], [40, 29, 0.8], [63, 29, 0.9], [44, 46, 0.6], [62, 46.5, 0.7]] as const).map(([x, y, k]) => `<path d="M${x} ${y - 3 * k}l${0.8 * k} ${2.2 * k} ${2.2 * k} ${0.8 * k}-${2.2 * k} ${0.8 * k}-${0.8 * k} ${2.2 * k}-${0.8 * k}-${2.2 * k}-${2.2 * k}-${0.8 * k} ${2.2 * k}-${0.8 * k}z" fill="#bbf7d0"/>`).join('')}
      <text x="69" y="23" style="font:900 7px system-ui,sans-serif;fill:#fff">+4</text>
      <circle cx="84" cy="9" r="5" fill="url(#mga-t1)"/>
      <circle cx="84" cy="9" r=".9" fill="#1b1d22"/>
      </g>
    </svg>`,
  },
  rope: {
    color: '#0284c7',
    // Night gym: the jumper in mid-air, the rope whipping under the trainers, faint arcs of its turn.
    art: `<svg viewBox="0 0 120 72" aria-hidden="true">
      <defs><linearGradient id="rpa-sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1d4f8a"/><stop offset="1" stop-color="#0b1733"/></linearGradient></defs>
      <rect width="120" height="72" fill="url(#rpa-sky)"/>
      <rect y="61" width="120" height="11" fill="#fff" opacity=".08"/>
      <ellipse cx="60" cy="63" rx="7" ry="1.6" fill="#000" opacity=".4"/>
      <path d="M47 38C40 -2 80 -2 73 38" fill="none" stroke="#ffd43b" stroke-width="1.6" stroke-opacity=".22"/>
      <g stroke-linecap="round" stroke-linejoin="round" fill="none">
        <path d="M57.5 40l-1.5 5 1 5M62.5 40l1.5 5-1 5" stroke="#f0c29b" stroke-width="2.6"/>
        <path d="M56 24.5l-3 6.5-6 7M64 24.5l3 6.5 6 7" stroke="#f0c29b" stroke-width="2.2"/>
        <path d="M56 24.5l-1.2 2.6M64 24.5l1.2 2.6" stroke="#ff7a3d" stroke-width="3"/>
      </g>
      <path d="M54.5 23.5q0-1.5 2.5-1.5h6q2.5 0 2.5 1.5l-1 13h-9z" fill="#ff7a3d"/>
      <rect x="55.2" y="24" width="2" height="11.5" fill="#fff" opacity=".18"/>
      <rect x="55.3" y="35.5" width="9.4" height="5" rx="1.6" fill="#1f2937"/>
      <rect x="54.3" y="49.6" width="5" height="2.4" rx="1" fill="#f8fafc"/><rect x="60.7" y="49.6" width="5" height="2.4" rx="1" fill="#f8fafc"/>
      <rect x="59" y="19" width="2" height="3" fill="#f0c29b"/>
      <circle cx="55.9" cy="16.6" r="1" fill="#f0c29b"/><circle cx="64.1" cy="16.6" r="1" fill="#f0c29b"/>
      <circle cx="60" cy="16" r="4.2" fill="#f0c29b"/>
      <path d="M55.7 15.6a4.4 4.4 0 0 1 8.6 0q-3.5-1.6-8.6 0z" fill="#2b2118"/>
      <circle cx="58.5" cy="16.6" r=".55" fill="#1b1d22"/><circle cx="61.5" cy="16.6" r=".55" fill="#1b1d22"/>
      <path d="M58.8 18.4q1.2 .9 2.4 0" stroke="#7a3e2a" stroke-width=".6" fill="none" stroke-linecap="round"/>
      <path d="M47 38C40 62 80 62 73 38" fill="none" stroke="#ffd43b" stroke-width="2.4" stroke-linecap="round"/>
      <rect x="45.8" y="34.5" width="2.4" height="5.4" rx="1" fill="#e5484d"/><rect x="71.8" y="34.5" width="2.4" height="5.4" rx="1" fill="#e5484d"/>
      ${[[40, 55, 1], [82, 52, 0.8], [36, 46, 0.6]].map(([x, y, k]) => `<path d="M${x} ${y - 3 * k}l${0.8 * k} ${2.2 * k} ${2.2 * k} ${0.8 * k}-${2.2 * k} ${0.8 * k}-${0.8 * k} ${2.2 * k}-${0.8 * k}-${2.2 * k}-${2.2 * k}-${0.8 * k} ${2.2 * k}-${0.8 * k}z" fill="#ffd43b"/>`).join('')}
    </svg>`,
  },
  sprint: {
    color: '#dc2626',
    // A stadium at dusk: floodlights, a full stand, the red track to the horizon, a bench and a shake ahead,
    // and the runner with the 17 on the back.
    art: `<svg viewBox="0 0 120 72" aria-hidden="true">
      <defs>
        <linearGradient id="spa-sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1c2442"/><stop offset=".7" stop-color="#3b3f6b"/><stop offset="1" stop-color="#e8875f"/></linearGradient>
        <radialGradient id="spa-glow"><stop offset="0" stop-color="#fff4d6" stop-opacity=".7"/><stop offset="1" stop-color="#fff4d6" stop-opacity="0"/></radialGradient>
      </defs>
      <rect width="120" height="22" fill="url(#spa-sky)"/>
      ${[16, 104].map((x) => `<circle cx="${x}" cy="5" r="12" fill="url(#spa-glow)"/><path d="M${x} 22V6" stroke="#0f1424" stroke-width="1.2"/><rect x="${x - 4.5}" y="3" width="9" height="3.4" rx="1" fill="#fff6dc"/>`).join('')}
      <rect y="15" width="120" height="7" fill="#232a44"/>
      ${[0, 1, 2].map((r) => Array.from({ length: 30 }, (_, i) => `<rect x="${i * 4 + (r % 2) * 2 + 0.5}" y="${16 + r * 2}" width="1.2" height="1.2" fill="${['#f87171', '#fbbf24', '#60a5fa', '#f1f5f9', '#34d399', '#c084fc'][(i * 7 + r * 13) % 6]}" opacity=".8"/>`).join('')).join('')}
      <rect y="22" width="120" height="50" fill="#2f7d43"/>
      <path d="M0 29h120v4H0zM0 41h120v6H0zM0 58h120v8H0z" fill="#fff" opacity=".06"/>
      <path d="M53 22h14l39 50H14z" fill="#c2533f"/>
      <path d="M53 22L14 72M58.3 22L45 72M61.7 22L75 72M67 22l39 50" stroke="#fff" stroke-opacity=".85" stroke-width=".9"/>
      <path d="M43.6 34h32.8" stroke="#fff" stroke-opacity=".8" stroke-width="1"/>
      <path d="M6 40l8-9M108 52l7-8M2 58l9-10" stroke="#fff" stroke-opacity=".3" stroke-width="1" stroke-linecap="round"/>
      <ellipse cx="68.5" cy="30.6" rx="3.6" ry=".7" fill="#000" opacity=".3"/>
      <path d="M66 30.5v-2M71 30.5v-2" stroke="#9aa3b2" stroke-width=".7"/><rect x="64.8" y="27.2" width="7.4" height="1.8" rx=".7" fill="#334155"/>
      <ellipse cx="47" cy="45" rx="4" ry="1.2" fill="#f472b6" opacity=".45"/>
      <rect x="45.6" y="38.6" width="2.8" height="5.6" rx=".8" fill="#e2e8f0" opacity=".9"/><rect x="45.9" y="40.6" width="2.2" height="3.4" rx=".6" fill="#f472b6"/><rect x="45.4" y="37.6" width="3.2" height="1.3" rx=".4" fill="#111317"/>
      <ellipse cx="60" cy="67.5" rx="6" ry="1.4" fill="#000" opacity=".35"/>
      <g stroke-linecap="round" fill="none">
        <path d="M58.2 57.5v4.5v5" stroke="#e8b48a" stroke-width="2.4"/>
        <path d="M61.8 57.5l.4 3.4-.4 2.4" stroke="#e8b48a" stroke-width="2.4"/>
        <path d="M55.6 47.5l-1.6 4.6 1.2 3M64.4 47.5l1.6 4.2-.4-3.4" stroke="#e8b48a" stroke-width="1.8"/>
      </g>
      <rect x="56.2" y="65.6" width="4" height="2.2" rx=".8" fill="#f8fafc"/><rect x="60.1" y="62.6" width="4" height="2.2" rx=".8" fill="#f8fafc"/><rect x="60.3" y="64.4" width="3.6" height=".6" fill="#64748b"/>
      <rect x="56.2" y="55.6" width="7.6" height="3.4" rx="1.2" fill="#111827"/>
      <path d="M55.4 46.6h9.2l-.9 9.4h-7.4z" fill="#ff7a3d"/>
      <rect x="57.3" y="48.6" width="5.4" height="3.8" rx=".5" fill="#f8fafc"/>
      <text x="60" y="51.75" style="font-size:3.3px;fill:#111827;font-weight:900">17</text>
      <rect x="59.1" y="44.6" width="1.8" height="2.2" fill="#e8b48a"/>
      <circle cx="57.6" cy="43" r=".7" fill="#e8b48a"/><circle cx="62.4" cy="43" r=".7" fill="#e8b48a"/>
      <circle cx="60" cy="42.4" r="2.6" fill="#2b2118"/>
    </svg>`,
  },
  munch: {
    color: '#4f46e5',
    // The chase, close up: two pillows just out of bed after the kettlebell, which is about to reach a shake.
    art: `<svg viewBox="0 0 120 72" aria-hidden="true">
      <defs>
        <radialGradient id="mua-floor" cx=".6" cy=".5" r=".75"><stop offset="0" stop-color="#3a4c80"/><stop offset="1" stop-color="#10162d"/></radialGradient>
        <radialGradient id="mua-bell" cx=".34" cy=".3" r=".8"><stop offset="0" stop-color="#ffb39c"/><stop offset=".42" stop-color="#ff6442"/><stop offset="1" stop-color="#bf3218"/></radialGradient>
        <radialGradient id="mua-pink" cx=".36" cy=".32" r=".8"><stop offset="0" stop-color="#ffc9e0"/><stop offset=".5" stop-color="#ff8fbd"/><stop offset="1" stop-color="#cf4f8c"/></radialGradient>
        <radialGradient id="mua-gold" cx=".36" cy=".32" r=".8"><stop offset="0" stop-color="#fff0b8"/><stop offset=".5" stop-color="#ffd45e"/><stop offset="1" stop-color="#cc901f"/></radialGradient>
        <radialGradient id="mua-glow"><stop offset="0" stop-color="#ff6eb9" stop-opacity=".85"/><stop offset="1" stop-color="#ff6eb9" stop-opacity="0"/></radialGradient>
        <clipPath id="mua-bite"><path d="M-1.5 1.5L10.3-8A13.2 13.2 0 1 0 10.3 9.8Z"/></clipPath>
      </defs>
      <rect width="120" height="72" fill="url(#mua-floor)"/>
      ${Array.from({ length: 60 }, (_, i) => `<rect x="${((i * 0.754877) % 1 * 120).toFixed(1)}" y="${(14 + (i * 0.56984) % 1 * 50).toFixed(1)}" width="${1 + (i % 3) * 0.4}" height=".9" rx=".3" fill="${i % 6 ? '#6d86c6' : '#e7c56a'}" opacity=".35"/>`).join('')}
      ${[[-6, 78, -3], [97, 130, -3], [-6, 40, 65], [59, 130, 65]].map(([a, b, y]) => `<rect x="${a}" y="${y + 6}" width="${b - a}" height="14" rx="7" fill="#000" opacity=".35"/><rect x="${a}" y="${y + 3}" width="${b - a}" height="13" rx="6.5" fill="#1d3a80"/><rect x="${a}" y="${y - 1}" width="${b - a}" height="13" rx="6.5" fill="#3f78ea"/><rect x="${a + 2.6}" y="${y + 1.6}" width="${b - a - 5.2}" height="7.8" rx="3.9" fill="none" stroke="#6fa0ff" stroke-width="1"/><path d="M${a + 7} ${y + 1.2}H${b - 7}" stroke="#fff" stroke-opacity=".5" stroke-width="1.2" stroke-linecap="round"/>`).join('')}
      <path d="M25 30h12M22 44h11M44 25h7M42 50h8" stroke="#fff" stroke-opacity=".3" stroke-width="1.5" stroke-linecap="round"/>
      ${[[90.5, 38], [87.5, 17], [87.5, 5], [49.5, 62], [49.5, 70]].map(([x, y]) => `<ellipse cx="${x + 0.3}" cy="${y + 2.4}" rx="2.4" ry="1" fill="#000" opacity=".4"/><circle cx="${x}" cy="${y}" r="2.5" fill="#e59a2b"/><circle cx="${x - 0.2}" cy="${y - 0.3}" r="1.9" fill="#ffd98a"/><circle cx="${x - 0.8}" cy="${y - 0.9}" r=".7" fill="#fffdf0"/>`).join('')}
      <circle cx="106" cy="38" r="17" fill="url(#mua-glow)"/><ellipse cx="106" cy="50" rx="6" ry="1.8" fill="#000" opacity=".45"/>
      <g transform="translate(106 38) rotate(8)" stroke-linejoin="round">
        <path d="M-6-5H6L4.8 10.5H-4.8Z" fill="#ff5fae" stroke="#5e1440" stroke-width="1.7"/><path d="M-5.7-5H5.7L5.4-1.4H-5.4Z" fill="#ffd9ec"/><path d="M-3.7-3.5l.6 12" stroke="#fff" stroke-opacity=".6" stroke-width="1.5" stroke-linecap="round"/>
        <path d="M2-.6-1.6 4.2H.7L-.5 8.5 3.3 3H1Z" fill="#fff"/><rect x="-7.2" y="-9" width="14.4" height="4.4" rx="1.5" fill="#f4f6ff" stroke="#5e1440" stroke-width="1.5"/><rect x="-.5" y="-11.5" width="4.6" height="2.9" rx=".9" fill="#ffc62e" stroke="#5e1440" stroke-width="1"/>
      </g>
      ${[['mua-gold', '#8f5c0a', '#ffd45e', 'translate(12 41) rotate(-7) scale(.92)', '<g fill="#ff6f91" stroke="#8d2142" stroke-width="1.1"><rect x="-10.5" y="-15" width="6" height="5.4" rx="1.7" transform="rotate(-10 -7 -12)"/><rect x="-3" y="-16.5" width="6" height="5.4" rx="1.7"/><rect x="4.5" y="-15" width="6" height="5.4" rx="1.7" transform="rotate(10 7 -12)"/></g>', 1.1],
        ['mua-pink', '#8f2358', '#ff8fbd', 'translate(37 36) rotate(6)', '<path d="M10-10Q5.6-24-5-22.5-15-21-15.5-12.5-8.5-17-10-10Z" fill="#7b5cf0" stroke="#37237f" stroke-width="1.3" stroke-linejoin="round"/><path d="M-9.5-9.8Q0-12.5 9.5-9.8" fill="none" stroke="#37237f" stroke-width="4.6" stroke-linecap="round"/><path d="M-9.5-9.8Q0-12.5 9.5-9.8" fill="none" stroke="#fff6dd" stroke-width="2.9" stroke-linecap="round"/><circle cx="-15.5" cy="-11" r="2.9" fill="#fff6dd" stroke="#37237f" stroke-width="1.1"/>', 2.6]].map(([fill, seam, lid, move, wear, yawn]) => `<g transform="${move}">
        <ellipse cy="15" rx="12" ry="2.4" fill="#000" opacity=".4"/>
        <path d="M-13.5-12.4Q-5-10 0-10.5 5-10 13.5-12.4 10.8 0 13.5 13.2 5 11.3 0 11.9-5 11.3-13.5 13.2-10.8 0-13.5-12.4Z" fill="url(#${fill})" stroke="${seam}" stroke-width="1.7" stroke-linejoin="round"/>
        <ellipse cx="-8" cy="5" rx="2" ry="1.3" fill="#ff506e" opacity=".45"/><ellipse cx="8.5" cy="5" rx="2" ry="1.3" fill="#ff506e" opacity=".45"/>
        ${[-4, 5].map((x) => `<circle cx="${x}" cy=".3" r="3.5" fill="#fff" stroke="#241a35" stroke-width=".9"/><circle cx="${x + 1.3}" cy="1" r="1.8" fill="#241a35"/><path d="M${x - 3.9} 0a3.9 3.9 0 0 1 7.8 0Z" fill="${lid}"/><path d="M${x - 3.9} 0h7.8" stroke="#241a35" stroke-width="1.1" stroke-linecap="round"/>`).join('')}
        <ellipse cx=".5" cy="7.3" rx="${1.3 + Number(yawn) * 0.35}" ry="${yawn}" fill="#4a1430"/>${wear}</g>`).join('')}
      <ellipse cx="69" cy="54" rx="12.5" ry="2.6" fill="#000" opacity=".45"/>
      <g transform="translate(69 39) rotate(-5)" stroke-linecap="round" stroke-linejoin="round">
        ${[['#2b3350', 6.4], ['#a3aec6', 3.9]].map(([paint, width]) => `<path d="M-9-6C-14-15.5-10-18.5-4.5-18.5H3C8.5-18.5 12.5-15.5 7.5-6" fill="none" stroke="${paint}" stroke-width="${width}"/>`).join('')}<path d="M-11-11.5C-11.5-17.5-8-19-4.5-19H2.5" fill="none" stroke="#f4f7ff" stroke-width="1.4"/>
        <circle r="13" fill="#3f0a10"/><ellipse cx="6" cy="6.5" rx="6.5" ry="3.6" transform="rotate(24 6 6.5)" fill="#ff7f93"/>
        <path d="M-1.5 1.5L10.3-8A13.2 13.2 0 1 0 10.3 9.8Z" fill="url(#mua-bell)" stroke="#6b190b" stroke-width="1.9"/>
        <path d="M4.5-1.8L9.6-5.9" stroke="#fff" stroke-width="2.3"/>
        <g clip-path="url(#mua-bite)" fill="none"><path d="M-14-6.5Q0-12.5 14-6.5" stroke="#fff" stroke-width="3.8"/><path d="M-14-6.5Q0-12.5 14-6.5" stroke="#2f6bff" stroke-width="1.4"/></g>
        <ellipse cx="-8" cy="1.5" rx="1.5" ry="3.4" transform="rotate(24 -8 1.5)" fill="#fff" opacity=".6"/>
        <circle cx="1.5" cy="-4.2" r="3.7" fill="#fff" stroke="#241a35" stroke-width=".9"/><circle cx="2.7" cy="-3.9" r="1.9" fill="#241a35"/><circle cx="3.2" cy="-4.6" r=".65" fill="#fff"/><path d="M-2.5-9L5-7" stroke="#241a35" stroke-width="1.8"/>
      </g>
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
  return isAnagramDone(game) ? `${anagramSolved(game)} de ${game.words.length}` : `Palabra ${anagramIndex(game) + 1}/${game.words.length}`;
}

export function renderAnagram(game: AnagramGame, ui: AnagramUi): string {
  const finished = isAnagramDone(game);
  const at = anagramIndex(game);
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
  const used = solvedHere ? [...shuffled].map(() => true) : usedTiles(shuffled, game.draft);
  const tiles = [...shuffled].map((letter, i) =>
    `<button type="button" class="an-tile" data-an="${i}" ${used[i] || ui.error ? 'disabled' : ''} aria-label="${letter}">${letter}</button>`).join('');
  const slots = Array.from({ length: word.length }, (_, i) => `<span class="an-slot ${shown[i] ? 'is-on' : ''}">${shown[i] ?? ''}</span>`).join('');
  const label = ui.error ? '<span class="an-no">No es esa</span>' : solvedHere ? '<span class="an-yes">Resuelta</span>' : `Ordena las letras · ${word.length}`;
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

function vehicleSvg(len: number, horizontal: boolean, paint: string): string {
  const w = len * 50;
  const art = carArt(len, paint);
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
      aria-label="${kind}, fila ${car.row + 1}, columna ${car.col + 1}, ${axis}">${vehicleSvg(car.len, car.horizontal, i === 0 ? '#e5484d' : PK_PAINT[(i - 1) % PK_PAINT.length])}</button>`;
  }).join('');
  const moves = parkingMoves(game);
  const end = out
    ? done(moves <= game.min ? '¡Fuera, a la primera!' : '¡Fuera!',
      moves <= game.min ? `${moves} movimientos, el mínimo` : `${moves} movimientos · el mínimo era ${game.min}`)
    : `<div class="an-actions pk-actions">
        <button type="button" class="btn-ghost an-icon" data-g="pk-undo" ${moves ? '' : 'disabled'} aria-label="Deshacer">${icon('undo')}</button>
        <button type="button" class="btn-ghost an-icon" data-g="pk-reset" ${moves ? '' : 'disabled'} aria-label="Empezar de nuevo">${icon('restart')}</button>
      </div>`;
  return `
    <div class="pk">
      <div class="g-board pk-board">
        <div class="pk-lot" data-pk-lot style="--n:${PK_SIZE};--exit:${PK_EXIT_ROW}">
          ${cars}
          <span class="pk-exit" aria-hidden="true">${icon('chevron')}</span>
        </div>
      </div>
      ${end}
    </div>`;
}

// ---------- Todos a bordo ----------

export interface BoardingUi { wrong?: number }

// People: a head and shoulders in their colour, with a soft light from the top left.
const person = (colour: number, cls = ''): string =>
  `<svg class="bd-person ${cls}" viewBox="0 0 24 32" style="--p:${BD_COLORS[colour]}" aria-hidden="true">
    <path d="M2.5 31v-6.5a9.5 9.5 0 0 1 19 0V31z" class="bd-body"/>
    <circle cx="12" cy="8" r="6" class="bd-head"/>
    <circle cx="9.6" cy="5.8" r="1.8" fill="#fff" opacity=".35"/>
  </svg>`;

// A bus from the side, facing right: four windows (a passenger in each one taken), the windscreen and two wheels.
function busSvg(colour: number, seated: number): string {
  const paint = BD_COLORS[colour];
  const dark = `color-mix(in srgb, ${paint} 60%, #000)`;
  const windows = [0, 1, 2, 3].map((k) => {
    const x = 9 + k * 17;
    const rider = k < seated
      ? `<circle cx="${x + 6.5}" cy="18.5" r="3.4" style="fill:${dark}"/><path d="M${x + 1.5} 27v-2.5a5 5 0 0 1 10 0V27z" style="fill:${dark}"/>` : '';
    return `<rect x="${x}" y="13" width="13" height="14" rx="2.5" class="bd-glass"/>${rider}`;
  }).join('');
  return `<svg class="bd-vehicle" viewBox="0 0 100 54" aria-hidden="true">
    <rect x="2" y="5" width="96" height="38" rx="9" fill="${paint}"/>
    <rect x="2" y="5" width="96" height="6" rx="3" fill="#fff" opacity=".22"/>
    <rect x="2" y="34" width="96" height="9" rx="4" style="fill:${dark}" opacity=".55"/>
    ${windows}
    <path d="M80 13h9.5q5 0 6 5.5v8.5H80z" class="bd-glass"/>
    <rect x="93" y="33" width="4" height="4" rx="1.5" fill="#fff6c9"/>
    <circle cx="22" cy="43" r="7.5" class="bd-tyre"/><circle cx="22" cy="43" r="3" class="bd-hub"/>
    <circle cx="78" cy="43" r="7.5" class="bd-tyre"/><circle cx="78" cy="43" r="3" class="bd-hub"/>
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
        <span class="bd-count">${bay.seated}/${BD_SEATS}</span>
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
          <div class="bd-front" aria-label="Siguiente: ${BD_NAMES[front]}">${person(front)}<i class="bd-stop"></i></div>
          <div class="bd-queue">${queue}</div>
        </div>`}
      ${end}
    </div>`;
}

// ---------- Conecta colores ----------

export function flowProgress(game: FlowGame): string {
  return `${flowJoined(game)}/${game.dots.length} · ${Math.round(flowFilled(game) * 100)} %`;
}

// The board as one SVG (a unit per cell): a rounded tile per cell, tinted when a path covers it, the paths as
// thick pipes with a lighter core, and the dots on top (a white ring once their pair is joined).
export function flowSvg(game: FlowGame): string {
  const n = game.size;
  const at = (cell: number) => [cell % n + 0.5, Math.floor(cell / n) + 0.5];
  const owner = new Map<number, number>();
  game.paths.forEach((p, c) => p.forEach((cell) => owner.set(cell, c)));
  const tiles = Array.from({ length: n * n }, (_, cell) => {
    const c = owner.get(cell);
    const fill = c === undefined ? '' : ` style="fill:${FL_COLORS[c]}" fill-opacity=".22"`;
    return `<rect class="fl-tile" x="${cell % n + 0.05}" y="${Math.floor(cell / n) + 0.05}" width=".9" height=".9" rx=".16"${fill}/>`;
  }).join('');
  const lines = game.paths.map((p, c) => {
    if (p.length < 2) return '';
    const points = p.map((cell) => at(cell).join(',')).join(' ');
    return `<polyline points="${points}" stroke="${FL_COLORS[c]}" stroke-width=".36"/><polyline points="${points}" stroke="#fff" stroke-opacity=".28" stroke-width=".1"/>`;
  }).join('');
  const dots = game.dots.flatMap(([a, b], c) => [a, b].map((cell) => {
    const [x, y] = at(cell);
    const joined = isPathJoined(game, c);
    return `<circle cx="${x}" cy="${y}" r=".33" fill="${FL_COLORS[c]}"${joined ? ' stroke="#fff" stroke-width=".07"' : ''}/>
      <circle cx="${x - 0.1}" cy="${y - 0.1}" r=".09" fill="#fff" opacity=".45"/>`;
  })).join('');
  return `${tiles}<g class="fl-lines">${lines}</g>${dots}`;
}

export function renderFlow(game: FlowGame): string {
  const pairs = game.dots.map((_, c) => FL_NAMES[c]).join(', ');
  return `
    <div class="fl">
      <div class="g-board fl-board">
        <svg class="fl-svg" data-fl-board viewBox="0 0 ${game.size} ${game.size}" role="img"
          aria-label="Tablero de ${game.size} por ${game.size} con parejas ${pairs}. Arrastra desde un punto hasta su pareja">${flowSvg(game)}</svg>
      </div>
      ${isFlowDone(game) ? done('¡Tablero lleno!', `${game.dots.length} parejas unidas`) : ''}
    </div>`;
}

// ---------- Arcade: Torre de discos, Fusiona pesos, Comba infinita, Sprint, Comecocos ----------

const ARCADE_HOW: Record<ArcadeId, string> = {
  stack: 'Toca para soltar el disco encima de la torre. Lo que sobresale se cae.',
  merge: 'Arrastra para apuntar y suelta. Dos discos iguales se fusionan en uno mayor.',
  rope: 'Toca para saltar justo cuando la comba pasa por los pies.',
  sprint: 'Desliza o toca un lado para cambiar de carril. Coge los batidos.',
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
