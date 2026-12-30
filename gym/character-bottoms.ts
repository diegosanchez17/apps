// What the characters wear from the waist down, shoes apart.

import { bloom, both, bow, contrast, CREAM, darker, dashes, dot, edge, fill, gleam, isDark, isLight, lighter, line, shade, star, STITCH, tropical } from './character-cloth';
import { mix } from '../shared/color';

export interface Bottom {
  // How much of the leg shows; the socks and the shoes go over it, and the garment over everything.
  legs?: 'bajo' | 'todo';
  // Long and wide: it falls over the shoes, boots included.
  isLong?: boolean;
  // Down over the shaft of the boots, which go on being seen under the hem.
  isMidi?: boolean;
  // One piece over both legs: it goes with the hips when the legs move on their own.
  isSkirt?: boolean;
  art(color: string, skin: string): string;
}

const deep = (color: string, amount = 0.16): string => (isDark(color) ? lighter(color, 0.08) : darker(color, amount));

// Trouser legs from the waist: `outer` and `inner` are the edges of the right hem.
const trousers = (color: string, outer: number, inner: number, hem: number): string =>
  fill(`M80.2 191H119.8L122 205L${outer} ${hem}H${inner}L100 210L${200 - inner} ${hem}H${200 - outer}L78 205Z`, color);
// Each leg turns away from the light on its right, and bends at the knee.
const drape = (color: string, outer: number, inner: number, hem: number, hasFolds = true): string =>
  `${shade(color, `M100 210L${200 - inner} ${hem - 0.4}H${(200 - inner - 4.6).toFixed(1)}Q96.6 222 95 204Z`)}${shade(color, `M119.4 196L121.8 205L${outer - 0.3} ${hem - 0.4}H${outer - 5}Q118.6 220 115.4 196Z`)}
      ${gleam(color, `M83.6 203Q82.2 209 82.4 ${hem - 21}`, 2)}${hasFolds ? line('M85.4 221.4q4.4 2 8.4-.6M107.4 221.4q4 2 8-.6', edge(color), 1, 'opacity=".85"') : ''}`;
const shortDrape = (color: string, hem: number): string =>
  `${shade(color, `M100 207L98.5 ${hem}H93.6Q95.6 208 95 201Z`)}${shade(color, `M119.4 198L120.8 198L122.4 ${hem}H117.4Q117 206 115.4 198Z`)}${gleam(color, `M83.6 200.6Q82.4 204 82.2 ${hem - 6}`, 1.8)}`;
export const waistband = (color: string, y = 190.4): string => `<rect x="80" y="${y}" width="40" height="4.8" rx="1.4" fill="${color}" />`;
const fly = (color: string): string => line('M100 195.4V209M100 203Q103.6 202.4 103.8 195.6', color, 0.9);
const drawstring = (color: string): string => `${line('M98 195v7M102 195v5.4', color, 1.2)}${line('M98 202v1.2M102 200.6v1.2', color, 1.9)}`;
const denim = (color: string): string => `${waistband(deep(color, 0.12))}${fly(edge(color))}
      ${both(`${line('M81.4 201.6Q88.4 201.4 89.6 195.6', edge(color), 1.1)}${dashes('M81.2 203Q89.6 202.8 91 195.8')}`)}${dot(100, 192.8, 1.3, STITCH)}
      ${both(`<rect x="85" y="189.8" width="1.7" height="5.8" rx=".6" fill="${isDark(color) ? lighter(color, 0.16) : darker(color, 0.26)}" />`)}`;
// Denim worn pale on the thighs.
const worn = (color: string): string => (isLight(color) ? '' : `<ellipse cx="88.6" cy="212" rx="3.4" ry="7.4" fill="${lighter(color, 0.4)}" opacity=".32" /><ellipse cx="110.4" cy="212" rx="3.4" ry="7.4" fill="${lighter(color, 0.4)}" opacity=".32" />`)
  + both(line('M82.6 208.4l5.6 1.6M82.6 211.6l4.6.6', isLight(color) ? edge(color) : lighter(color, 0.3), 0.9));

const BELT = `<rect x="79.6" y="194.4" width="40.8" height="5.2" rx="1.4" fill="#2a2020" /><g fill="#d7dbe3">${[83, 87.4, 91.8, 108.2, 112.6, 117].map((x) => `<circle cx="${x}" cy="197" r=".95" />`).join('')}<rect x="95.8" y="193.6" width="8.4" height="6.8" rx="1.6" /></g><rect x="97.8" y="195.4" width="4.4" height="3.2" rx=".8" fill="#2a2020" />`;

const SPOT = 'M-4.6-.8Q-3.4-3.8 0-2.8Q4.4-3.8 4.2-.4Q5.8 2.2 2 2.8Q-.8 1.8-2.6 3Q-6 2.4-4.6-.8Z';
const spots = (color: string, at: number[][]): string => `<g fill="${color}">${at.map(([x, y, size, turn]) => `<path transform="translate(${x} ${y}) rotate(${turn}) scale(${size})" d="${SPOT}" />`).join('')}</g>`;

export const BOTTOMS: Record<string, Bottom> = {
  bolsillos: {
    legs: 'bajo',
    art: (color) => {
      // The original olive ones keep their exact shades.
      const [hem, pocket, flap] = color === '#6b7a3a' ? ['#55622c', '#5d6a31', '#4b5727'] : [deep(color, 0.2), deep(color, 0.12), isDark(color) ? lighter(color, 0.16) : darker(color, 0.3)];
      return `<path d="M79 198H121L123 223H101.6L100 207L98.4 223H77Z" fill="${color}" />
      ${shortDrape(color, 222)}
      <rect x="76.5" y="220" width="23" height="5.5" rx="1.5" fill="${hem}" />
      <rect x="100.5" y="220" width="23" height="5.5" rx="1.5" fill="${hem}" />
      <rect x="77.5" y="207" width="10" height="11" rx="1.5" fill="${pocket}" /><rect x="77" y="206" width="11" height="3.5" rx="1" fill="${flap}" />
      <rect x="112.5" y="207" width="10" height="11" rx="1.5" fill="${pocket}" /><rect x="112" y="206" width="11" height="3.5" rx="1" fill="${flap}" />
      <path d="M82.5 211v6M117.5 211v6M100 199v7" stroke="${flap}" stroke-width="1" />${dot(82.5, 207.8, 0.8, pocket)}${dot(117.5, 207.8, 0.8, pocket)}`;
    },
  },
  corto: {
    legs: 'todo', art: (c) => `${fill('M81 197H119L120.6 214.5H101.4L100 207L98.6 214.5H79.4Z', c)}${shortDrape(c, 214)}
      ${both(fill('M79 197H82.4L80.8 214.5H77.4Z', contrast(c)))}${line('M81.2 212.6h17.2M101.6 212.6h17.2M100 199v7', edge(c), 1.1)}${drawstring(contrast(c))}`,
  },
  mallas: {
    art: (c) => `${fill('M80 196H120L115.6 232.5H105.4L100 209L94.6 232.5H84.4Z', c)}${both(fill('M80 196H83.4Q90 210 88.4 232.5H84.4Z', deep(c, 0.18)))}
      ${shade(c, 'M100 209L94.6 232H91.6Q95 218 94 200Z')}${shade(c, 'M120 197L115.6 232H112.6Q116 214 115.6 197Z')}${line('M85.4 230.6h8.4M106.2 230.6h8.4', edge(c), 1.4)}${both(line('M83.4 196.4Q90 210 88.4 231', edge(c), 0.9))}
      ${gleam(c, 'M91.4 203Q92.6 210 91.6 219M106 212Q107 216 106.8 222', 1.7)}${line('M108.6 201.4l1.8-1.7 1.8 1.7', contrast(c), 1.2)}`,
  },

  // --- Now ---
  cargo: {
    isLong: true,
    art: (c) => `${trousers(c, 124, 102.4, 238)}${drape(c, 124, 102.4, 238, false)}${waistband(deep(c))}${fly(edge(c))}
      ${both(`<rect x="76.4" y="213" width="11" height="13" rx="1.6" fill="${deep(c, 0.11)}" />${line('M81.9 217v8', edge(c), 0.9)}<rect x="75.8" y="212" width="12.2" height="4" rx="1.2" fill="${isDark(c) ? lighter(c, 0.16) : darker(c, 0.26)}" />${dot(81.9, 214, 0.8, c)}
      <rect x="76.4" y="236" width="21" height="5" rx="2.4" fill="${deep(c, 0.2)}" />${line('M91.4 229l4-2.4M80 231l4 1.6M82 200.4Q87.6 200 88.6 195.4', edge(c), 1)}`)}`,
  },
  jogger: {
    isLong: true,
    art: (c) => `${trousers(c, 118.6, 104.6, 234)}${drape(c, 118.6, 104.6, 234)}${waistband(deep(c, 0.14))}${line('M83 191.6v2.4M87 191.6v2.4M91 191.6v2.4M95 191.6v2.4M105 191.6v2.4M109 191.6v2.4M113 191.6v2.4M117 191.6v2.4', edge(c), 0.7)}
      ${both(`<rect x="82.6" y="231.6" width="12.6" height="6.4" rx="2" fill="${deep(c, 0.2)}" />${line('M85.4 233.2v3.2M88.9 233.2v3.2M92.4 233.2v3.2', edge(c), 0.7)}${line('M82 197L80.8 207', edge(c), 1.3)}`)}
      ${drawstring(contrast(c))}${line('M100 204v6', edge(c), 1)}${star(112, 208, 0.6, contrast(c))}`,
  },
  ciclista: {
    legs: 'todo', art: (c) => `${fill('M80.4 191H119.6L120.6 203L117 221H103.6L100 209L96.4 221H83L79.4 203Z', c)}${both(fill('M80 197H83.4Q88 208 86.6 221H83L79.4 203Z', deep(c, 0.18)))}
      ${shade(c, 'M100 209L96.4 220.6H92.6Q95.4 212 94.6 201Z')}${shade(c, 'M119.8 197L120.4 203L116.8 220.6H113.4Q116.6 210 115.6 197Z')}${waistband(deep(c))}
      ${both(line('M83.2 219.2H96', edge(c), 1.4))}${both(line('M83.4 197Q88 208 86.6 218', contrast(c), 1, 'opacity=".8"'))}${gleam(c, 'M91 202Q92 208 91.2 214M105.6 210V215')}`,
  },
  camuflaje: {
    isLong: true,
    art: (c) => `${trousers(c, 122.6, 102.8, 236)}${spots(isDark(c) ? lighter(c, 0.24) : darker(c, 0.34), [[85, 201, 1, 10], [93.4, 214, 0.86, 70], [83.4, 219, 0.92, -20], [90, 230.6, 0.96, 8], [108, 200.6, 0.96, -14], [115.4, 211, 1, 60], [108, 221, 0.9, 12], [115.6, 230, 1, -10]])}
      ${spots(lighter(c, isLight(c) ? 0.6 : 0.28), [[93, 203.6, 0.66, 40], [84.4, 210.6, 0.78, 0], [91.6, 222, 0.8, 24], [83, 229.4, 0.6, 80], [115.6, 201.6, 0.66, 0], [107.6, 211.6, 0.72, 80], [116.4, 220.6, 0.72, 16], [107.6, 230.6, 0.7, 60]])}
      ${spots(isDark(c) ? '#5b5140' : mix(c, '#4a3a28', 0.42), [[88.4, 208, 0.46, 0], [87, 225, 0.5, 40], [95, 227.6, 0.4, 0], [111, 206, 0.46, 60], [112, 225.6, 0.5, 0], [104.4, 226, 0.36, 90]])}
      ${drape(c, 122.6, 102.8, 236, false)}${waistband(deep(c))}${fly(edge(c))}${both(`<rect x="77.2" y="233.6" width="20.2" height="5" rx="2.2" fill="${deep(c, 0.26)}" />`)}`,
  },
  rotos: {
    isLong: true,
    // The knee shows through one leg and the thigh through the other, under the threads that are left.
    art: (c, skin) => `${trousers(c, 120, 103.8, 238)}${drape(c, 120, 103.8, 238, false)}${denim(c)}${both(dashes('M81.2 236.2H95.6'))}
      ${fill('M82.6 215.4Q88 213 94.4 215L95 221Q88.6 223.4 82.6 221.6Z', darker(skin, 0.1))}${fill('M83.4 216.6Q88 214.6 93.8 216.4L94.4 221Q88.6 222.8 83.4 221.4Z', skin)}${line('M82.6 217.4Q88.6 216.6 94.6 217.2M82.8 219.4Q88.6 220.4 94.8 219.2', '#f1f3f7', 0.8)}
      ${fill('M107.6 206.4Q112 204.8 116.4 206.2L116.6 210Q112 211.4 107.8 210.2Z', skin)}${line('M107.4 208.2Q112 207.6 116.6 208M82.6 215.4l-1.6-.8M95 215l1.4-.8M82.6 221.8l-1.4 1M107.4 206.4l-1.2-.6M116.6 210.2l1.2.8', '#f1f3f7', 0.8)}
      ${fill('M106.6 224.4Q110.4 223.2 114 224.2L114 226.8Q110 227.8 106.8 226.8Z', lighter(c, 0.55))}`,
  },
  cruzadas: {
    // High in the waist, where two bands cross, and with a pocket at the side.
    art: (c) => `${fill('M80.4 188H119.6L120.4 199L115.6 232.5H105.4L100 209L94.6 232.5H84.4L79.6 199Z', c)}${shade(c, 'M100 209L94.6 232H91.6Q95 218 94 200Z')}${shade(c, 'M120.2 197L115.6 232H112.6Q116 214 115.6 197Z')}
      ${fill('M80.4 187.6H88L120 197.4L120.4 202.4Q100 200 80.4 187.6Z', deep(c, 0.12))}${fill('M119.6 187.6H112L80 197.4L79.6 202.4Q100 200 119.6 187.6Z', deep(c, 0.2))}${line('M112 187.8L80 197.6M119.4 187.8Q100 200 79.8 202.4M88 187.8L99 191.4', edge(c), 0.9)}
      ${both(`${line('M84.6 204.6Q89.4 208 88.6 216.6L83 218.4', edge(c), 1)}${line('M90 219Q89.4 226 90.2 231.4', edge(c), 0.8, 'opacity=".7"')}`)}${line('M85.4 230.6h8.4M106.2 230.6h8.4', edge(c), 1.4)}${gleam(c, 'M91.6 205Q93 212 92 220M106.4 212Q107.4 217 107.2 223', 1.8)}`,
  },
  padel: {
    legs: 'todo', isSkirt: true,
    // A sports skirt, open at the side over its shorts.
    art: (c) => {
      const ink = contrast(c);
      return `${both(fill('M82 206H98.8L97.8 218.6H80.6Z', isDark(c) ? lighter(c, 0.14) : darker(c, 0.26)))}${both(line('M81.4 217H97.6', ink, 0.8, 'opacity=".7"'))}${fill('M80.4 192H119.6L125.4 211Q118.6 214.4 112.4 213.8L109.6 203L108.4 214.2Q91 215.6 74.6 211Z', c)}
      ${shade(c, 'M115.4 195H120.4L125.2 211Q121.6 212.8 117.6 213.6Q118.6 203 115.4 195Z')}${line('M109.6 203L108.2 213.8M109.6 203L112.4 213.4', edge(c), 1)}${line('M88 197L83.6 212.8M97 197L95.6 214.2', edge(c), 0.9, 'opacity=".8"')}
      ${line('M75.4 208.2Q92 212.6 108.6 211.4M111.8 211.2Q118.6 211 124.6 208.2', ink, 1.3)}<rect x="80" y="190.4" width="40" height="5.6" rx="1.6" fill="${ink}" />${line('M85 193.2h5M110 193.2h5', c, 1.1)}${gleam(c, 'M83 199Q80.6 204 79.6 208', 1.8)}`;
    },
  },
  satinada: {
    legs: 'bajo', isSkirt: true, isMidi: true,
    art: (c, skin) => `${fill('M80.4 192H119.6Q123.6 206 122.2 220L121 233.6Q100 236.4 79 233.6L77.8 220Q76.4 206 80.4 192Z', c)}${shade(c, 'M115.8 194H119.4Q123.4 206 122 220L120.8 233.4Q118 234 115.4 234.2Q119 212 115.8 194Z')}
      ${fill('M110.6 234.8L107.4 214.6Q103.4 224 102.6 235.2Z', darker(skin, 0.1))}${fill('M109.4 234.8L107.2 218Q104.6 226 104 235.2Z', skin)}${line('M107.4 214.4Q103.4 224 102.6 234.8M107.4 214.4L110.6 234.4', edge(c), 1)}
      ${gleam(c, 'M86.4 198Q80.8 210 82 226M92.4 203Q88.4 214 89.2 228', 2.6)}${gleam(c, 'M99 199Q95.6 208 95.6 218', 1.6)}${line('M84 199Q92 203.6 100 202.4M112.6 200Q106.4 207 98.6 208.4', edge(c), 0.9, 'opacity=".65"')}${line('M79.6 231.6Q92 233.6 101.8 233.4M111 233.2Q116 232.8 120.6 231.8', edge(c), 0.8)}${waistband(deep(c, 0.1))}`,
  },
  palazzo: {
    isLong: true,
    // Gathered over a sash tied in front.
    art: (c) => `${fill('M80 190H120L122.4 203L128.4 243.4H102.4L100 212L97.6 243.4H71.6L77.6 203Z', c)}${drape(c, 128.4, 102.4, 243.4, false)}
      ${both(`${line('M87 200Q84.4 222 81.6 242M93.6 200Q92.4 222 90.6 242.4', edge(c), 1)}${line('M83 200Q80 220 76.6 241', edge(c), 0.8, 'opacity=".7"')}`)}${line('M84 189.8v3M88.6 189.8v3M93.2 189.8v3M97.8 189.8v3M102.4 189.8v3M107 189.8v3M111.6 189.8v3M116.2 189.8v3', edge(c), 0.9)}
      <rect x="79.4" y="193.2" width="41.2" height="5" rx="1.6" fill="${isDark(c) ? lighter(c, 0.16) : darker(c, 0.22)}" />${bow(100, 196, 1, isDark(c) ? lighter(c, 0.22) : darker(c, 0.28))}`,
  },

  // --- 2000s ---
  campana: {
    isLong: true,
    // Low waist, narrow knee and a wide hem over the shoe.
    art: (c) => `${fill('M79.6 195.6H120.4L121.2 203L116.6 221L125.4 244H102L104.4 221L100 209L95.6 221L98 244H74.6L83.4 221L78.8 203Z', c)}
      ${worn(c)}${shade(c, 'M100 209L95.6 221L97.8 243.6H92Q92.8 230 92 221Q95 212 95 203Z')}${shade(c, 'M120.2 199L121 203L116.6 221L125 243.6H117.6Q113 231 112.8 221Q116 210 115.8 199Z')}
      ${both(`${dashes('M77.4 241.6H97.4')}${line('M84.8 225L80.4 240M89.6 226L88 240', edge(c), 0.9)}${dashes('M81 204Q87 204 88.4 199.8')}`)}
      ${fly(edge(c))}${BELT}`,
  },
  baggy: {
    isLong: true,
    art: (c) => `${trousers(c, 126, 101.4, 244)}${worn(c)}${drape(c, 126, 101.4, 244, false)}${denim(c)}
      ${both(`${dashes('M76 242.2H97.4')}${line('M80 233q6 3.4 13 .4M78.4 237.6q8 3 16.4.4M84 225.4q4.4 1.8 8.6-.6', edge(c), 1)}`)}`,
  },
  'pantalon-chandal': {
    isLong: true,
    art: (c) => `${trousers(c, 122.6, 103, 242)}${drape(c, 122.6, 103, 242)}${waistband(deep(c))}
      ${both(`${line('M81.6 196L80.4 205L79.6 240.6', contrast(c), 1.5)}${line('M84.4 196L83.4 205L82.8 240.6', contrast(c), 1.5)}`)}${drawstring(contrast(c))}${line('M100 204v6', edge(c), 1)}${both(line('M86 240H96.4', edge(c), 0.9))}`,
  },
  piratas: {
    legs: 'todo', art: (c) => `${trousers(c, 118.8, 104, 223)}${worn(c)}${drape(c, 118.8, 104, 223, false)}${denim(c)}
      ${both(`<rect x="81" y="220.6" width="15.4" height="4.4" rx="1.2" fill="${deep(c)}" />${dot(83.6, 222.8, 1, STITCH)}`)}`,
  },
  vaquera: {
    legs: 'todo', isSkirt: true, art: (c) => `${fill('M80 193H120L123.4 214.6Q100 217.4 76.6 214.6Z', c)}${worn(c)}${shade(c, 'M115.6 195H119.8L123 214.4Q119.4 215 116.4 215.3Q117.6 204 115.6 195Z')}
      ${denim(c)}${line('M77 214.8Q100 217.6 123 214.8', isLight(c) ? '#fff' : lighter(c, 0.62), 2, 'stroke-dasharray=".2 2.5"')}${dashes('M77.6 211.4Q100 214 122.4 211.4')}`,
  },
  'vaquero-corto': {
    legs: 'todo',
    // Cut by hand: the threads hang from the hem.
    art: (c) => `${both(line('M79.6 211.6v3.2M82 212v3.6M84.4 212.2v2.8M86.8 212.4v3.8M89.2 212.4v3M91.6 212.4v3.6M94 212.4v2.8M96.4 212.2v3.4', isLight(c) ? '#fff' : lighter(c, 0.62), 1))}
      ${fill('M80.2 191H119.8L122.4 212Q112 214 101.6 212.4L100 206L98.4 212.4Q88 214 77.6 212Z', c)}${shade(c, 'M100 206L98.4 212.4L94 213Q95.6 206 95 200Z')}${shade(c, 'M119.4 196L122.2 212L117.6 212.8Q117.6 204 115.4 196Z')}
      ${isLight(c) ? '' : both(`<ellipse cx="88" cy="205.6" rx="5" ry="3.4" fill="${lighter(c, 0.4)}" opacity=".34" />`)}${denim(c)}`,
  },
  calentadores: {
    // As in the aerobics of the eighties.
    art: (c) => {
      const wool = contrast(c);
      return `${fill('M80 192H120L120.4 200L115.6 232.5H105.4L100 209L94.6 232.5H84.4L79.6 200Z', c)}${shade(c, 'M100 209L95.8 226H92.4Q95 214 94 200Z')}${shade(c, 'M119.4 197L116.4 226H113Q116 212 115.6 197Z')}${gleam(c, 'M91.4 203Q92.6 210 91.6 217M106 212Q107 216 106.8 220', 1.7)}
      ${both(`${line('M83 197L85.4 217', wool, 1.2, 'opacity=".85"')}${fill('M82.2 220.6Q89.6 217.8 97 220.6L97.6 225L96.6 229L98 233L97.4 238.6Q89.6 241.6 81.6 238.6L81.2 233L82.6 229L81.6 225Z', wool)}
      ${line('M84.6 221.4V238.4M87.8 220.6V239.6M91 220.6V239.6M94.2 221.4V238.6', edge(wool), 0.9)}${line('M82.8 229Q89.6 231.4 96.4 229M82 222.6Q89.6 220 97.2 222.6', edge(wool), 0.9)}`)}${waistband(deep(c, 0.16))}`;
    },
  },

  // --- Vintage ---
  volantes: {
    legs: 'todo', isSkirt: true,
    art: (c) => {
      const tier = (y: number, half: number, color: string): string => {
        const [l, r] = [100 - half, 100 + half];
        const step = half / 3;
        let d = `M${100 - half + 4} ${y - 8.6}H${100 + half - 4}L${r} ${y}`;
        for (let x = r; x > l + 0.1; x -= step) d += `Q${(x - step / 2).toFixed(1)} ${y + 4} ${(x - step).toFixed(1)} ${y}`;
        return fill(`${d}Z`, color);
      };
      const folds = (y: number, half: number): string => line([-0.62, -0.32, 0, 0.32, 0.62].map((at) => `M${(100 + at * (half - 3)).toFixed(1)} ${y - 6}L${(100 + at * half).toFixed(1)} ${y}`).join(''), edge(c), 0.8, 'opacity=".85"');
      return `${tier(211.4, 26, isDark(c) ? darker(c, 0.2) : darker(c, 0.12))}${folds(211.4, 26)}${line('M77 204.6Q100 208.4 123 204.6', edge(c), 1.4, 'opacity=".5"')}${tier(204, 24, isDark(c) ? lighter(c, 0.04) : darker(c, 0.05))}${folds(204, 24)}${tier(196.8, 21.6, c)}${folds(196.8, 21.6)}
      ${shade(c, 'M116.6 192H119.8L125.4 210.8Q122 212.6 118.8 211.4Q120 202 116.6 192Z')}<rect x="80" y="189.4" width="40" height="4" rx="1.4" fill="${deep(c, 0.18)}" />`;
    },
  },
  tul: {
    legs: 'todo', isSkirt: true,
    // Three veils, each one shorter, that let the legs be seen.
    art: (c) => {
      const veil = isDark(c) ? lighter(c, 0.2) : isLight(c) ? darker(c, 0.05) : lighter(c, 0.2);
      return `${fill('M81 192H119Q134 205 133.6 219Q127 222.8 121 220Q114 224 107 221Q100 224.4 93 221Q86 224 79 220Q73 222.8 66.4 219Q66 205 81 192Z', veil, 'opacity=".5"')}${fill('M81 192H119Q131 203 130.4 215Q124.6 218.6 118.6 216Q112.4 219.8 106 217Q100 220 94 217Q87.6 219.8 81.4 216Q75.4 218.6 69.6 215Q69 203 81 192Z', veil, 'opacity=".62"')}
      ${fill('M81 192H119Q127.4 201 126.6 210Q121 213.4 115.6 211Q110 214.6 104.8 212Q100 214.6 95.2 212Q90 214.6 84.4 211Q79 213.4 73.4 210Q72.6 201 81 192Z', c, 'opacity=".9"')}${line('M87.4 195Q79.4 203 77.6 210M93.4 195Q89.4 204 88.4 211.6M100 195V212M106.6 195Q110.6 204 111.6 211.6M112.6 195Q120.6 203 122.4 210', edge(c), 0.9, 'opacity=".7"')}
      ${gleam(c, 'M83.4 197Q77.4 203 76.6 207', 1.8)}<rect x="80" y="189.8" width="40" height="5" rx="1.6" fill="${isDark(c) ? lighter(c, 0.1) : darker(c, 0.16)}" />${bow(110.6, 192.6, 0.8, isDark(c) ? lighter(c, 0.22) : darker(c, 0.26))}`;
    },
  },
  plisada: {
    legs: 'todo', isSkirt: true, art: (c) => `${fill('M80.6 192H119.4L126.4 213L121 215.4L115.6 213.4L110.4 216L105.2 213.8L100 216.4L94.8 213.8L89.6 216L84.4 213.4L79 215.4L73.6 213Z', c)}
      ${shade(c, 'M86 196L79 215.4L84.4 213.4L88.4 196ZM95.4 196L89.6 216L94.8 213.8L97.8 196ZM104.6 196L110.4 216L105.2 213.8L102.2 196ZM114 196L121 215.4L115.6 213.4L111.6 196Z')}
      ${line('M86 196L79 215M95.4 196L89.6 215.6M100 196V216M104.6 196L110.4 215.6M114 196L121 215', edge(c), 0.9)}
      ${line('M75 209.4Q100 213.4 125 209.4', contrast(c), 1.5)}${waistband(deep(c, 0.14))}${dot(84, 192.8, 1, contrast(c))}`,
  },
  larga: {
    isLong: true, isSkirt: true,
    // In three tiers, each gathered under the one above.
    art: (c) => `${fill('M80.4 192H119.6L128 236.4Q124.6 240 121 237.6Q117.4 241 113.4 238.2Q109.4 241.6 105 238.6Q100 242 95 238.6Q90.6 241.6 86.6 238.2Q82.6 241 79 237.6Q75.4 240 72 236.4Z', c)}
      ${shade(c, 'M115.4 193H119.4L127.6 236.4Q124.6 239.4 121 237.4Q120 212 115.4 193Z')}${shade(c, 'M77.6 206.6Q100 211.4 122.4 206.6L122.9 209.6Q100 214.4 77 209.6ZM74.8 221Q100 226 125.2 221L125.8 224Q100 229.2 74.2 224Z')}
      ${line('M77.6 206.6Q100 211.4 122.4 206.6M74.8 221Q100 226 125.2 221', edge(c), 1)}${line('M86 211.6L84.6 217M93 212.4L92.4 218.6M107 212.4L107.6 218.6M114 211.6L115.4 217M83 226L81.4 234M91 227.4L90.2 235.4M100 227.8V236M109 227.4L109.8 235.4M117 226L118.6 234M90 196L88.6 203M100 197v7M110 196L111.4 203', edge(c), 0.9, 'opacity=".8"')}
      ${gleam(c, 'M83 197Q81 201 80.6 204M80 212.4Q78.6 215 78.2 218.4')}${waistband(deep(c, 0.14))}`,
  },
  rectos: {
    isLong: true,
    art: (c) => `${trousers(c, 120.4, 103.6, 236)}${worn(c)}${drape(c, 120.4, 103.6, 236)}${denim(c)}${both(`<rect x="78.8" y="232.4" width="18.4" height="6.2" rx="1.2" fill="${isLight(c) ? '#fff' : lighter(c, 0.42)}" />${dashes('M80 237h16', edge(c))}${line('M96.4 210L95 231', edge(c), 0.8, 'opacity=".5"')}`)}`,
  },
  pinzas: {
    isLong: true,
    art: (c) => `${trousers(c, 119.6, 103.8, 241)}${drape(c, 119.6, 103.8, 241, false)}<rect x="80" y="190.4" width="40" height="4.8" rx="1.4" fill="#2a2020" /><rect x="96.8" y="190" width="6.4" height="5.6" rx="1.2" fill="#e3c15a" /><rect x="98.4" y="191.6" width="3.2" height="2.4" rx=".5" fill="#2a2020" />
      ${fly(edge(c))}${both(`${line('M89.6 196.4L88.4 239.8', edge(c), 1.1)}${line('M93 196.4L92.4 203M82 196.6L80.6 204', edge(c), 0.9)}`)}${both(line('M81.4 240.4H95.6', edge(c), 0.8))}`,
  },
  pijama: {
    isLong: true,
    art: (c) => {
      const check = isLight(c) ? contrast(c) : isDark(c) ? '#8f2f3b' : darker(c, 0.34);
      return `${trousers(c, 123, 102.6, 239)}${both(`${line('M85.2 196L82.4 238.8M93.6 196L91.4 238.8', check, 2.4, 'opacity=".6"')}${line('M79.8 203H100M79.4 213.4H97.2M79 223.8H96.4M78.8 234.2H96', check, 2.4, 'opacity=".6"')}
      ${line('M89.4 196L87 238.4M97.4 213L95.6 238.4M78.6 208.2H99.4M78.4 218.6H97.4M78 229H97', isLight(c) ? '#fff' : lighter(c, 0.55), 0.7, 'opacity=".85"')}`)}
      ${drape(c, 123, 102.6, 239, false)}${waistband(deep(c, 0.12))}${line('M99.4 195.4Q95 193.6 94.6 197.4Q97 199 99.6 196Q103 199.4 105.4 197.4Q105 193.6 100.6 195.4M99.6 196.4L97 202.6M100.4 196.4L103 201.6', isLight(c) ? '#fff' : contrast(c), 1.3)}`;
    },
  },
  karate: {
    legs: 'bajo',
    art: (c) => `${trousers(c, 123.6, 102.2, 229)}${drape(c, 123.6, 102.2, 229, false)}${waistband(deep(c, 0.1))}${both(`${line('M77.4 226.6H97.6', edge(c), 0.9)}${line('M84 214q5 2.6 10-.6M82.4 219.6q5 2 9.4.2M86 198Q87 203 85.4 208', edge(c), 1)}`)}${line('M98.4 195.4L95.6 203.6M101.6 195.4L104 202.6', isDark(c) ? CREAM : edge(c), 1.4)}`,
  },
  boxeo: {
    legs: 'todo',
    art: (c) => {
      const ink = contrast(c);
      return `${fill('M81 192H119L122 216.6H102.4L100 207.6L97.6 216.6H78Z', c)}${both(fill('M78.6 192H83L80.6 216.6H75Z', ink))}${shade(c, 'M100 207.6L97.6 216.2H92.4Q95.4 208 95 199Z')}${shade(c, 'M120.8 198L121.6 198L124.4 216.2H118Q118.4 206 116.6 198Z')}
      ${gleam(c, 'M86.8 201Q85.4 207 85 212.6M91.4 201Q91 205 90.2 208.6M105.4 204Q105.8 209 106.6 212.6', 1.9)}<rect x="78.8" y="189.6" width="42.4" height="8.4" rx="1.8" fill="${ink}" />${line('M80 191.4H120M80 196.2H120', edge(ink), 0.7)}
      ${line('M88 192.6v2.4M91 193.8h-1.6M93.6 192.6v2.4M96.6 192.6v2.4M99.6 192.6v2.4M102.6 192.6v2.4M105.6 192.6v2.4M108.6 193.8h1.6M112 192.6v2.4', c, 1.5)}${line('M81.4 214.8H97.4M102.6 214.8H118.6', edge(c), 0.9)}`;
    },
  },
  banador: {
    legs: 'todo',
    art: (c) => {
      const [one, two, leaves] = tropical(c);
      return `${fill('M79 197H121L123 213H101.6L100 206.6L98.4 213H77Z', c)}${bloom(85, 206, 0.92, one, leaves)}${bloom(94, 201, 0.62, two, leaves)}${bloom(114.4, 206.6, 0.92, one, leaves)}${bloom(106, 202, 0.62, two, leaves)}
      ${shortDrape(c, 212.6)}${line('M78.4 211.4h19.8M101.8 211.4h19.8', edge(c), 0.9)}${drawstring('#fff')}`;
    },
  },
};

