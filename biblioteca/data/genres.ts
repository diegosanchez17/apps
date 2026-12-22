// Genres in Spanish, and a guess from the catalogue's subjects (free text, in several languages).

const FICTION: [string, RegExp][] = [
  ['Fantasía', /\bfantas(y|ia)\b|wizard|witch|dragon|hechic|brujas|\bmagic\b(?! real)/],
  ['Ciencia ficción', /science fiction|sci-fi|ciencia ficcion|dystopi|distop|space opera|time travel/],
  ['Misterio y thriller', /myster|detective|murder|\bcrime|thriller|suspense|misterio|policiac|asesin|investigation|enquetes|meurtre/],
  ['Terror', /\bhorror\b|\bterror\b|ghost stories|vampir|occult/],
  ['Romántica', /\bromance\b(?! lit)|love stor|cuentos de amor|courtship|novela rosa|novela romantica/],
  ['Histórica', /historical fiction|fiction, historical|novela historica|historical novel/],
  ['Aventuras', /adventure|aventura|sea stories|pirate/],
  ['Cómic y novela gráfica', /comic book|graphic novel|\bmanga\b|novela grafica/],
  ['Infantil', /children's stories|picture books|cuentos infantiles|infantil/],
  ['Juvenil', /young adult|juvenile fiction|juvenil/],
  ['Relatos', /short stories|cuentos cortos|relatos/],
];

const NONFICTION: [string, RegExp][] = [
  ['Poesía', /poetry|poesia|\bpoems|poemas/],
  ['Teatro', /^drama$|\bplays\b|teatro|tragedies|comedies/],
  ['Biografía y memorias', /biograph|memoir|biografi|diaries|memorias/],
  ['Ensayo', /essay|ensayo|philosoph|filosof|sociolog|political science/],
  ['Bienestar y desarrollo', /self-help|self help|autoayuda|mindfulness|self-actual|success|personal finance|finanzas personales/],
  ['Historia', /^history|^historia|world history|world war|civil war/],
  ['Ciencia y naturaleza', /^science$|physics|biology|astronomy|mathemat|naturaleza|divulgacion/],
];

export const GENRES = ['Narrativa', 'Clásicos', ...[...FICTION, ...NONFICTION].map(([name]) => name), 'Viajes', 'Cocina', 'Arte'].sort((a, b) => a.localeCompare(b, 'es'));

const simple = (text: string): string => text.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();

// The genre most subjects point to; the order above breaks ties. One stray subject does not make a novel a
// thriller: a fiction genre needs three of them, or a good share. Nothing known is ''.
export function guessGenre(subjects: string[]): string {
  const list = subjects.slice(0, 60).map(simple);
  const best = (rules: [string, RegExp][]): { name: string; hits: number } =>
    rules.map(([name, rule]) => ({ name, hits: list.filter((subject) => rule.test(subject)).length })).reduce((a, b) => (b.hits > a.hits ? b : a));
  const fiction = best(FICTION);
  const strong = fiction.hits >= 3 || fiction.hits / Math.max(1, list.length) >= 0.12;
  if (list.some((subject) => !/non-?\s?fiction/.test(subject) && /fiction|ficcion|\bnovel/.test(subject))) return strong ? fiction.name : 'Narrativa';
  const real = best(NONFICTION);
  if (real.hits) return real.name;
  if (strong) return fiction.name;
  if (list.some((subject) => /non-?\s?fiction/.test(subject))) return 'Ensayo';
  return list.some((subject) => /literature|literatura|\broman/.test(subject)) ? 'Narrativa' : '';
}
