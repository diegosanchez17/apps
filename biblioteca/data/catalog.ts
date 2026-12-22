// Books that already exist, from Open Library: free, without a key, and it prefers the edition in Spanish.
// (Google Books without a key of our own has no quota left: every search answers 429.)

import { guessGenre } from './genres';
import { sameBook, type NewBook } from './library';
import { isSpanish, toSpanish } from './spanish';
import { fromWikipedia } from './wikipedia';

const SITE = 'https://openlibrary.org';
const FIELDS = 'key,title,author_name,author_alternative_name,first_publish_year,cover_i,subject,editions,editions.key,editions.title,editions.language,editions.cover_i';

interface Edition { key?: string; title?: string; language?: string[]; cover_i?: number }
export interface Doc {
  key: string; title?: string; author_name?: string[]; author_alternative_name?: string[]; first_publish_year?: number; cover_i?: number;
  subject?: string[]; editions?: { docs?: Edition[] };
}

export interface Found extends NewBook { id: string; work: string; edition: string }

export const coverFrom = (id: number | undefined): string => (id && id > 0 ? `https://covers.openlibrary.org/b/id/${id}-L.jpg?default=false` : '');

// Some editions are catalogued in capitals; a title only shouts here when it is short (an acronym).
function calm(title: string): string {
  // «Título / Title»: some editions carry the name in two languages.
  const clean = title.split(' / ')[0].trim().replace(/\s+/g, ' ').replace(/[.,;]$/, '');
  if (clean.length < 5 || clean !== clean.toUpperCase() || !/\p{L}/u.test(clean)) return clean;
  return clean.charAt(0) + clean.slice(1).toLowerCase();
}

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

export async function searchCatalog(query: string, signal: AbortSignal): Promise<Found[]> {
  const params = new URLSearchParams({ q: query, limit: '30', lang: 'es', fields: FIELDS });
  const response = await fetch(`${SITE}/search.json?${params}`, { signal });
  if (!response.ok) throw new Error(`Open Library ${response.status}`);
  const { docs } = await response.json() as { docs?: Doc[] };
  return tidy(docs ?? []).slice(0, 18);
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
