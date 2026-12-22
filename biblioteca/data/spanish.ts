// Is a text in Spanish? If not, it is translated by MyMemory: free, without a key, up to some 5000 characters a day.
// Only synopses go there, never anything written by hand.

const WORDS: Record<string, string> = {
  es: 'el los las una del y con su sus por para que es se al en lo como más pero cuando donde quien entre',
  en: 'the and of to in is a an with his her that for on by from as it who this their when',
  fr: 'le les des et est une dans du qui sur pour avec au son sa ses par il elle ne pas',
  pt: 'o os as um uma e do da dos das em não com seu sua ao mais são',
  it: 'il di che e della un una per con del dei nel sono gli non più suo',
  de: 'der die das und ein eine ist in den von mit zu sich dem auf ihr sein',
  ca: 'els les i amb una del dels per és seva seu en que al més',
};
const LISTS = Object.entries(WORDS).map(([code, words]) => [code, new Set(words.split(' '))] as const);

export function languageOf(text: string): string {
  const words = text.toLowerCase().match(/\p{L}+/gu) ?? [];
  let best = 'es';
  let most = 0;
  // Spanish goes first, so it wins the ties of very short texts.
  for (const [code, list] of LISTS) {
    const count = words.filter((word) => list.has(word)).length;
    if (count > most) { best = code; most = count; }
  }
  return best;
}
export const isSpanish = (text: string): boolean => languageOf(text) === 'es';

const MAX_BYTES = 480;   // The service takes 500 at a time.
const MAX_TEXT = 1500;
const bytes = (text: string): number => new TextEncoder().encode(text).length;

const sentences = (text: string): string[] => text.match(/[^.!?…]+(?:[.!?…]+["'”’)]*\s*|$)/g) ?? [text];

// Whole sentences together up to `max`; a sentence longer than that is split by words.
export function pieces(text: string, max = MAX_BYTES): string[] {
  const list: string[] = [];
  const parts = sentences(text).flatMap((sentence) => (bytes(sentence) <= max ? [sentence] : sentence.match(/\S+\s*/g) ?? []));
  for (const part of parts) {
    const last = list.length - 1;
    if (last >= 0 && bytes(list[last] + part) <= max) list[last] += part;
    else list.push(part);
  }
  return list.map((piece) => piece.trim()).filter(Boolean);
}

export function shorten(text: string, max: number): string {
  if (text.length <= max) return text;
  let kept = '';
  for (const sentence of sentences(text)) {
    if ((kept + sentence).length > max) break;
    kept += sentence;
  }
  return kept.trim() || `${text.slice(0, max).replace(/\s+\S*$/, '')}…`;
}

const ENTITIES: Record<string, string> = { '&#39;': "'", '&#10;': '\n', '&quot;': '"', '&amp;': '&', '&lt;': '<', '&gt;': '>' };

interface Answer { responseData?: { translatedText?: string }; responseStatus?: number | string; quotaFinished?: boolean | null }

async function translatePiece(text: string, from: string, signal?: AbortSignal): Promise<string> {
  const response = await fetch(`https://api.mymemory.translated.net/get?${new URLSearchParams({ q: text, langpair: `${from}|es` })}`, { signal, credentials: 'omit', referrerPolicy: 'no-referrer' });
  const answer = response.ok ? await response.json() as Answer : {};
  const translated = answer.responseData?.translatedText;
  if (Number(answer.responseStatus) !== 200 || answer.quotaFinished || !translated || /^MYMEMORY WARNING/i.test(translated)) throw new Error('No translation');
  return translated.replace(/&(?:#39|#10|quot|amp|lt|gt);/g, (entity) => ENTITIES[entity]);
}

// Fails whole: half a synopsis in each language would be worse than none.
export async function toSpanish(text: string, signal?: AbortSignal): Promise<string> {
  const from = languageOf(text);
  if (from === 'es') return text;
  const paragraphs: string[] = [];
  for (const paragraph of shorten(text, MAX_TEXT).split(/\n+/).filter((line) => line.trim())) {
    const done: string[] = [];
    for (const piece of pieces(paragraph)) done.push(await translatePiece(piece, from, signal));
    paragraphs.push(done.join(' '));
  }
  return paragraphs.join('\n\n');
}
