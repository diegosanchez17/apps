// Headwear, glasses and earrings of the character, in head coordinates: the face is a circle of 16 at 100,118.

import { mix } from '../shared/color';
import { both, darker } from './character-hair';

const line = (d: string, color: string, width: number): string =>
  `<path d="${d}" fill="none" stroke="${color}" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round" />`;
const STAR = 'M0-5L1.5-1.6L5-1.3L2.3 1L3.2 4.6L0 2.6L-3.2 4.6L-2.3 1L-5-1.3L-1.5-1.6Z';
const HEART = 'M0 3.6C-1.6 2.4-4 .8-4-1.3C-4-2.7-3-3.5-1.9-3.5C-1-3.5-.3-3 0-2.2C.3-3 1-3.5 1.9-3.5C3-3.5 4-2.7 4-1.3C4 .8 1.6 2.4 0 3.6Z';

// ---------- Headwear ----------

// `covers`: only the hair that hangs below its edge is seen. `height`: how far it sticks out, so the «!» of the fright
// clears it. `wraps`: it goes round the hair, so it opens up with it, as those that cover it do. `follows`: it sits on top of the hair and goes up with it. `isFixed`: it has its own colour.
// `drop`: how much lower than usual the hair is.
interface Headwear { covers?: boolean; wraps?: boolean; height?: number; follows?: boolean; isFixed?: boolean; art(color: string, hair: string, drop: number): string }

const dome = (color: string): string => `<path d="M83 111Q81.6 95 100 94.6Q118.4 95 117 111Z" fill="${color}" />`;

const HEADWEAR: Record<string, Headwear> = {
  gorra: {
    covers: true,
    art: (color) => {
      const dark = darker(color, 0.28);
      return `${dome(color)}
    <path d="M100 94.8v10M91 96.6q-2.6 5-2.8 11M109 96.6q2.6 5 2.8 11" fill="none" stroke="${dark}" stroke-width=".9" />
    <rect x="97.8" y="93" width="4.4" height="2.6" rx="1.3" fill="${dark}" />
    <path d="M81.4 110.4Q100 102.6 118.6 110.4Q120.4 113.6 117 113.8Q100 108.4 83 113.8Q79.6 113.6 81.4 110.4Z" fill="${dark}" />`;
    },
  },
  'gorra-atras': {
    covers: true,
    art: (color, hair) => {
      const dark = darker(color, 0.28);
      return `<path d="M82.8 112.6Q81.2 95 100 94.6Q118.8 95 117.2 112.6Q100 106.4 82.8 112.6Z" fill="${color}" />
        ${line('M100 94.8v5M90.6 96.8q-3 6-3.2 13M109.4 96.8q3 6 3.2 13', dark, 0.9)}<rect x="97.8" y="93" width="4.4" height="2.6" rx="1.3" fill="${dark}" />
        <path d="M93.2 108.2Q93.4 101.4 100 101.2Q106.6 101.4 106.8 108.2Q100 107 93.2 108.2Z" fill="${hair}" stroke="${dark}" stroke-width=".9" />
        ${line('M92.6 109Q100 107.6 107.4 109', dark, 2)}<circle cx="98" cy="108.1" r=".5" fill="${color}" /><circle cx="100" cy="108" r=".5" fill="${color}" /><circle cx="102" cy="108.1" r=".5" fill="${color}" />`;
    },
  },
  visera: {
    art: (color) => `<path d="M83.6 109.4Q100 103 116.4 109.4L116.2 105Q100 98.8 83.8 105Z" fill="${color}" />${line('M84.4 106.2Q100 100.4 115.6 106.2', mix(color, '#ffffff', 0.7), 0.8)}
      <path d="M80.4 110Q100 101.6 119.6 110Q122 114.6 118 114.8Q100 108 82 114.8Q78 114.6 80.4 110Z" fill="${darker(color, 0.14)}" opacity=".94" />${line('M85 110Q92 107.2 99 107', mix(color, '#ffffff', 0.45), 1)}`,
  },
  gorro: {
    covers: true, height: 4,
    art: (color) => {
      const dark = darker(color, 0.2);
      return `<path d="M83 108Q80.6 90.6 100 90Q119.4 90.6 117 108Z" fill="${color}" />
        ${line('M100 91v9M93.4 92.2q-1.8 4-2 9M106.6 92.2q1.8 4 2 9M87.6 95.6q-1.6 3.4-1.6 7M112.4 95.6q1.6 3.4 1.6 7', dark, 1)}
        <path d="M81.8 105Q100 98.2 118.2 105Q119 108.6 118.2 112.4Q100 105.8 81.8 112.4Q81 108.6 81.8 105Z" fill="${mix(color, '#ffffff', 0.86)}" />
        ${line('M86.2 105.2v4M90.6 103.8v4M109.4 103.8v4M113.8 105.2v4', dark, 0.8)}<rect x="96.4" y="102.8" width="7.2" height="4.4" rx=".9" fill="#f4efe4" />${line('M98.2 105h3.6', '#8a8172', 0.8)}`;
    },
  },
  // Not in the list: the season puts it on whoever wears nothing on the head (see dressForSeason).
  navidad: {
    covers: true, height: 8, isFixed: true,
    art: () => `<path d="M83 108Q81.4 92.6 95 88.6Q106.4 85.6 115.2 88.4Q122.6 91.2 124.2 99.4Q120.6 93.6 114.6 94.2Q117.8 100 117 108Z" fill="#d7263d" />
      ${line('M114.6 94.2Q110.6 95.4 108.4 99.6M96.4 90.6Q90 94 88.4 101', '#a51b2e', 1)}
      <path d="M81.8 104.4Q100 97.6 118.2 104.4Q119 108 118.2 111.8Q100 105.2 81.8 111.8Q81 108 81.8 104.4Z" fill="#f6f2ea" />
      ${line('M84 108.6Q100 103 116 108.6', '#ddd5c6', 0.8)}<circle cx="124.2" cy="100" r="3.6" fill="#f6f2ea" /><circle cx="123.2" cy="99" r="1" fill="#fff" />`,
  },
  pescador: {
    covers: true, height: 1,
    art: (color) => {
      const dark = darker(color, 0.24);
      return `<path d="M86.4 105Q86.6 93.8 100 93.6Q113.4 93.8 113.6 105Z" fill="${color}" />
        <path d="M86.2 102Q100 98 113.8 102L121.6 112.4Q122.2 115 119.4 114.4Q100 107 80.6 114.4Q77.8 115 78.4 112.4Z" fill="${darker(color, 0.1)}" />
        ${line('M86.2 102Q100 98 113.8 102', dark, 1)}${line('M83.4 106.8Q100 101.4 116.6 106.8M80.6 110.6Q100 104.2 119.4 110.6', dark, 0.5)}
        <circle cx="91" cy="98.6" r=".7" fill="${dark}" /><circle cx="109" cy="98.6" r=".7" fill="${dark}" />`;
    },
  },
  vaquero: {
    covers: true, height: 5,
    art: (color) => {
      const dark = darker(color, 0.28);
      return `<g transform="translate(0 2)"><path d="M87.6 105Q86.8 88 93.6 86.6Q97.4 86 100 89Q102.6 86 106.4 86.6Q113.2 88 112.4 105Z" fill="${color}" />${line('M100 89.4Q99.4 93 100 96.6', dark, 0.9)}
        <path d="M87.5 98.6Q100 101.4 112.5 98.6L112.4 104Q100 106.4 87.6 104Z" fill="${dark}" /><path transform="translate(100 102.2) scale(.56)" d="${STAR}" fill="#ffe9a8" />
        <path d="M71 98.6Q70.4 96.4 72.8 97Q80 104.4 100 104.6Q120 104.4 127.2 97Q129.6 96.4 129 98.6Q123.6 110.8 100 110.6Q76.4 110.8 71 98.6Z" fill="${color}" />${line('M74 100Q81 108.4 100 108.6Q119 108.4 126 100', mix(color, '#ffffff', 0.62), 0.8)}</g>`;
    },
  },
  bandana: {
    covers: true,
    art: (color) => `<path d="M84.6 108.6Q77.6 109.6 75.4 115.4Q79.6 114.8 80.2 119.6Q84.8 116.4 86 110.4Z" fill="${darker(color, 0.22)}" />
      <path d="M82.8 113.4Q80.8 95.4 100 95Q119.2 95.4 117.2 113.4Q109 105 100 104.8Q91 105 82.8 113.4Z" fill="${color}" />
      ${[[88, 103], [93.6, 98.4], [100, 101], [106.4, 98.4], [112, 103], [84.8, 108.4], [115.2, 108.4]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r=".95" fill="#fff" opacity=".9" />`).join('')}
      ${line('M84.4 111.6Q91.6 106 100 105.8Q108.4 106 115.6 111.6', mix(color, '#ffffff', 0.6), 0.6)}`,
  },
  cinta: {
    wraps: true,
    art: (color) => `
    <path d="M84 112.4Q100 106.4 116 112.4L116 107.4Q100 101.6 84 107.4Z" fill="${color}" />
    <path d="M84.4 111Q100 105.2 115.6 111" fill="none" stroke="${darker(color, 0.28)}" stroke-width=".9" />`,
  },
  diadema: {
    // It narrows down to the ears, where it goes in behind them.
    art: (color, _hair, drop) => `<path d="M82.8 119Q79.4 ${97 + drop} 100 ${96.8 + drop}Q120.6 ${97 + drop} 117.2 119Q117.4 ${101.4 + drop} 100 ${101.2 + drop}Q82.6 ${101.4 + drop} 82.8 119Z" fill="${color}" />${line(`M86 ${103.6 + drop}Q89.6 ${99 + drop} 97 ${98.4 + drop}`, mix(color, '#ffffff', 0.5), 0.9)}`,
  },
  lazo: {
    follows: true,
    art: (color) => {
      const dark = darker(color, 0.24);
      const loop = `<path d="M0 0Q-3-6.6-8.4-6.4Q-11.4-5.6-10.6 0Q-11.4 5.4-8.4 6Q-3 6 0 0Z" fill="${color}" /><path d="M-2 0Q-5.6-2.6-8-2.4M-2 .4Q-5.6 2.6-7.6 2.6" fill="none" stroke="${dark}" stroke-width=".8" stroke-linecap="round" />`;
      return `<g transform="translate(110 100.4) rotate(20) scale(.86)"><path d="M-1 1Q-5 6-5.4 11.4L-2.4 9.8L-.4 12Q1 6 .6 1ZM1 1Q5 6 6.4 10.6L3.4 9.8L2 12.4Q-.4 6 .4 1Z" fill="${dark}" />${loop}<g transform="scale(-1 1)">${loop}</g><rect x="-2.2" y="-2.6" width="4.4" height="5.2" rx="1.6" fill="${dark}" /></g>`;
    },
  },
  mariposas: {
    art: (color) => {
      const clip = (x: number, y: number, turn: number, tone: string): string => {
        const wing = `<path d="M0 0Q-1-3.8-3.6-3.4Q-5.2-2.6-3.6-.2Q-4.6 2.4-2.6 2.6Q-.6 2.6 0 0Z" fill="${tone}" />`;
        return `<g transform="translate(${x} ${y}) rotate(${turn})">${wing}<g transform="scale(-1 1)">${wing}</g><path d="M0-1.8V2" stroke="#fff" stroke-width=".8" stroke-linecap="round" /></g>`;
      };
      const pale = mix(color, '#ffffff', 0.55);
      return clip(86.6, 107.4, -38, color) + clip(91.8, 101.6, -20, pale) + clip(108.2, 101.6, 20, color) + clip(113.4, 107.4, 38, pale);
    },
  },
  orejas: {
    follows: true,
    art: (color) => line('M84.6 109Q86.4 98.6 100 98.4Q113.6 98.6 115.4 109', darker(color, 0.24), 1.8)
      + both(`<path d="M84.2 104.4L83.8 91Q84.2 89.6 85.6 90.4L96.4 98.4Q89.6 99 84.2 104.4Z" fill="${color}" stroke="${color}" stroke-linejoin="round" /><path d="M86.2 100.4L86 93.8L91.8 98Q88.4 98.6 86.2 100.4Z" fill="#f4a6bd" />`),
  },
  cascos: {
    height: 1,
    // The band rests on the hair: lower when it is flat, or there is none.
    art: (color, _hair, drop) => {
      const dark = darker(color, 0.3);
      const y = 93.4 + drop * 1.5;
      return `${line(`M82.4 116Q80.4 ${y + 0.2} 100 ${y}Q119.6 ${y + 0.2} 117.6 116`, dark, 3.4)}${line(`M85.4 ${y + 8.2 - drop * 0.4}Q89.4 ${y + 1.4} 98 ${y + 0.6}`, mix(color, '#ffffff', 0.5), 0.9)}
        ${both(`<rect x="82" y="112.6" width="4" height="12.8" rx="2" fill="${dark}" /><rect x="77" y="112" width="6.4" height="14" rx="3.2" fill="${color}" />${line('M79.2 115.6v5', mix(color, '#ffffff', 0.5), 1)}`)}`;
    },
  },
  corona: {
    follows: true, height: 8, isFixed: true,
    art: () => `<path d="M87.8 103L85.6 91.4L92.6 96.4L100 87.6L107.4 96.4L114.4 91.4L112.2 103Q100 99.2 87.8 103Z" fill="#f2c230" stroke="#f2c230" stroke-linejoin="round" />
      ${line('M88 101.2Q100 97.4 112 101.2', '#c98f14', 1.1)}<circle cx="100" cy="95.6" r="1.6" fill="#ef3f66" /><circle cx="92.4" cy="99" r="1.1" fill="#49a6e9" /><circle cx="107.6" cy="99" r="1.1" fill="#49a6e9" />
      <circle cx="85.6" cy="91" r="1.3" fill="#ffe591" /><circle cx="100" cy="87.2" r="1.4" fill="#ffe591" /><circle cx="114.4" cy="91" r="1.3" fill="#ffe591" />`,
  },
  panuelo: {
    art: (color) => `
    <path d="M83.4 128Q77 140 81.6 147.4Q100 156 118.4 147.4Q123 140 116.6 128Q100 143 83.4 128Z" fill="${darker(color, 0.15)}" />
    <path fill-rule="evenodd" d="M100 97Q119.6 97.4 119 119Q118.6 133 109 138.6Q100 142.6 91 138.6Q81.4 133 81 119Q80.4 97.4 100 97ZM100 106.4Q87.2 106.6 87.2 119.4Q87.6 132.6 100 133.4Q112.4 132.6 112.8 119.4Q112.8 106.6 100 106.4Z" fill="${color}" />
    <path d="M86 135Q98 146.6 116.6 140.4M85 102.4q5-3.6 10.6-4" fill="none" stroke="${mix(color, '#ffffff', 0.78)}" stroke-width="1" stroke-linecap="round" />`,
  },
};

export const coversHair = (kind: string): boolean => !!HEADWEAR[kind]?.covers;
export const hasHeadColor = (kind: string): boolean => !!HEADWEAR[kind] && !HEADWEAR[kind].isFixed;

// `sit` is how far up the hair carries it (character-hair.ts). Into the biggest hair it sinks a little, or it would leave the
// frame of the editor.
const carried = (sit: number): number => Math.min(sit, 7);

// `isBulky`: hair that comes down over the ears is thick at the sides, and a hat over it opens up to hold it.
export function headwear(kind: string, color: string, hair: string, sit: number, isBulky = false): string {
  const it = HEADWEAR[kind];
  if (!it) return '';
  const drawn = it.art(color, hair, Math.max(0, -sit));
  if ((it.covers || it.wraps) && isBulky) return `<g transform="matrix(1.08 0 0 1 -8 0)">${drawn}</g>`;
  return it.follows && sit ? `<g transform="translate(0 ${-carried(sit)})">${drawn}</g>` : drawn;
}

// How far the top of the head is from where it is with the original hair.
export const topOf = (kind: string, rise: number, sit: number): number => {
  const { covers, follows, height = 0 } = HEADWEAR[kind] ?? {};
  return covers || kind === 'panuelo' ? height : Math.max(rise, height + (follows ? carried(sit) : 0));
};

// ---------- Glasses ----------

interface Glasses { isDark?: boolean; art: string }
const FRAME = '#16181d';
const SILVER = '#b9c0cb';
// Left lens, mirrored; then the bridge and the temples.
const pair = (lens: string, bridge: string, color: string, width = 1.2): string => both(lens) + line(bridge, color, width);
const TEMPLES = 'M88 116.6L84 115.6M112 116.6L116 115.6';
const glint = line('M90.2 119.4l2.6-3.6M104 119.4l2.6-3.6', '#fff', 1.1).replace('/>', 'stroke-opacity=".55" />');

const classic = (lens: string, dark = false): string => `<g fill="${dark ? FRAME : '#fff'}" fill-opacity="${dark ? 1 : 0.16}" stroke="${FRAME}" stroke-width="1.2">${both(lens)}
    <path d="M98.2 117.2Q100 116 101.8 117.2${TEMPLES}" fill="none" stroke-linecap="round" /></g>${dark ? glint : ''}`;
const SQUARE = '<rect x="87.6" y="113.8" width="10.8" height="8.4" rx="2" />';

const GLASSES: Record<string, Glasses> = {
  redondas: { art: classic('<circle cx="93.2" cy="118" r="5.1" />') },
  cuadradas: { art: classic(SQUARE) },
  sol: { isDark: true, art: classic(SQUARE, true) },
  gato: {
    art: pair('<path d="M85.6 112.6Q92 114.4 98.2 115.4Q99.2 121.8 93.8 122.6Q88 122.8 87.6 117.4Z" fill="#fff" fill-opacity=".16" stroke="#8f1d3c" stroke-width="1.4" stroke-linejoin="round" />', `M98.4 116.8Q100 115.8 101.6 116.8${TEMPLES}`, '#8f1d3c', 1.3),
  },
  'media-montura': {
    art: pair(`<path d="M88 115Q87.8 122.4 93.2 122.6Q98.4 122.4 98.4 115Z" fill="#fff" fill-opacity=".16" stroke="${SILVER}" stroke-width=".8" />${line('M87.6 114.6Q93 113.4 98.4 115', FRAME, 2.3)}`, `M98.4 116Q100 115.2 101.6 116${TEMPLES}`, FRAME),
  },
  aviador: {
    art: pair('<path d="M87.6 115Q93 113.6 98.2 115.2Q99 122.6 94.2 123.6Q87.8 124 87.6 115Z" fill="#6a4420" fill-opacity=".62" stroke="#d3a94a" stroke-width=".9" />', `M98 115.2Q100 114.4 102 115.2M98.4 117.4Q100 116.6 101.6 117.4${TEMPLES}`, '#d3a94a', 0.9) + glint,
  },
  'sin-montura': {
    art: pair('<rect x="87.2" y="114.4" width="11.2" height="7" rx="3.2" fill="#f58bb6" fill-opacity=".58" />', `M98.4 117Q100 116 101.6 117${TEMPLES}`, SILVER, 0.9) + glint,
  },
  alargadas: {
    isDark: true, art: pair(`<ellipse cx="93" cy="118.2" rx="5.6" ry="3.1" fill="${FRAME}" />`, `M98.4 117.4Q100 116.4 101.6 117.4${TEMPLES}`, FRAME) + line('M90 118.6l1.8-2M103.8 118.6l1.8-2', '#fff', 1).replace('/>', 'stroke-opacity=".55" />'),
  },
  envolventes: {
    isDark: true,
    art: `<path d="M85.6 114.4Q100 111.8 114.4 114.4Q115.4 121.4 110 122.8Q103.8 123.2 100 119.8Q96.2 123.2 90 122.8Q84.6 121.4 85.6 114.4Z" fill="#3d3a8c" stroke="${SILVER}" stroke-width="1" stroke-linejoin="round" />
      <path d="M86.6 115.4Q100 113 113.4 115.4L113.6 117.4Q100 115.2 86.4 117.4Z" fill="#e668b3" /><path d="M86.4 117.4Q100 115.2 113.6 117.4L113.2 119.2Q100 117 86.8 119.2Z" fill="#8f5be0" />${line('M90 120.6l3-5M93.4 121l1.6-2.6', '#fff', 1).replace('/>', 'stroke-opacity=".6" />')}`,
  },
  corazon: {
    art: pair(`<path transform="translate(93 118.4) scale(1.42)" d="${HEART}" fill="#ff5c8a" fill-opacity=".5" stroke="#e02c5f" stroke-width=".85" />`, `M98.4 116.6Q100 115.8 101.6 116.6${TEMPLES}`, '#e02c5f') + glint,
  },
  estrella: {
    art: pair(`<path transform="translate(93 118.2) scale(1.34)" d="${STAR}" fill="#ffd84d" fill-opacity=".5" stroke="#e39a12" stroke-width=".95" stroke-linejoin="round" />`, `M98.6 116.8Q100 116 101.4 116.8${TEMPLES}`, '#e39a12'),
  },
};

export const glassesArt = (style: string): string => GLASSES[style]?.art ?? '';
export const isDarkGlasses = (style: string): boolean => !!GLASSES[style]?.isDark;

// ---------- Earrings ----------

const GOLD = '#f2c94c';
const bigHoop = (color: string): string => `<circle cx="82.6" cy="126" r="4" fill="none" stroke="${color}" stroke-width="1.1" />`;
// On the left ear, whose lobe is at 83.6,122.
const EARRINGS: Record<string, string> = {
  'aros-grandes': bigHoop(GOLD), 'aros-grandes-plata': bigHoop('#cfd4dc'),
  varios: '<circle cx="83.8" cy="123.6" r="1.8" fill="none" stroke="#cfd4dc" stroke-width=".8" /><circle cx="81.8" cy="121" r="1.4" fill="none" stroke="#cfd4dc" stroke-width=".7" /><circle cx="81.2" cy="118" r="1.2" fill="none" stroke="#cfd4dc" stroke-width=".7" />',
  dilatacion: '<circle cx="83.4" cy="121.4" r="2" fill="#16181d" stroke="#cfd4dc" stroke-width=".6" />',
  perla: '<circle cx="83.2" cy="123" r="2" fill="#f8f3ea" /><circle cx="82.6" cy="122.4" r=".6" fill="#fff" /><path d="M81.6 124.2q1.4 1.2 3 .2" fill="none" stroke="#cdbfae" stroke-width=".5" stroke-linecap="round" />',
  largos: `<circle cx="83.4" cy="122" r=".9" fill="${GOLD}" />${line('M83.2 122.6V127', GOLD, 0.6)}<path d="M83.2 126.6L85 130.2L83.2 133L81.4 130.2Z" fill="#5fd0c5" stroke="${GOLD}" stroke-width=".5" />`,
  cruz: `<circle cx="83.4" cy="122" r=".9" fill="#cfd4dc" />${line('M83.2 123V130.2M81.2 126H85.2', '#cfd4dc', 1.2)}`,
  estrella: `${line('M83.4 122V124', GOLD, 0.6)}<path transform="translate(83 126.6) scale(.64)" d="${STAR}" fill="${GOLD}" />`,
  corazon: `${line('M83.4 122V124', '#cfd4dc', 0.6)}<path transform="translate(83 126.4) scale(.78)" d="${HEART}" fill="#ef3f66" />`,
  cerezas: `${line('M83.4 121.8Q82.8 124.6 81.2 126.8M83.4 121.8Q84 124.8 85 127.6', '#4d8b3a', 0.6)}<circle cx="81" cy="128" r="1.8" fill="#d42a3c" /><circle cx="85" cy="129" r="1.8" fill="#d42a3c" /><circle cx="80.5" cy="127.4" r=".5" fill="#fff" /><circle cx="84.5" cy="128.4" r=".5" fill="#fff" /><path d="M83.4 122q2.6-1.2 3.4.8q-2.2 1-3.4-.8Z" fill="#5da046" />`,
};

export function earringArt(style: string): string {
  if (style === 'aros') return '<circle cx="84" cy="123.6" r="2" fill="none" stroke="#cfd4dc" stroke-width=".9" /><circle cx="116" cy="123.6" r="2" fill="none" stroke="#cfd4dc" stroke-width=".9" />';
  if (style === 'boton') return '<circle cx="83.6" cy="122" r="1.3" fill="#f2c94c" /><circle cx="116.4" cy="122" r="1.3" fill="#f2c94c" />';
  return EARRINGS[style] ? both(EARRINGS[style]) : '';
}
