// Thin line icons on the shared 24 px grid, with the few this app needs of its own.
import { iconPaths, type IconName } from '../../shared/icons';

const OWN = {
  home: '<path d="M4.5 20V11a7.5 7.5 0 0 1 15 0v9zM9.5 20v-5a2.5 2.5 0 0 1 5 0v5"/>',
  shelf: '<path d="M3.5 19.5h17M5.5 19.5V6h3.5v13.5M9 19.5V4h4v15.5M14.2 6.4l3.2-.9 3.4 13.2-1.2.8h-2z"/>',
  bookmark: '<path d="M7 4h10v16l-5-4-5 4z"/>',
  quote: '<path d="M10 7c-3 1-4.5 3.3-4.5 6.5V17H10v-4.5H7.7M19 7c-3 1-4.5 3.3-4.5 6.5V17H19v-4.5h-2.3"/>',
  shuffle: '<path d="M4 7.5h3.5c4.5 0 4.5 9 9 9H20M17.5 14l2.5 2.5-2.5 2.5M4 16.5h3.5c1.6 0 2.6-1.1 3.4-2.6M13.1 10c.8-1.4 1.8-2.5 3.4-2.5H20M17.5 5L20 7.5 17.5 10"/>',
} as const;

export type Glyph = IconName | keyof typeof OWN;

export const icon = (name: Glyph): string =>
  `<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${
    name in OWN ? OWN[name as keyof typeof OWN] : iconPaths(name as IconName)}</svg>`;

// Secondary actions are small boxed icons; the label is for screen readers and the tooltip.
export const iconButton = (glyph: Glyph, label: string, attributes: string, className = ''): string =>
  `<button type="button" class="icon-act ${className}" aria-label="${label}" title="${label}" ${attributes}>${icon(glyph)}</button>`;
