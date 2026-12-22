// Gives every book from the catalogue its synopsis in Spanish. Each book is asked about until there is an answer, and
// then left alone: a synopsis changed or emptied by hand stays that way.
import { fetchSynopsis } from './catalog';
import { touch } from './library';
import { isSpanish } from './spanish';
import { commit, getLibrary } from './store';

const KEY = 'biblioteca:synopses';
const PAUSE = 1200;   // Between books: these services are free and ask not to be hurried.
const done = new Set<string>();
try { for (const id of JSON.parse(localStorage.getItem(KEY) ?? '[]') as string[]) done.add(id); } catch { /* Asked again. */ }

function finish(id: string): void {
  done.add(id);
  try { localStorage.setItem(KEY, JSON.stringify([...done])); } catch { /* Asked again next time. */ }
}

const working = new Set<string>();

// `edition` comes with a book just added: it is asked about again even if it was here before.
export async function completeSynopsis(id: string, edition?: string): Promise<boolean> {
  if (edition !== undefined) done.delete(id);
  const book = getLibrary().books[id];
  const work = /^ol:(OL\d+W)$/.exec(book?.source ?? '')?.[1];
  if (!book || book.deleted || !work || done.has(id) || working.has(id)) return true;
  if (book.synopsis && isSpanish(book.synopsis)) { finish(id); return true; }
  working.add(id);
  const { text, sure } = await fetchSynopsis({ work, edition, title: book.title, author: book.author, synopsis: book.synopsis });
  working.delete(id);
  const now = getLibrary().books[id];
  if (text && now && !now.deleted && now.synopsis === book.synopsis) commit({ books: [touch(now, { synopsis: text })] });
  if (sure) finish(id);
  return sure;
}

let running = false;
// One at a time, and it stops when the network or the day's translations run out.
export async function completeSynopses(): Promise<void> {
  if (running || !navigator.onLine) return;
  running = true;
  let failed = 0;
  for (const id of Object.keys(getLibrary().books)) {
    if (done.has(id)) continue;
    if (!await completeSynopsis(id)) failed += 1;
    if (failed >= 3) break;
    await new Promise((resolve) => { setTimeout(resolve, PAUSE); });
  }
  running = false;
}
