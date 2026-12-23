// Joining two copies of the library: two tabs, a change noted while closing, or a backup.

import { emptyEntry, restore } from './library';
import { isTone } from './tones';
import { emptyLibrary, TABLES, type Changes, type CustomCover, type Library, type Row, type Status } from './types';

export interface Merged { library: Library; changed: boolean }

// Row by row, the newest wins. Without news it returns the same object, so nothing is written in vain.
export function mergeLibraries(mine: Library, other: Library): Merged {
  const library = { ...mine };
  let changed = false;
  for (const table of TABLES) {
    const next = { ...mine[table] } as Record<string, Row>;
    for (const [id, row] of Object.entries(other[table] as Record<string, Row>)) {
      if (!next[id] || row.updatedAt > next[id].updatedAt) { next[id] = row; changed = true; }
    }
    (library as Record<string, unknown>)[table] = next;
  }
  return { library: changed ? library : mine, changed };
}

export function applyChanges(lib: Library, changes: Changes): Library {
  const next: Library = { books: { ...lib.books }, entries: { ...lib.entries }, quotes: { ...lib.quotes } };
  for (const book of changes.books ?? []) next.books[book.id] = book;
  for (const entry of changes.entries ?? []) next.entries[entry.id] = entry;
  for (const quote of changes.quotes ?? []) next.quotes[quote.id] = quote;
  return next;
}

// What a backup brings back: rows that are missing here, were deleted, or are older than the backup's.
export function changesFromBackup(lib: Library, backup: Library): Changes {
  const wanted = <T extends Row>(now: Record<string, T>, then: Record<string, T>): T[] =>
    Object.values(then).filter((row) => !row.deleted && (!now[row.id] || now[row.id].deleted || now[row.id].updatedAt < row.updatedAt));
  return restore(lib, {
    books: wanted(lib.books, backup.books),
    entries: wanted(lib.entries, backup.entries),
    quotes: wanted(lib.quotes, backup.quotes),
  });
}

// ---- Data from outside (a backup file, an older version) is never trusted as it comes ----

const text = (value: unknown, max = 20_000): string => (typeof value === 'string' ? value.slice(0, max) : '');
const number = (value: unknown): number | null => (typeof value === 'number' && Number.isFinite(value) ? value : null);
const STATUSES: Status[] = ['none', 'want', 'reading', 'read'];

export function safeUrl(value: unknown): string {
  try {
    const url = new URL(text(value, 4000));
    return url.protocol === 'https:' || url.protocol === 'http:' ? url.href : '';
  } catch {
    return '';
  }
}

function cleanCover(value: unknown): CustomCover | null {
  const cover = value as { kind?: unknown; url?: unknown; rev?: unknown } | null;
  if (cover?.kind === 'url' && safeUrl(cover.url)) return { kind: 'url', url: safeUrl(cover.url) };
  if (cover?.kind === 'upload' && number(cover.rev) !== null) return { kind: 'upload', rev: number(cover.rev)! };
  return null;
}

// A year as typed: whole, and never a stray zero.
const year = (value: unknown): number | null => { const n = number(value); return n === null || n === 0 ? null : Math.trunc(n); };

export function cleanLibrary(raw: unknown): Library {
  const lib = emptyLibrary();
  const source = (raw ?? {}) as Record<string, unknown>;
  const rows = (table: string): Record<string, unknown>[] =>
    Object.values((source[table] ?? {}) as Record<string, unknown>)
      .filter((row): row is Record<string, unknown> => !!row && typeof row === 'object')
      .filter((row) => /^[\w-]{1,80}$/.test(text(row.id)) && row.id !== '__proto__');
  const base = (row: Record<string, unknown>): Row => ({
    id: text(row.id), updatedAt: number(row.updatedAt) ?? 0, ...(row.deleted === true ? { deleted: true } : {}),
  });
  for (const row of rows('books')) {
    lib.books[text(row.id)] = {
      ...base(row), title: text(row.title, 500), author: text(row.author, 300), genre: text(row.genre, 80), year: year(row.year),
      synopsis: text(row.synopsis), coverUrl: safeUrl(row.coverUrl), source: text(row.source, 80), createdAt: number(row.createdAt) ?? 0,
    };
  }
  for (const row of rows('entries')) {
    const rating = number(row.rating);
    lib.entries[text(row.id)] = {
      ...emptyEntry(''), ...base(row),
      status: STATUSES.includes(row.status as Status) ? row.status as Status : 'none',
      yearRead: year(row.yearRead),
      rating: rating === null ? null : Math.min(5, Math.max(0, Math.round(rating * 2) / 2)),
      review: text(row.review, 100_000),
      favorite: typeof row.favorite === 'boolean' ? row.favorite : null,
      cover: cleanCover(row.cover),
      order: number(row.order) ?? 0,
      tone: isTone(row.tone) ? row.tone : null,
    };
  }
  for (const row of rows('quotes')) {
    lib.quotes[text(row.id)] = {
      ...base(row), bookId: text(row.bookId, 80), text: text(row.text), note: text(row.note), place: text(row.place, 80),
      createdAt: number(row.createdAt) ?? 0,
    };
  }
  return lib;
}

export const isImageData = (value: unknown): value is string =>
  typeof value === 'string' && /^data:image\/(webp|jpeg|png);base64,[A-Za-z0-9+/=]+$/.test(value);
