// The little labels over what can be touched in the house, «Ropa», «Juegos» and «Logros»: each one stays until its thing is opened
// for the first time, and never comes back. Pure; home.css draws them.

import type { GymData } from './data';

export const CORNERS = ['ropa', 'juegos', 'logros'] as const;
export type Corner = typeof CORNERS[number];

const NAMES: Record<Corner, string> = { ropa: 'Ropa', juegos: 'Juegos', logros: 'Logros' };

export const fixFound = (raw: unknown): Corner[] => (Array.isArray(raw) ? CORNERS.filter((corner) => raw.includes(corner)) : []);

// With no Minimi of its own yet, the clothes wait: first comes making one.
export const isTagged = (data: GymData, corner: Corner): boolean =>
  !data.found?.includes(corner) && (corner !== 'ropa' || !!data.character);

// Opened. Whether there was a label to take away.
export function markFound(data: GymData, corner: Corner): boolean {
  if (!isTagged(data, corner)) return false;
  data.found = [...data.found ?? [], corner];
  return true;
}

// Inside the button it names, which already says it aloud. `x`: its middle, from the left of the button; `tail`: how far
// from there the tail points.
export const tagHtml = (corner: Corner, { x, tail = 0, isUnder = false }: { x: number; tail?: number; isUnder?: boolean }): string =>
  `<span class="pf-tag${isUnder ? ' is-under' : ''}" style="left:${x}px;--tail:${tail}px" aria-hidden="true">${NAMES[corner]}</span>`;
