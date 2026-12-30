// What a character wears on the head, in head coordinates: the face is a circle of 16 at 100,118. Made as the clothes
// are (character-cloth.ts): light from the left, seams that are seen on every colour, and no ids.

import { bloom, both, contrast, CREAM, darker, dashes, dot, edge, fill, gleam, isLight, lighter, line, shade, star } from './character-cloth';

// `covers`: only the hair that hangs below its edge is seen. `height`: how far it sticks out, so the «!» of the fright
// clears it. `wraps`: it goes round the hair, so it opens up with it, as those that cover it do. `follows`: it sits on top of the hair and goes up with it. `isFixed`: it has its own colour.
// `drop`: how much lower than usual the hair is.
interface Headwear { covers?: boolean; wraps?: boolean; height?: number; follows?: boolean; isFixed?: boolean; art(color: string, hair: string, drop: number): string }

const STRAW = '#e8c987';
const GOLD = '#f2c230';
const STEEL = '#aeb7c4';
const PINK = '#f4a6bd';

const DOME = 'M83 111Q81.6 95 100 94.6Q118.4 95 117 111Z';
const domeShade = (color: string): string => shade(color, 'M108 95.8Q118.4 97.8 117 111L110.6 108.6Q112.8 101.4 108 95.8Z');
const domeGleam = (color: string): string => gleam(color, 'M86.6 105.6Q87.4 99.6 92.6 97.2');
const CUFF = 'M81.8 105Q100 98.2 118.2 105Q119 108.6 118.2 112.4Q100 105.8 81.8 112.4Q81 108.6 81.8 105Z';
const KNIT = 'M83 108Q80.6 90.6 100 90Q119.4 90.6 117 108Z';
const KNIT_SHADE = 'M108 91Q118.8 94 117 108L110.4 104.6Q113 97.4 108 91Z';
const WHITE = '#f6f2ea';

const HEADWEAR: Record<string, Headwear> = {
  gorra: {
    covers: true,
    art: (color) => {
      const brim = darker(color, isLight(color) ? 0.14 : 0.22);
      return `${fill(DOME, color)}${domeShade(color)}${domeGleam(color)}
    ${line('M100 95v8M91.4 96.6q-2.6 5-2.8 11M108.6 96.6q2.6 5 2.8 11', edge(color), 0.8)}<rect x="97.8" y="93" width="4.4" height="2.6" rx="1.3" fill="${edge(color)}" />
    ${line('M97.2 100.6h5.6', contrast(color), 1)}${line('M96.8 98.8v3.6M103.2 98.8v3.6', contrast(color), 1.5)}
    ${fill('M81.2 110.4Q100 101.8 118.8 110.4Q121 114.2 117.2 114.2Q100 108 82.8 114.2Q79 114.2 81.2 110.4Z', brim)}${line('M84 109.9Q92 106.4 100 106.3', '#fff', 0.8, 'opacity=".34"')}${dashes('M83.4 112.6Q100 106.2 116.6 112.6', lighter(brim, 0.34), 0.5)}`;
    },
  },
  'gorra-atras': {
    covers: true,
    art: (color, hair) => `${fill('M82.8 112.6Q81.2 95 100 94.6Q118.8 95 117.2 112.6Q100 106.4 82.8 112.6Z', color)}${domeShade(color)}${domeGleam(color)}
        ${line('M100 95v5M90.8 96.8q-3 6-3.2 13M109.2 96.8q3 6 3.2 13', edge(color), 0.8)}<rect x="97.8" y="93" width="4.4" height="2.6" rx="1.3" fill="${edge(color)}" />
        <path d="M93.2 108.2Q93.4 101.4 100 101.2Q106.6 101.4 106.8 108.2Q100 107 93.2 108.2Z" fill="${hair}" stroke="${edge(color)}" stroke-width="1" />
        ${line('M92.6 109Q100 107.6 107.4 109', darker(color, 0.28), 2.2)}${[97.4, 100, 102.6].map((x) => dot(x, 108.1, 0.5, contrast(color))).join('')}`,
  },
  visera: {
    art: (color) => `${fill('M83.6 109.4Q100 103 116.4 109.4L116.2 104.8Q100 98.4 83.8 104.8Z', color)}${shade(color, 'M108 101.4L116.2 104.8L116.4 109.4L108.6 106.8Z')}${line('M84.4 106Q100 100 115.6 106', contrast(color), 1)}
      ${fill('M80.4 110Q100 101.6 119.6 110Q122 114.8 118 115Q100 108 82 115Q78 114.8 80.4 110Z', darker(color, 0.16), 'opacity=".94"')}${line('M84 110Q92 106.6 100 106.6', '#fff', 1, 'opacity=".4"')}${dashes('M82.4 113Q100 106.2 117.6 113', lighter(color, 0.4), 0.5)}`,
  },
  gorro: {
    covers: true, height: 4,
    art: (color) => `${fill(KNIT, color)}${shade(color, KNIT_SHADE)}
        ${line('M100 91v9M93.4 92.2q-1.8 4-2 9M106.6 92.2q1.8 4 2 9M87.6 95.6q-1.6 3.4-1.6 7M112.4 95.6q1.6 3.4 1.6 7', edge(color), 0.9)}${gleam(color, 'M89.6 97.4Q90.4 94.6 93 93')}
        ${fill(CUFF, lighter(color, 0.15))}${line('M84.2 106v4.4M87.8 104.6v4.4M91.4 103.6v4.4M108.6 103.6v4.4M112.2 104.6v4.4M115.8 106v4.4', edge(color), 0.8)}
        <rect x="96" y="102.6" width="8" height="4.8" rx=".9" fill="#f4efe4" />${line('M98.4 105h3.2', '#8a8172', 0.8)}${line('M98 104v2M102 104v2', '#8a8172', 1)}`,
  },
  pompon: {
    covers: true, height: 9,
    art: (color) => {
      const wool = contrast(color);
      const pom = [[95.6, 88.4], [97.2, 85.4], [100.4, 84.4], [103.6, 85.8], [104.6, 89], [102.6, 91.6], [97.6, 91.4]].map(([x, y]) => dot(x, y, 2.1, wool)).join('') + dot(100.2, 88.4, 4, wool);
      return `${fill(KNIT, color)}${shade(color, KNIT_SHADE)}${line('M84.2 101.6L87 97.6L90 101L93.2 96.6L96.6 100.2L100 96L103.4 100.2L106.8 96.6L110 101L113 97.6L115.8 101.6', wool, 1.3)}${[[90, 94.8], [96.6, 93.6], [103.4, 93.6], [110, 94.8]].map(([x, y]) => dot(x, y, 0.8, wool)).join('')}
        ${pom}${line('M97.6 87.4q.6-1.6 2.2-2M101.4 90.6q1.6-.2 2-1.8M98.6 90.2l.8-.8', darker(wool, 0.18), 0.7)}
        ${fill(CUFF, wool)}${line('M84.2 106v4.4M87.8 104.6v4.4M91.4 103.6v4.4M95.6 103v4.2M100 102.8v4M104.4 103v4.2M108.6 103.6v4.4M112.2 104.6v4.4M115.8 106v4.4', darker(wool, 0.18), 0.8)}`;
    },
  },
  // Not in the list: the season puts it on (see dressForSeason).
  navidad: {
    covers: true, height: 8, isFixed: true,
    art: () => `${fill('M83 108Q81.4 92.6 95 88.6Q106.4 85.6 115.2 88.4Q122.6 91.2 124.2 99.4Q120.6 93.6 114.6 94.2Q117.8 100 117 108Z', '#d7263d')}${shade('#d7263d', 'M106 88Q120 87.6 124.2 99.4Q120.6 93.6 114.6 94.2Q117.8 100 117 108L111 104.8Q112 95 106 88Z')}
      ${line('M114.6 94.2Q110.6 95.4 108.4 99.6M97.4 90.6Q92 93.4 90.4 99', '#a51b2e', 1)}${gleam('#d7263d', 'M86.8 101.4Q87.8 94.8 93.6 91.8')}
      ${fill('M81.8 104.4Q84 101.2 87.4 102Q89.8 99.4 93.2 100.6Q96.4 98.6 100 100Q103.6 98.6 106.8 100.6Q110.2 99.4 112.6 102Q116 101.2 118.2 104.4Q119.4 108 118.2 111.8Q115 112 112.6 109.4Q109.6 110 107 107.8Q103.6 108.6 100 107.2Q96.4 108.6 93 107.8Q90.4 110 87.4 109.4Q85 112 81.8 111.8Q80.6 108 81.8 104.4Z', WHITE)}
      ${line('M86 107.6Q88.6 105.8 91 106.2M97 104.6Q100 103.6 103 104.6M109.4 106.2Q112 105.8 114.4 107.8', '#d8cfbf', 0.8)}${dot(124.2, 100, 3.7, WHITE)}${line('M122.4 101.8q1.8 1.4 3.6 0', '#d8cfbf', 0.8)}${dot(123, 98.8, 1, '#fff')}`,
  },
  // Nor this one, for New Year's Eve: a paper cone the colour of the night, with gold tinsel.
  nochevieja: {
    follows: true, height: 11, isFixed: true,
    art: () => `<g transform="rotate(7 100 103)">${line('M90.6 102.6Q83.4 108.4 85.2 119M109.4 102.6Q116.6 108.4 114.8 119', WHITE, 0.6)}${fill('M88.8 103L99 84.6Q100 83.4 101 84.6L111.2 103Q100 107 88.8 103Z', '#3f5fe0')}
      ${fill('M96.2 89.6L103.8 89.6L105.4 92.6L94.6 92.6ZM92.9 95.6L107.1 95.6L108.7 98.6L91.3 98.6Z', GOLD)}${shade('#3f5fe0', 'M100 83.8L101 84.6L111.2 103Q107.6 104.4 103.6 104.8Q104.4 94 100 83.8Z')}${gleam('#3f5fe0', 'M93.4 100.6L98 91.4', 1.1)}
      ${[[89.2, 103], [92.8, 104.3], [96.4, 105], [100, 105.2], [103.6, 105], [107.2, 104.3], [110.8, 103]].map(([x, y], i) => dot(x, y, 2.1, i % 2 ? '#ffe08a' : GOLD)).join('')}
      ${line('M100 84.4L95.6 82.8M100 84.4L97.6 80.8M100 84.4L100.4 80.2M100 84.4L103 81.2M100 84.4L104.6 83.2M100 84.4L96 86M100 84.4L104 86.4', '#ffd84d', 1.3)}${dot(100, 84.4, 1.5, '#fff1b8')}</g>`,
  },
  pescador: {
    covers: true, height: 1,
    art: (color) => `${fill('M86.4 105Q86.6 93.8 100 93.6Q113.4 93.8 113.6 105Z', color)}${shade(color, 'M107.4 94.6Q113.4 96.4 113.6 105L108 100.4Q109.4 97 107.4 94.6Z')}${gleam(color, 'M89.4 99.4Q90 96.4 93.6 95.4')}
        ${fill('M86.2 102Q100 98 113.8 102L121.6 112.4Q122.2 115 119.4 114.4Q100 107 80.6 114.4Q77.8 115 78.4 112.4Z', darker(color, isLight(color) ? 0.06 : 0.12))}${shade(color, 'M108.6 100.6L113.8 102L121.6 112.4Q122.2 115 119.4 114.4L109.8 111Z')}
        ${line('M86.2 102Q100 98 113.8 102', edge(color), 1)}${dashes('M83.4 106.4Q100 101 116.6 106.4M80.8 110.4Q100 104 119.2 110.4', lighter(color, 0.36), 0.5)}${dot(91, 98.8, 0.7, edge(color))}${dot(93.4, 98.2, 0.7, edge(color))}`,
  },
  vaquero: {
    covers: true, height: 5,
    art: (color) => `<g transform="translate(0 2)">${fill('M87.6 105Q86.8 88 93.6 86.6Q97.4 86 100 89Q102.6 86 106.4 86.6Q113.2 88 112.4 105Z', color)}${shade(color, 'M100 89Q102.6 86 106.4 86.6Q113.2 88 112.4 105H106.6Q108.4 95 100 89Z')}${line('M100 89.4Q99.4 93 100 96.6M91.8 89.6Q93.8 91.6 94.2 95', edge(color), 0.9)}${gleam(color, 'M90 97Q89.8 91.6 91.6 89.4', 1.4)}
        ${fill('M87.5 98.6Q100 101.4 112.5 98.6L112.4 104Q100 106.4 87.6 104Z', darker(color, 0.3))}${line('M88 100.2Q100 102.8 112 100.2', '#fff', 0.5, 'opacity=".28"')}${star(100, 102.2, 0.58, '#ffe08a')}
        ${fill('M71 98.6Q70.4 96.4 72.8 97Q80 104.4 100 104.6Q120 104.4 127.2 97Q129.6 96.4 129 98.6Q123.6 110.8 100 110.6Q76.4 110.8 71 98.6Z', color)}${shade(color, 'M108 104.2Q121.6 102.8 127.2 97Q129.6 96.4 129 98.6Q124.6 108.6 107.4 110.4Z')}${dashes('M73.6 99.6Q81 108.4 100 108.6Q119 108.4 126.4 99.6', lighter(color, 0.38), 0.7)}</g>`,
  },
  bandana: {
    covers: true,
    art: (color) => `${fill('M84.6 108.6Q77.6 109.6 75.4 115.4Q79.6 114.8 80.2 119.6Q84.8 116.4 86 110.4Z', darker(color, 0.22))}${line('M83.8 110.6Q80 112 78.4 114.6', edge(color), 0.7)}
      ${fill('M82.8 113.4Q80.8 95.4 100 95Q119.2 95.4 117.2 113.4Q109 105 100 104.8Q91 105 82.8 113.4Z', color)}${shade(color, 'M108 96.2Q119 98.4 117.2 113.4L111 108.2Q112.8 101.4 108 96.2Z')}
      ${[[88.4, 103.4], [100, 100.4], [111.6, 103.4]].map(([x, y]) => `<g transform="translate(${x} ${y})">${line('M0-2.2Q2 0 0 2.2Q-2 0 0-2.2Z', contrast(color), 0.7)}${dot(0, 0, 0.5, contrast(color))}</g>`).join('')}${[[93.8, 98], [106.2, 98], [94.4, 103.2], [105.6, 103.2], [84.8, 108.6], [115.2, 108.6]].map(([x, y]) => dot(x, y, 0.75, contrast(color))).join('')}
      ${line('M84.4 111.6Q91.6 106 100 105.8Q108.4 106 115.6 111.6', contrast(color), 0.7, 'opacity=".8"')}`,
  },
  cinta: {
    wraps: true,
    art: (color) => `${fill('M83.8 113Q100 106.4 116.2 113L116.2 106.8Q100 100.8 83.8 106.8Z', color)}${shade(color, 'M108.6 103.6L116.2 106.8V113L108.6 110Z')}${gleam(color, 'M85.8 107.8Q90.6 105.6 95.6 104.8', 1.2)}
    ${line('M84.2 108.4Q100 102.4 115.8 108.4M84.2 111.6Q100 105.4 115.8 111.6', contrast(color), 0.7, 'opacity=".75"')}${line('M98 107h4', contrast(color), 0.9)}${line('M97.6 105.7v2.6M102.4 105.7v2.6', contrast(color), 1.3)}`,
  },
  diadema: {
    // It narrows down to the ears, where it goes in behind them.
    art: (color, _hair, drop) => `${fill(`M82.8 119Q79.4 ${97 + drop} 100 ${96.6 + drop}Q120.6 ${97 + drop} 117.2 119Q117.4 ${101.6 + drop} 100 ${101.4 + drop}Q82.6 ${101.6 + drop} 82.8 119Z`, color)}${line(`M86 ${103.6 + drop}Q89.6 ${99 + drop} 97 ${98.4 + drop}`, '#fff', 0.9, 'opacity=".5"')}
      ${line(`M105 ${100.4 + drop}Q113.4 ${101.6 + drop} 116.2 ${110 + drop}`, edge(color), 0.8)}${[[92.8, 98.8], [100, 98.9], [107.2, 98.8]].map(([x, y]) => dot(x, Number((y + drop + (x === 100 ? 0 : 0.7)).toFixed(1)), 1.1, WHITE)).join('')}`,
  },
  lazo: {
    follows: true,
    art: (color) => {
      const dark = edge(color);
      const loop = `${fill('M0 0Q-3-6.8-8.6-6.6Q-11.8-5.8-10.8 0Q-11.8 5.6-8.6 6.2Q-3 6.2 0 0Z', color)}${fill('M0 0Q-5 3.8-10.9 1.4Q-11.4 5.6-8.6 6.2Q-3 6.2 0 0Z', '#000', 'opacity=".12"')}${line('M-2 0Q-5.6-2.6-8-2.4M-2 .4Q-5.6 2.6-7.6 2.6', dark, 0.8)}`;
      return `<g transform="translate(110 100.4) rotate(20) scale(.92)">${fill('M-1 1Q-5 6-5.4 11.4L-2.4 9.8L-.4 12Q1 6 .6 1ZM1 1Q5 6 6.4 10.6L3.4 9.8L2 12.4Q-.4 6 .4 1Z', darker(color, 0.24))}${loop}<g transform="scale(-1 1)">${loop}</g>${line('M-9.4-3.6Q-8.6-5.2-6.6-5.2', '#fff', 0.9, 'opacity=".5"')}<rect x="-2.3" y="-2.7" width="4.6" height="5.4" rx="1.7" fill="${darker(color, 0.14)}" />${line('M-.6-1.4v2.8M.8-1.4v2.8', dark, 0.6)}</g>`;
    },
  },
  mariposas: {
    art: (color) => {
      const clip = (x: number, y: number, turn: number, tone: string): string => {
        const wing = `${fill('M0 0Q-1-4.2-4-3.8Q-5.8-2.8-4-.2Q-5.2 2.6-2.8 3Q-.6 3 0 0Z', tone)}${fill('M-1.4-1.2Q-2.4-2.8-3.6-2.6Q-4-1.4-1.4-1.2Z', '#fff', 'opacity=".45"')}${line('M-.6.6Q-1.8 1.4-2.8 1.4', edge(tone), 0.5)}`;
        return `<g transform="translate(${x} ${y}) rotate(${turn})">${wing}<g transform="scale(-1 1)">${wing}</g>${line('M0-2V2.2', WHITE, 1)}${line('M-.2-2.2L-1.2-3.8M.2-2.2L1.2-3.8', WHITE, 0.5)}</g>`;
      };
      const other = lighter(color, isLight(color) ? 0 : 0.42);
      return clip(86.4, 107.6, -38, color) + clip(91.8, 101.4, -20, other) + clip(108.2, 101.4, 20, color) + clip(113.6, 107.6, 38, other);
    },
  },
  orejas: {
    follows: true,
    art: (color) => line('M84.6 109Q86.4 98.6 100 98.4Q113.6 98.6 115.4 109', edge(color), 1.9)
      + both(`<path d="M84.2 104.4L83.8 91Q84.2 89.6 85.6 90.4L96.4 98.4Q89.6 99 84.2 104.4Z" fill="${color}" stroke="${color}" stroke-linejoin="round" />${fill('M86 100.8L85.6 93.4L92.4 98.2Q88.4 98.8 86 100.8Z', PINK)}${line('M86.6 99.8L87.6 97.2M88.6 98.9L89 97.4', '#fff', 0.5, 'opacity=".7"')}`),
  },
  conejo: {
    follows: true, height: 10,
    art: (color) => `${line('M84.6 109Q86.4 98.6 100 98.4Q113.6 98.6 115.4 109', edge(color), 1.9)}
      ${fill('M88.8 101Q83.4 92.4 85.4 86.2Q87.6 82.4 91 84.8Q95.4 90 95.6 98.6Q92 99 88.8 101Z', color)}${fill('M90 97.8Q86.4 91.6 87.6 87.6Q89 86 90.6 88Q93 92 93.2 97Q91.6 97 90 97.8Z', PINK)}
      ${fill('M104.4 98.6Q104.4 90.6 108.6 86.4Q113.4 83 119 86.6Q124 90.8 122.8 96.6Q121 99.6 118.8 96.6Q116.4 91.4 113.2 92.4Q111 94.8 111.4 101Q108 99 104.4 98.6Z', color)}${fill('M106.8 97.2Q107.4 91.4 110.2 88.8Q113 87 116 88.8Q111.2 89.4 109.6 97.6Z', PINK)}${line('M113.2 92.4Q114.6 89.8 118.4 89.6', edge(color), 0.8)}`,
  },
  cascos: {
    height: 1,
    // The band rests on the hair: lower when it is flat, or there is none.
    art: (color, _hair, drop) => {
      const dark = darker(color, 0.3);
      const y = 93.4 + drop * 1.5;
      return `${line(`M82.4 116Q80.4 ${y + 0.2} 100 ${y}Q119.6 ${y + 0.2} 117.6 116`, dark, 3.6)}${line(`M90 ${y + 2.2}Q94.6 ${y + 0.2} 100 ${y}Q105.4 ${y + 0.2} 110 ${y + 2.2}`, color, 2)}${line(`M85.4 ${y + 8.2 - drop * 0.4}Q87 ${y + 4.4} 90 ${y + 2.6}`, '#fff', 0.9, 'opacity=".5"')}
        ${both(`<rect x="82" y="112.4" width="4.4" height="13.2" rx="2.2" fill="#22252d" /><rect x="76.6" y="111.6" width="7" height="14.8" rx="3.4" fill="${color}" /><rect x="76.6" y="119" width="7" height="7.4" rx="3.4" fill="#000" opacity=".12" />${dot(79.6, 119, 1.7, dark)}${line('M78.4 114.4v2', '#fff', 1, 'opacity=".55"')}`)}`;
    },
  },
  corona: {
    follows: true, height: 8, isFixed: true,
    art: () => `<path d="M87.8 103L85.6 91.4L92.6 96.4L100 87.6L107.4 96.4L114.4 91.4L112.2 103Q100 99.2 87.8 103Z" fill="${GOLD}" stroke="${GOLD}" stroke-linejoin="round" />${fill('M100 87.6L107.4 96.4L114.4 91.4L112.2 103Q106.6 101.2 102.6 100.8Q105.4 95 100 87.6Z', '#c98f14', 'opacity=".34"')}
      ${line('M88 101.4Q100 97.6 112 101.4', '#c98f14', 1.3)}${line('M88.2 99.4L87.4 94.2M94.4 96.8L98.6 91.8', '#fff0b8', 0.8)}${fill('M100 93.2L102 96L100 98.8L98 96Z', '#e5345e')}${fill('M100 93.2L98 96H100Z', '#ff9db4')}
      ${both(`${dot(92.2, 99, 1.3, '#3f97de')}${dot(91.8, 98.6, 0.4, '#d5ecff')}`)}${[[85.6, 91], [100, 87.2], [114.4, 91]].map(([x, y]) => dot(x, y, 1.5, '#ffe591') + dot(x - 0.4, y - 0.4, 0.5, '#fff')).join('')}`,
  },
  panuelo: {
    art: (color) => `
    ${fill('M83.4 128Q77 140 81.6 147.4Q100 156 118.4 147.4Q123 140 116.6 128Q100 143 83.4 128Z', darker(color, isLight(color) ? 0.08 : 0.15))}
    <path fill-rule="evenodd" d="M100 97Q119.6 97.4 119 119Q118.6 133 109 138.6Q100 142.6 91 138.6Q81.4 133 81 119Q80.4 97.4 100 97ZM100 106.4Q87.2 106.6 87.2 119.4Q87.6 132.6 100 133.4Q112.4 132.6 112.8 119.4Q112.8 106.6 100 106.4Z" fill="${color}" />
    ${shade(color, 'M108.4 98.4Q119.4 101.8 119 119Q118.6 133 109 138.6L106.6 131.8Q112.6 128.6 112.8 119.4Q112.8 111 108 108Z')}${gleam(color, 'M84.4 112Q86 103.4 92.6 100.4')}
    ${line('M86 135Q98 146.6 116.6 140.4M84.2 141.6Q94 149 107 148M90 137Q88.4 131.6 85 127.4M112.6 134.6Q116 129 116.8 121.4M96.4 98.6Q104 98.4 109.8 102.6', edge(color), 0.9)}`,
  },
  // Its cloth crosses over the forehead.
  turbante: {
    covers: true, height: 6,
    art: (color) => `${fill('M83 111.6Q76.4 98 86.4 91.6Q100 83.6 113.6 91.6Q123.6 98 117 111.6Q109.4 104.8 100 103.8Q90.6 104.8 83 111.6Z', color)}${shade(color, 'M107.6 88.8Q123.6 93.6 117 111.6Q113 107.8 108.4 105.8Q115.6 97 107.6 88.8Z')}
      ${line('M100 103.6Q92.6 97.6 82.4 105.8M100 100.2Q92 93 80.8 100M100 96.8Q93.4 89.6 83.6 94.2M100 103.6Q107.4 97.6 117.6 105.8M100 100.2Q108 93 119.2 100M100 96.8Q106.6 89.6 116.4 94.2', edge(color), 1)}${fill('M96.4 103.9L100 94.4L103.6 103.9Q100 103.4 96.4 103.9Z', darker(color, isLight(color) ? 0.1 : 0.18))}
      ${gleam(color, 'M84.4 96.6Q88 92 94 90.4', 1.5)}`,
  },
  boina: {
    covers: true, height: 5,
    art: (color) => `${fill('M83 108.6Q77 97.8 87.6 93Q99.4 88 113.6 91.8Q124.4 95.8 120.6 104.4Q118.8 108.8 113.4 107.6Q100 102.6 87.4 108.6Q84.4 109.8 83 108.6Z', color)}${shade(color, 'M112 91.4Q124.4 95.8 120.6 104.4Q118.8 108.8 113.4 107.6L106.8 105.6Q118.6 102.4 112 91.4Z')}
      ${line('M101 91.2L102.4 88', color, 1.6)}${line('M86.4 104.4Q92 100 100 99.6M108.6 100.4Q113 101.2 116.2 103.4', edge(color), 0.8)}${gleam(color, 'M85.8 98.8Q89 95.2 95.4 93.6')}${line('M84.4 110.4Q100 103.4 115.6 110.2', darker(color, 0.3), 1.9)}`,
  },
  // The ribbon takes the colour.
  paja: {
    covers: true, height: 1,
    art: (color) => `${fill('M87.4 105Q86 93 100 92.8Q114 93 112.6 105Z', STRAW)}${fill('M107 93.8Q114 96 112.6 105H107.6Q110 98.4 107 93.8Z', '#a9782f', 'opacity=".28"')}${line('M88.6 97.4Q100 94.4 111.4 97.4M93 94.4L92 99M97.6 93.4L97.2 98.4M102.4 93.4L102.8 98.4M107 94.4L108 99', '#c79c50', 0.6)}
      ${fill('M87.2 100Q100 97.2 112.8 100L112.8 105Q100 102 87.2 105Z', color)}${line('M88 101.2Q100 98.6 112 101.2', '#fff', 0.5, 'opacity=".4"')}
      ${fill('M74.4 107Q75.4 102.8 86.4 102.4Q100 100.6 113.6 102.4Q124.6 102.8 125.6 107Q124.4 113.4 113.4 110.4Q100 105.6 86.6 110.4Q75.6 113.4 74.4 107Z', STRAW)}${fill('M113.6 102.4Q124.6 102.8 125.6 107Q124.4 113.4 113.4 110.4L108.8 108.9Q116.6 107 113.6 102.4Z', '#a9782f', 'opacity=".24"')}
      ${line('M78 108.6Q82 105 88 105Q100 102.8 112 105Q118 105 122 108.6M80.6 104.8L79.6 108.8M86.8 103.8L85.8 108.6M93.6 103L93 107M100 102.8V106.4M106.4 103L107 107M113.2 103.8L114.2 108.6M119.4 104.8L120.4 108.8', '#c79c50', 0.6)}`,
  },
  chistera: {
    covers: true, height: 11,
    art: (color) => `${fill('M88.8 105L86.6 86.6Q100 83 113.4 86.6L111.2 105Q100 107 88.8 105Z', color)}${shade(color, 'M106 84.8L113.4 86.6L111.2 105L105.4 105.8Z')}${fill('M86.6 86.6Q100 82.4 113.4 86.6Q100 90.6 86.6 86.6Z', lighter(color, 0.16))}${gleam(color, 'M90.6 97L89.6 90.4', 1.6)}
      ${fill('M88 98.4Q100 101.4 112 98.4L111.2 105Q100 107 88.8 105Z', contrast(color))}${fill('M107 99.6L112 98.4L111.2 105L106.4 105.8Z', '#000', 'opacity=".12"')}
      ${fill('M78.6 103.2Q79.8 100.6 83.4 102.2Q100 107.6 116.6 102.2Q120.2 100.6 121.4 103.2Q119 110.4 100 110.6Q81 110.4 78.6 103.2Z', color)}${shade(color, 'M108.6 104.6L116.6 102.2Q120.2 100.6 121.4 103.2Q119.4 109.2 107.4 110.3Z')}${line('M81.4 103.8Q88 107.6 98 107.8', isLight(color) ? darker(color, 0.12) : lighter(color, 0.26), 0.8)}`,
  },
  // A paper cone, with its elastic.
  cumple: {
    follows: true, height: 10,
    art: (color) => `${line('M90.6 102.6Q83.4 108.4 85.2 119M109.4 102.6Q116.6 108.4 114.8 119', WHITE, 0.6)}${fill('M89.8 102.8L99 85.4Q100 84.2 101 85.4L110.2 102.8Q100 106.6 89.8 102.8Z', color)}
      ${fill('M94.6 93.8L105.6 94L107.6 97.8L92.4 97.6ZM90.6 101.2L89.8 102.8Q100 106.6 110.2 102.8L109.4 101.2Q100 104.6 90.6 101.2Z', contrast(color))}${[[100, 91.2], [95.4, 100], [104.6, 100.2]].map(([x, y]) => dot(x, y, 1.1, contrast(color))).join('')}
      ${shade(color, 'M100 84.6L101 85.4L110.2 102.8Q107 104 103.4 104.4Q104 94 100 84.6Z')}${line('M100 85.4L96.8 83.8M100 85.4L98.6 82.4M100 85.4L101.4 82.4M100 85.4L103.2 83.8M100 85.4L97 86.2M100 85.4L103 86.2', '#ffcf3f', 1.1)}`,
  },
  // Flowers of its colour and others beside, on a wreath of leaves.
  flores: {
    wraps: true, height: 1,
    art: (color) => {
      const [leaves, light] = ['#5f9e5c', '#86bd78'];
      const other = isLight(color) ? '#ef8fa6' : CREAM;
      return `${line('M83.8 109.6Q87.6 100.8 100 100.4Q112.4 100.8 116.2 109.6', leaves, 1.6)}${both(fill('M88.6 103.6Q84.4 101.8 82.4 104.4Q85.6 107.2 88.6 103.6ZM95 100.8Q92 97.2 88.8 98.6Q90.8 102.4 95 100.8Z', light))}${fill('M100 99.6Q98.8 95.6 100 94Q101.2 95.6 100 99.6Z', light)}
        ${bloom(84.8, 108, 0.72, other, leaves)}${bloom(115.2, 108, 0.72, other, leaves)}${bloom(91.2, 102.6, 0.86, color, leaves)}${bloom(108.8, 102.6, 0.86, color, leaves)}${bloom(100, 100.4, 1, isLight(color) ? color : other, leaves)}${isLight(color) ? '' : dot(100, 100.4, 1.5, color)}`;
    },
  },
  aureola: {
    follows: true, height: 9, isFixed: true,
    art: () => `<ellipse cx="100" cy="88.6" rx="11.4" ry="3.6" fill="none" stroke="#ffe48a" stroke-width="4.6" opacity=".35" /><ellipse cx="100" cy="88.6" rx="11.4" ry="3.6" fill="none" stroke="#f6c62f" stroke-width="2.3" />${line('M89.6 87.4Q92.6 85.4 99 85.1', '#fff6cf', 0.9)}`,
  },
  vikingo: {
    covers: true, height: 3, isFixed: true,
    art: () => `${both(`${fill('M86.6 105.4Q76.4 105.6 73.2 98.6Q71.6 94 74.2 88.6Q76.2 95.8 81.4 97.6Q84.6 98.6 87.6 98.4Z', '#f3e7cd')}${line('M75.2 95.6l2.4-1M77.2 99l2.4-1.8M80.6 101.4l1.6-2.4', '#cdb98f', 0.8)}${line('M85.4 98.4Q84.2 101.8 85.6 105.4', '#a9762c', 2)}`)}
      ${fill('M83.4 110Q81.6 91.6 100 90.6Q118.4 91.6 116.6 110Q100 103.6 83.4 110Z', STEEL)}${fill('M107.4 91.8Q118.6 95.6 116.6 110L110.6 107.8Q113.4 98.8 107.4 91.8Z', '#000', 'opacity=".14"')}${line('M87.4 101.6Q88.4 96.2 93.4 93.4', '#fff', 1.6, 'opacity=".5"')}
      ${fill('M97.6 90.7H102.4L102 104.4H98Z', '#c9973f')}${fill('M82.8 110.6Q100 103 117.2 110.6L117 106.4Q100 99.2 83 106.4Z', '#c9973f')}${line('M84 107.2Q92 103.6 100 103.4', '#f1cd7f', 0.7)}${[[86.4, 107.4], [93, 105.2], [100, 104.6], [107, 105.2], [113.6, 107.4], [100, 94.4], [100, 99.2]].map(([x, y]) => dot(x, y, 0.8, '#8a5f1e')).join('')}`,
  },
};

export const coversHair = (kind: string): boolean => !!HEADWEAR[kind]?.covers;
export const hasHeadColor = (kind: string): boolean => !!HEADWEAR[kind] && !HEADWEAR[kind].isFixed;

// `sit` is how far up the hair carries it (character-hair.ts). Into the biggest hair it sinks a little, or it would leave the
// frame of the editor; the tall ones, more.
const carried = (sit: number, height: number): number => Math.min(sit, height > 8 ? 4 : 7);

// `isBulky`: hair that comes down over the ears is thick at the sides, and a hat over it opens up to hold it.
export function headwear(kind: string, color: string, hair: string, sit: number, isBulky = false): string {
  const it = HEADWEAR[kind];
  if (!it) return '';
  const drawn = it.art(color, hair, Math.max(0, -sit));
  if ((it.covers || it.wraps) && isBulky) return `<g transform="matrix(1.08 0 0 1 -8 0)">${drawn}</g>`;
  return it.follows && sit ? `<g transform="translate(0 ${-carried(sit, it.height ?? 0)})">${drawn}</g>` : drawn;
}

// How far the top of the head is from where it is with the original hair.
export const topOf = (kind: string, rise: number, sit: number): number => {
  const { covers, follows, height = 0 } = HEADWEAR[kind] ?? {};
  return covers || kind === 'panuelo' ? height : Math.max(rise, height + (follows ? carried(sit, height) : 0));
};
