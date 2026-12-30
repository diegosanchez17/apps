// Muscle map of a bank exercise: the body of the technique sheets, from the front and from the back, with the main
// muscle painted strong and the rest softer. It is read from the exercise's «Qué trabaja» list.
// The outlines and the light in gym/body/ are taken from that same 3D figure (npm run figure:body).

import backLight from './body/back.webp';
import frontLight from './body/front.webp';
import shapes from './body/shapes.json';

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

type Side = 'front' | 'back';
// Outline of the whole body and of each muscle seen from that side, in the order they are laid.
const SHAPES: Record<Side, Partial<Record<Region | 'body', string>>> = shapes;
const LIGHT: Record<Side, string> = { front: frontLight, back: backLight };
// One body, and what it takes beside another one: the margins of its picture are left out.
const WIDTH = 85.4, HEIGHT = 197, TAKES = 81, MARGIN = -2.2;

// Flat colours, set in the styles, with the light of the 3D figure over them: black and white, more or less see-through.
// A muscle that is not lit is there, to be tapped, but not seen: `all` draws those too.
function figure(side: Side, levels: ReadonlyMap<Region, string>, x = 0, all?: (region: Region) => string): string {
  const { body, ...muscles } = SHAPES[side];
  const painted = (Object.entries(muscles) as [Region, string][]).filter(([region]) => all || levels.has(region))
    .map(([region, d]) => `<path d="${d}" class="mm-muscle${levels.has(region) ? ` is-${levels.get(region)}` : ''}"${all?.(region) ?? ''}/>`).join('');
  return `<g transform="translate(${x} 0)"><path class="mm-body" d="${body}"/>${painted}<image class="mm-light" href="${LIGHT[side]}" width="${WIDTH}" height="${HEIGHT}"/></g>`;
}

// Both sides, one beside the other.
const pair = (levels: ReadonlyMap<Region, string>, all?: (region: Region) => string): string =>
  figure('front', levels, MARGIN, all) + figure('back', levels, TAKES + MARGIN, all);
const PAIR_BOX = `0 0 ${TAKES * 2} ${HEIGHT}`;

// The whole map, or nothing when no line of «Qué trabaja» matches a drawn muscle.
export function muscleMapSvg(focus: string[]): string {
  const levels = regionsFor(focus);
  if (!levels.size) return '';
  return `<svg class="muscle-map" viewBox="${PAIR_BOX}" role="img" aria-label="Mapa muscular de frente y de espalda: principal en color fuerte, secundarios en suave">${pair(levels)}</svg>`;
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
  return `<svg class="muscle-body" viewBox="${PAIR_BOX}" aria-hidden="true">${pair(levels, (region) => ` data-muscle="${GROUP_OF[region]}"`)}</svg>`;
}

// ---------- Body of what has been trained ----------

// The bank's muscles, as the exercises name them, and the regions each one is.
const REGIONS_OF: Readonly<Record<string, readonly Region[]>> = {
  Pecho: ['pec-upper', 'pec-lower'], Dorsales: ['lats', 'teres'], 'Espalda media': ['rhomboids', 'traps-mid', 'traps-lower'], Trapecios: ['traps-upper'],
  Hombros: ['delt-front', 'delt-side', 'delt-rear', 'rotator'], 'Bíceps': ['biceps'], 'Tríceps': ['triceps'], Antebrazos: ['forearm-front', 'forearm-back'],
  Abdomen: ['abs', 'obliques', 'serratus'], Lumbares: ['lower-back'], 'Glúteos': ['glutes'], Abductores: ['glute-med'], Aductores: ['adductors'],
  'Cuádriceps': ['quads', 'hip-flexors'], Femorales: ['hamstrings'], Gemelos: ['calves'],
};

// Every muscle with a level, as the regions of it that are drawn.
export const regionsOfMuscles = (levels: ReadonlyMap<string, string>): Map<Region, string> =>
  new Map([...levels].flatMap(([muscle, level]) => (REGIONS_OF[muscle] ?? []).map((region): [Region, string] => [region, level])));

// Front and back with those muscles painted: each takes the class `is-<level>`, and the styles its colour. The figures
// are always written beside it, so it is a drawing only.
export const trainedBodySvg = (levels: ReadonlyMap<string, string>, className = ''): string =>
  `<svg class="muscle-body ${className}" viewBox="${PAIR_BOX}" aria-hidden="true">${pair(regionsOfMuscles(levels))}</svg>`;

// The same drawing for a canvas, where there are no styles: its outlines, its light and what each body takes.
export const BODY_ART = { shapes: SHAPES, light: LIGHT, width: WIDTH, height: HEIGHT, takes: TAKES, margin: MARGIN } as const;

// ---------- Thumbnail ----------

// The ones seen best from behind.
const BEHIND: ReadonlySet<Region> = new Set(['traps-upper', 'traps-mid', 'traps-lower', 'rhomboids', 'lats', 'teres', 'rotator', 'lower-back',
  'delt-rear', 'triceps', 'forearm-back', 'glutes', 'glute-med', 'hamstrings', 'calves']);
// The piece of body a thumbnail shows.
const THUMB = { width: 68, height: 62 };

// Halfway between the top and the bottom of an outline.
function middleOf(d: string): number {
  const heights = [...d.matchAll(/[ML][\d.]+ ([\d.]+)/g)].map(([, y]) => Number(y));
  return (Math.min(...heights) + Math.max(...heights)) / 2;
}

// One small view for a list row: the side where the main muscle is seen best and the stretch of the body around it, so
// it reads at a glance even at 44 px.
export function muscleThumbSvg(focus: string[]): string {
  const levels = regionsFor(focus);
  const main = [...levels].find(([, level]) => level === 'main')?.[0];
  if (!main) return '';
  const side = BEHIND.has(main) ? 'back' : 'front';
  const top = Math.min(HEIGHT - THUMB.height, Math.max(0, middleOf(SHAPES[side][main]!) - THUMB.height / 2));
  return `<svg class="muscle-thumb" viewBox="${(WIDTH - THUMB.width) / 2} ${top.toFixed(1)} ${THUMB.width} ${THUMB.height}" aria-hidden="true" preserveAspectRatio="xMidYMid meet">${figure(side, levels)}</svg>`;
}
