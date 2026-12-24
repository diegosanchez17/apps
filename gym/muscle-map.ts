// Muscle map of a bank exercise: a body from the front and from the back, like the stickers on gym machines,
// with the main muscle painted strong and the rest softer. It is read from the exercise's «Qué trabaja» list.
// Each muscle is drawn once for the right half of the body (x ≥ 50 in a 100-wide figure) and mirrored.

export type Region =
  | 'traps-upper' | 'traps-mid' | 'traps-lower' | 'rhomboids' | 'delt-front' | 'delt-side' | 'delt-rear' | 'rotator'
  | 'teres' | 'lats' | 'pec-upper' | 'pec-lower' | 'serratus' | 'biceps' | 'triceps' | 'forearm-front' | 'forearm-back'
  | 'abs' | 'obliques' | 'lower-back' | 'hip-flexors' | 'glutes' | 'glute-med' | 'quads' | 'adductors' | 'hamstrings'
  | 'calves';

export type Level = 'main' | 'secondary';

// Words of a «Qué trabaja» line → the regions they light up. Checked in order; a line can match several rules.
const RULES: [RegExp, Region[]][] = [
  [/isquiotibiales|bíceps femoral/, ['hamstrings']],
  [/pectoral mayor: parte superior/, ['pec-upper']],
  [/pectoral mayor: parte inferior/, ['pec-lower']],
  [/pectoral mayor(?!: parte (superior|inferior))/, ['pec-upper', 'pec-lower']],
  [/deltoides anterior/, ['delt-front']],
  [/deltoides lateral/, ['delt-side']],
  [/deltoides posterior/, ['delt-rear']],
  [/tríceps/, ['triceps']],
  [/bíceps(?! femoral)|braquial/, ['biceps']],
  [/braquiorradial|flexores de la muñeca|flexores de los dedos|músculos de la mano/, ['forearm-front']],
  [/braquiorradial|extensores de la muñeca/, ['forearm-back']],
  [/dorsal ancho/, ['lats']],
  [/redondo mayor/, ['teres']],
  [/romboides/, ['rhomboids']],
  [/manguito rotador/, ['rotator']],
  [/trapecio superior|elevador de la escápula/, ['traps-upper']],
  [/trapecio medio/, ['traps-mid']],
  [/trapecio inferior/, ['traps-lower']],
  [/trapecio: superior, medio e inferior/, ['traps-upper', 'traps-mid', 'traps-lower']],
  [/erectores|cuadrado lumbar/, ['lower-back']],
  [/^core/, ['abs', 'lower-back']],
  [/recto abdominal|transverso|y abdomen/, ['abs']],
  [/oblicuos/, ['obliques']],
  [/flexores de cadera/, ['hip-flexors']],
  [/serrato/, ['serratus']],
  [/glúteo mayor/, ['glutes']],
  [/glúteo medio|tensor de la fascia/, ['glute-med']],
  [/cuádriceps|vasto|recto femoral/, ['quads']],
  [/aductor|pectíneo/, ['adductors']],
  [/gemelos|sóleo/, ['calves']],
];

// The first line of «Qué trabaja» is the main muscle; the rest are secondary. A region lit by both stays main.
export function regionsFor(focus: string[]): Map<Region, Level> {
  const levels = new Map<Region, Level>();
  focus.forEach((line, index) => {
    const text = line.toLowerCase();
    for (const [pattern, regions] of RULES) {
      if (!pattern.test(text)) continue;
      for (const region of regions) if (index === 0 || !levels.has(region)) levels.set(region, index === 0 ? 'main' : 'secondary');
    }
  });
  return levels;
}

// ---------- Drawing ----------

// Right half of the body outline, from the top of the neck down and back up the inside of the leg.
const BODY = 'M50 25 L54 25 Q55 31 60 33 Q73 35 78 39 Q83 44 82 56 Q83 66 81 74 Q84 86 82 96 L80 104 Q77 107 75 104'
  + ' L74 97 Q71 86 72 74 Q70 66 70 58 Q69 74 69 84 Q72 92 71 100 Q74 116 71 132 Q69 140 69 146 Q71 160 68 172'
  + ' L65 186 Q69 190 67 193 L56 193 Q55 188 57 184 Q55 166 56 150 Q54 140 55 130 Q53 116 51 104 L50 104 Z';

const FRONT: Partial<Record<Region, string>> = {
  'traps-upper': 'M54 29 Q59 34 69 37 L56 38 Z',
  'delt-front': 'M66 38 Q73 37 75 43 L74 53 Q69 49 66 45 Z',
  'delt-side': 'M70 36 Q79 37 81 45 L79 54 L75 53 L76 43 Q74 38 70 36 Z',
  'pec-upper': 'M51 38 L65 38 Q68 41 66 46 L51 45 Z',
  'pec-lower': 'M51 46 L66 46.5 Q68 52 63 57 Q56 59.5 51 57.5 Z',
  serratus: 'M64.5 58 L69 55 L69.5 64 L65.5 66 Z',
  biceps: 'M74.5 54 Q79.5 56 79.5 63 Q78.5 70 75.5 72.5 Q71.5 68 71.5 61 Q71.5 55.5 74.5 54 Z',
  'forearm-front': 'M72.5 74 L79.5 73 Q82.5 81 80.5 92 L76.5 98 L73.5 97 Q71.5 85 72.5 74 Z',
  abs: 'M51 59.5 L59.5 59.5 L60 93 Q55.5 97 51 97 Z',
  obliques: 'M61 60.5 L67.5 66.5 L68.5 83 L61.5 91 Z',
  'hip-flexors': 'M56 97.5 L62.5 92 L67 97 L60.5 104 Z',
  quads: 'M57.5 104 Q63 97.5 69.5 99 Q72.5 113 70.5 130 Q66.5 142 60.5 142 Q56.5 125 57.5 104 Z',
  adductors: 'M51.5 104 L56.5 104.5 Q55.5 119 58 133 L54 129 Q52 116 51.5 104 Z',
  calves: 'M59.5 150 Q66.5 149 68 160 Q66.5 174 63.5 182 L59.5 182 Q57.5 166 59.5 150 Z',
};

const BACK: Partial<Record<Region, string>> = {
  'traps-upper': 'M54 28 Q59 33 70 37 L60 40 L51 40 Z',
  'traps-mid': 'M51 40.5 L60.5 40.5 L67 44 L59.5 47 L51 45.5 Z',
  rhomboids: 'M51 46 L59.5 47.5 L58 54.5 L51 58 Z',
  'traps-lower': 'M51 58.5 L58 55 L54.5 66 L51 68 Z',
  'delt-rear': 'M66 38.5 Q74 37 76.5 44 L75.5 53 Q70 48.5 66.5 44.5 Z',
  'delt-side': 'M72 36 Q80 37 81.5 45 L79.5 54 L77 53 L77 44 Q75 38.5 72 36 Z',
  rotator: 'M60 48 L67 45 L69.5 50 L62.5 55 Z',
  teres: 'M62.5 55.5 L69.5 50.5 L71 55.5 L66 60 Z',
  lats: 'M58.5 56 L65.5 60.5 L71 56.5 Q71.5 71 66 84 L56.5 86 L55.5 69 Z',
  'lower-back': 'M51 69 L55 69.5 L56 90 L51 92 Z',
  triceps: 'M74.5 54 Q80.5 56 80.5 63 Q79.5 70 76.5 73 Q72.5 69 72.5 61 Q72.5 55.5 74.5 54 Z',
  'forearm-back': 'M72.5 74 L79.5 73 Q82.5 81 80.5 92 L76.5 98 L73.5 97 Q71.5 85 72.5 74 Z',
  'glute-med': 'M57.5 91.5 L68 89.5 L70 97.5 L62 97.5 Z',
  glutes: 'M51 96 L62 98 L70 98.5 Q71.5 110 62.5 114.5 Q54.5 115 51 110 Z',
  hamstrings: 'M53 116.5 Q62 117 69.5 114.5 Q71.5 128 67.5 142 L58.5 142 Q54 130 53 116.5 Z',
  calves: 'M57.5 148 Q66 146 69 158 Q67.5 172 63.5 181 L59 181 Q55.5 165 57.5 148 Z',
};

// Both halves of a shape: as drawn, and mirrored about the middle of the figure.
const both = (d: string, attrs: string): string =>
  `<path d="${d}" ${attrs}/><path d="${d}" ${attrs} transform="translate(100 0) scale(-1 1)"/>`;

function figure(shapes: Partial<Record<Region, string>>, levels: Map<Region, Level>, x: number, extra: (region: Region) => string = () => ''): string {
  const muscles = (Object.entries(shapes) as [Region, string][])
    .map(([region, d]) => both(d, `class="mm-muscle${levels.has(region) ? ` is-${levels.get(region)}` : ''}"${extra(region)}`))
    .join('');
  return `<g transform="translate(${x} 0)">
    <circle class="mm-body" cx="50" cy="15" r="10.5"/>
    ${both(BODY, 'class="mm-body"')}
    ${muscles}
  </g>`;
}

// The whole map, or nothing when no line of «Qué trabaja» matches a drawn muscle.
export function muscleMapSvg(focus: string[]): string {
  const levels = regionsFor(focus);
  if (!levels.size) return '';
  return `<svg class="muscle-map" viewBox="0 0 220 197" role="img" aria-label="Mapa muscular de frente y de espalda: principal en color fuerte, secundarios en suave">
    ${figure(FRONT, levels, 4)}${figure(BACK, levels, 116)}
  </svg>`;
}

// ---------- Body to choose on ----------

// The muscle group of the bank each region belongs to.
const GROUP_OF: Record<Region, string> = {
  'pec-upper': 'Pecho', 'pec-lower': 'Pecho', lats: 'Espalda', rhomboids: 'Espalda', teres: 'Espalda',
  'delt-front': 'Hombro', 'delt-side': 'Hombro', 'delt-rear': 'Hombro', rotator: 'Hombro',
  'traps-upper': 'Trapecio', 'traps-mid': 'Trapecio', 'traps-lower': 'Trapecio', biceps: 'Bíceps', triceps: 'Tríceps',
  'forearm-front': 'Antebrazo', 'forearm-back': 'Antebrazo', abs: 'Abdomen', obliques: 'Abdomen', serratus: 'Abdomen',
  'lower-back': 'Lumbar', quads: 'Cuádriceps', 'hip-flexors': 'Cuádriceps', hamstrings: 'Femoral', glutes: 'Glúteo', 'glute-med': 'Glúteo',
  adductors: 'Aductores y abductores', calves: 'Gemelo',
};

// Front and back with whole muscle groups lit, each shape saying which one it is of. A drawing only: whoever makes it
// something to tap also offers the muscles as buttons.
export function bodySvg(groups: readonly string[]): string {
  const levels = new Map((Object.keys(GROUP_OF) as Region[]).filter((region) => groups.includes(GROUP_OF[region])).map((region) => [region, 'main' as Level]));
  const muscle = (region: Region): string => ` data-muscle="${GROUP_OF[region]}"`;
  return `<svg class="muscle-body" viewBox="0 0 162 198" aria-hidden="true">
    ${figure(FRONT, levels, -14, muscle)}${figure(BACK, levels, 76, muscle)}
  </svg>`;
}

// ---------- Thumbnail ----------

const LOWER: ReadonlySet<Region> = new Set(['glutes', 'glute-med', 'quads', 'adductors', 'hamstrings', 'calves', 'hip-flexors']);

// One small view for a list row: the side (front or back) and the half of the body (upper or lower) where the main
// muscle is, so it reads at a glance even at 44 px.
export function muscleThumbSvg(focus: string[]): string {
  const levels = regionsFor(focus);
  const main = [...levels].filter(([, level]) => level === 'main').map(([region]) => region);
  if (!main.length) return '';
  const front = main.some((region) => region in FRONT);
  const lower = main.every((region) => LOWER.has(region));
  const box = lower ? '16 84 68 102' : '16 30 68 62';
  return `<svg class="muscle-thumb" viewBox="${box}" aria-hidden="true" preserveAspectRatio="xMidYMid meet">
    ${figure(front ? FRONT : BACK, levels, 0)}
  </svg>`;
}
