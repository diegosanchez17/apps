// Muscles the animated figure paints, read from an exercise's «Qué trabaja» list. The recorder uses it for the colours
// of the video (scripts/gym-figure) and the technique sheet for the dots of its legend, so the two always agree.
// Finer than the flat map (muscle-map.ts): it tells the heads of a muscle apart, and the brachialis from the biceps.

export const MUSCLES = [
  'pec-upper', 'pec-mid', 'pec-lower', 'delt-front', 'delt-side', 'delt-rear', 'tri-long', 'tri-lateral', 'tri-medial',
  'bi-long', 'bi-short', 'brachialis', 'brachioradialis', 'wrist-flexors', 'wrist-extensors', 'hand', 'lats', 'teres-major',
  'rhomboids', 'rotator', 'trap-upper', 'trap-mid', 'trap-lower', 'levator', 'serratus', 'lumbar', 'abs', 'obliques',
  'hip-flexors', 'glute-max', 'glute-med', 'tfl', 'vastus-lateral', 'vastus-medial', 'rectus-femoris', 'adductors',
  'pectineus', 'gracilis', 'hamstrings', 'gastrocnemius', 'soleus',
] as const;
export type Muscle = (typeof MUSCLES)[number];
// Strong blue for the first line, light blue for the rest.
export type Tone = 'main' | 'soft';

// Words of a line → its muscles. A line can match several rules; one that names a part gets that part, not the whole.
const RULES: [RegExp, Muscle[]][] = [
  [/pectoral mayor.*parte superior/, ['pec-upper']],
  [/pectoral mayor.*zona (media|interna)/, ['pec-mid']],
  [/pectoral mayor.*parte inferior/, ['pec-lower']],
  [/pectoral mayor(?!.*(parte (superior|inferior)|zona (media|interna)))/, ['pec-upper', 'pec-mid', 'pec-lower']],
  [/deltoides anterior/, ['delt-front']],
  [/deltoides lateral/, ['delt-side']],
  [/deltoides posterior/, ['delt-rear']],
  [/tríceps(?!.*cabezas? (larga|lateral|medial))/, ['tri-long', 'tri-lateral', 'tri-medial']],
  [/tríceps: cabeza larga/, ['tri-long']],
  [/tríceps: cabezas? lateral/, ['tri-lateral']],
  [/tríceps: cabezas? (lateral y )?medial/, ['tri-medial']],
  [/^bíceps(?! femoral)(?!: cabeza corta)|pico del bíceps/, ['bi-long']],
  [/^bíceps(?! femoral)(?!: cabeza larga)/, ['bi-short']],
  [/(^|\by )braquial\b/, ['brachialis']],
  [/braquiorradial/, ['brachioradialis']],
  [/flexores de (la muñeca|los dedos)/, ['wrist-flexors']],
  [/extensores de la muñeca/, ['wrist-extensors']],
  [/músculos de la mano/, ['hand']],
  [/dorsal ancho/, ['lats']],
  [/redondo mayor/, ['teres-major']],
  [/romboides/, ['rhomboids']],
  [/manguito rotador/, ['rotator']],
  [/trapecio:? superior/, ['trap-upper']],
  [/trapecio:? (superior, )?medio/, ['trap-mid']],
  [/trapecio:? (superior, medio e )?inferior/, ['trap-lower']],
  [/elevador de la escápula/, ['levator']],
  [/serrato/, ['serratus']],
  [/erectores|cuadrado lumbar|^core/, ['lumbar']],
  [/recto abdominal|transverso|y abdomen|^core/, ['abs']],
  [/oblicuos/, ['obliques']],
  [/flexores de cadera/, ['hip-flexors']],
  [/glúteo mayor/, ['glute-max']],
  [/glúteo medio/, ['glute-med']],
  [/tensor de la fascia/, ['tfl']],
  [/cuádriceps|vastos? lateral/, ['vastus-lateral']],
  [/cuádriceps|vasto medial/, ['vastus-medial']],
  [/cuádriceps(?!.*vastos)|recto femoral/, ['rectus-femoris']],
  [/aductor/, ['adductors']],
  [/pectíneo/, ['pectineus']],
  [/grácil/, ['gracilis']],
  [/isquiotibiales|bíceps femoral/, ['hamstrings']],
  [/gemelos/, ['gastrocnemius']],
  [/sóleo/, ['soleus']],
];

// What is in brackets explains the muscle («la V», «sin bíceps»): it does not name another one.
const musclesOf = (line: string): Muscle[] => {
  const text = line.toLowerCase().replace(/\([^)]*\)/g, '').replace(/\s+/g, ' ');
  return RULES.flatMap(([pattern, muscles]) => (pattern.test(text) ? muscles : []));
};

// A muscle in the first line and in another stays strong.
export function figureMuscles(focus: string[]): Map<Muscle, Tone> {
  const tones = new Map<Muscle, Tone>();
  focus.forEach((line, index) => {
    for (const muscle of musclesOf(line)) if (!tones.has(muscle)) tones.set(muscle, index === 0 ? 'main' : 'soft');
  });
  return tones;
}

// The blue each line has in the figure: the strongest of its muscles, or none when it paints nothing.
export function focusTones(focus: string[]): (Tone | undefined)[] {
  const tones = figureMuscles(focus);
  return focus.map((line) => {
    const own = musclesOf(line).map((muscle) => tones.get(muscle));
    return own.includes('main') ? 'main' : own[0];
  });
}
