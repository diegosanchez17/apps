// The two mugs of the end-of-workout cheer, in pixel art like the app's icon (scripts/gym-icon.py): big flat squares,
// no outline, stepped shades and the light from the left, with the icon's steel for the glass. Edit GLASS and HANDLE to
// change the drawing; everything else comes from them.

export const COLORS: Record<string, string> = {
  W: '#fffaf0',  // foam
  w: '#e6d5b0',  // foam, shadow
  L: '#d9dde3',  // glass, lit edge
  P: '#9aa0a9',  // glass
  D: '#5f646c',  // glass, shadow
  K: '#3e4248',  // glass, deep shadow
  s: '#fff0b8',  // shine on the beer
  Y: '#ffd25a',  // beer, lit
  O: '#f4a512',  // beer
  A: '#c46a06',  // beer, shadow
};

export const GLASS = [
  '..WWW..WWW..',
  '.WWWWWWWWWW.',
  'WWWWWWWWWWWw',
  'WWWWWWWWWWWw',
  'WWWwWWWWwWww',
  'LWwYwWWwOwwD',
  'LwYYOWwOOOAD',
  'LYsYOwOOOAAD',
  'LYsYOOOOOAAD',
  'LYsYOOOOOAAD',
  'LYsYOOOOOAAD',
  'LYsYOOOOOAAD',
  'LYYYOOOOOAAD',
  'LYsYOOOOOAAD',
  'LYYYOOOOOAAD',
  'LYYOOOOOAAAD',
  'LPPPPPPPPPDD',
  'KKKKKKKKKKKK',
];
// The handle of the left mug, from the row HANDLE_AT of the glass down.
export const HANDLE = [
  '.LLLL',
  'LLPPP',
  'LP...',
  'LP...',
  'LP...',
  'LP...',
  'LPPPP',
  '.DDDD',
];
const HANDLE_AT = 6;

const REACH = HANDLE[0].length;
const MUG_WIDTH = REACH + GLASS[0].length;
// The glasses stand this far apart; leaning in, their rims meet in the middle.
const GAP = 4;
// Room for the foam that jumps, above the mugs.
const TOP = 6;
export const WIDTH = MUG_WIDTH * 2 + GAP;
export const HEIGHT = TOP + GLASS.length;

type Cell = { x: number; y: number; color: string };

const cells = (rows: readonly string[], left: number, top: number): Cell[] =>
  rows.flatMap((row, y) => [...row].flatMap((color, x) => (color === '.' ? [] : [{ x: left + x, y: top + y, color }])));

// The other handle is the same one turned round, but still lit from the left: its shades swap ends.
const TURNED: Record<string, string> = { L: 'D', D: 'K', P: 'P' };
const turned = HANDLE.map((row) => [...row].reverse().map((cell) => TURNED[cell] ?? cell).join(''));

export function mugCells(side: 'left' | 'right', leaning: boolean): Cell[] {
  const all = side === 'left'
    ? [...cells(HANDLE, 0, HANDLE_AT), ...cells(GLASS, REACH, 0)]
    : [...cells(GLASS, 0, 0), ...cells(turned, GLASS[0].length, HANDLE_AT)];
  if (!leaning) return all;
  // Leaning in pixel art: whole rows step aside, more the higher they are. The foot stays where it is.
  const inwards = side === 'left' ? 1 : -1;
  return all.map((cell) => ({ ...cell, x: cell.x + inwards * Math.round(((GLASS.length - 1 - cell.y) * (GAP / 2)) / (GLASS.length - 1)) }));
}

// One path per colour, with the squares of a row joined up.
function draw(list: readonly Cell[], left: number): string {
  const paths = new Map<string, string>();
  const sorted = [...list].sort((a, b) => a.y - b.y || a.x - b.x);
  for (let i = 0; i < sorted.length;) {
    const { x, y, color } = sorted[i];
    let run = 1;
    while (sorted[i + run]?.y === y && sorted[i + run].x === x + run && sorted[i + run].color === color) run++;
    paths.set(color, `${paths.get(color) ?? ''}M${left + x} ${TOP + y}h${run}v1h-${run}z`);
    i += run;
  }
  return [...paths].map(([color, d]) => `<path fill="${COLORS[color]}" d="${d}"/>`).join('');
}

const square = (x: number, y: number): string => `<rect x="${x}" y="${y}" width="1" height="1"/>`;

// Bubbles start near the bottom of the beer; `left` is where the glass begins.
const bubbles = (left: number): string =>
  `<g class="mug-bubbles">${[[4, 14], [7, 13], [5, 12]].map(([x, y]) => square(left + x, TOP + y)).join('')}</g>`;

function mug(side: 'left' | 'right'): string {
  const left = side === 'left' ? 0 : MUG_WIDTH + GAP;
  return `<g class="mug mug-${side}">
      <g class="mug-up">${draw(mugCells(side, false), left)}${bubbles(left + (side === 'left' ? REACH : 0))}</g>
      <g class="mug-lean">${draw(mugCells(side, true), left)}${bubbles(left + (side === 'left' ? REACH : 0))}</g>
    </g>`;
}

export function beersArt(): string {
  const middle = WIDTH / 2;
  const drops = [[-1, 4], [0, 3], [-3, 4], [2, 4], [-2, 2], [1, 2]].map(([x, y]) => square(middle + x, y)).join('');
  return `<svg class="cheer-beers" viewBox="0 0 ${WIDTH} ${HEIGHT}" shape-rendering="crispEdges" aria-hidden="true">
    ${mug('left')}${mug('right')}
    <g class="cheer-splash">${drops}</g>
  </svg>`;
}
