// Glasses and earrings of the character, in head coordinates: the face is a circle of 16 at 100,118. What is worn on the
// head is in character-headwear.ts.

import { both, darker, dot, fill, GOLD, line, METAL } from './character-cloth';

export { coversHair, hasHeadColor, headwear, topOf } from './character-headwear';

const STAR = 'M0-5L1.5-1.6L5-1.3L2.3 1L3.2 4.6L0 2.6L-3.2 4.6L-2.3 1L-5-1.3L-1.5-1.6Z';
const HEART = 'M0 3.6C-1.6 2.4-4 .8-4-1.3C-4-2.7-3-3.5-1.9-3.5C-1-3.5-.3-3 0-2.2C.3-3 1-3.5 1.9-3.5C3-3.5 4-2.7 4-1.3C4 .8 1.6 2.4 0 3.6Z';

// ---------- Glasses ----------

interface Glasses { isDark?: boolean; art: string }
const FRAME = '#16181d';
const SILVER = '#b9c0cb';
const TEMPLES = 'M88 116.6L84 115.6M112 116.6L116 115.6';
const RIGHT = 'matrix(1 0 0 1 13.6 0)';
// The left lens, mirrored; then the bridge and the temples, and the light on both lenses, which falls on the same side.
const pair = (lens: string, bridge: string, color: string, width = 1.2, glint = ''): string =>
  both(lens) + line(bridge, color, width) + (glint && `${glint}<g transform="${RIGHT}">${glint}</g>`);
const glint = (d = 'M89.8 119.2l2.6-3.6M92 120.6l1.5-2.1', opacity = 0.6): string => line(d, '#fff', 0.95, `opacity="${opacity}"`);
// A frame with its lens: clear, tinted, or dark and lighter towards the bottom, as sunglasses are.
const lens = (d: string, frame: string, width: number, tint = '#fff', opacity = 0.18): string =>
  `<path d="${d}" fill="${tint}" fill-opacity="${opacity}" stroke="${frame}" stroke-width="${width}" stroke-linejoin="round" />`;
const faded = (d: string): string => fill(d, '#fff', 'opacity=".13"');

const ROUND = 'M88 118a5.2 5.2 0 1 0 10.4 0a5.2 5.2 0 1 0-10.4 0Z';
const SQUARE = 'M89.4 113.6H96.8Q98.6 113.6 98.5 115.4L98.2 120.4Q98 122.4 96 122.4H90.4Q88.2 122.4 88 120.4L87.6 115.4Q87.6 113.6 89.4 113.6Z';
const BRIDGE = `M98.4 117Q100 115.8 101.6 117${TEMPLES}`;

const GLASSES: Record<string, Glasses> = {
  redondas: { art: pair(lens(ROUND, FRAME, 1.3), BRIDGE, FRAME, 1.2, glint(undefined, 0.7)) },
  cuadradas: { art: pair(lens(SQUARE, FRAME, 1.5), BRIDGE, FRAME, 1.4, glint(undefined, 0.7)) + line('M89.6 113.4h3.4M103.2 113.4h3.4', '#fff', 0.4, 'opacity=".4"') },
  sol: { isDark: true, art: pair(lens(SQUARE, FRAME, 1.5, '#23262e', 1) + faded('M88 119.2H98.3L98.2 120.4Q98 122.4 96 122.4H90.4Q88.2 122.4 88 120.4Z'), BRIDGE, FRAME, 1.4, glint()) },
  gato: {
    art: pair(lens('M85 111.8Q92 114 98.2 115.2Q99.4 121.8 93.8 122.8Q88 123 87.4 117.4Z', '#8f1d3c', 1.5) + fill('M84.4 111.2Q91.6 113.4 98.4 114.6L98.2 116.2Q91.6 115.4 87.4 116Z', '#8f1d3c') + dot(87.2, 113.7, 0.5, '#ffd7e0') + dot(89, 114.2, 0.4, '#ffd7e0'), `M98.4 116.8Q100 115.8 101.6 116.8${TEMPLES}`, '#8f1d3c', 1.3, glint('M90.6 120.2l2-2.8', 0.7)),
  },
  'media-montura': {
    art: pair(lens('M88 115Q87.8 122.4 93.2 122.6Q98.4 122.4 98.4 115Z', SILVER, 0.9) + line('M87.6 114.6Q93 113.2 98.4 115', FRAME, 2.5) + dot(88.6, 114.6, 0.45, METAL), `M98.4 116Q100 115.2 101.6 116${TEMPLES}`, FRAME, 1.2, glint('M90 120l2.2-3', 0.7)),
  },
  aviador: {
    art: pair(lens('M87.6 115Q93 113.6 98.2 115.2Q99 122.6 94.2 123.6Q87.8 124 87.6 115Z', '#d3a94a', 1, '#5f3c1a', 0.68) + fill('M88 119.6H98.2Q97.6 123 94.2 123.4Q89.2 123.6 88 119.6Z', '#e0a45a', 'opacity=".34"'), `M98 115.2Q100 114.4 102 115.2M98.4 117.4Q100 116.6 101.6 117.4${TEMPLES}`, '#d3a94a', 0.95, glint()),
  },
  'sin-montura': {
    art: pair(lens('M90.4 114.4H95.2Q98.4 114.4 98.4 117.8Q98.4 121.4 95.2 121.4H90.4Q87.2 121.4 87.2 117.9Q87.2 114.4 90.4 114.4Z', '#f7b3cd', 0.4, '#f58bb6', 0.56) + fill('M87.3 118.6H98.3Q98 121.4 95.2 121.4H90.4Q87.6 121.4 87.3 118.6Z', '#ffd1e2', 'opacity=".4"'), `M98.4 117Q100 116 101.6 117${TEMPLES}`, SILVER, 0.9, glint('M89.6 118.8l2-2.8M91.8 119.8l1.2-1.7')),
  },
  hexagonales: {
    art: pair(lens('M90.4 113.4H96.2L99 118L96.2 122.6H90.4L87.6 118Z', '#d3a94a', 1.1), `M99 117.6Q100 116.8 101 117.6${TEMPLES}`, '#d3a94a', 1, glint(undefined, 0.7)),
  },
  alargadas: {
    isDark: true, art: pair('<ellipse cx="93" cy="118.2" rx="5.7" ry="3.2" fill="#1b1d24" stroke="#33363f" stroke-width=".6" />' + faded('M87.6 119.2H98.4Q97 121.4 93 121.4Q89 121.4 87.6 119.2Z'), `M98.6 117.4Q100 116.4 101.4 117.4${TEMPLES}`, FRAME, 1.2, glint('M89.8 118.8l1.8-2.2M91.6 119.6l1.2-1.5')),
  },
  envolventes: {
    isDark: true,
    art: `<path d="M85.6 114.4Q100 111.8 114.4 114.4Q115.4 121.4 110 122.8Q103.8 123.2 100 119.8Q96.2 123.2 90 122.8Q84.6 121.4 85.6 114.4Z" fill="#3d3a8c" stroke="${SILVER}" stroke-width="1.1" stroke-linejoin="round" />
      <path d="M86.6 115.4Q100 113 113.4 115.4L113.6 117.4Q100 115.2 86.4 117.4Z" fill="#ff8f6b" /><path d="M86.4 117.4Q100 115.2 113.6 117.4L113.3 119Q100 116.8 86.7 119Z" fill="#e668b3" /><path d="M86.7 119Q100 116.8 113.3 119Q113 120 112.4 120.6Q106 119 100 118.6Q94 119 87.6 120.6Q87 120 86.7 119Z" fill="#8f5be0" />${line('M89.4 120.6l3.2-5M92.6 121.4l1.8-2.8', '#fff', 1, 'opacity=".6"')}`,
  },
  corazon: {
    art: pair(`<path transform="translate(93 118.4) scale(1.42)" d="${HEART}" fill="#ff5c8a" fill-opacity=".52" stroke="#e02c5f" stroke-width=".9" />`, `M98.4 116.6Q100 115.8 101.6 116.6${TEMPLES}`, '#e02c5f', 1.2, glint('M89.4 118l1.6-2.6M91.4 119.8l1-1.5', 0.75)),
  },
  estrella: {
    art: pair(`<path transform="translate(93 118.2) scale(1.38)" d="${STAR}" fill="#ffd84d" fill-opacity=".5" stroke="#e39a12" stroke-width="1" stroke-linejoin="round" />`, `M98.6 116.8Q100 116 101.4 116.8${TEMPLES}`, '#e39a12', 1.2, glint('M91.2 119.4l1.4-2.2', 0.8)),
  },
  // Two daisies.
  flor: {
    art: pair(`<g transform="translate(93 118)">${[0, 45, 90, 135, 180, 225, 270, 315].map((turn) => `<ellipse cy="-4.6" rx="1.9" ry="2.1" fill="#fff" stroke="#d9d2e4" stroke-width=".3" transform="rotate(${turn})" />`).join('')}<circle r="3.6" fill="#ffc93c" fill-opacity=".72" stroke="#eda31a" stroke-width=".9" /></g>`, `M98.8 117Q100 116 101.2 117${TEMPLES}`, '#eda31a', 1.2, glint('M91.2 118.8l1.4-2', 0.8)),
  },
  // Slats instead of lenses, as at the parties of the eighties.
  persiana: {
    art: pair(lens(SQUARE, '#19c2b0', 1.5, '#0d5f63', 0.3) + line('M88 115.6H98.2M88 117.5H98.2M88.2 119.4H98M88.6 121.1H97.6', '#19c2b0', 0.95) + line('M89.2 113.4h3.2', '#c9fff6', 0.6), `M98.4 115.4H101.6${TEMPLES}`, '#19c2b0', 1.5),
  },
  natacion: {
    art: line('M84.2 116.4Q86 115.8 88 116.4M115.8 116.4Q114 115.8 112 116.4', '#20253a', 2.4) + pair(lens('M91.8 114H95Q98.8 114.2 98.8 118.2Q98.6 122.2 94.6 122.2Q87.4 122.4 87.2 117.6Q87.4 114 91.8 114Z', '#2a6fdb', 1.6, '#6fd0ff', 0.55) + faded('M88 118.8H98.6Q98 122 94.6 122Q88.8 122.2 88 118.8Z'), 'M98.8 117.4Q100 116.8 101.2 117.4', '#20253a', 1.6, glint('M89.6 118.8l2-2.8M91.8 119.8l1.2-1.7', 0.85)),
  },
  // The ones of the meme.
  pixel: {
    isDark: true,
    art: fill('M84 114H116V116H114.4V118H112.8V119.8H111.2V121.6H104.8V119.8H103.2V118H101.6V116.4H98.4V118H96.8V119.8H95.2V121.6H88.8V119.8H87.2V118H85.6V116H84Z', '#0d0e12') + fill('M88.8 116H90.4V117.8H88.8ZM90.4 117.8H92V119.6H90.4ZM92 116H93.6V117.8H92ZM104.8 116H106.4V117.8H104.8ZM106.4 117.8H108V119.6H106.4ZM108 116H109.6V117.8H108Z', '#fff'),
  },
  monoculo: {
    art: lens('M101.2 118a5.4 5.4 0 1 0 10.8 0a5.4 5.4 0 1 0-10.8 0Z', '#d3a94a', 1.4) + line('M103.2 115a4.6 4.6 0 0 1 3.4-1.7', '#fff3cd', 0.6) + `<g transform="${RIGHT}">${glint(undefined, 0.75)}</g>` + line('M111.6 120.2Q116.6 125.4 114.4 134', '#d3a94a', 0.8, 'stroke-dasharray=".1 1.3"') + dot(111.7, 120, 0.8, '#d3a94a'),
  },
  parche: {
    art: line('M98 114.2Q107 109.6 114.6 108.4M88.6 116.2L84.8 117.4', FRAME, 1.2) + fill('M88 114.6Q93.4 112.6 98.8 114.4Q99.4 121.4 94 123.6Q87.6 122.4 88 114.6Z', '#1b1d24') + faded('M89 115.4Q93.4 113.8 97.8 115.2L97.7 116.8Q93.2 115.4 89 117Z') + line('M89.6 118.4Q90.2 121 93.8 122.2Q96.8 120.9 97.5 118', '#4a4e5a', 0.5, 'stroke-dasharray="1 .8"'),
  },
};

export const glassesArt = (style: string): string => GLASSES[style]?.art ?? '';
export const isDarkGlasses = (style: string): boolean => !!GLASSES[style]?.isDark;

// ---------- Earrings ----------

const PLATE = '#d7dce4';
const ring = (x: number, y: number, r: number, color: string, width: number): string =>
  `<circle cx="${x}" cy="${y}" r="${r}" fill="none" stroke="${darker(color, 0.2)}" stroke-width="${width}" />${line(`M${x - r} ${y}A${r} ${r} 0 0 1 ${x + r * 0.7} ${(y - r * 0.71).toFixed(2)}`, color, width)}${line(`M${(x - r * 0.9).toFixed(2)} ${(y - r * 0.42).toFixed(2)}A${r} ${r} 0 0 1 ${(x - r * 0.4).toFixed(2)} ${(y - r * 0.9).toFixed(2)}`, '#fff', width * 0.5)}`;
const stud = (color: string): string => dot(83.4, 122, 1, color) + dot(83.1, 121.7, 0.35, '#fff');
// On the left ear, whose lobe is at 83.6,122.
const EARRINGS: Record<string, string> = {
  aros: ring(83.8, 124, 2.3, PLATE, 1.05),
  boton: `${dot(83.5, 122, 1.6, darker(GOLD, 0.16))}${dot(83.4, 121.9, 1.3, GOLD)}${dot(83, 121.4, 0.45, '#fff7d6')}`,
  'aros-grandes': ring(82.6, 126, 4.1, GOLD, 1.3), 'aros-grandes-plata': ring(82.6, 126, 4.1, PLATE, 1.3),
  varios: ring(83.8, 123.9, 2, PLATE, 0.9) + ring(81.6, 120.9, 1.5, PLATE, 0.8) + ring(81.4, 117.8, 1.3, PLATE, 0.75),
  dilatacion: `<circle cx="83.4" cy="121.6" r="2.4" fill="#16181d" stroke="${PLATE}" stroke-width=".9" />${line('M81.6 120.6A2.1 2.1 0 0 1 82.8 119.5', '#fff', 0.5)}`,
  industrial: `${line('M80.8 116.6L86.4 119.8', darker(PLATE, 0.24), 1.1)}${line('M80.8 116.4L86.4 119.6', PLATE, 0.7)}${dot(80.7, 116.5, 1, PLATE)}${dot(86.5, 119.8, 1, PLATE)}${dot(80.4, 116.2, 0.35, '#fff')}${ring(83.8, 123.9, 1.9, PLATE, 0.9)}`,
  perla: `${dot(83.4, 121.4, 0.7, GOLD)}${dot(83.2, 123.4, 2.3, '#e3d9cb')}${dot(83, 123.2, 1.95, '#faf6ee')}${dot(82.4, 122.5, 0.65, '#fff')}`,
  largos: `${stud(GOLD)}${line('M83.2 122.8V126.6', GOLD, 0.7)}${fill('M83.2 126.2L85.4 130L83.2 133.6L81 130Z', '#35b3aa', `stroke="${GOLD}" stroke-width=".6"`)}${fill('M83.2 126.8L83.2 132.8L81.4 130Z', '#8ff0e4')}`,
  cruz: `${stud(PLATE)}${line('M83.2 123.4V131.2M80.8 126.4H85.6', darker(PLATE, 0.24), 1.7)}${line('M83.1 123.3V131M80.9 126.3H85.4', PLATE, 1.1)}`,
  estrella: `${line('M83.4 122V124', GOLD, 0.6)}<path transform="translate(83 127) scale(.74)" d="${STAR}" fill="${GOLD}" stroke="${darker(GOLD, 0.2)}" stroke-width=".7" stroke-linejoin="round" />${line('M81.8 126.4l.7-1.4', '#fff', 0.6)}`,
  luna: `${line('M83.4 122V123.6', PLATE, 0.6)}${fill('M84.6 123.6A3.5 3.5 0 1 0 86.2 129.2A4.2 4.2 0 0 1 84.6 123.6Z', PLATE, `stroke="${darker(PLATE, 0.24)}" stroke-width=".5"`)}<path transform="translate(85.8 126.2) scale(.26)" d="${STAR}" fill="${GOLD}" />`,
  rayo: `${stud(GOLD)}${fill('M84.6 122.8L80.6 128.2H83L81.6 133L86.2 126.8H83.8L85.6 122.8Z', GOLD, `stroke="${darker(GOLD, 0.2)}" stroke-width=".5" stroke-linejoin="round"`)}`,
  corazon: `${line('M83.4 122V124', PLATE, 0.6)}<path transform="translate(83 126.8) scale(.86)" d="${HEART}" fill="#ef3f66" />${line('M80.9 126q.1-1 .9-1.3', '#ffc2cf', 0.7)}`,
  cerezas: `${line('M83.4 121.8Q82.8 124.6 81.2 126.8M83.4 121.8Q84 124.8 85 127.6', '#4d8b3a', 0.7)}${dot(81, 128.2, 2, '#d42a3c')}${dot(85.1, 129.4, 2, '#b81f31')}${dot(80.4, 127.5, 0.55, '#ffd0d5')}${dot(84.5, 128.7, 0.55, '#ffd0d5')}${fill('M83.4 122q2.6-1.2 3.4.8q-2.2 1-3.4-.8Z', '#5da046')}`,
  margaritas: `${[0, 60, 120, 180, 240, 300].map((turn) => `<ellipse cx="83.2" cy="121.8" rx="1.05" ry="1.5" fill="#fff" stroke="#cfc6d8" stroke-width=".25" transform="rotate(${turn} 83.2 123.6)" />`).join('')}${dot(83.2, 123.6, 1.05, '#ffc22e')}`,
  plumas: `${stud('#c98a4a')}${line('M83.2 122.8V124.6', '#c98a4a', 0.6)}${fill('M83.4 124Q86.2 127.4 84.4 131.4Q83.6 133.4 82 134.6Q80.4 130.4 81 127.4Q81.6 125 83.4 124Z', '#3aa6a0')}${fill('M82.6 130.8L84.4 131.4Q83.6 133.4 82 134.6Q81.2 132.6 81 130.6Z', '#e8743b')}${line('M83.2 125Q83 129.6 82.2 133.4', '#d5f3ee', 0.45)}`,
  borlas: `${stud(GOLD)}${line('M83.2 122.8V124.4', GOLD, 0.6)}${fill('M81.8 126.4H84.6L85.6 132.8Q83.2 133.8 80.8 132.8Z', '#e0457b')}${line('M82.2 127.4L81.8 132.6M83.2 127.4V133M84.2 127.4L84.6 132.6', '#a92655', 0.45)}<rect x="81.5" y="124.2" width="3.4" height="2.4" rx=".9" fill="${GOLD}" />`,
  dados: `${line('M83.4 122V124.4', PLATE, 0.6)}<g transform="translate(83 127.2) rotate(-14)"><rect x="-2.6" y="-2.6" width="5.2" height="5.2" rx="1.1" fill="#fff" stroke="#c4c9d4" stroke-width=".5" />${[[-1.3, -1.3], [0, 0], [1.3, 1.3]].map(([x, y]) => dot(x, y, 0.6, '#d42a3c')).join('')}</g>`,
  mancuernas: `${line('M83.4 122V124.2', PLATE, 0.6)}<g transform="translate(83 127.6) rotate(90)">${line('M-2.4 0H2.4', darker(PLATE, 0.2), 1)}<rect x="-3.7" y="-2.3" width="1.8" height="4.6" rx=".7" fill="#e5383b" /><rect x="1.9" y="-2.3" width="1.8" height="4.6" rx=".7" fill="#e5383b" /></g>`,
};

export const earringArt = (style: string): string => (EARRINGS[style] ? both(EARRINGS[style]) : '');
