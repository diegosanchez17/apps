// The expressions of a character: a mouth and, for some, eyebrows, eyelids or other eyes. They belong to the calm face;
// when the kettlebell comes, everyone is scared the same way.

import { both } from './character-hair';

interface Mood {
  // The mouth, given the colour of its line.
  mouth(line: string): string;
  // Both eyebrows, as the two curves of a path. Drawn even on those who have none, in the colour of the hair: the expression is in them.
  brows?: string;
  // Needs open eyes: whoever has the happy, closed ones opens them.
  isOpen?: boolean;
  // How far down the eyelids come, from the top of the eye (-4) to the bottom (4).
  lids?: number;
  // Other eyes altogether, instead of the person's.
  eyes?: string;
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
const laugh = (line: string): string => `<path d="M94.8 124.2Q100 125.4 105.2 124.2Q105.4 131.2 100 131.2Q94.6 131.2 94.8 124.2Z" fill="${INSIDE}" stroke="${line}" stroke-width=".8" stroke-linejoin="round" />
  <path d="M95.8 124.7Q100 125.6 104.2 124.7L103.8 126.5Q100 127.1 96.2 126.5Z" fill="#fff" /><path d="M96.6 129.6Q100 127.2 103.4 129.6Q102.2 130.9 100 130.9Q97.8 130.9 96.6 129.6Z" fill="${TONGUE}" />`;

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
    mouth: () => `<ellipse cx="100" cy="127" rx="2.2" ry="2.9" fill="${INSIDE}" />`,
    brows: 'M89.8 111.8Q93.2 108.6 96.8 110.8M103.2 110.8Q106.8 108.6 110.2 111.8', isOpen: true, isWide: true,
  },
  seria: { mouth: (line) => curve('M96.4 126.4H103.6', line), isOpen: true },
  cansada: {
    mouth: (line) => curve('M95.8 126.6Q97.2 125 98.6 126.6T101.4 126.6T104.2 126.6', line, 1.3), isOpen: true, lids: 0.2,
    extra: '<path d="M113 112.6q-2.4 3.8 0 5.4q2.4-1.6 0-5.4Z" fill="#7dd3fc" />',
  },
  triste: {
    mouth: (line) => curve('M96.2 128Q100 124.6 103.8 128', line),
    brows: 'M89.6 113.8Q93 113.2 96.4 110.8M103.6 110.8Q107 113.2 110.4 113.8', isOpen: true,
    extra: '<path d="M110 120.6q-2 3.2 0 4.6q2-1.4 0-4.6Z" fill="#7dd3fc" />',
  },
  // Fast asleep (bedSvg): nobody can choose it.
  dormida: {
    mouth: (line) => `<ellipse cx="100" cy="126.6" rx="1.9" ry="1.5" fill="${INSIDE}" stroke="${line}" stroke-width=".7" />`,
    eyes: curve('M90.2 118q3.3 3 6.6 0M103.2 118q3.3 3 6.6 0', '#1b1d22', 1.7), extra: blush,
  },
  enfadada: {
    mouth: (line) => `<rect x="95.4" y="124.4" width="9.2" height="4.4" rx="1.8" fill="#fff" stroke="${line}" stroke-width="1.1" />${curve('M95.6 126.6H104.4M98 124.6V128.6M100 124.6V128.6M102 124.6V128.6', line, 0.5)}`,
    brows: 'M89.4 112.2L97 115.2M103 115.2L110.6 112.2', isOpen: true,
  },
};

// Whether the person's own eyes are seen, and with their colour.
export const hidesEyes = (mood: string): boolean => !!MOODS[mood]?.eyes;
export const opensEyes = (mood: string): boolean => !!MOODS[mood]?.isOpen;

// Mouths that open wide, down to about y 131: beards leave them more room (see beardArt).
const WIDE_MOUTHS = new Set(['carcajada', 'dientes', 'enamorada', 'lengua', 'sorprendida']);
export const opensMouth = (mood: string): boolean => WIDE_MOUTHS.has(mood);

export interface MoodParts { mouth: string; brows?: string; extra: string; eyes?: string; isWink: boolean; isWide: boolean; lids: string }

// Undefined for the smile everyone starts with.
export function moodOf(mood: string, line: string, eyelid: string, lash: string): MoodParts | undefined {
  const it = MOODS[mood];
  if (!it) return undefined;
  const y = it.lids === undefined ? 0 : 118 + it.lids;
  return {
    mouth: it.mouth(line), brows: it.brows, extra: it.extra ?? '', eyes: it.eyes, isWink: !!it.isWink, isWide: !!it.isWide,
    lids: it.lids === undefined ? '' : both(`<path d="M102.5 ${y}Q102.3 113.8 106.5 113.6Q110.7 113.8 110.5 ${y}Z" fill="${eyelid}" /><path d="M102.5 ${y}H110.5" stroke="${lash}" stroke-width="1.2" stroke-linecap="round" />`),
  };
}
