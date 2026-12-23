// Pieces the screens share: shelves of covers, stars, empty states and the filters.
import { escapeHtml } from '../../shared/html';
import { distinct, type Filters, type SortKey } from '../data/filter';
import { isFavorite } from '../data/library';
import type { Item, Quote, Status } from '../data/types';
import { cover } from './cover';
import { icon, iconButton } from './icons';

export const STATUS_LABEL: Record<Status, string> = { none: 'Sin leer', want: 'Quiero leer', reading: 'Leyendo', read: 'Leído' };

export const statusText = ({ entry }: Item): string =>
  (entry.status === 'read' && entry.yearRead !== null ? `Leído en ${entry.yearRead}` : entry.status === 'want' ? 'En «Quiero leer»' : STATUS_LABEL[entry.status]);

export const plural = (count: number, one: string, many: string): string => `${count} ${count === 1 ? one : many}`;
export const numberText = (value: number): string => value.toLocaleString('es-ES', { minimumFractionDigits: 0, maximumFractionDigits: 1 });
export const starsText = (rating: number): string => `${numberText(rating)} de 5 estrellas`;

const STAR = 'M12 3.2l2.62 5.6 6.13.78-4.5 4.22 1.15 6.07L12 16.95 6.6 19.87l1.15-6.07-4.5-4.22 6.13-.78z';

export function stars(rating: number): string {
  const one = (fill: number): string => `<svg viewBox="0 0 24 24" aria-hidden="true"><path class="star-off" d="${STAR}"/>${
    fill ? `<path class="star-on" d="${STAR}"${fill < 1 ? ' style="clip-path:inset(0 50% 0 0)"' : ''}/>` : ''}</svg>`;
  return `<span class="stars" role="img" aria-label="${starsText(rating)}">${[0, 1, 2, 3, 4].map((i) => one(Math.min(1, Math.max(0, rating - i)))).join('')}</span>`;
}

export const bookHref = (id: string): string => `#/libro/${encodeURIComponent(id)}`;

export interface CellOptions { className?: string; style?: (item: Item) => string; detail?: (item: Item) => string; actions?: (item: Item, index: number) => string; eager?: number }

// Covers stand on a thin shelf, with the title and author under it.
export function shelf(items: Item[], options: CellOptions = {}): string {
  return `<ul class="${options.className ?? 'shelf'}">${items.map((item, index) => {
    const { book } = item;
    return `<li class="cell" data-id="${escapeHtml(book.id)}" ${options.style ? `style="${options.style(item)}"` : ''}>
      <a class="cell-link" href="${bookHref(book.id)}">
        <span class="slot">${cover(item, index < (options.eager ?? 0))}</span>
        <span class="cell-title">${escapeHtml(book.title)}</span>
        <span class="cell-author">${escapeHtml(book.author)}</span>
      </a>
      ${options.detail?.(item) ?? ''}${options.actions?.(item, index) ?? ''}
    </li>`;
  }).join('')}</ul>`;
}

export const ratingLine = ({ entry }: Item): string => {
  const heart = isFavorite(entry) ? `<span class="heart" title="Favorito">${icon('heart')}<span class="sr">Favorito</span></span>` : '';
  const rated = entry.rating !== null ? stars(entry.rating) : '';
  return rated || heart ? `<p class="cell-detail">${rated}${heart}</p>` : '';
};

export function empty(title: string, text: string, action = ''): string {
  return `<div class="empty"><h2>${title}</h2><p>${text}</p>${action}</div>`;
}

export const pageHead = (title: string, note = '', actions = ''): string =>
  `<header class="page-head"><h1 tabindex="-1">${title}</h1>${note ? `<p class="page-note">${note}</p>` : ''}${actions ? `<div class="page-actions">${actions}</div>` : ''}</header>`;

// Quotes typed with their own quotation marks do not get two pairs.
const unquoted = (text: string): string => text.trim().replace(/^[«"“](.*)[»"”]$/s, '$1').trim();
export const quoteFigure = (quote: Quote): string =>
  `<figure><blockquote>“${escapeHtml(unquoted(quote.text))}”</blockquote>${quote.place ? `<figcaption>${escapeHtml(quote.place)}</figcaption>` : ''}${quote.note ? `<p class="quote-note">${escapeHtml(quote.note)}</p>` : ''}</figure>`;

// The × of a search field: it only shows when there is something written, and main.ts empties the field.
export const clearButton = iconButton('close', 'Borrar la búsqueda', 'data-action="clear-search"', 'is-quiet clear');

// ---- Filters ----

const SORTS: Record<SortKey, string> = { recent: 'Recientes', year: 'Año leído', title: 'Título', author: 'Autor', genre: 'Género', rating: 'Valoración' };

export const select = (name: string, label: string, value: string, options: [string, string][]): string => `
  <label class="pick ${value && name !== 'sort' ? 'is-on' : ''}"><span class="sr">${label}</span>
    <select name="${name}" data-focus="filter-${name}">${options.map(([key, text]) => `<option value="${escapeHtml(key)}" ${key === value ? 'selected' : ''}>${escapeHtml(text)}</option>`).join('')}</select>
  </label>`;

export const findField = (filters: Filters, placeholder = 'Título o autor'): string => `
  <label class="find"><span class="sr">Buscar entre estos libros</span>${icon('search')}
    <input type="search" name="text" value="${escapeHtml(filters.text)}" placeholder="${placeholder}" autocomplete="off" data-focus="filter-text" />${clearButton}</label>`;

export function filterBar(items: Item[], filters: Filters, { sorts }: { sorts: SortKey[] }): string {
  return `<form class="filters" role="search" aria-label="Filtrar y ordenar">
    ${findField(filters)}
    ${select('author', 'Autor', filters.author, [['', 'Autor'], ...distinct(items.map((item) => item.book.author)).map((name): [string, string] => [name, name])])}
    ${select('genre', 'Género', filters.genre, [['', 'Género'], ...distinct(items.map((item) => item.book.genre)).map((name): [string, string] => [name, name])])}
    ${select('rating', 'Valoración', filters.rating, [['', 'Valoración'], ['5', '5 estrellas'], ['4', '4 o más'], ['3', '3 o más'], ['2', '2 o más']])}
    ${select('sort', 'Ordenar', filters.sort, sorts.map((key) => [key, `Orden: ${SORTS[key].toLowerCase()}`]))}
  </form>`;
}

// `redraw` paints only the results, so the field being typed in is never touched.
export function wireFilters(root: HTMLElement, filters: Filters, redraw: () => void): void {
  const form = root.querySelector<HTMLFormElement>('.filters');
  if (!form) return;
  const read = (event: Event): void => {
    const field = event.target as HTMLInputElement | HTMLSelectElement;
    (filters as unknown as Record<string, string>)[field.name] = field.value;
    if (field.name !== 'sort') field.closest('.pick')?.classList.toggle('is-on', !!field.value);
    redraw();
  };
  form.addEventListener('input', read);
  form.addEventListener('submit', (event) => event.preventDefault());
}

export const noMatches = `<div class="empty"><h2>Ningún libro coincide</h2><p>Prueba con otros filtros.</p>
  <button type="button" class="btn" data-action="clear-filters">Quitar filtros</button></div>`;
