// Filters and order shared by Biblioteca, Leídos and Mis favoritos.

import { plain } from './library';
import type { Item, Status } from './types';

export type SortKey = 'recent' | 'title' | 'author' | 'genre' | 'rating' | 'year';

export interface Filters {
  text: string;
  author: string;
  genre: string;
  rating: string;   // Minimum stars; '' is any.
  year: string;     // Year read; 'none' is «sin año».
  status: Status | '';
  sort: SortKey;
}

export const noFilters = (sort: SortKey): Filters => ({ text: '', author: '', genre: '', rating: '', year: '', status: '', sort });

const byText = (a: string, b: string): number => a.localeCompare(b, 'es', { sensitivity: 'base', numeric: true });
// «El infinito en un junco» goes under I, as on a shelf.
const shelfTitle = (title: string): string => title.replace(/^(el|la|los|las|un|una|the|a)\s+/i, '');
const byTitle = (a: Item, b: Item): number => byText(shelfTitle(a.book.title), shelfTitle(b.book.title));

const ORDER: Record<SortKey, (a: Item, b: Item) => number> = {
  recent: (a, b) => b.book.createdAt - a.book.createdAt,
  title: byTitle,
  author: (a, b) => byText(a.book.author, b.book.author) || byTitle(a, b),
  // Books without a genre go last.
  genre: (a, b) => Number(!a.book.genre) - Number(!b.book.genre) || byText(a.book.genre, b.book.genre) || byTitle(a, b),
  rating: (a, b) => (b.entry.rating ?? -1) - (a.entry.rating ?? -1) || byTitle(a, b),
  year: (a, b) => (b.entry.yearRead ?? -Infinity) - (a.entry.yearRead ?? -Infinity) || b.book.createdAt - a.book.createdAt || 0,
};

export function applyFilters(items: Item[], filters: Filters): Item[] {
  const terms = plain(filters.text).split(/\s+/).filter(Boolean);
  return items.filter(({ book, entry }) => {
    const haystack = plain(`${book.title} ${book.author}`);
    return terms.every((term) => haystack.includes(term))
      && (!filters.author || book.author === filters.author)
      && (!filters.genre || book.genre === filters.genre)
      && (!filters.rating || (entry.rating ?? -1) >= Number(filters.rating))
      && (!filters.year || (filters.year === 'none' ? entry.yearRead === null : entry.yearRead === Number(filters.year)))
      && (!filters.status || entry.status === filters.status);
  }).sort((a, b) => {
    // Two books without a year read: -Infinity - -Infinity is NaN, which would break the sort.
    const result = ORDER[filters.sort](a, b);
    return Number.isNaN(result) ? b.book.createdAt - a.book.createdAt : result;
  });
}

export const isFiltered = (filters: Filters): boolean =>
  !!(filters.text.trim() || filters.author || filters.genre || filters.rating || filters.year || filters.status);

export const distinct = (values: string[]): string[] => [...new Set(values.filter(Boolean))].sort(byText);

export interface YearGroup { year: number | null; items: Item[] }

// Newest year first; books without a year close the list.
export function groupByYear(items: Item[]): YearGroup[] {
  const groups = new Map<number | null, Item[]>();
  for (const item of items) {
    const group = groups.get(item.entry.yearRead);
    if (group) group.push(item);
    else groups.set(item.entry.yearRead, [item]);
  }
  return [...groups].map(([year, list]) => ({ year, items: list }))
    .sort((a, b) => (a.year === null ? 1 : b.year === null ? -1 : b.year - a.year));
}
