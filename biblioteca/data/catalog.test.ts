import { afterEach, describe, expect, it, vi } from 'vitest';
import { anyBook, browseCatalog, browseQuery, searchCatalog } from './catalog';
import { GENRES, SUBJECTS } from './genres';

const doc = (key: number, title: string, author: string, count = 0) => ({ key: `/works/OL${key}W`, title, author_name: [author], readinglog_count: count });
const answers = (whole: object[] | null, wider: object[] | null) => vi.stubGlobal('fetch', async (url: string) => {
  const docs = new URL(url).searchParams.get('q')!.includes('*') ? wider : whole;
  return docs ? new Response(JSON.stringify({ docs })) : new Response('', { status: 503 });
});
const search = async (typed: string) => {
  let early: string[] | null = null;
  const found = await searchCatalog(typed, new AbortController().signal, (list) => { early = list.map(({ title }) => title); });
  return { early, found: found.map(({ title }) => title) };
};

afterEach(() => vi.unstubAllGlobals());

describe('searching the catalogue', () => {
  it('waits for the half-written word when the whole ones only bring oddities', async () => {
    answers([doc(1, 'Harry Pot Head', 'J. Howard')], [doc(2, 'Harry Potter y la piedra filosofal', 'J. K. Rowling', 500)]);
    expect(await search('harry pot')).toEqual({ early: null, found: ['Harry Potter y la piedra filosofal', 'Harry Pot Head'] });
  });
  it('shows a known book at once and adds the rest below, never above', async () => {
    answers([doc(9, 'Otra cosa', 'Nadie'), doc(1, 'Dune', 'Frank Herbert', 300)], [doc(1, 'Dune', 'Frank Herbert', 300), doc(2, 'Dunei', 'Alguien', 900)]);
    expect(await search('dune')).toEqual({ early: ['Dune'], found: ['Dune', 'Dunei', 'Otra cosa'] });
  });
  it('does with one answer when the other fails, and says so when both do', async () => {
    answers([doc(1, 'Patria', 'Fernando Aramburu', 50)], null);
    expect((await search('patria')).found).toEqual(['Patria']);
    answers(null, [doc(1, 'Patria', 'Fernando Aramburu', 50)]);
    expect((await search('patria')).found).toEqual(['Patria']);
    answers(null, null);
    await expect(search('patria')).rejects.toThrow('503');
  });
});

describe('browsing with filters', () => {
  const signal = new AbortController().signal;
  const page = (from: number, count: number, average: number) => Array.from({ length: count }, (_, i) => ({ ...doc(from + i, `Libro ${from + i}`, 'Ana Ruiz'), ratings_average: average, ratings_count: 9 }));
  // Answers by page, and notes what was asked.
  const pages = (answer: (query: URLSearchParams) => object[]) => {
    const asked: string[] = [];
    vi.stubGlobal('fetch', async (url: string) => { const query = new URL(url).searchParams; asked.push(`${query.get('page')} ${query.get('q')}`); return new Response(JSON.stringify({ docs: answer(query) })); });
    return asked;
  };

  it('knows how to ask for every genre', () => {
    expect(GENRES.filter((genre) => !SUBJECTS[genre])).toEqual([]);
  });
  it('joins the filters with what is written, if there is anything', () => {
    expect(browseQuery('', { ...anyBook(), genre: 'Terror', year: '2020-2026' })).toBe('subject:horror first_publish_year:[2020 TO 2026]');
    expect(browseQuery('casa', { ...anyBook(), author: 'Allende', year: '-1899' })).toBe('(title:(casa*) OR author:(casa*)) author:(allende*) first_publish_year:[* TO 1899]');
    expect(browseQuery('', { ...anyBook(), sort: 'readinglog' })).toBe('');
  });
  it('keeps the minimum of stars, asking for more pages if few are left', async () => {
    const asked = pages((query) => (query.get('page') === '1' ? page(1, 100, 3.2) : page(200, 20, 4.4)));
    const { found, next } = await browseCatalog('', { ...anyBook(), rating: '4' }, 1, signal);
    expect([found.length, found[0].stars, next, asked.length]).toEqual([20, 4.4, null, 2]);
  });
  it('says which page comes next', async () => {
    pages(() => page(1, 48, 4));
    expect((await browseCatalog('', { ...anyBook(), genre: 'Terror' }, 2, signal)).next).toBe(3);
  });
  it('looks in any language for an author without books in Spanish', async () => {
    const asked = pages((query) => (query.get('q')!.includes('language') ? [] : page(1, 2, 4)));
    expect((await browseCatalog('', { ...anyBook(), author: 'Ruiz' }, 1, signal)).found).toHaveLength(2);
    expect(asked).toEqual(['1 author:(ruiz*) language:spa', '1 author:(ruiz*)']);
  });
});
