import { afterEach, describe, expect, it, vi } from 'vitest';
import { fetchSynopsis } from './catalog';
import { languageOf, pieces, shorten, toSpanish } from './spanish';
import { pickPage, SOURCE, synopsisFrom, type Page } from './wikipedia';

const ENGLISH = 'The story of a young woman who arrives in the city after the war. She lives with her aunt.';
const SPANISH = 'La historia de una joven que llega a la ciudad después de la guerra.';
const answer = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status });
const net = (reply: (url: URL) => Response) => { const calls: URL[] = []; vi.stubGlobal('fetch', async (url: string) => { calls.push(new URL(url)); return reply(calls.at(-1)!); }); return calls; };
afterEach(() => vi.unstubAllGlobals());

describe('language', () => {
  it('knows the usual ones', () => {
    expect(languageOf(SPANISH)).toBe('es');
    expect(languageOf(ENGLISH)).toBe('en');
    expect(languageOf('Le roman raconte la vie des habitants dans une ville avec les amis de son père.')).toBe('fr');
    expect(languageOf('Uma história de um homem que não volta ao seu país e da sua família.')).toBe('pt');
    expect(languageOf('Nada')).toBe('es');
  });
});

describe('translation', () => {
  it('cuts by sentences within the limit, counting bytes, and loses nothing', () => {
    const text = 'Una frase con eñes y acentos: ñandú. '.repeat(40).trim();
    const list = pieces(text);
    expect(list.length).toBeGreaterThan(1);
    for (const piece of list) expect(new TextEncoder().encode(piece).length).toBeLessThanOrEqual(480);
    expect(list.join(' ')).toBe(text);
    expect(pieces('palabra '.repeat(200)).join(' ')).toBe('palabra '.repeat(200).trim());
    expect(shorten('Uno. Dos. Tres.', 10)).toBe('Uno. Dos.');
  });
  it('keeps paragraphs and leaves Spanish alone', async () => {
    const calls = net(() => answer({ responseStatus: 200, responseData: { translatedText: 'Hola &quot;t&uacute;&quot; &amp; yo' } }));
    expect(await toSpanish(`${ENGLISH}\n\n${ENGLISH}`)).toBe('Hola "t&uacute;" & yo\n\nHola "t&uacute;" & yo');
    expect(calls[0].searchParams.get('langpair')).toBe('en|es');
    expect(await toSpanish(SPANISH)).toBe(SPANISH);
    expect(calls).toHaveLength(2);
  });
  it('fails whole when the day has no translations left', async () => {
    net(() => answer({ responseStatus: '429', responseData: { translatedText: 'MYMEMORY WARNING: YOU USED ALL AVAILABLE FREE TRANSLATIONS' } }));
    await expect(toSpanish(ENGLISH)).rejects.toThrow();
  });
});

describe('Wikipedia', () => {
  const pages: Page[] = [
    { title: 'Carmen Mola', index: 1, extract: 'Carmen Mola es el seudónimo de los autores de la saga de novelas iniciada con La novia gitana.' },
    { title: 'La novia gitana', index: 2, extract: 'La novia gitana, novela de Carmen Mola\nLa novia gitana, serie de televisión' },
    { title: 'La novia gitana (serie de televisión)', index: 3, extract: 'La novia gitana es una serie de televisión basada en la novela de Carmen Mola.' },
    { title: 'La novia gitana (novela)', index: 4, extract: 'La novia gitana es una novela escrita por Carmen Mola.' },
    { title: 'El secreto', index: 5, extract: 'El secreto es una novela de Freida McFadden, titulada El secreto de la asistenta en España, tras La asistenta.' },
    { title: 'The Housemaid', index: 6, extract: 'The Housemaid (titulada La asistenta en España) es una novela de Freida McFadden.' },
  ];
  it('finds the page of the book, not of its author, its series or another book', () => {
    expect(pickPage(pages, { title: 'La novia gitana', author: 'Carmen Mola' })).toMatchObject({ page: { title: 'La novia gitana (novela)' }, screen: false });
    expect(pickPage(pages, { title: 'La asistenta', author: 'Freida McFadden' })).toMatchObject({ page: { title: 'The Housemaid' }, screen: false });
    // Without a page of its own, the series based on it.
    expect(pickPage(pages.slice(0, 3), { title: 'La novia gitana', author: 'Carmen Mola' })).toMatchObject({ page: { index: 3 }, screen: true });
    expect(pickPage(pages, { title: 'La novia gitana', author: 'Ana Ruiz' })).toBeUndefined();
    expect(pickPage(pages, { title: 'Otro (libro', author: 'Carmen Mola' })).toBeUndefined();
  });
  it('takes the introduction and only the start of the story', () => {
    const start = 'Una inspectora de Madrid recibe el encargo de investigar la desaparición de una joven.';
    expect(synopsisFrom(`Es una novela .\n\nMás.\n\n== Autor ==\nNada.\n\n== Argumento ==\n${start}\nAl final muere el culpable, que era el vecino de la inspectora desde el principio.\n\n== Premios ==\nUno.`)).toBe(`Es una novela.\n\n${start}`);
    expect(synopsisFrom(`Es una película.\n\n== Trama ==\n${start}`, true)).toBe(start);
  });
});

describe('the synopsis of a book', () => {
  const book = { work: 'OL1W', title: 'La novia gitana', author: 'Carmen Mola' };
  it('prefers the catalogue in Spanish and asks nobody else', async () => {
    const calls = net(() => answer({ description: SPANISH }));
    expect(await fetchSynopsis(book)).toEqual({ text: SPANISH, sure: true });
    expect(calls).toHaveLength(1);
  });
  it('never leaves it in English, and says when to try again', async () => {
    net((url) => (url.host.includes('openlibrary') ? answer({ description: ENGLISH }) : url.host.includes('mymemory') ? answer({}, 429) : answer({})));
    expect(await fetchSynopsis(book)).toEqual({ text: '', sure: false });
  });
  it('goes to Wikipedia when the catalogue has nothing', async () => {
    net((url) => (url.host.includes('openlibrary') ? answer({}) : answer({ query: { pages: { 1: { title: 'La novia gitana', extract: 'La novia gitana es una novela de Carmen Mola.' } } } })));
    expect(await fetchSynopsis(book)).toEqual({ text: `La novia gitana es una novela de Carmen Mola.\n\n${SOURCE}`, sure: true });
  });
});
