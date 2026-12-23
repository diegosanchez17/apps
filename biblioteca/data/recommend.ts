// «No sé qué leer»: three questions, and the books of the catalogue that answer them.
import { askCatalog, FIELDS, tidy, type Doc, type Found } from './catalog';
import { thisYear } from './library';

interface Answer { id: string; label: string; hint?: string; query: string; why: string }
export interface Question { id: keyof Answers; title: string; answers: Answer[] }
export interface Answers { mood: string; length: string; era: string }

const KIDS = '-subject:"juvenile fiction" -subject:"children\'s fiction" -subject:"juvenile literature"';
// Children's books the catalogue does not file as such.
const FOR_KIDS = /middle-grade|goosebumps|picture book|children's (stories|books|literature)|juvenile/i;
// Novels to learn history from: about wars, reigns and peoples that existed, not just set in another time.
const HISTORICAL = '"historical fiction" OR "fiction, historical" OR "historical novels" OR "novela histórica"';
const REAL_PAST = '"world war" OR "civil war" OR "kings and rulers" OR "middle ages" OR crusades OR emperors OR queens OR revolution OR rome OR holocaust OR slavery OR "history, military" OR monarchy OR courtiers OR "history, fiction" OR conquerors OR inquisition';
const NOT_PAST = 'fantasy OR "science fiction" OR drama OR poetry OR philosophy OR mythology OR erotic OR dystopias OR "short stories" OR "love stories" OR adultery OR satire OR "christian fiction" OR "russian literature" OR "classic literature"';
// Magic and invented worlds: «fantasy» alone also brings «1984» or «Moby Dick».
const MAGIC = 'magic OR magicians OR wizards OR witches OR dragons OR "epic fantasy" OR "fantasy, epic" OR "fiction, fantasy, epic" OR "imaginary places" OR "imaginary wars and battles" OR elves OR fairies OR fae';
const NOT_MAGIC = 'comics OR "graphic novels" OR manga OR "picture books" OR philosophy OR satire OR dystopias OR drama OR "horror tales" OR allegories OR "science fiction" OR "magic realism" OR "toy and movable books" OR activity OR christmas OR "classic literature" OR clergy';
const RECENT = 15;
const anything = (why = ''): Answer => ({ id: 'any', label: 'Me da igual', query: '', why });

// The subjects were chosen by looking at what the catalogue really answers to each one.
export const questions = (now = thisYear()): Question[] => [
  { id: 'mood', title: '¿Qué te apetece?', answers: [
    { id: 'thriller', label: 'Un thriller', query: `subject:(thriller OR thrillers OR suspense OR detective) -subject:(romance OR erotic OR vampires OR fantasy OR "science fiction" OR "horror tales" OR "horror fiction" OR supernatural OR philosophy) ${KIDS}`, why: 'con mucho suspense' },
    { id: 'fantasy', label: 'Fantasía', query: `subject:fantasy subject:(${MAGIC}) -subject:(${NOT_MAGIC})`, why: 'de fantasía' },
    { id: 'love', label: 'Una historia de amor', query: `subject:(romance OR "love stories") -subject:("child sexual abuse" OR pedophilia) ${KIDS}`, why: 'con una historia de amor' },
    { id: 'think', label: 'Reflexionar', query: `subject:(philosophy OR existentialism OR "philosophical fiction" OR ethics) -subject:(success OR "self-help" OR fantasy OR bible OR business) ${KIDS}`, why: 'que haga reflexionar' },
    { id: 'past', label: 'Novela histórica', query: `subject:(${HISTORICAL}) subject:(${REAL_PAST}) -subject:(${NOT_PAST}) ${KIDS}`, why: 'que cuente la historia como una novela' },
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
// «Harry Potter» is for everyone; the thin ones are for small children.
const suits = (doc: Doc, mood: string): boolean => !forKids(doc) || (mood === 'fantasy' && (doc.number_of_pages_median ?? 0) > 250);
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
    const fresh = tidy(docs.filter((doc) => isGood(doc) && suits(doc, answers.mood))).filter((book) => book.coverUrl && !skip(book) && !ideas.some((idea) => idea.book.id === book.id));
    ideas.push(...shuffle(fresh, random).map((book): Idea => ({ book, pages: pages.get(`/works/${book.work}`) ?? null, missed })));
    if (ideas.length >= ENOUGH) break;
  }
  return ideas;
}

// «Porque querías un libro corto y reciente con mucho suspense.» Only with what the book really has.
export function reason(answers: Answers, missed: Missed): string {
  const kinds = [missed === 'length' ? '' : answerOf(answers, 'length').why, missed ? '' : answerOf(answers, 'era').why].filter(Boolean).join(' y ');
  const lost = answers.era !== 'any' && answers.length !== 'any' && missed === 'length' ? 'De esa época y ese tamaño no hay más'
    : missed === 'length' ? 'De ese tamaño no hay más' : missed === 'era' ? 'De esa época no hay más' : '';
  return `Porque querías un libro ${kinds ? `${kinds} ` : ''}${answerOf(answers, 'mood').why}.${lost ? ` ${lost}, así que he abierto un poco la búsqueda.` : ''}`;
}
