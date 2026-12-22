// The numbers of «Estadísticas» and Inicio. No average rating or rating spread, on purpose.

import { favoriteItems, readItems, thisYear, wantItems } from './library';
import type { Library } from './types';

export interface Count { name: string; count: number; ids: string[] }
export interface YearCount { year: number; count: number; total: number }

export interface Stats {
  read: number;
  readThisYear: number;
  pending: number;
  favorites: number;
  withoutYear: number;
  years: YearCount[];   // Oldest first, with the empty years in between; `total` accumulates.
  genres: Count[];
  authors: Count[];
}

function tally(pairs: [string, string][]): Count[] {
  const counts = new Map<string, Count>();
  for (const [name, id] of pairs) {
    if (!name) continue;
    const found = counts.get(name);
    if (found) { found.count += 1; found.ids.push(id); } else counts.set(name, { name, count: 1, ids: [id] });
  }
  return [...counts.values()].sort((a, b) => b.count - a.count || a.name.localeCompare(b.name, 'es'));
}

export function computeStats(lib: Library, now = thisYear()): Stats {
  const read = readItems(lib);
  const perYear = new Map<number, number>();
  for (const { entry } of read) if (entry.yearRead !== null) perYear.set(entry.yearRead, (perYear.get(entry.yearRead) ?? 0) + 1);
  const known = [...perYear.keys()];
  const withoutYear = read.filter(({ entry }) => entry.yearRead === null).length;
  const years: YearCount[] = [];
  if (known.length) {
    // Books without a year were read at some point before: they are in the total from the start.
    let total = withoutYear;
    for (let year = Math.min(...known); year <= Math.max(...known); year += 1) {
      const count = perYear.get(year) ?? 0;
      total += count;
      years.push({ year, count, total });
    }
  }
  return {
    read: read.length,
    readThisYear: perYear.get(now) ?? 0,
    pending: wantItems(lib).length,
    favorites: favoriteItems(lib).length,
    withoutYear,
    years,
    genres: tally(read.map(({ book }) => [book.genre, book.id])),
    authors: tally(read.map(({ book }) => [book.author, book.id])),
  };
}
