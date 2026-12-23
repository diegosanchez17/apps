// Coronas on screen. The board is drawn once; each touch only patches it (syncCrowns), so crowns can land and crosses fade.

import { icon } from '../../shared/icons';
import { crownClash, crownCount, isCrownsDone, type CrownsGame, type CrownsRule } from './crowns';

export const crownsProgress = (game: CrownsGame): string => `${crownCount(game)}/${game.size} coronas`;

const COLOURS = ['rubí', 'turquesa', 'coral', 'zafiro', 'esmeralda', 'amatista', 'perla'];
const HOW = 'Una corona en cada fila, columna y color, sin que se toquen ni en diagonal. Un toque pone ✕ y otro la corona; desliza para tachar varias.';
const BROKEN: Record<CrownsRule, string> = {
  row: 'Hay dos coronas en la misma fila.',
  col: 'Hay dos coronas en la misma columna.',
  region: 'Hay dos coronas en el mismo color.',
  touch: 'Hay dos coronas tocándose.',
};

// The crown, in a 24 × 24 box: gold in three tones over its red lining, with stones on the band.
export const CROWN = `<path d="M5 8.6Q12 13.4 19 8.6V16H5Z" fill="#8c1832"/>
  <path d="M3.3 8 7.7 11.7 12 4.8 16.3 11.7 20.7 8 19.1 17.2Q12 19 4.9 17.2Z" fill="#ffc533" stroke="#4b2505" stroke-width="1.5" stroke-linejoin="round"/>
  <path d="M12 6.7 8 13 4.4 10 5.6 16.5Q8.6 17.2 12 17.3Z" fill="#ffe487"/><path d="M16.1 13.1 19.6 10 18.4 16.5 15.7 17Z" fill="#e8941c"/>
  <path d="M4.7 16.2Q12 18.2 19.3 16.2L19 20Q12 22 5 20Z" fill="#f7a823" stroke="#4b2505" stroke-width="1.3" stroke-linejoin="round"/><path d="M6 17.7Q9 18.5 12 18.6" stroke="#fff0b5" stroke-width=".7" stroke-linecap="round" fill="none"/>
  <path d="M12 17.5 13.7 19.1 12 20.7 10.3 19.1Z" fill="#e5304f" stroke="#4b2505" stroke-width=".6"/><g fill="#48b6ff" stroke="#4b2505" stroke-width=".5"><circle cx="7.9" cy="18.9" r=".95"/><circle cx="16.1" cy="18.9" r=".95"/></g>
  <g fill="#ffedb0" stroke="#4b2505" stroke-width="1.1"><circle cx="3.3" cy="7.4" r="1.5"/><circle cx="20.7" cy="7.4" r="1.5"/></g><circle cx="12" cy="4" r="1.9" fill="#e5304f" stroke="#4b2505" stroke-width="1.1"/><circle cx="11.4" cy="3.4" r=".55" fill="#ffd3da"/>`;

// The board as a jewel: each area an enamel of its own, tile by tile, and a gold wire between one and the next.
const S = 20;
function enamel(game: CrownsGame): string {
  const n = game.size;
  const at = (i: number): string => `${(i % n) * S} ${Math.floor(i / n) * S}`;
  const areas = Array.from({ length: n }, (_, k) => `<path fill="var(--cr-${k})" d="${game.regions.map((area, i) => (area === k ? `M${at(i)}h${S}v${S}h-${S}Z` : '')).join('')}"/>`).join('');
  const wire = game.regions.map((area, i) => {
    const [x, y] = [(i % n) * S, Math.floor(i / n) * S];
    return `${(i + 1) % n && game.regions[i + 1] !== area ? `M${x + S} ${y}v${S}` : ''}${i + n < n * n && game.regions[i + n] !== area ? `M${x} ${y + S}h${S}` : ''}`;
  }).join('');
  return `<svg class="cr-enamel" viewBox="0 0 ${n * S} ${n * S}" aria-hidden="true">
      <defs><linearGradient id="crb-tile" x1="0" y1="0" x2=".35" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".3"/><stop offset=".5" stop-color="#fff" stop-opacity=".05"/><stop offset="1" stop-color="#000" stop-opacity=".2"/></linearGradient>
        <pattern id="crb-tiles" width="${S}" height="${S}" patternUnits="userSpaceOnUse"><rect width="${S}" height="${S}" fill="#000" fill-opacity=".2"/><rect x=".8" y=".8" width="18.4" height="18.4" rx="3.2" fill="url(#crb-tile)"/><path d="M4 2.3H16" stroke="#fff" stroke-opacity=".28" stroke-width=".8" stroke-linecap="round"/></pattern></defs>
      ${areas}<rect width="${n * S}" height="${n * S}" fill="url(#crb-tiles)"/>
      <g fill="none" stroke-linecap="round" stroke-linejoin="round"><path d="${wire}" stroke="#472605" stroke-width="3.6"/><path d="${wire}" stroke="#e9ab35" stroke-width="2.2"/><path d="${wire}" stroke="#fff0b5" stroke-width=".7"/></g></svg>`;
}

// The red curtain over the board, gathered in five, with its gold fringe.
const swags = (dip: number): string => `M0 0H340V7${[4, 3, 2, 1, 0].map((k) => `Q${k * 68 + 34} ${dip} ${k * 68} 7`).join('')}Z`;
const VALANCE = `<svg class="cr-valance" viewBox="0 0 340 34" preserveAspectRatio="none" aria-hidden="true"><path d="${swags(45)}" fill="#000" opacity=".25"/><path d="${swags(40)}" fill="#e2aa3a"/><path d="${swags(34)}" fill="#c22a4a"/>
    <path d="${[0, 1, 2, 3, 4].map((k) => `M${k * 68 + 8} 0Q${k * 68 + 34} 16 ${k * 68 + 60} 0M${k * 68 + 3} 3Q${k * 68 + 34} 29 ${k * 68 + 65} 3`).join('')}" fill="none" stroke="#8c1832" stroke-width="2"/>
    ${[1, 2, 3, 4].map((k) => `<path d="M${k * 68 - 4} 9h8l2 13h-12Z" fill="#e2aa3a"/><circle cx="${k * 68}" cy="7" r="4.5" fill="#ffe08a"/>`).join('')}</svg>`;

// Which colours have their crown already, one stone each.
const seated = (game: CrownsGame): Set<number> => {
  const { cells } = crownClash(game);
  return new Set(game.marks.flatMap((mark, i) => (mark === 2 && !cells.has(i) ? [game.regions[i]] : [])));
};
const seats = (game: CrownsGame): string => {
  const taken = seated(game);
  return Array.from({ length: game.size }, (_, k) => `<i class="cr-seat${taken.has(k) ? ' is-taken' : ''}" style="--c:var(--cr-${k})"><svg viewBox="0 0 24 24">${CROWN}</svg></i>`).join('');
};

const cellLabel = (game: CrownsGame, i: number, wrong: boolean): string =>
  `Fila ${Math.floor(i / game.size) + 1}, columna ${(i % game.size) + 1}, ${COLOURS[game.regions[i]]}, ${['vacía', 'tachada', 'corona'][game.marks[i]]}${wrong ? ' que no puede ir ahí' : ''}`;

const cellClass = (game: CrownsGame, i: number, wrong: boolean): string => {
  return `cr-cell${game.marks[i] === 2 ? ' is-crown' : game.marks[i] === 1 ? ' is-cross' : ''}${wrong ? ' is-wrong' : ''}`;
};

export function renderCrowns(game: CrownsGame): string {
  const out = isCrownsDone(game);
  const { cells: wrong, rule } = crownClash(game);
  const cells = game.marks.map((_, i) => `<button type="button" class="${cellClass(game, i, wrong.has(i))}" data-cr="${i}" ${out ? 'disabled' : ''}
      style="--d:${Math.floor(i / game.size)}" aria-label="${cellLabel(game, i, wrong.has(i))}">${icon('close')}<svg class="cr-crown" viewBox="0 0 24 24" aria-hidden="true">${CROWN}</svg></button>`).join('');
  return `
    <div class="th cr${out ? ' is-solved' : ''}">
      <div class="cr-hall">${VALANCE}<div class="cr-seats" aria-hidden="true">${seats(game)}</div>
        <div class="cr-board"><i></i><i></i><i></i><i></i><div class="cr-grid" style="--n:${game.size}" data-cr-board>${enamel(game)}${cells}</div></div></div>
      ${out ? `<div class="g-done" role="status"><strong>¡Coronado!</strong><span>Las ${game.size} en su sitio</span>
        <button type="button" class="btn btn-finish g-again" data-g="again">Otra</button></div>`
      : `<div class="an-actions th-actions">
          <button type="button" class="btn-ghost an-icon" data-g="cr-undo" ${game.history.length ? '' : 'disabled'} aria-label="Deshacer" title="Deshacer">${icon('undo')}</button>
          <button type="button" class="btn-ghost an-icon" data-g="cr-clear" ${game.marks.some(Boolean) ? '' : 'disabled'} aria-label="Borrar todo" title="Borrar todo">${icon('trash')}</button>
        </div>
        <p class="ar-how th-how cr-how${rule ? ' is-wrong' : ''}" role="status">${rule ? BROKEN[rule] : HOW}</p>`}
    </div>`;
}

// Brings the drawn board up to date with the game, touching only what changed.
export function syncCrowns(root: ParentNode, game: CrownsGame): void {
  const { cells: wrong, rule } = crownClash(game);
  root.querySelectorAll<HTMLElement>('[data-cr]').forEach((cell, i) => {
    const name = cellClass(game, i, wrong.has(i));
    if (cell.className === name) return;
    // Only a crown just put there sparkles, not the ones of a board drawn again.
    cell.toggleAttribute('data-fresh', game.marks[i] === 2 && !cell.classList.contains('is-crown'));
    cell.className = name;
    cell.setAttribute('aria-label', cellLabel(game, i, wrong.has(i)));
  });
  const taken = seated(game);
  root.querySelectorAll('.cr-seat').forEach((seat, k) => seat.classList.toggle('is-taken', taken.has(k)));
  root.querySelector<HTMLButtonElement>('[data-g="cr-undo"]')!.disabled = !game.history.length;
  root.querySelector<HTMLButtonElement>('[data-g="cr-clear"]')!.disabled = !game.marks.some(Boolean);
  const how = root.querySelector<HTMLElement>('.cr-how')!;
  const text = rule ? BROKEN[rule] : HOW;
  if (how.textContent !== text) how.textContent = text;
  how.classList.toggle('is-wrong', !!rule);
}
