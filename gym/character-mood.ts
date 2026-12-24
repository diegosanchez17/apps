// The expressions of a character: a mouth and, for some, eyebrows, eyelids or other eyes. They belong to the calm face;
// when the kettlebell comes, everyone is scared the same way.

import { both } from './character-hair';

type Shut = (d: string, width: number) => string;

interface Mood {
  // The mouth, given the colour of its line.
  mouth(line: string): string;
  // Both eyebrows, as the two curves of a path. Drawn even on those who have none, in the colour of the hair: the expression is in them.
  brows?: string;
  // Needs open eyes: whoever has the happy, closed ones opens them.
  isOpen?: boolean;
  // How far down the eyelids come, from the top of the eye (-4) to the bottom (4).
  lids?: number;
  // Other eyes altogether, instead of the person's; closed ones, with the line that is seen on their skin.
  eyes?: string | ((shut: Shut) => string);
  isWink?: boolean;
  // Eyes wider than usual.
  isWide?: boolean;
  // Over the face: a tear, a heart…
  extra?: string;
}

const INSIDE = '#5b1d16';
const TONGUE = '#ee7f8d';
const curve = (d: string, line: string, width = 1.5): string => `<path d="${d}" fill="none" stroke="${line}" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round" />`;
const heart = (x: number, y: number, size: number): string =>
  `<path transform="translate(${x} ${y}) scale(${size})" d="M0 3.6C-1.6 2.4-4 .8-4-1.3C-4-2.7-3-3.5-1.9-3.5C-1-3.5-.3-3 0-2.2C.3-3 1-3.5 1.9-3.5C3-3.5 4-2.7 4-1.3C4 .8 1.6 2.4 0 3.6Z" fill="#ef3f66" />`;
const blush = '<circle cx="89.5" cy="123" r="2.6" fill="#ef4444" opacity=".28" /><circle cx="110.5" cy="123" r="2.6" fill="#ef4444" opacity=".28" />';
const INK = '#1b1d22';
const WATER = '#7dd3fc';
const drop = (d: string, glint: string): string => `<path d="${d}" fill="${WATER}" />${curve(glint, '#e6f8ff', 0.6)}`;
const GOLD_STAR = 'M0-5L1.5-1.6L5-1.3L2.3 1L3.2 4.6L0 2.6L-3.2 4.6L-2.3 1L-5-1.3L-1.5-1.6Z';
const starEye = (x: number): string => `<path transform="translate(${x} 118) scale(.92)" d="${GOLD_STAR}" fill="#ffd23f" stroke="#e39a12" stroke-width=".9" stroke-linejoin="round" />${curve(`M${x - 1.6} 116.8l.9-1.7`, '#fff', 0.8)}`;
// Two turns, drawn from the centre.
const spiral = (x: number): string => `<circle cx="${x}" cy="118" r="4" fill="#fff" />${curve(`M${x} 118q.9-1 1.3.2q.1 1.7-1.6 1.6q-2.2-.3-1.9-2.5q.6-2.5 3-2.2q2.9.6 2.6 3.4q-.7 3-3.8 2.8`, INK, 0.95)}`;
const laugh = (line: string): string => `<path d="M94.8 124.2Q100 125.4 105.2 124.2Q105.4 131.2 100 131.2Q94.6 131.2 94.8 124.2Z" fill="${INSIDE}" stroke="${line}" stroke-width=".8" stroke-linejoin="round" />
  <path d="M95.6 124.7Q100 125.6 104.4 124.7L104 126.7Q100 127.4 96 126.7Z" fill="#fff" /><path d="M96.6 129.6Q100 127.2 103.4 129.6Q102.2 130.9 100 130.9Q97.8 130.9 96.6 129.6Z" fill="${TONGUE}" />`;

const MOODS: Record<string, Mood> = {
  carcajada: { mouth: laugh },
  dientes: {
    mouth: (line) => `<path d="M94.4 124.2Q100 126.2 105.6 124.2Q105.4 130.2 100 130.2Q94.6 130.2 94.4 124.2Z" fill="#fff" stroke="${line}" stroke-width="1.1" stroke-linejoin="round" />${curve('M95.4 127.2Q100 128.7 104.6 127.2', line, 0.5)}`,
  },
  guino: { mouth: (line) => curve('M95.6 125.2Q100.6 129.6 104.6 124.4', line), isOpen: true, isWink: true },
  picara: {
    mouth: (line) => curve('M96.2 127Q101.4 128 104.8 124', line),
    brows: 'M90 113.6Q93.4 112.6 97 114M103.2 112.4Q106.4 109 110.2 111.4', isOpen: true, lids: -1.5,
  },
  lengua: {
    mouth: (line) => `<path d="M98.4 126.2H103.8V129A2.7 2.7 0 0 1 98.4 129Z" fill="${TONGUE}" />${curve('M101.1 127.4v1.8', '#c9525f', 0.6)}${curve('M95.2 125Q100 127.8 104.8 125', line)}`,
  },
  beso: { mouth: (line) => curve('M99 123.8Q102.6 124 100.4 125.8Q103 127.6 99 128', line, 1.4), extra: blush + heart(107.4, 127.4, 0.62) },
  enamorada: {
    mouth: laugh, eyes: heart(93.5, 118, 1.02) + heart(106.5, 118, 1.02), extra: blush,
  },
  sorprendida: {
    mouth: (line) => `<ellipse cx="100" cy="127" rx="2.3" ry="3" fill="${INSIDE}" stroke="${line}" stroke-width=".8" /><path d="M98.4 128.6Q100 127.4 101.6 128.6Q101.2 129.7 100 129.7Q98.8 129.7 98.4 128.6Z" fill="${TONGUE}" />`,
    brows: 'M89.8 111.8Q93.2 108.6 96.8 110.8M103.2 110.8Q106.8 108.6 110.2 111.8', isOpen: true, isWide: true,
  },
  seria: { mouth: (line) => curve('M96.4 126.4H103.6', line), isOpen: true },
  cansada: {
    mouth: (line) => curve('M95.8 126.6Q97.2 125 98.6 126.6T101.4 126.6T104.2 126.6', line, 1.3), isOpen: true, lids: 0.2,
    extra: drop('M113 112.6q-2.4 3.8 0 5.4q2.4-1.6 0-5.4Z', 'M112.4 115.6q-.2 1 .4 1.5'),
  },
  triste: {
    mouth: (line) => curve('M96.2 128Q100 124.6 103.8 128', line),
    brows: 'M89.6 113.8Q93 113.2 96.4 110.8M103.6 110.8Q107 113.2 110.4 113.8', isOpen: true,
    extra: drop('M110 120.6q-2 3.2 0 4.6q2-1.4 0-4.6Z', 'M109.4 123.2q-.1.8.4 1.2'),
  },
  // Fast asleep (bedSvg): nobody can choose it.
  dormida: {
    mouth: (line) => `<ellipse cx="100" cy="126.6" rx="1.9" ry="1.5" fill="${INSIDE}" stroke="${line}" stroke-width=".7" />`,
    eyes: (shut) => shut('M90.2 118q3.3 3 6.6 0M103.2 118q3.3 3 6.6 0', 1.7), extra: blush,
  },
  enfadada: {
    mouth: (line) => `<rect x="95.4" y="124.4" width="9.2" height="4.4" rx="1.8" fill="#fff" stroke="${line}" stroke-width="1.1" />${curve('M95.6 126.6H104.4M98 124.6V128.6M100 124.6V128.6M102 124.6V128.6', line, 0.5)}`,
    brows: 'M89.4 112.2L97 115.2M103 115.2L110.6 112.2', isOpen: true,
    // The vein of the comics.
    extra: curve('M111.4 108.4q1.6.2 1.8-1.6M114.4 106.8q.2 1.8 1.8 1.6M116.2 109.8q-1.6-.2-1.8 1.6M113.2 111.4q-.2-1.8-1.8-1.6', '#e5383b', 1),
  },
  risa: {
    mouth: (line) => `<path d="M93.8 123.6Q100 125.4 106.2 123.6Q106.8 131.6 100 131.8Q93.2 131.6 93.8 123.6Z" fill="${INSIDE}" stroke="${line}" stroke-width=".8" stroke-linejoin="round" /><path d="M94.6 124.2Q100 125.6 105.4 124.2L105 126.4Q100 127.4 95 126.4Z" fill="#fff" /><path d="M95.8 129.8Q100 126.8 104.2 129.8Q102.8 131.4 100 131.4Q97.2 131.4 95.8 129.8Z" fill="${TONGUE}" />`,
    eyes: (shut) => shut('M89.8 119.2Q93.3 113.6 96.8 119.2M103.2 119.2Q106.7 113.6 110.2 119.2', 1.8),
    extra: drop('M87.8 118.6Q83.4 121.6 85.6 125Q89.4 125.4 87.8 118.6Z', 'M86 122.4q-.3 1 .4 1.6') + drop('M112.2 118.6Q116.6 121.6 114.4 125Q110.6 125.4 112.2 118.6Z', 'M113 122.4q-.4 1 .1 1.7'),
  },
  alucinada: { mouth: laugh, eyes: starEye(93.4) + starEye(106.6), extra: blush },
  // The last repetition: eyes shut tight and teeth clenched.
  esfuerzo: {
    mouth: (line) => `<path d="M95 124.2Q100 123.2 105 124.2Q106.4 126.6 105 129.2Q100 130.2 95 129.2Q93.6 126.6 95 124.2Z" fill="#fff" stroke="${line}" stroke-width="1.1" stroke-linejoin="round" />${curve('M94.6 126.7H105.4M97.4 124.2V129.2M100 124V129.4M102.6 124.2V129.2', line, 0.5)}`,
    brows: 'M89.6 112.4L96.8 114.4M103.2 114.4L110.4 112.4',
    eyes: (shut) => shut('M90.4 115.8L96.2 118.2L90.4 120.6M109.6 115.8L103.8 118.2L109.6 120.6', 1.6),
    extra: `<circle cx="89.3" cy="123.4" r="3" fill="#ef4444" opacity=".36" /><circle cx="110.7" cy="123.4" r="3" fill="#ef4444" opacity=".36" />${drop('M86.6 109.4q-2.4 3.6 0 5.2q2.4-1.6 0-5.2Z', 'M86 112.4q-.2.9.4 1.4')}${drop('M114.6 111.6q-1.8 2.8 0 4q1.8-1.2 0-4Z', 'M114.1 113.8q-.1.7.3 1')}`,
  },
  chicle: {
    mouth: () => `<circle cx="100.4" cy="127.6" r="4.9" fill="#ff8fc0" /><path d="M103.6 124Q105.8 127.4 103.4 131.4Q100.6 133 97.8 131.8Q103.4 130.4 103.6 124Z" fill="#e8609f" opacity=".55" />${curve('M97.2 127.2Q97.2 124.9 99.4 124.4', '#fff', 1.1)}`,
  },
  silbando: {
    mouth: (line) => `<ellipse cx="102" cy="126.4" rx="1.6" ry="1.8" fill="${INSIDE}" stroke="${line}" stroke-width="1" />${curve('M98.8 125q-.9 1.4 0 2.8', line, 0.7)}`,
    extra: `<g fill="#5b8def"><ellipse cx="108.2" cy="131.8" rx="1.7" ry="1.3" transform="rotate(-18 108.2 131.8)" /><ellipse cx="113.4" cy="130.4" rx="1.7" ry="1.3" transform="rotate(-18 113.4 130.4)" /></g>${curve('M109.6 131.4V125.6L114.8 124.2V130', '#5b8def', 1)}`,
  },
  timida: {
    mouth: (line) => curve('M97 126.2Q98.6 127.8 100 126.4T103 126.2', line, 1.4),
    brows: 'M89.8 112.9Q93 111.9 96.2 110.3M103.8 110.3Q107 111.9 110.2 112.9',
    extra: `<ellipse cx="89.6" cy="123.2" rx="3.8" ry="2.6" fill="#ef4444" opacity=".34" /><ellipse cx="110.4" cy="123.2" rx="3.8" ry="2.6" fill="#ef4444" opacity=".34" />${curve('M88 124.2l.9-2M90.4 124.2l.9-2M108.8 124.2l.9-2M111.2 124.2l.9-2', '#d64550', 0.55)}`,
  },
  bostezo: {
    mouth: (line) => `<path d="M100 122.8Q103.6 122.8 103.6 127.2Q103.6 131.9 100 131.9Q96.4 131.9 96.4 127.2Q96.4 122.8 100 122.8Z" fill="${INSIDE}" stroke="${line}" stroke-width=".9" /><path d="M97.4 129.6Q100 126.8 102.6 129.6Q101.8 131.3 100 131.3Q98.2 131.3 97.4 129.6Z" fill="${TONGUE}" />`,
    brows: 'M89.8 111.6Q93.2 109.4 96.6 111M103.4 111Q106.8 109.4 110.2 111.6',
    eyes: (shut) => shut('M90 117.4q3.4 2.8 6.8 0M103.2 117.4q3.4 2.8 6.8 0', 1.7),
    extra: drop('M112 118.4q-1.8 2.8 0 4q1.8-1.2 0-4Z', 'M111.5 120.6q-.1.7.3 1'),
  },
  mareada: {
    mouth: (line) => curve('M95.2 126.8Q96.8 124.8 98.4 126.8T101.6 126.8T104.8 126.8', line, 1.4),
    eyes: spiral(93.4) + spiral(106.6),
    brows: 'M89.8 112Q93 110.8 96.4 111.8M103.6 111.8Q107 110.8 110.2 112',
  },
};

// Whether the person's own eyes are seen, and with their colour.
export const hidesEyes = (mood: string): boolean => !!MOODS[mood]?.eyes;
export const opensEyes = (mood: string): boolean => !!MOODS[mood]?.isOpen;

// Mouths that open wide, down to about y 131: beards leave them more room (see beardArt).
const WIDE_MOUTHS = new Set(['carcajada', 'dientes', 'enamorada', 'lengua', 'sorprendida', 'risa', 'alucinada', 'esfuerzo', 'chicle', 'bostezo']);
export const opensMouth = (mood: string): boolean => WIDE_MOUTHS.has(mood);

export interface MoodParts { mouth: string; brows?: string; extra: string; eyes?: string; isWink: boolean; isWide: boolean; lids: string }

// Undefined for the smile everyone starts with.
export function moodOf(mood: string, line: string, eyelid: string, lash: string, shut: Shut): MoodParts | undefined {
  const it = MOODS[mood];
  if (!it) return undefined;
  const y = it.lids === undefined ? 0 : 118 + it.lids;
  return {
    mouth: it.mouth(line), brows: it.brows, extra: it.extra ?? '', eyes: typeof it.eyes === 'function' ? it.eyes(shut) : it.eyes, isWink: !!it.isWink, isWide: !!it.isWide,
    lids: it.lids === undefined ? '' : both(`<path d="M102.5 ${y}Q102.3 113.8 106.5 113.6Q110.7 113.8 110.5 ${y}Z" fill="${eyelid}" /><path d="M102.5 ${y}H110.5" stroke="${lash}" stroke-width="1.2" stroke-linecap="round" />`),
  };
}
