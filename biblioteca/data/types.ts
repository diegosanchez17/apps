import type { ToneId } from './tones';

// What a book is for everyone (Book) is kept apart from what it is for me (Entry): a book can be in the library
// without having been read, and changing its general data never touches the personal side.

export interface Row {
  id: string;
  updatedAt: number;   // The newest copy of a row wins when two copies are joined.
  deleted?: boolean;   // Kept as a mark, so a deletion reaches the other tabs too.
}

export interface Book extends Row {
  title: string;
  author: string;
  genre: string;
  year: number | null;
  synopsis: string;
  coverUrl: string;    // The catalogue's cover. A cover of my own lives in Entry.cover.
  source: string;      // «ol:OL278437W» from Open Library, or «manual».
  createdAt: number;
}

export type Status = 'none' | 'want' | 'reading' | 'read';

export type CustomCover = { kind: 'url'; url: string } | { kind: 'upload'; rev: number };

// Same id as its book.
export interface Entry extends Row {
  status: Status;
  yearRead: number | null;
  rating: number | null;      // 0 to 5 in halves; null is «sin valorar».
  review: string;
  favorite: boolean | null;   // Set by hand; null follows the rating (5 stars).
  cover: CustomCover | null;
  order: number;              // Place in «Quiero leer».
  tone: ToneId | null;        // Background behind the cover; null gives it one from its title.
}

export interface Quote extends Row {
  bookId: string;
  text: string;
  note: string;
  place: string;              // Page or chapter, as written by hand.
  createdAt: number;
}

export interface Library {
  books: Record<string, Book>;
  entries: Record<string, Entry>;
  quotes: Record<string, Quote>;
}

export type Changes = { books?: Book[]; entries?: Entry[]; quotes?: Quote[] };

export interface CoverImage { rev: number; dataUrl: string }

export const TABLES = ['books', 'entries', 'quotes'] as const;

export const emptyLibrary = (): Library => ({ books: {}, entries: {}, quotes: {} });

// A book with its personal side, ready for the screens.
export interface Item { book: Book; entry: Entry }
