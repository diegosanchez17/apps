// Books that already exist, from Open Library: free, without a key, and it prefers the edition in Spanish.
// (Google Books without a key of our own has no quota left: every search answers 429.)

import { guessGenre, SUBJECTS } from './genres';
import { plain, sameBook, type NewBook } from './library';
import { isSpanish, toSpanish } from './spanish';
import { fromWikipedia } from './wikipedia';

const SITE = 'https://openlibrary.org';
export const FIELDS = 'key,title,author_name,author_alternative_name,first_publish_year,cover_i,readinglog_count,ratings_average,ratings_count,subject,editions,editions.key,editions.title,editions.language,editions.cover_i';

interface Edition { key?: string; title?: string; language?: string[]; cover_i?: number }
export interface Doc {
  key: string; title?: string; author_name?: string[]; author_alternative_name?: string[]; first_publish_year?: number; cover_i?: number; readinglog_count?: number;
  ratings_average?: number; ratings_count?: number; number_of_pages_median?: number;
  subject?: string[]; editions?: { docs?: Edition[] };
}

// `stars`: what readers of the catalogue give it, once there are a few.
export interface Found extends NewBook { id: string; work: string; edition: string; stars: number | null }

export const coverFrom = (id: number | undefined): string => (id && id > 0 ? `https://covers.openlibrary.org/b/id/${id}-L.jpg?default=false` : '');

// Some editions are catalogued in capitals; a title only shouts here when it is short (an acronym).
function calm(title: string): string {
  // «Título / Title»: some editions carry the name in two languages.
  const clean = title.split(' / ')[0].trim().replace(/\s+/g, ' ').replace(/[.,;]$/, '');
  if (clean.length < 5 || clean !== clean.toUpperCase() || !/\p{L}/u.test(clean)) return clean;
  return clean.charAt(0) + clean.slice(1).toLowerCase();
}

const FEW_RATINGS = 3;

const LATIN = /^[\p{Script=Latin}\s.,'’-]+$/u;

// «村上春樹» also comes as «MURAKAMI HARUKI»: the first name in our alphabet, if there is one.
function readable(author: string, others: string[] = []): string {
  if (/\p{Script=Latin}/u.test(author)) return author;
  const name = others.find((other) => LATIN.test(other.trim()))?.trim();
  if (!name) return author;
  return name === name.toUpperCase() ? name.toLowerCase().replace(/(^|[\s-])\p{L}/gu, (start) => start.toUpperCase()) : name;
}

export function toFound(doc: Doc): Found | null {
  const work = /^\/works\/(OL\d+W)$/.exec(doc.key)?.[1];
  const written = doc.author_name?.[0]?.trim();
  if (!work || !doc.title || !written) return null;
  const author = readable(written, doc.author_alternative_name);
  const edition = doc.editions?.docs?.[0];
  const spanish = edition?.language?.includes('spa') ? edition : undefined;
  return {
    id: `ol-${work}`,
    work,
    edition: /^\/books\/(OL\d+M)$/.exec(spanish?.key ?? '')?.[1] ?? '',
    title: calm(spanish?.title || doc.title),
    author,
    genre: guessGenre(doc.subject ?? []),
    year: doc.first_publish_year ?? null,
    synopsis: '',
    coverUrl: coverFrom(spanish?.cover_i) || coverFrom(doc.cover_i),
    source: `ol:${work}`,
    stars: (doc.ratings_count ?? 0) >= FEW_RATINGS ? doc.ratings_average ?? null : null,
  };
}

// The catalogue often lists one book several times: the first stays, and takes from the others what it lacks.
export function tidy(docs: Doc[]): Found[] {
  const list: Found[] = [];
  for (const doc of docs) {
    const found = toFound(doc);
    if (!found) continue;
    const twin = list.find((other) => sameBook(other, found));
    if (!twin) { list.push(found); continue; }
    twin.coverUrl ||= found.coverUrl;
    twin.genre ||= found.genre;
    twin.year ??= found.year;
  }
  return list;
}

const MIN_PREFIX = 3;   // Shorter beginnings match half the catalogue, which then answers late or not at all.
const PREFIX_MS = 12_000;
const MAX_FOUND = 24;
const KNOWN = 10;       // People who keep a book in their Open Library lists: from here on it is not an oddity.

// The catalogue only knows whole words, so there are two questions: what is typed as it is, and with its last word as
// a beginning («la sombra del vie*»). The catalogue's own search signs are taken out of what is typed.
const clean = (typed: string): string => typed.toLowerCase().replace(/[+\-&|!(){}[\]^"~*?:\\/<>]/g, ' ').replace(/\s+/g, ' ').replace(/[\s.,;'’]+$/, '').trim();
const canStart = (text: string): boolean => text.split(' ').at(-1)!.length >= MIN_PREFIX;

export function queriesFor(typed: string): string[] {
  const text = clean(typed);
  if (!text) return [];
  const words = text.split(' ');
  if (canStart(text)) return [text, `title:(${text}*) OR author:(${text}*)`];
  return words.length > 1 ? [text, words.slice(0, -1).join(' ')] : [text];
}

const wordsOf = (text: string): string[] => plain(text).split(/[^\p{L}\p{N}]+/u).filter(Boolean);
const fame = (doc: Doc): number => doc.readinglog_count ?? 0;

// 2: the title is what was typed. 1: every word typed starts a word of the title or the author. 0: the rest.
function closeness(doc: Doc, terms: string[]): number {
  const found = toFound(doc);
  if (!found) return 0;
  if (wordsOf(found.title).join(' ') === terms.join(' ')) return 2;
  const words = wordsOf(`${found.title} ${found.author}`);
  return terms.every((term) => words.some((word) => word.startsWith(term))) ? 1 : 0;
}

// The closest first and, among those, the most read; what does not match keeps the catalogue's order.
export function rank(docs: Doc[], typed: string): Doc[] {
  const terms = wordsOf(typed);
  return docs.map((doc) => ({ doc, close: closeness(doc, terms) }))
    .sort((a, b) => b.close - a.close || (a.close ? fame(b.doc) - fame(a.doc) : 0))
    .map(({ doc }) => doc);
}

export async function askCatalog(q: string, signal: AbortSignal, extra: Record<string, string> = {}): Promise<Doc[]> {
  const params = new URLSearchParams({ q, limit: '30', lang: 'es', fields: FIELDS, ...extra });
  const response = await fetch(`${SITE}/search.json?${params}`, { signal });
  if (!response.ok) throw new Error(`Open Library ${response.status}`);
  const { docs } = await response.json() as { docs?: Doc[] };
  if (!docs) throw new Error('Open Library: no answer');
  return docs;
}

// The question with the whole words answers first. If it already has a known book it is shown (`early`) and the rest is
// added below, so nothing moves under the finger; if not, both are sorted together.
export async function searchCatalog(typed: string, signal: AbortSignal, early?: (found: Found[]) => void): Promise<Found[]> {
  const [whole, wider] = queriesFor(typed);
  if (!whole) return [];
  let shown: Doc[] = [];
  const first = askCatalog(whole, signal).then((docs) => {
    const close = docs.filter((doc) => closeness(doc, wordsOf(typed)));
    if (!early || !close.some((doc) => fame(doc) >= KNOWN)) return docs;
    shown = rank(close, typed);
    early(tidy(shown).slice(0, MAX_FOUND));
    return docs;
  });
  const second = wider ? askCatalog(wider, AbortSignal.any([signal, AbortSignal.timeout(PREFIX_MS)])) : Promise.resolve([]);
  const [a, b] = await Promise.allSettled([first, second]);
  if (a.status === 'rejected' && (b.status === 'rejected' || !b.value.length)) throw a.reason;
  const docs = [a, b].flatMap((answer) => (answer.status === 'fulfilled' ? answer.value : []));
  return tidy([...shown, ...rank(docs, typed)]).slice(0, MAX_FOUND);
}

// ---- Browsing the whole catalogue with filters, with or without something written ----

export interface Wanted {
  genre: string;
  author: string;
  rating: string;                              // Minimum stars given by the catalogue's readers.
  year: string;                                // First published, «1950-1999»; either side can be open.
  sort: '' | 'readinglog' | 'rating' | 'new';  // '' is the most read, with the clearest books of the genre first.
}
export const anyBook = (): Wanted => ({ genre: '', author: '', rating: '', year: '', sort: '' });
export const isWanted = (wanted: Wanted): boolean => Object.values(wanted).some((value) => value.trim());

const PAGE = 48;
const PAGE_RATED = 100;  // Many are left out by their stars.
const ENOUGH = 12;      // Books that make a page worth showing.
const MAX_ASKED = 3;

export function browseQuery(typed: string, wanted: Wanted): string {
  const [text, author] = [clean(typed), clean(wanted.author)];
  const start = (words: string): string => (canStart(words) ? `${words}*` : words);
  const [from, to] = wanted.year.split('-');
  // Without a few votes or readers, the best rated and the newest would be books nobody knows.
  const votes = wanted.sort === 'rating' && !text && !author ? 20 : wanted.rating || wanted.sort === 'rating' ? FEW_RATINGS : 0;
  return [
    text && `(title:(${start(text)}) OR author:(${start(text)}))`,
    author && `author:(${start(author)})`,
    SUBJECTS[wanted.genre],
    wanted.year && `first_publish_year:[${from || '*'} TO ${to || '*'}]`,
    votes && `ratings_count:[${votes} TO *]`,
    wanted.sort === 'new' && !text && !author && 'readinglog_count:[5 TO *]',
  ].filter(Boolean).join(' ');
}

export interface Page { found: Found[]; next: number | null }

// Books with an edition in Spanish; only if there is none of what was written, in any language. The minimum of stars is
// applied here because the catalogue takes too long to do it, so several pages may be needed for one.
export async function browseCatalog(typed: string, wanted: Wanted, page: number, signal: AbortSignal): Promise<Page> {
  const query = browseQuery(typed, wanted);
  const sort = wanted.sort || 'readinglog';
  const least = Number(wanted.rating);
  const size = least ? PAGE_RATED : PAGE;
  const get = (q: string, at: number): Promise<Doc[]> => askCatalog(q, signal, { sort, page: String(at), limit: String(size) });
  const docs: Doc[] = [];
  for (let at = page; ; at += 1) {
    let answer = await get(`${query} language:spa`.trim(), at);
    if (!answer.length && at === 1 && (clean(typed) || clean(wanted.author))) answer = await get(query, at);
    docs.push(...answer.filter((doc) => (doc.ratings_average ?? 0) >= least));
    const last = answer.length < size;
    if (!last && docs.length < ENOUGH && at < page + MAX_ASKED - 1) continue;
    const found = tidy(docs);
    if (wanted.genre && !wanted.sort) found.sort((a, b) => Number(b.genre === wanted.genre) - Number(a.genre === wanted.genre));
    return { found, next: last ? null : at + 1 };
  }
}

// Descriptions come as text or as { value }, sometimes with source notes and links at the end.
export function cleanDescription(raw: unknown): string {
  const value = typeof raw === 'string' ? raw : (raw as { value?: unknown } | null)?.value;
  if (typeof value !== 'string') return '';
  return value
    .split(/\n\s*-{3,}|\n\s*\(\[?source|\(\[source\]|\n\s*\[\d+\]:|\n\s*(?:also )?contained in:/i)[0]
    .replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')
    .replace(/\[([^\]]+)\]\[\d+\]/g, '$1')
    .replace(/[*_]{1,2}([^*_\n]+)[*_]{1,2}/g, '$1')
    .replace(/\r/g, '')
    .trim();
}

export interface Looked { text: string; sure: boolean }   // Not sure: something failed, so it is worth asking again.

// Always in Spanish: the catalogue's own text if it is, else a translation of it, else what Wikipedia says.
export async function fetchSynopsis(book: { work: string; edition?: string; title: string; author: string; synopsis?: string }, signal?: AbortSignal): Promise<Looked> {
  let sure = true;
  const attempt = async (get: () => Promise<string>): Promise<string> => {
    try { return await get(); } catch { sure = false; return ''; }
  };
  const read = (path: string): Promise<string> => attempt(async () => {
    const response = await fetch(`${SITE}${path}.json`, { signal });
    if (!response.ok && response.status !== 404) throw new Error(`Open Library ${response.status}`);
    return response.ok ? cleanDescription((await response.json() as { description?: unknown }).description) : '';
  });
  let foreign = '';
  for (const get of [async () => book.synopsis ?? '', async () => (book.edition ? read(`/books/${book.edition}`) : ''), () => read(`/works/${book.work}`)]) {
    const text = await get();
    if (text && isSpanish(text)) return { text, sure: true };
    foreign ||= text;
  }
  const text = (foreign && await attempt(() => toSpanish(foreign, signal))) || await attempt(() => fromWikipedia(book, signal));
  return { text, sure: sure || !!text };
}
