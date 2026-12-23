// The rules of the library. Pure: every function gets the library and gives back the rows that change.

import type { Book, Changes, Entry, Item, Library, Quote, Row, Status } from './types';

export const thisYear = (): number => new Date().getFullYear();

// Always later than the previous version, even if the clock went back.
export const stamp = (previous?: Row): number => Math.max(Date.now(), (previous?.updatedAt ?? 0) + 1);

export function touch<T extends Row>(row: T, patch: Partial<T>): T {
  return { ...row, ...patch, updatedAt: stamp(row) };
}

// ---- Reading ----

export function emptyEntry(id: string): Entry {
  return { id, updatedAt: 0, status: 'none', yearRead: null, rating: null, review: '', favorite: null, cover: null, order: 0, tone: null };
}

export function getItem(lib: Library, id: string): Item | undefined {
  const book = lib.books[id];
  if (!book || book.deleted) return undefined;
  const entry = lib.entries[id];
  return { book, entry: entry && !entry.deleted ? entry : emptyEntry(id) };
}

export function allItems(lib: Library): Item[] {
  return Object.keys(lib.books).map((id) => getItem(lib, id)).filter((item): item is Item => !!item);
}

export const isFavorite = (entry: Entry): boolean => entry.favorite ?? entry.rating === 5;

export const readItems = (lib: Library): Item[] => allItems(lib).filter(({ entry }) => entry.status === 'read');
// The books of one year for Inicio, the last one added first.
export const readInYear = (lib: Library, year: number): Item[] => readItems(lib)
  .filter(({ entry }) => entry.yearRead === year)
  .sort((a, b) => b.book.createdAt - a.book.createdAt);
export const readingItems = (lib: Library): Item[] => allItems(lib).filter(({ entry }) => entry.status === 'reading');
export const favoriteItems = (lib: Library): Item[] => allItems(lib).filter(({ entry }) => isFavorite(entry));
export const wantItems = (lib: Library): Item[] => allItems(lib)
  .filter(({ entry }) => entry.status === 'want')
  .sort((a, b) => a.entry.order - b.entry.order || a.book.createdAt - b.book.createdAt);

export function liveQuotes(lib: Library, bookId?: string): Quote[] {
  return Object.values(lib.quotes)
    .filter((quote) => !quote.deleted && (bookId ? quote.bookId === bookId : !!getItem(lib, quote.bookId)))
    .sort((a, b) => a.createdAt - b.createdAt);
}

export interface BookQuotes { item: Item; quotes: Quote[] }

// Every quote, together by book. The book with the newest quote goes first.
export function quotesByBook(lib: Library): BookQuotes[] {
  const groups = new Map<string, Quote[]>();
  for (const quote of liveQuotes(lib)) groups.set(quote.bookId, [...(groups.get(quote.bookId) ?? []), quote]);
  return [...groups].map(([id, quotes]) => ({ item: getItem(lib, id)!, quotes }))
    .sort((a, b) => b.quotes.at(-1)!.createdAt - a.quotes.at(-1)!.createdAt);
}

// ---- The same book twice ----

export const plain = (text: string): string => text.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();

const words = (text: string): string[] => plain(text).split(/[^\p{L}\p{N}]+/u).filter(Boolean);

const titleKey = (title: string): string => {
  const bare = title.replace(/\([^)]*\)|\[[^\]]*\]/g, ' ');
  return words(bare).join(' ') || words(title).join(' ');
};

// «Ruiz Zafón, Carlos» and «Carlos Ruiz Zafón» are one author; so are «J. K. Rowling» and «Rowling».
export function sameAuthor(a: string, b: string): boolean {
  const long = (text: string): string[] => words(text).filter((word) => word.length > 1);
  const [few, many] = [long(a), long(b)].sort((x, y) => x.length - y.length);
  if (!few.length) return !many.length;
  return few.every((word) => many.includes(word));
}

export function sameBook(a: { title: string; author: string }, b: { title: string; author: string }): boolean {
  return titleKey(a.title) === titleKey(b.title) && sameAuthor(a.author, b.author);
}

export function findBook(lib: Library, candidate: { id?: string; title: string; author: string }): Book | undefined {
  const byId = candidate.id ? lib.books[candidate.id] : undefined;
  if (byId && !byId.deleted) return byId;
  return Object.values(lib.books).find((book) => !book.deleted && sameBook(book, candidate));
}

// ---- Changing ----

export type NewBook = Omit<Book, 'updatedAt' | 'createdAt' | 'deleted' | 'id'> & { id?: string };

// Adds a book, or finds the one already there and only fills in what it was missing.
export function addBook(lib: Library, data: NewBook, status: Status): { id: string; existed: boolean; changes: Changes } {
  const known = findBook(lib, data);
  if (known) {
    const filled = fillGaps(known, data);
    const entry = getItem(lib, known.id)!.entry;
    const next = status === 'none' || status === entry.status ? null : withStatus(lib, entry, status);
    return { id: known.id, existed: true, changes: { books: filled ? [filled] : [], entries: next ? [next] : [] } };
  }
  const id = data.id ?? crypto.randomUUID();
  const book: Book = { ...data, id, createdAt: Date.now(), updatedAt: stamp(lib.books[id]) };
  // A book deleted before and added again starts clean, but its row has to be newer than the deletion.
  const entry = withStatus(lib, { ...emptyEntry(id), updatedAt: lib.entries[id]?.updatedAt ?? 0 }, status);
  return { id, existed: false, changes: { books: [book], entries: [entry] } };
}

// Fresh catalogue data never overwrites what is already written, and never sees my own cover (it is in Entry).
export function fillGaps(book: Book, data: Partial<Book>): Book | null {
  const patch: Partial<Book> = {};
  if (!book.genre && data.genre) patch.genre = data.genre;
  if (!book.synopsis && data.synopsis) patch.synopsis = data.synopsis;
  if (!book.coverUrl && data.coverUrl) patch.coverUrl = data.coverUrl;
  if (book.year === null && data.year != null) patch.year = data.year;
  return Object.keys(patch).length ? touch(book, patch) : null;
}

export function withStatus(lib: Library, entry: Entry, status: Status): Entry {
  const patch: Partial<Entry> = { status };
  if (status === 'read' && entry.yearRead === null) patch.yearRead = thisYear();
  if (status === 'want' && entry.status !== 'want') {
    patch.order = Math.max(0, ...wantItems(lib).map((item) => item.entry.order)) + 1;
  }
  return touch(entry, patch);
}

export function withRating(entry: Entry, rating: number | null): Entry {
  const value = rating === null ? null : Math.min(5, Math.max(0, Math.round(rating * 2) / 2));
  // «No es favorito» only makes sense against five stars; below that there is nothing left to override.
  const favorite = entry.favorite === false && value !== 5 ? null : entry.favorite;
  return touch(entry, { rating: value, favorite });
}

export function toggleFavorite(entry: Entry): Entry {
  const wanted = !isFavorite(entry);
  // Back to following the rating when that already gives the wanted answer.
  return touch(entry, { favorite: wanted === (entry.rating === 5) ? null : wanted });
}

// Puts a book of «Quiero leer» at `index`. Only that book changes unless its neighbours leave no room between them.
export function moveWant(lib: Library, id: string, index: number): Entry[] {
  const list = wantItems(lib).map((item) => item.entry);
  const moved = list.find((entry) => entry.id === id);
  if (!moved) return [];
  const rest = list.filter((entry) => entry.id !== id);
  const at = Math.max(0, Math.min(index, rest.length));
  if (list.indexOf(moved) === at) return [];
  const before = rest[at - 1]?.order;
  const after = rest[at]?.order;
  if (before === undefined && after === undefined) return [];
  const order = before === undefined ? after! - 1 : after === undefined ? before + 1 : (before + after) / 2;
  if (order !== before && order !== after) return [touch(moved, { order })];
  rest.splice(at, 0, moved);
  return rest.map((entry, position) => touch(entry, { order: position + 1 }));
}

// The book goes with everything mine about it: entry and quotes.
export function removeBook(lib: Library, id: string): Changes {
  const book = lib.books[id];
  if (!book) return {};
  const entry = lib.entries[id];
  return {
    books: [touch(book, { deleted: true, synopsis: '' })],
    entries: entry ? [touch(entry, { ...emptyEntry(id), deleted: true })] : [],
    quotes: liveQuotes(lib, id).map(removeQuote),
  };
}

export const removeQuote = (quote: Quote): Quote => touch(quote, { deleted: true, text: '', note: '' });

// Brings rows back as they were (undo, a backup), newer than whatever is there now.
export function restore(lib: Library, rows: Changes): Changes {
  const again = <T extends Row>(table: Record<string, T>, list: T[] = []): T[] =>
    list.map((row) => ({ ...row, updatedAt: stamp(table[row.id]) }));
  return { books: again(lib.books, rows.books), entries: again(lib.entries, rows.entries), quotes: again(lib.quotes, rows.quotes) };
}

export function newQuote(bookId: string, data: { text: string; note: string; place: string }): Quote {
  const now = Date.now();
  return { id: crypto.randomUUID(), bookId, ...data, createdAt: now, updatedAt: now };
}
