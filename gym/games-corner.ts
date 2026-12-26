// The way into the games of the day from inside the house: an old TV with its console on the floor or, in some rooms, a
// screen that is part of them, so nothing is hidden. It is on while there are games left to pass (home.css).

import type { GamesToday } from './daily-games';
import { disc, gleam, line, oval, p, r } from './home-bits';
import { tagHtml } from './home-tags';
import type { HomeId } from './homes';

const isAllDone = ({ block, done }: GamesToday): boolean => block.every((id) => done.includes(id));
const countDone = ({ block, done }: GamesToday): number => block.filter((id) => done.includes(id)).length;

// The set alone, 72 by 54 from (8, 16), its screen is apart, for it stays lit at night.
const AERIAL = `${line('M38 17 26 3M46 17 60 2', '#8b7a63')}${disc(26, 3, 2, '#8b7a63')}${disc(60, 2, 2, '#8b7a63')}`;
const SET = `${p('M18 68h8l-2 9h-4ZM62 68h8l-2 9h-4Z', '#7b5236')}${r(8, 16, 72, 54, '#e8873c', 9)}${p('M8 58h72v3a9 9 0 0 1-9 9h-54a9 9 0 0 1-9-9Z', '#cc6c28')}${r(15, 17, 58, 2.4, '#fff', 1, 'opacity=".32"')}
      ${r(14, 21.5, 48, 39, '#3a2a22', 8)}${disc(71, 29, 4, '#fff1d6')}${disc(71, 41, 4, '#fff1d6')}${line('M71 27v2.5M71 39l1.8 1.8', '#a5531b', 1.4)}${line('M67 51h8M67 55h8', '#a5531b', 1.8)}`;
const FOE = `<g class="tv-foe">${p('M24 44h4v-4h4v-4h4v4h4v4h4v6h-20Z', '#ffd23f')}${p('M29 43h3v3h-3ZM36 43h3v3h-3Z', '#1d2c5c')}</g>`;
const SCREEN = `${r(17, 24.5, 42, 33, '#1a1c26', 6)}
    <g class="tv-on">${r(17, 24.5, 42, 33, '#1d2c5c', 6)}${p('M17 50h42v1.5a6 6 0 0 1-6 6h-30a6 6 0 0 1-6-6Z', '#39c56b')}<g class="hm-blink">${p('M47 31h3v3h-3ZM52 35h3v3h-3ZM22 29h3v3h-3Z', '#fff')}</g>${FOE}</g>
    ${gleam('M20 27h9l-7 9h-2Z', 0.16)}`;
const PAD = `${p('M5 0h18a7 7 0 0 1 7 7q1 8-4 8-3 0-5-4h-14q-2 4-5 4-5 0-4-8a7 7 0 0 1 7-7Z', '#f4ede0')}${p('M8 3.5h2.4v2.2h2.2v2.4h-2.2v2.2h-2.4v-2.2h-2.2v-2.4h2.2Z', '#3a3550')}${disc(20.5, 8, 1.7, '#e5484d')}${disc(24, 5, 1.7, '#39c5a3')}`;

const tv = (): string => `<svg viewBox="0 0 100 100" aria-hidden="true">
    <g class="tv-light">${oval(38, 46, 50, 46, '#7fc4ff', 'opacity=".16"')}${oval(40, 94, 48, 6, '#7fc4ff', 'opacity=".22"')}</g>
    <g class="tv-body">${oval(48, 94, 46, 4, '#0b1020', 'opacity=".24"')}${AERIAL}${SET}
      ${line('M50 88q8 7 14 0', '#352a78', 1.8)}
      <g transform="translate(6 76)">${p('M2 4a4 4 0 0 1 4-4h38a4 4 0 0 1 4 4v9a3 3 0 0 1-3 3h-40a3 3 0 0 1-3-3Z', '#7a68d8')}${p('M2 8h46v5a3 3 0 0 1-3 3h-40a3 3 0 0 1-3-3Z', '#5a49b4')}${r(13, 2.5, 24, 3.2, '#352a78', 1.6)}${r(31, 10.3, 5, 3, '#352a78', 1.5)}${r(38, 10.3, 5, 3, '#352a78', 1.5)}</g>
      <g transform="translate(62 79)">${PAD}</g></g>
    ${SCREEN}<g class="tv-on">${disc(14, 87.8, 1.6, '#7dffb0')}</g>
  </svg>`;

// Screens that belong to a room, in the pixels of its drawing (home-odd.ts). `box`: where they are and where a touch counts.
interface Fixed { name: string; box: [x: number, y: number, w: number, h: number]; art: string; isTagUnder?: boolean }
const FIXED: Partial<Record<HomeId, Fixed>> = {
  // Over the arcade machine.
  gamer: { name: 'Recreativa', box: [496, 60, 78, 146], art: `<g class="tv-light">${oval(535.5, 109, 44, 40, '#7fc4ff', 'opacity=".22"')}</g>${r(512, 92, 47, 35, '#10131f', 2, 'class="tv-off"')}${gleam('M512 92h16l-14 35h-2Z', 0.1)}
    <g class="tv-on"><g class="hm-blink">${r(507, 65, 57, 18, '#fff', 3, 'opacity=".28"')}</g></g>` },
  // The set reigns: sitting on the throne, with the crown that was on the seat, and the pad on the arm.
  castillo: { name: 'Consola', box: [480, 100, 104, 104], art: `<g class="tv-light">${oval(532, 146, 42, 38, '#7fc4ff', 'opacity=".2"')}</g>
    <g class="tv-body">${line('M508 160Q498 158 495 136', '#352a78', 1.6)}<g transform="translate(482 124.5) scale(.68)">${PAD}</g></g>
    <g transform="translate(500.3 117.6) scale(.72)"><g class="tv-body">${SET}</g>${SCREEN}</g>
    <g class="tv-body">${p('M517 129l-3-14 9 6 9-10 9 10 9-6-3 14Z', '#ffd34d')}${gleam('M517 129l-3-14 6 4 1 10Z', 0.4)}${r(516, 126, 32, 4.5, '#e0a92f', 2)}${disc(532, 121.5, 2.1, '#d8393f')}${disc(523, 123, 1.4, '#3566ad')}${disc(541, 123, 1.4, '#3566ad')}</g>` },
  // The radar, which plays while it has nothing to look for.
  submarino: { name: 'Consola', box: [492, 30, 86, 88], isTagUnder: true, art: `<g class="tv-light">${oval(530, 72, 48, 44, '#7fc4ff', 'opacity=".2"')}</g>
    <g class="tv-on">${r(499, 40, 62, 64, '#1d2c5c', 5)}${p('M499 90h62v9a5 5 0 0 1-5 5h-52a5 5 0 0 1-5-5Z', '#39c56b')}<g class="hm-blink">${p('M506 48h4v4h-4ZM546 46h4v4h-4ZM552 58h4v4h-4ZM526 52h3v3h-3Z', '#fff')}</g><g transform="translate(475 21) scale(1.38)">${FOE}</g>${gleam('M503 43h14l-14 20Z', 0.14)}</g>
    <g class="tv-body"><g transform="translate(546 113.5) scale(.74)">${PAD}</g></g>` },
};

const cornerOf = (home: HomeId): { place: string; art: string; tag: { x: number; isUnder?: boolean } } => {
  const fixed = FIXED[home];
  if (!fixed) return { place: '"', art: tv(), tag: { x: 39 } };
  const [x, y, w, h] = fixed.box;
  // 212.5 and 40 are where the stage begins in the drawing (home.css).
  return {
    place: ` is-fixed" style="left:${x - 212.5}px;top:${y + 40}px;width:${w}px;height:${h}px"`,
    art: `<svg viewBox="${fixed.box.join(' ')}" aria-hidden="true">${fixed.art}</svg>`, tag: { x: w / 2, isUnder: fixed.isTagUnder },
  };
};

export const cornerLabel = (home: HomeId, games: GamesToday): string =>
  `${FIXED[home]?.name ?? 'Consola'}. Juegos de hoy: ${countDone(games)} de ${games.block.length}`;

export function gamesCorner(home: HomeId, games: GamesToday, isNight = false, hasTag = false): string {
  const { place, art, tag } = cornerOf(home);
  const off = isAllDone(games);
  return `<button type="button" data-action="games-today" aria-label="${cornerLabel(home, games)}" class="pf-games${off ? ' is-off' : ''}${isNight ? ' is-dim' : ''}${place}>${art}${hasTag && !off ? tagHtml('juegos', tag) : ''}</button>`;
}

// After playing, on the one that is there: it keeps the focus.
export function updateCorner(corner: Element, home: HomeId, games: GamesToday): void {
  corner.classList.toggle('is-off', isAllDone(games));
  corner.setAttribute('aria-label', cornerLabel(home, games));
}
