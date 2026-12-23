import { afterEach, describe, expect, it, vi } from 'vitest';
import { findIdeas, questions, reason } from './recommend';

const books = (from: number, count: number, extra: object = {}) => Array.from({ length: count }, (_, i) => ({
  key: `/works/OL${from + i}W`, title: `Libro ${from + i}`, author_name: ['Ana Ruiz'], cover_i: 5, ratings_average: 4.2, ratings_count: 20, number_of_pages_median: 180, ...extra,
}));
const catalogue = (answer: (query: string) => object[] | null) => {
  const asked: string[] = [];
  vi.stubGlobal('fetch', async (url: string) => {
    const query = new URL(url).searchParams.get('q')!;
    asked.push(query);
    const docs = answer(query);
    return docs ? new Response(JSON.stringify({ docs })) : new Response('', { status: 503 });
  });
  return asked;
};
const KIDS = ['nyt:middle-grade-paperback-monthly=2023-11-12'];
const signal = new AbortController().signal;
const short = { mood: 'thriller', length: 'short', era: 'recent' };
const keys = (ideas: { book: { id: string }; missed: string }[]) => ideas.map(({ book, missed }) => `${book.id.slice(3)}${missed}`).sort();

afterEach(() => vi.unstubAllGlobals());

describe('No sé qué leer', () => {
  it('asks once when there are enough books, with every answer', async () => {
    const asked = catalogue(() => books(1, 6));
    expect(await findIdeas(short, () => false, signal)).toHaveLength(6);
    expect(asked).toHaveLength(1);
    expect(asked[0]).toMatch(/thriller.*number_of_pages_median:\[1 TO 250\] first_publish_year/);
  });
  it('lets go the era first and then the length, keeping first what fits', async () => {
    catalogue((query) => (query.includes('first_publish') ? books(1, 1) : query.includes('pages') ? books(1, 3) : books(1, 9)));
    const ideas = await findIdeas(short, () => false, signal);
    expect(ideas.map(({ missed }) => missed)).toEqual(['', 'era', 'era', ...Array(6).fill('length')]);
    expect(ideas[0]).toMatchObject({ pages: 180, book: { title: 'Libro 1' } });
  });
  it('leaves out mine, the badly rated and the ones without a cover', async () => {
    catalogue(() => [...books(1, 6), ...books(20, 1, { ratings_average: 3 }), ...books(30, 1, { cover_i: undefined })]);
    expect(keys(await findIdeas({ mood: 'love', length: 'any', era: 'any' }, (book) => book.title === 'Libro 3', signal))).toEqual(['OL1W', 'OL2W', 'OL4W', 'OL5W', 'OL6W'].sort());
  });
  it('leaves out children\'s books, except the thick ones in fantasy', async () => {
    catalogue(() => [...books(1, 5), ...books(9, 1, { subject: KIDS }), ...books(10, 1, { subject: KIDS, number_of_pages_median: 400 })]);
    expect(await findIdeas(short, () => false, signal)).toHaveLength(5);
    expect(keys(await findIdeas({ ...short, mood: 'fantasy' }, () => false, signal))).toEqual(['OL1W', 'OL2W', 'OL3W', 'OL4W', 'OL5W', 'OL10W'].sort());
  });
  it('gives the few it has if the catalogue fails later, and fails if it has none', async () => {
    catalogue((query) => (query.includes('first_publish') ? books(1, 2) : null));
    expect(await findIdeas(short, () => false, signal)).toHaveLength(2);
    catalogue(() => null);
    await expect(findIdeas(short, () => false, signal)).rejects.toThrow('503');
  });
  it('says why, without promising what the book does not have', () => {
    expect(reason(short, '')).toBe('Porque querías un libro corto y reciente con mucho suspense.');
    expect(reason(short, 'era')).toBe('Porque querías un libro corto con mucho suspense. De esa época no hay más, así que he abierto un poco la búsqueda.');
    expect(reason({ mood: 'love', length: 'any', era: 'any' }, '')).toBe('Porque querías un libro con una historia de amor.');
  });
  it('has something to ask for every answer except «me da igual»', () => {
    for (const { answers } of questions(2026)) for (const answer of answers) expect(!!answer.query).toBe(answer.id !== 'any');
  });
});
