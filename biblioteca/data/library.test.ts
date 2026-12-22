import { describe, expect, it } from 'vitest';
import { addBook, emptyEntry, favoriteItems, fillGaps, findBook, getItem, isFavorite, liveQuotes, moveWant, newQuote, removeBook, restore, sameBook, thisYear, toggleFavorite, wantItems, withRating, withStatus, type NewBook } from './library';
import { applyChanges } from './merge';
import { emptyLibrary, type Library, type Status } from './types';

const book = (title: string, author = 'Ana Ruiz', extra: Partial<NewBook> = {}): NewBook =>
  ({ title, author, genre: '', year: null, synopsis: '', coverUrl: '', source: 'manual', ...extra });

function shelf(...list: [string, Status][]): Library {
  return list.reduce((lib, [title, status]) => applyChanges(lib, addBook(lib, book(title, 'Ana Ruiz', { id: title }), status).changes), emptyLibrary());
}
const titles = (lib: Library): string[] => wantItems(lib).map((item) => item.book.title);

describe('the same book', () => {
  it('ignores accents, capitals, order of the name and notes in brackets', () => {
    expect(sameBook({ title: 'La Sombra del Viento [1/2]', author: 'Ruiz Zafón, Carlos' }, { title: 'la sombra del viento', author: 'Carlos Ruiz Zafon' })).toBe(true);
    expect(sameBook({ title: 'Mujercitas', author: 'Louisa May Alcott' }, { title: 'Mujercitas', author: 'Florencia del Campo' })).toBe(false);
    expect(sameBook({ title: 'It', author: 'Stephen King' }, { title: 'Ella', author: 'Stephen King' })).toBe(false);
  });

  it('is not added twice: the second time fills the gaps and changes the state', () => {
    let lib = applyChanges(emptyLibrary(), addBook(emptyLibrary(), book('Patria', 'Fernando Aramburu'), 'none').changes);
    const second = addBook(lib, book('PATRIA', 'Aramburu', { id: 'ol-1', genre: 'Narrativa', year: 2016 }), 'want');
    expect(second.existed).toBe(true);
    lib = applyChanges(lib, second.changes);
    expect(Object.keys(lib.books)).toHaveLength(1);
    expect(getItem(lib, second.id)).toMatchObject({ book: { title: 'Patria', genre: 'Narrativa', year: 2016 }, entry: { status: 'want' } });
  });

  it('can come back after being deleted, clean', () => {
    let lib = shelf(['a', 'read']);
    lib = applyChanges(lib, { entries: [withRating(lib.entries.a, 5)] });
    lib = applyChanges(lib, removeBook(lib, 'a'));
    expect(findBook(lib, book('a', 'Ana Ruiz', { id: 'a' }))).toBeUndefined();
    const removed = lib;
    lib = applyChanges(lib, addBook(lib, book('a', 'Ana Ruiz', { id: 'a' }), 'none').changes);
    expect(getItem(lib, 'a')!.entry.rating).toBeNull();
    expect(lib.books.a.updatedAt).toBeGreaterThan(removed.books.a.updatedAt);
    expect(lib.entries.a.updatedAt).toBeGreaterThan(removed.entries.a.updatedAt);
  });

  it('fresh data never replaces what is written', () => {
    const lib = applyChanges(emptyLibrary(), addBook(emptyLibrary(), book('a', 'b', { id: 'a', genre: 'Mío', coverUrl: 'https://a/1' }), 'none').changes);
    expect(fillGaps(lib.books.a, { genre: 'Otro', coverUrl: 'https://a/2' })).toBeNull();
    expect(fillGaps(lib.books.a, { genre: 'Otro', synopsis: 'Hola' })).toMatchObject({ genre: 'Mío', synopsis: 'Hola' });
  });
});

describe('favourites', () => {
  const entry = { ...emptyEntry('a'), status: 'read' as Status };

  it('five stars go in on their own and come out when they drop', () => {
    const five = withRating(entry, 5);
    expect(isFavorite(five)).toBe(true);
    expect(isFavorite(withRating(five, 4.5))).toBe(false);
  });

  it('a mark made by hand does not depend on the rating', () => {
    const marked = toggleFavorite(withRating(entry, 3));
    expect(isFavorite(marked)).toBe(true);
    expect(isFavorite(withRating(withRating(marked, 5), 2))).toBe(true);
    expect(isFavorite(toggleFavorite(marked))).toBe(false);
  });

  it('five stars can be taken out by hand; marking them again follows the rating', () => {
    const out = toggleFavorite(withRating(entry, 5));
    expect(isFavorite(out)).toBe(false);
    expect(isFavorite(withRating(toggleFavorite(out), 4))).toBe(false);
    expect(isFavorite(withRating(withRating(out, 4), 5))).toBe(true);
  });

  it('keeps ratings in halves between 0 and 5', () => {
    expect([3.3, 9, -1, 0].map((value) => withRating(entry, value).rating)).toEqual([3.5, 5, 0, 0]);
    expect(withRating(entry, null).rating).toBeNull();
  });

  it('lists only the live ones', () => {
    let lib = shelf(['a', 'read'], ['b', 'read']);
    lib = applyChanges(lib, { entries: [withRating(lib.entries.a, 5)] });
    expect(favoriteItems(lib).map((item) => item.book.id)).toEqual(['a']);
    expect(favoriteItems(applyChanges(lib, removeBook(lib, 'a')))).toEqual([]);
  });
});

describe('state and order', () => {
  it('a finished book gets this year, and keeps one already written', () => {
    const lib = shelf(['a', 'want']);
    expect(withStatus(lib, lib.entries.a, 'read').yearRead).toBe(thisYear());
    expect(withStatus(lib, { ...lib.entries.a, yearRead: 2019 }, 'read').yearRead).toBe(2019);
  });

  it('new books go last in «Quiero leer» and can be moved anywhere', () => {
    let lib = shelf(['a', 'want'], ['b', 'want'], ['c', 'want'], ['d', 'want']);
    expect(titles(lib)).toEqual(['a', 'b', 'c', 'd']);
    for (const [id, index, expected] of [['d', 0, 'dabc'], ['d', 2, 'abdc'], ['a', 3, 'bdca'], ['c', 1, 'bcda']] as const) {
      const moved = moveWant(lib, id, index);
      expect(moved).toHaveLength(1);
      lib = applyChanges(lib, { entries: moved });
      expect(titles(lib).join('')).toBe(expected);
    }
    expect(moveWant(lib, 'b', 0)).toEqual([]);
  });

  it('renumbers when two neighbours share the same place', () => {
    let lib = shelf(['a', 'want'], ['b', 'want'], ['c', 'want']);
    lib = applyChanges(lib, { entries: ['a', 'b'].map((id) => ({ ...lib.entries[id], order: 1 })) });
    lib = applyChanges(lib, { entries: moveWant(lib, 'c', 1) });
    expect(titles(lib)).toEqual(['a', 'c', 'b']);
  });
});

describe('deleting', () => {
  it('takes the quotes along, and undo brings everything back', () => {
    let lib = shelf(['a', 'read']);
    lib = applyChanges(lib, { quotes: [newQuote('a', { text: 'Hola', note: '', place: '' })] });
    const before = { books: [lib.books.a], entries: [lib.entries.a], quotes: liveQuotes(lib, 'a') };
    lib = applyChanges(lib, removeBook(lib, 'a'));
    expect(getItem(lib, 'a')).toBeUndefined();
    expect(liveQuotes(lib, 'a')).toEqual([]);
    lib = applyChanges(lib, restore(lib, before));
    expect(getItem(lib, 'a')!.entry.status).toBe('read');
    expect(liveQuotes(lib).map((quote) => quote.text)).toEqual(['Hola']);
  });
});
