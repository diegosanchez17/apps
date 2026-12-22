// What the Spanish Wikipedia says about a book, for those the catalogue has no synopsis of.
import { plain } from './library';
import { shorten } from './spanish';

const API = 'https://es.wikipedia.org/w/api.php';
export const SOURCE = 'Fuente: Wikipedia';
const MAX_PLOT = 650;

export interface Page { title: string; index?: number; extract?: string }

const WORK = /\b(?:novelas?|libros?|obras?|relatos?|cuentos?|ensayos?|poemarios?|autobiograf[ií]a|memorias|c[oó]mic|manga|[oó]pera|saga|antolog[ií]a)\b/i;
const SCREEN = /\b(?:pel[ií]cula|film|filme|serie de televisi[oó]n|telenovela|miniserie|[aá]lbum|canci[oó]n|videojuego)\b/i;

const bare = (title: string): string => plain(title.replace(/\s*\([^)]*\)$/, ''));

export interface Pick { page: Page; screen: boolean }

// The page has to be about the book itself: not its author, another book or a list of things with the same name.
// If there is only its film or series, that will do for how the story starts.
export function pickPage(pages: Page[], book: { title: string; author: string }): Pick | undefined {
  const title = plain(book.title);
  const surname = plain(book.author).split(/\s+/).at(-1) ?? '';
  if (!title || !surname) return undefined;
  // Its page may have the original title: «The Housemaid (titulada La asistenta en España…)».
  const alias = new RegExp(`(?:titulad|conocid|traducid|llamad|publicad)[ao]s?(?: en [a-z]+)?(?: como)? ["«“']?${title.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(?![a-z])`);
  const fits = pages.flatMap((page): Pick[] => {
    const text = page.extract ?? '';
    const start = text.slice(0, 300);
    const work = start.search(WORK);
    const screen = start.search(SCREEN);
    if (!/\b(?:es|son|fue)\b/.test(start) || /puede (?:referirse|hacer referencia)/i.test(start) || work + screen < -1) return [];
    if (bare(page.title) === plain(book.author) || !plain(text).includes(surname)) return [];
    if (bare(page.title) !== title && !alias.test(plain(text))) return [];
    const adapted = screen >= 0 && (work < 0 || screen < work);
    return adapted && !/novela|libro|relato|cuento/i.test(text) ? [] : [{ page, screen: adapted }];
  });
  return fits.sort((a, b) => Number(a.screen) - Number(b.screen) || Number(bare(b.page.title) === title) - Number(bare(a.page.title) === title) || (a.page.index ?? 0) - (b.page.index ?? 0))[0];
}

const clean = (text: string): string => text.replace(/[\u200b\u00ad]/g, '').replace(/\[\d+\]/g, '').replace(/[ \t]+/g, ' ').replace(/ +([.,;:])/g, '$1').trim();

// The introduction, and how the story starts: only the first paragraph, because the rest tells the ending.
export function synopsisFrom(text: string, screen = false): string {
  const [intro, ...sections] = text.split(/\n(?===[^=])/);
  const plot = sections.find((section) => /^==\s*(?:sinopsis|argumento|trama|resumen)[^=]*==/i.test(section));
  const first = plot?.split('\n').slice(1).find((line) => line.trim().length > 60 && !line.startsWith('=')) ?? '';
  const about = clean(intro).split(/\n+/)[0] ?? '';
  return [screen ? '' : shorten(about, MAX_PLOT), first && shorten(clean(first), MAX_PLOT)].filter(Boolean).join('\n\n');
}

async function ask(params: Record<string, string>, signal?: AbortSignal): Promise<Page[]> {
  const query = new URLSearchParams({ action: 'query', format: 'json', origin: '*', prop: 'extracts', explaintext: '1', ...params });
  // With the usual referrer: Wikipedia turns away requests that do not say which site they come from.
  const response = await fetch(`${API}?${query}`, { signal, credentials: 'omit' });
  if (!response.ok) throw new Error(`Wikipedia ${response.status}`);
  return Object.values((await response.json() as { query?: { pages?: Record<string, Page> } }).query?.pages ?? {});
}

export async function fromWikipedia(book: { title: string; author: string }, signal?: AbortSignal): Promise<string> {
  const intro = { exintro: '1', exlimit: 'max', redirects: '1' };
  let found = pickPage(await ask({ titles: [`${book.title} (novela)`, `${book.title} (libro)`, book.title].join('|'), ...intro }, signal), book);
  if (!found || found.screen) found = pickPage(await ask({ generator: 'search', gsrsearch: `${book.title} ${book.author}`, gsrlimit: '8', ...intro }, signal), book) ?? found;
  if (!found) return '';
  const [whole] = await ask({ titles: found.page.title, exsectionformat: 'wiki' }, signal);
  const text = synopsisFrom(whole?.extract ?? '', found.screen);
  return text && `${text}\n\n${SOURCE}${found.screen ? ', sobre su adaptación a la pantalla' : ''}`;
}
