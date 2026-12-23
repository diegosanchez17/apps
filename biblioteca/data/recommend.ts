// «No sé qué leer»: three questions, and the books of the catalogue that answer them.
import { askCatalog, FIELDS, tidy, type Doc, type Found } from './catalog';
import { thisYear } from './library';

interface Answer { id: string; label: string; hint?: string; query: string; why: string }
export interface Question { id: keyof Answers; title: string; answers: Answer[] }
export interface Answers { mood: string; length: string; era: string }

const KIDS = '-subject:"juvenile fiction" -subject:"children\'s fiction" -subject:"juvenile literature"';
// Children's books the catalogue does not file as such.
const FOR_KIDS = /middle-grade|goosebumps|picture book|children's (stories|books|literature)|juvenile/i;
const RECENT = 15;
const anything = (why = ''): Answer => ({ id: 'any', label: 'Me da igual', query: '', why });

// The subjects were chosen by looking at what the catalogue really answers to each one.
export const questions = (now = thisYear()): Question[] => [
  { id: 'mood', title: '¿Qué te apetece?', answers: [
    { id: 'hook', label: 'Engancharme', query: `subject:(thriller OR suspense OR detective) ${KIDS}`, why: 'que enganche' },
    { id: 'laugh', label: 'Reírme', query: `subject:("humorous fiction" OR "humorous stories" OR "comic novels" OR "fiction, humorous") -subject:(murder OR dystopias) ${KIDS}`, why: 'para reírte' },
    { id: 'away', label: 'Irme a otro mundo', query: 'subject:(fantasy OR "science fiction")', why: 'para irte a otro mundo' },
    { id: 'love', label: 'Una historia de amor', query: `subject:(romance OR "love stories") -subject:("child sexual abuse" OR pedophilia) ${KIDS}`, why: 'con una historia de amor' },
    { id: 'think', label: 'Reflexionar', query: `subject:(philosophy OR existentialism OR "philosophical fiction" OR ethics) -subject:(success OR "self-help" OR fantasy OR bible OR business) ${KIDS}`, why: 'que haga reflexionar' },
    { id: 'learn', label: 'Aprender algo real', query: `subject:(science OR history OR biography OR psychology) -subject:(fiction OR bible OR success OR "self-help" OR comics OR manga OR business) ${KIDS}`, why: 'para aprender algo real' },
  ] },
  { id: 'length', title: '¿Cuánto tiempo tienes?', answers: [
    { id: 'short', label: 'Poco: uno corto', hint: 'hasta 250 páginas', query: 'number_of_pages_median:[1 TO 250]', why: 'corto' },
    { id: 'medium', label: 'Lo normal', hint: 'de 250 a 450', query: 'number_of_pages_median:[251 TO 450]', why: 'de extensión normal' },
    { id: 'long', label: 'Mucho: uno largo', hint: 'más de 450', query: 'number_of_pages_median:[451 TO *]', why: 'largo' },
    anything(),
  ] },
  { id: 'era', title: '¿De qué época?', answers: [
    { id: 'recent', label: 'Reciente', hint: `desde ${now - RECENT}`, query: `first_publish_year:[${now - RECENT} TO ${now}]`, why: 'reciente' },
    { id: 'classic', label: 'De siempre', hint: 'anterior a 1980', query: 'first_publish_year:[* TO 1979]', why: 'clásico' },
    anything(),
  ] },
];

export type Missed = '' | 'era' | 'length';   // «length» misses both: the era is always let go first.
export interface Idea { book: Found; pages: number | null; missed: Missed }

const ENOUGH = 5;
const GOOD = 3.7;
const FEW_RATINGS = 3;

const answerOf = (answers: Answers, id: keyof Answers): Answer =>
  questions().find((question) => question.id === id)!.answers.find((answer) => answer.id === answers[id])!;

const forKids = (doc: Doc): boolean => (doc.subject ?? []).some((subject) => FOR_KIDS.test(subject));
const isGood = (doc: Doc): boolean => (doc.ratings_count ?? 0) < FEW_RATINGS || (doc.ratings_average ?? 0) >= GOOD;

function shuffle<T>(list: T[], random: () => number): T[] {
  const next = [...list];
  for (let i = next.length - 1; i > 0; i -= 1) { const j = Math.floor(random() * (i + 1)); [next[i], next[j]] = [next[j], next[i]]; }
  return next;
}

// Known books with a cover and good opinions, in no fixed order. What fits every answer goes first; if that is too
// little, the era and then the length are let go. `skip` leaves out what is already mine.
export async function findIdeas(answers: Answers, skip: (book: Found) => boolean, signal: AbortSignal, random = Math.random): Promise<Idea[]> {
  const rounds: [Missed, (keyof Answers)[]][] = [['', ['mood', 'length', 'era']]];
  if (answers.era !== 'any') rounds.push(['era', ['mood', 'length']]);
  if (answers.length !== 'any') rounds.push(['length', ['mood']]);
  const ideas: Idea[] = [];
  for (const [missed, kept] of rounds) {
    const query = [...kept.map((id) => answerOf(answers, id).query), 'language:spa', 'readinglog_count:[10 TO *]'].filter(Boolean).join(' ');
    let docs: Doc[];
    try {
      docs = await askCatalog(query, signal, { sort: 'readinglog', limit: '100', fields: `${FIELDS},number_of_pages_median` });
    } catch (error) {
      if (ideas.length && !signal.aborted) break;   // A few good ones are better than an error.
      throw error;
    }
    const pages = new Map(docs.map((doc) => [doc.key, doc.number_of_pages_median ?? null]));
    const fresh = tidy(docs.filter((doc) => isGood(doc) && (answers.mood === 'away' || !forKids(doc)))).filter((book) => book.coverUrl && !skip(book) && !ideas.some((idea) => idea.book.id === book.id));
    ideas.push(...shuffle(fresh, random).map((book): Idea => ({ book, pages: pages.get(`/works/${book.work}`) ?? null, missed })));
    if (ideas.length >= ENOUGH) break;
  }
  return ideas;
}

// «Porque querías un libro corto y reciente que enganche.» Only with what the book really has.
export function reason(answers: Answers, missed: Missed): string {
  const kinds = [missed === 'length' ? '' : answerOf(answers, 'length').why, missed ? '' : answerOf(answers, 'era').why].filter(Boolean).join(' y ');
  const lost = answers.era !== 'any' && answers.length !== 'any' && missed === 'length' ? 'De esa época y ese tamaño no hay más'
    : missed === 'length' ? 'De ese tamaño no hay más' : missed === 'era' ? 'De esa época no hay más' : '';
  return `Porque querías un libro ${kinds ? `${kinds} ` : ''}${answerOf(answers, 'mood').why}.${lost ? ` ${lost}, así que he abierto un poco la búsqueda.` : ''}`;
}
