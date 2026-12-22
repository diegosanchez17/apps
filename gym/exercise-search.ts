// Search of the exercise bank and of the person's own exercises. Every gym says it differently, so the typed words
// can come in any order, singular or plural, and also match other usual names, the English one, the muscle and the
// equipment. Whole words go first and, among equals, the usual exercises, which the bank lists first; small typos only count when nothing else matches.

import type { BankExercise } from './bank';
import { normalizeName } from './data';

const STOPWORDS = new Set(['en', 'con', 'de', 'del', 'a', 'al', 'la', 'el', 'los', 'las', 'y', 'o', 'un', 'una', 'para', 'por', 'sobre', 'tras', 'the', 'with', 'on', 'of']);

// Other names for what the bank calls otherwise: when the pattern is in the name (or the English one), these words count too.
const ALIASES: [RegExp, string][] = [
  [/skull ?crusher|press frances/, 'rompecraneos press frances skull crusher'],
  [/predicador/, 'banco scott'],
  [/bulgara|split squat (con|en)|apoyando el pie atras/, 'sentadilla bulgara bulgaro'],
  [/good morning/, 'buenos dias'],
  [/dominada/, 'pull up pullup chin up chinup'],
  [/push ?ups?\b/, 'lagartija pushup'],
  [/fondos/, 'dips'],
  [/zancada/, 'estocada desplante lunge'],
  [/hip thrust|puente de gluteo/, 'empuje elevacion cadera'],
  [/peso muerto rumano/, 'rdl'],
  [/pajaro|pec deck inverso|elevacion posterior/, 'vuelos posterior deltoides'],
  [/elevacion(es)? lateral/, 'vuelos'],
  [/pec deck/, 'contractora mariposa aperturas maquina'],
  [/jalon/, 'polea pecho dorsal lat pulldown'],
  [/remo sentado en polea/, 'remo gironda polea baja'],
  [/gemelo/, 'elevacion talones pantorrilla'],
  [/hiperextension/, 'extension lumbar espalda'],
  [/curl femoral/, 'flexion pierna'],
  [/extension de cuadriceps/, 'extension pierna'],
  [/crunch|sit up/, 'abdominales encogimiento situp'],
  [/press (militar|de hombro)/, 'press militar hombro overhead ohp'],
  [/extension de triceps/, 'pushdown'],
  [/cruce de polea/, 'crossover'],
  [/rueda abdominal/, 'ab wheel'],
  [/kettlebell/, 'pesa rusa'],
  [/fitball|balon suizo/, 'pelota fitball balon suizo'],
  [/\bbandas?\b/, 'goma elastica'],
  [/smith/, 'multipower'],
  [/hexagonal/, 'trap bar'],
  [/\bclean\b/, 'cargada'],
  [/\bsnatch\b/, 'arrancada'],
  [/\bjerk\b/, 'envion'],
];
const GROUP_ALIASES: Record<string, string> = {
  Espalda: 'dorsal', Hombro: 'deltoides', Abdomen: 'abdominales core', Femoral: 'isquios isquiotibiales pierna',
  Cuádriceps: 'pierna', Glúteo: 'culo', Gemelo: 'pierna pantorrilla',
};

// Without plural, nor gender in «inclinado / inclinada».
const stem = (word: string): string => {
  const one = word.length > 5 && /[^aeiou]es$/.test(word) ? word.slice(0, -2) : word.length > 3 && /[^s]s$/.test(word) ? word.slice(0, -1) : word;
  return one.length > 5 && /[ai]d[oa]$/.test(one) ? one.slice(0, -1) : one;
};
const split = (text: string): string[] => normalizeName(text).split(/[^\p{L}\p{N}]+/u).filter(Boolean);

// The words of a search that count, as stems. With only filler words («de»), those are what is searched.
export function searchWords(query: string): string[] {
  const all = split(query);
  const main = all.filter((w) => !STOPWORDS.has(w));
  return [...new Set((main.length ? main : all).map(stem))];
}

interface Doc { name: string; own: string[]; other: string[]; about: string[] }
const docs = new WeakMap<object, Doc>();

function docFor(item: Searchable): Doc {
  const cached = docs.get(item);
  // A renamed exercise is read again.
  if (cached && cached.name === normalizeName(item.name)) return cached;
  const bank = 'group' in item ? item : undefined;
  const english = bank ? split(bank.id).join(' ') : '';
  const text = `${split(item.name).join(' ')} ${english} ${bank ? split(bank.equipment).join(' ') : ''}`;
  const stems = (value: string): string[] => split(value).map(stem);
  const doc: Doc = {
    name: normalizeName(item.name),
    own: stems(item.name),
    other: ALIASES.filter(([pattern]) => pattern.test(text)).flatMap(([, words]) => stems(words)),
    about: bank ? stems(`${english} ${bank.equipment} ${bank.group} ${bank.primary.join(' ')} ${GROUP_ALIASES[bank.group] ?? ''}`) : [],
  };
  docs.set(item, doc);
  return doc;
}

// Changes (a letter more, less, wrong, or two swapped) from the typed word to the start of another.
function typos(typed: string, word: string): number {
  let before: number[] = [];
  let last = Array.from({ length: word.length + 1 }, (_, j) => j);
  for (let i = 1; i <= typed.length; i++) {
    const row = [i];
    for (let j = 1; j <= word.length; j++) {
      row[j] = Math.min(last[j] + 1, row[j - 1] + 1, last[j - 1] + Number(typed[i - 1] !== word[j - 1]));
      if (i > 1 && j > 1 && typed[i - 1] === word[j - 2] && typed[i - 2] === word[j - 1]) row[j] = Math.min(row[j], before[j - 2] + 1);
    }
    before = last;
    last = row;
  }
  return Math.min(...last);
}
const allowed = (typed: string): number => (typed.length < 4 ? 0 : typed.length < 8 ? 1 : 2);

// How far a word is from what is known of the exercise: 0 is a whole word of it; undefined, not found.
function distance(typed: string, doc: Doc, loose: boolean): number | undefined {
  const starts = (w: string): boolean => w.startsWith(typed);
  if ([doc.own, doc.other, doc.about].some((words) => words.includes(typed))) return 0;
  if (doc.own.some(starts)) return 1;
  if (doc.other.some(starts)) return 2;
  if (doc.about.some(starts)) return 3;
  if (!loose) return undefined;
  const near = (w: string): boolean => typos(typed, w) <= allowed(typed);
  return allowed(typed) && doc.own.some(near) ? 4 : allowed(typed) && [...doc.other, ...doc.about].some(near) ? 5 : undefined;
}

export type Searchable = BankExercise | { name: string };

// `approximate`: nothing matched as typed, so these are the ones that would with a typo.
export function searchExercises<T extends Searchable>(items: T[], query: string): { items: T[]; approximate: boolean } {
  const key = normalizeName(query);
  const typed = searchWords(query);
  const byName = (a: T, b: T): number => a.name.localeCompare(b.name, 'es');
  if (!key) return { items: [...items].sort(byName), approximate: false };
  // The sort is stable: on a tie, `items` keep their order.
  const find = (loose: boolean): T[] => items.flatMap((item) => {
    const doc = docFor(item);
    // A name that starts with the text as typed comes before any other match.
    if (doc.name.includes(key)) return [{ item, rank: doc.name === key ? -2 : doc.name.startsWith(key) ? -1 : 0 }];
    let rank = 0;
    for (const word of typed) {
      const d = distance(word, doc, loose);
      if (d === undefined) return [];
      rank += d;
    }
    return typed.length ? [{ item, rank }] : [];
  }).sort((a, b) => a.rank - b.rank).map(({ item }) => item);
  const exact = find(false);
  return exact.length ? { items: exact, approximate: false } : { items: find(true), approximate: true };
}
