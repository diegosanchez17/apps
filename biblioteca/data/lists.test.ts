import { describe, expect, it } from 'vitest';
import { cleanDescription, queriesFor, rank, tidy } from './catalog';
import { applyFilters, groupByYear, noFilters } from './filter';
import { guessGenre } from './genres';
import { allItems, emptyEntry, quotesByBook, readInYear, withRating } from './library';
import { computeStats } from './stats';
import type { Entry, Library } from './types';

function make(rows: [title: string, author: string, genre: string, entry: Partial<Entry>][]): Library {
  const lib: Library = { books: {}, entries: {}, quotes: {} };
  rows.forEach(([title, author, genre, entry], index) => {
    const id = String(index);
    lib.books[id] = { id, title, author, genre, year: null, synopsis: '', coverUrl: '', source: 'manual', createdAt: index, updatedAt: 1 };
    lib.entries[id] = { ...emptyEntry(id), ...entry };
  });
  return lib;
}

const lib = make([
  ['El infinito en un junco', 'Irene Vallejo', 'Ensayo', { status: 'read', yearRead: 2024, rating: 5 }],
  ['Patria', 'Fernando Aramburu', 'Narrativa', { status: 'read', yearRead: 2026, rating: 3.5 }],
  ['Los vencejos', 'Fernando Aramburu', 'Narrativa', { status: 'read', yearRead: 2026 }],
  ['Nada', 'Carmen Laforet', '', { status: 'read', yearRead: null }],
  ['Dune', 'Frank Herbert', 'Ciencia ficción', { status: 'want' }],
]);
const titles = (filters: Parameters<typeof applyFilters>[1]): string[] => applyFilters(allItems(lib), filters).map((item) => item.book.title);

describe('filters', () => {
  it('finds without accents, by title or author', () => {
    expect(titles({ ...noFilters('title'), text: 'ARAMBURU patria' })).toEqual(['Patria']);
  });
  it('joins filters', () => {
    expect(titles({ ...noFilters('title'), rating: '3.5' })).toEqual(['El infinito en un junco', 'Patria']);
    expect(titles({ ...noFilters('title'), genre: 'Narrativa', year: '2026', author: 'Fernando Aramburu' })).toHaveLength(2);
    expect(titles({ ...noFilters('title'), year: 'none', status: 'read' })).toEqual(['Nada']);
  });
  it('sorts titles as on a shelf and leaves the empty ones last', () => {
    expect(titles(noFilters('title'))).toEqual(['Dune', 'El infinito en un junco', 'Nada', 'Patria', 'Los vencejos']);
    expect(titles(noFilters('genre')).at(-1)).toBe('Nada');
    expect(titles(noFilters('year')).slice(0, 3)).toEqual(['Los vencejos', 'Patria', 'El infinito en un junco']);
  });
  it('groups by year, newest first, without a year last', () => {
    expect(groupByYear(allItems(lib).filter((item) => item.entry.status === 'read')).map((group) => [group.year, group.items.length]))
      .toEqual([[2026, 2], [2024, 1], [null, 1]]);
  });
});

describe('statistics', () => {
  it('counts read books only, with the empty years in between', () => {
    const stats = computeStats(lib, 2026);
    expect(stats).toMatchObject({ read: 4, readThisYear: 2, pending: 1, favorites: 1, withoutYear: 1 });
    expect(stats.years).toEqual([{ year: 2024, count: 1, total: 2 }, { year: 2025, count: 0, total: 2 }, { year: 2026, count: 2, total: 4 }]);
    expect(stats.genres.map(({ name, count }) => [name, count])).toEqual([['Narrativa', 2], ['Ensayo', 1]]);
    expect(stats.authors[0]).toMatchObject({ name: 'Fernando Aramburu', count: 2 });
  });
  it('is empty without books', () => {
    expect(computeStats(make([]))).toMatchObject({ read: 0, years: [], genres: [] });
    expect(withRating(emptyEntry('a'), 5).rating).toBe(5);
  });
});

describe('the shelf of the year', () => {
  it('has only the books read that year, the last one added first', () => {
    expect(readInYear(lib, 2026).map((item) => item.book.title)).toEqual(['Los vencejos', 'Patria']);
    expect(readInYear(lib, 2027)).toEqual([]);
  });
});

describe('all the quotes', () => {
  const quote = (id: string, bookId: string, createdAt: number, deleted = false) => ({ id, bookId, text: id, note: '', place: '', createdAt, updatedAt: createdAt, deleted });
  it('come together by book, the book with the newest quote first', () => {
    const quotes = { a: quote('a', '1', 1), b: quote('b', '0', 2), c: quote('c', '1', 3), d: quote('d', '2', 9, true), e: quote('e', 'gone', 8) };
    expect(quotesByBook({ ...lib, quotes }).map(({ item, quotes: list }) => [item.book.title, list.map(({ id }) => id)]))
      .toEqual([['Patria', ['a', 'c']], ['El infinito en un junco', ['b']]]);
  });
});

describe('Open Library', () => {
  it('also looks for the last word half written', () => {
    expect(queriesFor('  La sombra del vie ')).toEqual(['la sombra del vie', 'title:(la sombra del vie*) OR author:(la sombra del vie*)']);
    expect(queriesFor('Orgullo y prej.')[0]).toBe('orgullo y prej');
  });
  it('leaves out a last word too short to be looked for', () => {
    expect(queriesFor('la casa de l')).toEqual(['la casa de l', 'la casa de']);
    expect(queriesFor('it')).toEqual(['it']);
  });
  it('does not take what is typed as search commands', () => {
    expect(queriesFor('Dune: (Mesías) OR "x*')).toEqual(['dune mesías or x', 'dune mesías or']);
    expect(queriesFor('*:*')).toEqual([]);
  });
  it('puts first the title typed, then the best known of the ones that start like it', () => {
    const book = (key: number, title: string, author: string, count = 0) => ({ key: `/works/OL${key}W`, title, author_name: [author], readinglog_count: count });
    const docs = [book(1, 'Jane Eyre', 'Charlotte Brontë', 900), book(2, 'Harry Pot Head', 'J. Howard'), book(3, 'Harry Potter y la piedra filosofal', 'J. K. Rowling', 500), book(4, 'Harry Pot', 'Nadie', 1)];
    expect(rank(docs, 'harry pot').map(({ key }) => key)).toEqual(['/works/OL4W', '/works/OL3W', '/works/OL2W', '/works/OL1W']);
  });

  const doc = {
    key: '/works/OL278437W', title: 'The Shadow of the Wind', author_name: ['Carlos Ruiz Zafón'], first_publish_year: 2001, cover_i: 1,
    subject: ['Fiction', 'Mystery fiction', 'Murder'], editions: { docs: [{ key: '/books/OL5M', title: 'La sombra del viento', language: ['spa'], cover_i: 2 }] },
  };

  it('prefers the Spanish edition and its cover', () => {
    expect(tidy([doc])[0]).toMatchObject({ id: 'ol-OL278437W', edition: 'OL5M', title: 'La sombra del viento', year: 2001, genre: 'Misterio y thriller', coverUrl: expect.stringContaining('/2-L.jpg') });
  });
  it('keeps the original title when the edition is in another language', () => {
    expect(tidy([{ ...doc, title: 'La sombra', editions: { docs: [{ title: '風の影', language: ['jpn'], cover_i: 9 }] } }])[0]).toMatchObject({ title: 'La sombra', coverUrl: expect.stringContaining('/1-L.jpg') });
  });
  it('joins repeated results, calms capitals and drops the ones without an author', () => {
    const list = tidy([
      { key: '/works/OL1W', title: 'PATRIA', author_name: ['Fernando Aramburu'] },
      { key: '/works/OL2W', title: 'Patria', author_name: ['Fernando Aramburu'], cover_i: 7, first_publish_year: 2016 },
      { key: '/works/OL3W', title: 'Patria' },
    ]);
    expect(list).toHaveLength(1);
    expect(list[0]).toMatchObject({ title: 'Patria', year: 2016, coverUrl: expect.stringContaining('/7-L.jpg') });
  });
  it('cleans descriptions', () => {
    expect(cleanDescription({ value: 'Un *gran* libro de [Zafón](https://x).\r\n\r\n----------\r\nContained in: otro' })).toBe('Un gran libro de Zafón.');
    expect(cleanDescription(undefined)).toBe('');
  });
  it('guesses genres', () => {
    expect(guessGenre(['Fantasy', 'Magic', 'Wizards', 'Juvenile fiction'])).toBe('Fantasía');
    expect(guessGenre(['Fiction', 'Families'])).toBe('Narrativa');
    expect(guessGenre(['Autor'])).toBe('');
    expect(guessGenre(['Terrorism', 'Fiction', 'Families', 'Victims of terrorism', 'Novela'])).toBe('Narrativa');
    expect(guessGenre(['Historia', 'World history', 'Non-Fiction', 'Science'])).toBe('Historia');
    expect(guessGenre(['Self-actualization (Psychology)', 'Fiction', 'Japanese fiction', 'Magic realism (Literature)', ...Array(8).fill('Runaways')])).toBe('Narrativa');
  });
  it('writes authors in our alphabet and drops the second language of a title', () => {
    expect(tidy([{ key: '/works/OL9W', title: 'Dune / Dune', author_name: ['村上春樹'], author_alternative_name: ['村上春树', 'MURAKAMI HARUKI'] }])[0])
      .toMatchObject({ title: 'Dune', author: 'Murakami Haruki' });
  });
});
