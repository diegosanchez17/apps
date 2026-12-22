// The wardrobe of the characters: tops, bottoms and shoes, on the same scene as character-art.ts.
// The body goes under the bottoms and the tops over them, so skin never covers a waistband.

import { mix } from '../shared/color';
import { both, darker } from './character-hair';
import { HOODIE_PRINT } from './character-print';

export const BLACK_HOODIE = '#202227';
const CREAM = '#f3ecdc';
const STITCH = '#e0a95a';

const isLight = (hex: string): boolean => {
  const [r, g, b] = [1, 3, 5].map((at) => parseInt(hex.slice(at, at + 2), 16));
  return r * 0.3 + g * 0.59 + b * 0.11 > 190;
};
// The second colour of a garment: cream on most, dark red on the light ones.
const contrast = (color: string): string => (isLight(color) ? '#b3323f' : CREAM);
const lighter = (color: string, amount: number): string => mix(color, '#ffffff', 1 - amount);

const line = (d: string, color: string, width: number, extra = ''): string =>
  `<path d="${d}" fill="none" stroke="${color}" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round" ${extra}/>`;
const fill = (d: string, color: string, extra = ''): string => `<path d="${d}" fill="${color}" ${extra}/>`;

// ---------- Tops ----------

export interface Sleeve {
  length: 'larga' | 'codo' | 'corta' | 'nada';
  color: string;
  cuff?: string;
  // Two lines down a long sleeve.
  stripes?: string;
  // Bands round the whole sleeve.
  rings?: string;
  // Edge of a short sleeve.
  trim?: string;
  // A long sleeve under the short one.
  under?: string;
}

interface Top {
  // The belly shows, so the bare body is drawn.
  isCropped?: boolean;
  sleeve(color: string): Sleeve;
  art(color: string, skin: string): string;
}

const neck = (skin: string): string => `<rect x="95" y="130" width="10" height="13" rx="3" fill="${skin}" />`;
const roundNeck = (skin: string, edge: string, width = 1.6): string =>
  `${neck(skin)}${fill('M92 140.2Q100 150.5 108 140.2Z', skin)}${line('M91.6 140.4Q100 151.5 108.4 140.4', edge, width)}`;
// Long tops end at the waistband (y 191), so the trousers are seen whole.
const teeBody = (color: string): string =>
  fill('M77.5 156Q77.5 142 92 140.2H108Q122.5 142 122.5 156L121.4 187Q120.8 191.6 115 191.6H85Q79.2 191.6 78.6 187Z', color);
const cropBody = (color: string, bottom: number): string =>
  fill(`M77.5 156Q77.5 142 92 140.2H108Q122.5 142 122.5 156L120.4 ${bottom}H79.6Z`, color);
const jacketBody = (color: string): string =>
  fill('M76.5 157Q76 142 92 140H108Q124 142 123.5 157Q125 172 122.5 184.5Q121.5 191 115 191.4H85Q78.5 191 77.5 184.5Q75 172 76.5 157Z', color);
const band = (y: number, color: string): string => `<rect x="78.5" y="${y}" width="43" height="6.8" rx="3" fill="${color}" />`;
const star = (x: number, y: number, size: number, color: string): string =>
  `<path transform="translate(${x} ${y}) scale(${size})" d="M0-5L1.5-1.6L5-1.3L2.3 1L3.2 4.6L0 2.6L-3.2 4.6L-2.3 1L-5-1.3L-1.5-1.6Z" fill="${color}" />`;

const long = (color: string): Sleeve => ({ length: 'larga', color, cuff: color === BLACK_HOODIE ? '#141519' : darker(color, 0.22) });
const short = (color: string): Sleeve => ({ length: 'corta', color });
const none = (color: string): Sleeve => ({ length: 'nada', color });

function hoodie(color: string, skin: string, print: string): string {
  const [hem, pocket, seam] = color === BLACK_HOODIE ? ['#141519', '#17181c', '#2e3138'] : [darker(color, 0.22), darker(color, 0.1), darker(color, 0.3)];
  return `<path d="M76.5 157Q76 142 92 140H108Q124 142 123.5 157Q126 171 122.5 184.5Q121.5 191 115 191.4H85Q78.5 191 77.5 184.5Q74 171 76.5 157Z" fill="${color}" />
      <rect x="78.5" y="185" width="43" height="6.6" rx="3.3" fill="${hem}" />
      <path d="M87.5 174H112.5L114.6 184H85.4Z" fill="${pocket}" />
      <path d="M88.4 175.2L86.6 183M111.6 175.2L113.4 183" stroke="${seam}" stroke-width="1" />
      ${print}
      ${neck(skin)}
      <path d="M91.5 141Q100 151.5 108.5 141Q108 148.5 100 150.5Q92 148.5 91.5 141Z" fill="${hem}" />`;
}

const TOPS: Record<string, Top> = {
  estampada: { sleeve: long, art: (c, skin) => hoodie(c, skin, `<image href="${HOODIE_PRINT}" x="88" y="155" width="24" height="18.67" />`) },
  sudadera: { sleeve: long, art: (c, skin) => hoodie(c, skin, '') },
  camiseta: { sleeve: short, art: (c, skin) => `${teeBody(c)}${roundNeck(skin, darker(c, 0.25))}${line('M79.6 188.2h40.8', darker(c, 0.25), 1, 'opacity=".6"')}` },
  tirantes: {
    sleeve: none,
    art: (c, skin) => `${neck(skin)}${fill('M87 141.6L91.4 141Q92 154 100 154Q108 154 108.6 141L113 141.6Q113.4 156 121.2 160.6L121.4 187Q121 191.6 115 191.6H85Q79 191.6 78.6 187L78.8 160.6Q86.6 156 87 141.6Z', c)}
      ${line('M91.4 141Q92 154 100 154Q108 154 108.6 141', darker(c, 0.25), 1.2)}`,
  },
  top: {
    isCropped: true, sleeve: none,
    art: (c, skin) => `${neck(skin)}${fill('M87.4 141.6L91 141Q91.6 153 100 153Q108.4 153 109 141L112.6 141.6Q113 155 120.8 159.6L119.4 173.6Q100 177.6 80.6 173.6L79.2 159.6Q87 155 87.4 141.6Z', c)}
      ${line('M80.4 171.4Q100 175.4 119.6 171.4', darker(c, 0.25), 1.4)}`,
  },

  // --- Now ---
  oversize: {
    sleeve: (color) => ({ length: 'codo', color }),
    art: (c, skin) => {
      const ink = contrast(c);
      return `${fill('M75.4 158Q75.4 142 91 140H109Q124.6 142 124.6 158L124.8 187.4Q124.4 191.6 119 191.6H81Q75.6 191.6 75.2 187.4Z', c)}${roundNeck(skin, darker(c, 0.2), 2.4)}
      <circle cx="100" cy="167" r="7" fill="${ink}" />${line('M94 165.4h12M93.4 168.4h13.2M94.8 171.4h10.4', c, 1.1)}
      ${line('M91 178.4h18M94 181.6h12', ink, 1.3)}${line('M77 188.4h46', darker(c, 0.25), 1, 'opacity=".6"')}`;
    },
  },
  compresion: {
    sleeve: long,
    art: (c, skin) => `${neck(skin)}${fill('M78.2 156Q78.2 142 92 140.4H108Q121.8 142 121.8 156L118.9 176L119.9 191.6H80.1L81.1 176Z', c)}
      ${both(line('M82 160Q88 172 87 191', darker(c, 0.22), 1.1))}
      <rect x="93.6" y="135.6" width="12.8" height="7.4" rx="2.4" fill="${darker(c, 0.14)}" />
      ${line('M91 141.4Q89 156 79.4 162M109 141.4Q111 156 120.6 162', contrast(c), 0.9, 'opacity=".75"')}${line('M97.4 152l2.6-2.4 2.6 2.4', contrast(c), 1.4)}`,
  },
  corta: {
    isCropped: true, sleeve: long,
    art: (c, skin) => `${cropBody(c, 178)}<rect x="79" y="175" width="42" height="6.4" rx="3" fill="${darker(c, 0.2)}" />
      ${neck(skin)}${fill('M90 141Q100 156 110 141Q109.4 151 100 154Q90.6 151 90 141Z', darker(c, 0.2))}
      ${line('M96.4 152.6v10M103.6 152.6v8', contrast(c), 1.2)}${line('M96.4 162.4v1.6M103.6 160.4v1.6', contrast(c), 2)}`,
  },
  asimetrico: {
    isCropped: true, sleeve: none,
    art: (c, skin) => `${neck(skin)}${fill('M107.4 141L113 141.6Q113.4 155 120.8 159.6L119.3 175Q100 178 80.7 175L79.4 160.4Q99 160 107.4 141Z', c)}
      ${line('M79.6 161.4Q99.6 161 107.8 142', darker(c, 0.25), 1.3)}${line('M80.6 172.4Q100 175.4 119.4 172.4', contrast(c), 1.5)}`,
  },

  // --- 2000s ---
  chandal: {
    sleeve: (c) => ({ ...long(c), stripes: contrast(c) }),
    art: (c, skin) => `${jacketBody(c)}${band(184.8, darker(c, 0.2))}${neck(skin)}
      ${both(fill('M77 154Q78 142 92 140L94 146Q86 150 77 154Z', contrast(c), 'opacity=".95"'))}
      ${both(fill('M100 152L91 141.6Q90.6 137.4 93.4 136.6Q95.6 142 100 146Z', darker(c, 0.2)))}
      ${line('M100 148V191.4', contrast(c), 1.2)}<rect x="98.9" y="154" width="2.2" height="5" rx="1" fill="#cfd4dc" />
      ${line('M84 173l3.6 8M116 173l-3.6 8', darker(c, 0.3), 1.2)}${star(111, 163, 0.75, contrast(c))}`,
  },
  terciopelo: {
    isCropped: true, sleeve: long,
    art: (c, skin) => {
      const shine = lighter(c, 0.34);
      return `${cropBody(c, 184)}<rect x="79" y="180.6" width="42" height="6.4" rx="3" fill="${darker(c, 0.18)}" />
      ${neck(skin)}${fill('M93 141L100 160L107 141Z', skin)}${fill('M95.4 151.4Q100 154 104.6 151.4L100 160Z', '#fbfbfd')}
      ${both(fill('M100 162L90 141.4Q91 137.4 94 138.4Q95 148 100 156Z', darker(c, 0.14)))}
      ${line('M100 160v27', '#e6e9ef', 1.1)}<circle cx="100" cy="162" r="1.5" fill="#f5d66b" />
      ${line('M82.6 154Q82 168 84 178M117.4 154Q118 168 116 178M89 160Q88 170 89.6 178', shine, 1.3, 'opacity=".4"')}
      <g fill="#fff">${[[109, 168], [111.4, 166.6], [113.6, 168], [113, 170.4], [111.3, 172.4], [109.6, 170.4]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r=".75" />`).join('')}</g>`;
    },
  },
  baby: {
    isCropped: true, sleeve: (c) => ({ ...short(c), trim: contrast(c) }),
    art: (c, skin) => `${cropBody(c, 177)}${roundNeck(skin, contrast(c), 2)}${line('M80.4 176H119.6', contrast(c), 2.2)}
      ${both(`<path d="M100 164.6Q96.6 156.4 91.4 158.4Q89.4 163 95 165.4Q91.6 168 94 171Q98.4 171.6 100 165.6Z" fill="${isLight(c) ? '#e58bb0' : '#fff'}" />`)}
      ${line('M100 162.6v6.4M100 162.4l-1.8-2.6M100 162.4l1.8-2.6', darker(c, 0.5), 1)}`,
  },
  superpuesta: {
    sleeve: (c) => ({ ...short(c), under: contrast(c), rings: darker(contrast(c), 0.32) }),
    art: (c, skin) => `${teeBody(c)}<rect x="79.4" y="187.6" width="41.2" height="4.2" rx="2" fill="${contrast(c)}" />${roundNeck(skin, contrast(c), 2.6)}
      ${line('M91 143Q100 155 109 143', darker(c, 0.25), 1.2)}${star(100, 171, 2, contrast(c))}${star(100, 171, 1.15, c)}`,
  },
  bandana: {
    isCropped: true, sleeve: none,
    art: (c, skin) => {
      const ink = contrast(c);
      return `${neck(skin)}${line('M94 140.6L90.4 152M106 140.6L109.6 152', c, 1.8)}
      ${fill('M88.4 151Q100 157 111.6 151Q115 157 119.8 160.4L118.8 168L100 188L81.2 168L80.2 160.4Q85 157 88.4 151Z', c)}
      ${line('M84 161.4L84.4 167L100 183.6L115.6 167L116 161.4', ink, 0.9)}
      <g fill="${ink}"><circle cx="100" cy="166" r="2.4" /><circle cx="93" cy="163" r="1.1" /><circle cx="107" cy="163" r="1.1" /><circle cx="94.4" cy="169.6" r="1.1" /><circle cx="105.6" cy="169.6" r="1.1" /><circle cx="100" cy="173.6" r="1.1" /><circle cx="88.6" cy="165.4" r=".9" /><circle cx="111.4" cy="165.4" r=".9" /><circle cx="100" cy="159.4" r=".9" /></g><circle cx="100" cy="166" r="1" fill="${c}" />`;
    },
  },
  baloncesto: {
    sleeve: none,
    art: (c, skin) => {
      const ink = contrast(c);
      return `${neck(skin)}${fill('M84.6 141.8L91 141Q93 154 100 156Q107 154 109 141L115.4 141.8Q115 155 122 161L122.8 187.6Q122.4 191.6 117 191.6H83Q77.6 191.6 77.2 187.6L78 161Q85 155 84.6 141.8Z', c)}
      ${both(fill('M78 161Q81 159 82.4 157.4Q86.6 166 86.4 191.6H83Q77.6 191.6 77.2 187.6Z', ink))}${line('M91 141Q93 154 100 156Q107 154 109 141', ink, 1.8)}
      ${line('M84.8 142Q85 155 78.4 160.8M115.2 142Q115 155 121.6 160.8', ink, 1.4)}
      ${line('M90.6 168.6Q90.6 165.6 93.4 165.6H94.4Q97.2 165.6 97.2 168.6V179.4Q97.2 182.4 94.4 182.4H93.4Q90.6 182.4 90.6 179.4ZM107 165.6L102 177.4H110M107.6 172V182.4', ink, 2.6)}`;
    },
  },

  // --- Vintage ---
  universitaria: {
    sleeve: (c) => ({ length: 'larga', color: contrast(c), cuff: c }),
    art: (c, skin) => {
      const ink = contrast(c);
      return `${jacketBody(c)}${band(184.8, darker(c, 0.14))}${line('M80 187h40M80 189.4h40', ink, 0.9)}${neck(skin)}
      ${line('M91 140.6Q100 152 109 140.6', darker(c, 0.2), 3.4)}${line('M91.4 141Q100 151.6 108.6 141', ink, 0.9)}
      ${line('M100 148.6V184.8', darker(c, 0.3), 1.1)}<g fill="${ink}">${[155, 163.4, 171.8, 180.2].map((y) => `<circle cx="102.6" cy="${y}" r="1.1" />`).join('')}</g>
      ${line('M96 160.4Q94.8 158.4 92.4 158.4Q88.6 158.4 88.6 163.2Q88.6 168 92.6 168Q96 168 96 164.4H93.2', ink, 2.6)}
      ${line('M82.6 173l5 5M117.4 173l-5 5', ink, 1.4)}`;
    },
  },
  rugby: {
    sleeve: (c) => ({ ...long(c), rings: contrast(c), cuff: CREAM }),
    art: (c, skin) => `${teeBody(c)}<g fill="${contrast(c)}"><path d="M77.6 156H122.4L122.2 163H77.8Z" /><path d="M78 169.5H122L121.8 176.5H78.2Z" /><path d="M78.4 183H121.6L121.4 187L120.8 189.4H79.2L78.6 187Z" /></g>
      ${neck(skin)}${fill('M93.6 141L100 151L106.4 141Z', skin)}<rect x="97.8" y="149" width="4.4" height="13" rx="1" fill="#fbfaf5" />
      ${both(fill('M100 150.4L92 139.4L88.4 142.4L94.6 152.6Z', '#fbfaf5'))}${line('M100 150.4L94.6 152.6M100 150.4l5.4 2.2', '#cfcabb', 0.8)}<circle cx="100" cy="155" r=".8" fill="#8b8778" /><circle cx="100" cy="159" r=".8" fill="#8b8778" />`,
  },
  vaquera: {
    sleeve: long,
    art: (c, skin) => `${teeBody('#f6f5f1')}${roundNeck(skin, '#d8d5cb', 1.4)}
      ${both(`${fill('M76.5 157Q76 142 92 140L95.6 152L94.8 187H79Q77.4 183 77.4 180Q75.4 169 76.5 157Z', c)}
      ${fill('M92.4 138.6L96.4 151L88.4 153.6L86.4 141.6Z', darker(c, 0.14))}<rect x="78" y="185.6" width="17" height="6" rx="1.4" fill="${darker(c, 0.14)}" />
      ${line('M79 161H94.4M85.4 168L84 184.4M91.6 168L92 184.4', STITCH, 0.8, 'stroke-dasharray="1.8 1.3"')}
      ${fill('M82 161.6H92V166.4L87 168.6L82 166.4Z', darker(c, 0.18))}<circle cx="87" cy="165" r=".9" fill="${STITCH}" /><circle cx="93.4" cy="158" r=".8" fill="${STITCH}" /><circle cx="93.2" cy="173" r=".8" fill="${STITCH}" /><circle cx="93.2" cy="181.6" r=".8" fill="${STITCH}" />`)}`,
  },
  rombos: {
    sleeve: (c) => ({ length: 'larga', color: isLight(c) ? '#a9c4e0' : '#f4f5f7', cuff: isLight(c) ? '#8fb0d2' : '#d9dce2' }),
    art: (c, skin) => {
      const shirt = isLight(c) ? '#a9c4e0' : '#f4f5f7';
      const ink = contrast(c);
      const diamond = (x: number, y: number, color: string): string => fill(`M${x} ${y - 8}L${x + 4.75} ${y}L${x} ${y + 8}L${x - 4.75} ${y}Z`, color);
      return `${teeBody(shirt)}${neck(skin)}${fill('M85 141.6L91 140.6L100 158L109 140.6L115 141.6Q114.6 155 121.6 160.4L121.4 187Q120.8 191.6 115 191.6H85Q79.2 191.6 78.6 187L78.4 160.4Q85.4 155 85 141.6Z', c)}
      ${[90.5, 100, 109.5].map((x) => diamond(x, 174.5, x === 100 ? lighter(c, 0.3) : ink)).join('')}
      ${line('M88.1 162.5L102.4 186.5M102.4 162.5L88.1 186.5M97.6 162.5L111.9 186.5M111.9 162.5L97.6 186.5', darker(c, 0.35), 0.7, 'stroke-dasharray="1.6 1.2"')}
      ${line('M91 141L100 158L109 141', ink, 1.6)}<rect x="79" y="187" width="42" height="4.8" rx="2.4" fill="${darker(c, 0.2)}" />
      ${both(fill('M100 150L93 139L89.6 141.6L95.4 152Z', shirt))}${line('M100 150L95.4 152L92 146M100 150L104.6 152L108 146', '#b9bec8', 0.7)}`;
    },
  },
};

const topOf = (id: string): Top => TOPS[id] ?? TOPS.estampada;
export const isCropped = (top: string): boolean => !!topOf(top).isCropped;
export const sleeveOf = (top: string, color: string): Sleeve => topOf(top).sleeve(color);
export const topArt = (top: string, color: string, skin: string): string => topOf(top).art(color, skin);

// The bare body, for the tops that leave some of it in sight.
export const bodyArt = (top: string, skin: string, onSkin = ''): string => (topOf(top).sleeve(skin).length !== 'nada' && !isCropped(top) ? ''
  : `${fill('M78.5 156Q78.5 142.4 92 141H108Q121.5 142.4 121.5 156L118.4 180L119.6 200H80.4L81.6 180Z', skin)}${onSkin}${line('M100 185v2.6', darker(skin, 0.25), 1.3)}`);

// ---------- Bottoms ----------

interface Bottom {
  // How much of the leg shows; the socks and the shoes go over it, and the garment over everything.
  legs?: 'bajo' | 'todo';
  // Long and wide: it falls over the shoes, boots included.
  isLong?: boolean;
  // One piece over both legs: it goes with the hips when the legs move on their own.
  isSkirt?: boolean;
  art(color: string): string;
}

// Left leg, centred like the sock and the shoe on x 89.5.
const LEG = { bajo: 'M86 220H93V231H86Z', todo: 'M82.6 203H98.8Q98.4 217 94.2 225Q93.4 228 93.4 231H85.6Q85.6 228 84.8 225Q82.8 217 82.6 203Z' };
// Trouser legs from the waist: `outer` and `inner` are the edges of the right hem.
const trousers = (color: string, outer: number, inner: number, hem: number): string =>
  fill(`M80.2 191H119.8L122 205L${outer} ${hem}H${inner}L100 210L${200 - inner} ${hem}H${200 - outer}L78 205Z`, color);
const waistband = (color: string, y = 190.4): string => `<rect x="80" y="${y}" width="40" height="4.8" rx="1.4" fill="${color}" />`;
const fly = (color: string): string => line('M100 195.4V209M100 203Q103.6 202.4 103.8 195.6', color, 0.9);
const denim = (color: string): string => `${waistband(darker(color, 0.12))}${fly(darker(color, 0.34))}
      ${both(line('M81.4 201.6Q88.4 201.4 89.6 195.6', STITCH, 0.8, 'stroke-dasharray="1.8 1.3"'))}<circle cx="100" cy="192.8" r="1.2" fill="${STITCH}" />
      ${both(`<rect x="85" y="189.8" width="1.7" height="5.8" rx=".6" fill="${darker(color, 0.26)}" />`)}`;

const BELT = `<rect x="79.6" y="194.4" width="40.8" height="5.2" rx="1.4" fill="#2a2020" /><g fill="#d7dbe3">${[83, 87.4, 91.8, 108.2, 112.6, 117].map((x) => `<circle cx="${x}" cy="197" r=".95" />`).join('')}<rect x="95.8" y="193.6" width="8.4" height="6.8" rx="1.6" /></g><rect x="97.8" y="195.4" width="4.4" height="3.2" rx=".8" fill="#2a2020" />`;
// Creases of worn denim at the hip.
const worn = (color: string): string => line('M82.6 208.4l6.6 1.6M82.6 211.6l5.4.6', lighter(color, 0.22), 1.1);

const BOTTOMS: Record<string, Bottom> = {
  bolsillos: {
    legs: 'bajo',
    art: (color) => {
      // The original olive ones keep their exact shades.
      const [hem, pocket, flap] = color === '#6b7a3a' ? ['#55622c', '#5d6a31', '#4b5727'] : [darker(color, 0.2), darker(color, 0.12), darker(color, 0.3)];
      return `<path d="M79 198H121L123 223H101.6L100 207L98.4 223H77Z" fill="${color}" />
      <rect x="76.5" y="220" width="23" height="5.5" rx="1.5" fill="${hem}" />
      <rect x="100.5" y="220" width="23" height="5.5" rx="1.5" fill="${hem}" />
      <rect x="77.5" y="207" width="10" height="11" rx="1.5" fill="${pocket}" /><rect x="77" y="206" width="11" height="3.5" rx="1" fill="${flap}" />
      <rect x="112.5" y="207" width="10" height="11" rx="1.5" fill="${pocket}" /><rect x="112" y="206" width="11" height="3.5" rx="1" fill="${flap}" />
      <path d="M100 199v7" stroke="${flap}" stroke-width="1" />`;
    },
  },
  corto: {
    legs: 'todo', art: (c) => `${fill('M79 197H121L122.6 214.5H101.4L100 207L98.6 214.5H77.4Z', c)}
      ${line('M77.8 212.8h20.6M101.6 212.8h20.6M100 199v7', darker(c, 0.26), 1.3)}${line('M81 199l-1.4 12M119 199l1.4 12', '#fff', 1.5, 'stroke-opacity=".55"')}`,
  },
  mallas: {
    art: (c) => `${fill('M80 196H120L115.6 232.5H105.4L100 209L94.6 232.5H84.4Z', c)}
      ${line('M85.4 230.6h8.4M106.2 230.6h8.4', darker(c, 0.26), 1.6)}${line('M83.6 204L87.4 227M116.4 204L112.6 227', darker(c, 0.26), 1)}`,
  },

  // --- Now ---
  cargo: {
    isLong: true,
    art: (c) => `${trousers(c, 124, 102.4, 238)}${waistband(darker(c, 0.16))}${fly(darker(c, 0.3))}
      ${both(`<rect x="76.4" y="213" width="11" height="13" rx="1.6" fill="${darker(c, 0.11)}" /><rect x="75.8" y="212" width="12.2" height="4" rx="1.2" fill="${darker(c, 0.26)}" />
      <rect x="76.4" y="236" width="21" height="5" rx="2.4" fill="${darker(c, 0.2)}" />${line('M91.4 229l4-2.4M80 231l4 1.6', darker(c, 0.24), 1)}`)}`,
  },
  jogger: {
    isLong: true,
    art: (c) => `${trousers(c, 118.6, 104.6, 234)}${waistband(darker(c, 0.14))}
      ${both(`<rect x="82.6" y="231.6" width="12.6" height="6.4" rx="2" fill="${darker(c, 0.2)}" />${line('M81.6 197L80.6 207', darker(c, 0.3), 1.2)}${line('M88 222l4-2', darker(c, 0.2), 1)}`)}
      ${line('M98 195v7M102 195v5.4', contrast(c), 1.2)}${line('M100 204v6', darker(c, 0.24), 1)}${star(112.6, 208, 0.55, contrast(c))}`,
  },
  ciclista: {
    legs: 'todo', art: (c) => `${fill('M80.4 191H119.6L120.6 203L117 221H103.6L100 209L96.4 221H83L79.4 203Z', c)}${waistband(darker(c, 0.16))}
      ${both(line('M83.2 219.2H96', darker(c, 0.26), 1.5))}${both(line('M83.4 197Q88 208 86.6 218', contrast(c), 1, 'opacity=".7"'))}`,
  },

  // --- 2000s ---
  campana: {
    isLong: true,
    // Low waist, narrow knee and a wide hem over the shoe.
    art: (c) => `${fill('M79.6 195.6H120.4L121.2 203L116.6 221L125.4 244H102L104.4 221L100 209L95.6 221L98 244H74.6L83.4 221L78.8 203Z', c)}
      ${both(`${worn(c)}${line('M79.6 242H97', darker(c, 0.3), 1.1)}${line('M84.6 224L80 240', darker(c, 0.2), 0.9)}${line('M81 204Q87 204 88.4 199.8', STITCH, 0.8, 'stroke-dasharray="1.8 1.3"')}`)}
      ${fly(darker(c, 0.34))}${BELT}`,
  },
  baggy: {
    isLong: true,
    art: (c) => `${trousers(c, 126, 101.4, 244)}${denim(c)}
      ${both(`${worn(c)}${line('M76 242.2H97.4', STITCH, 0.8, 'stroke-dasharray="1.8 1.3"')}${line('M80 234q6 3 12 0M79 238.4q7 2.6 15 0', darker(c, 0.22), 1)}`)}`,
  },
  'pantalon-chandal': {
    isLong: true,
    art: (c) => `${trousers(c, 122.6, 103, 242)}${waistband(darker(c, 0.16))}
      ${both(`${line('M81.6 196L80.4 205L79.6 240.6', contrast(c), 1.5)}${line('M84.4 196L83.4 205L82.8 240.6', contrast(c), 1.5)}`)}${line('M98 195v7M102 195v5.4', contrast(c), 1.2)}${line('M100 204v6', darker(c, 0.24), 1)}`,
  },
  piratas: {
    legs: 'todo', art: (c) => `${trousers(c, 118.8, 104, 223)}${denim(c)}
      ${both(`<rect x="81" y="220.6" width="15.4" height="4.4" rx="1.2" fill="${darker(c, 0.16)}" /><circle cx="83.6" cy="222.8" r="1" fill="${STITCH}" />`)}`,
  },
  vaquera: {
    legs: 'todo', isSkirt: true, art: (c) => `${fill('M80 193H120L123.4 214.6Q100 217.4 76.6 214.6Z', c)}
      ${denim(c)}${line('M77 214.8Q100 217.6 123 214.8', lighter(c, 0.62), 2, 'stroke-dasharray=".2 2.5"')}${line('M77.6 211.4Q100 214 122.4 211.4', STITCH, 0.8, 'stroke-dasharray="1.8 1.3"')}`,
  },

  // --- Vintage ---
  plisada: {
    legs: 'todo', isSkirt: true, art: (c) => `${fill('M80.6 192H119.4L126.4 213L121 215.4L115.6 213.4L110.4 216L105.2 213.8L100 216.4L94.8 213.8L89.6 216L84.4 213.4L79 215.4L73.6 213Z', c)}
      ${line('M86 196L79 215M90.6 196L84.4 213M95.4 196L89.6 215.6M100 196V216M104.6 196L110.4 215.6M109.4 196L115.6 213M114 196L121 215', darker(c, 0.24), 1)}
      ${line('M75 209.4Q100 213.4 125 209.4', contrast(c), 1.5)}${waistband(darker(c, 0.14))}`,
  },
  rectos: {
    isLong: true,
    art: (c) => `${trousers(c, 120.4, 103.6, 236)}${denim(c)}${both(`${worn(c)}
      <rect x="78.8" y="232.4" width="18.4" height="6.2" rx="1.2" fill="${lighter(c, 0.42)}" />${line('M80 237h16', darker(c, 0.1), 0.8)}`)}`,
  },
};

// ---------- Shoes ----------

// Drawn as the left shoe; the right one is its mirror.
interface Shoe {
  isBoot?: boolean;
  isBare?: boolean;
  art(color: string, skin: string): string;
  // What is drawn of a boot under long trousers: its shaft would bulge out of them.
  foot?(color: string): string;
}

const SOCK = '<rect x="85" y="228" width="9" height="14" rx="3" fill="#f8fafc" />';
const SOLE = '#f4f2ec';

const SHOES: Record<string, Shoe> = {
  clasicas: {
    art: (c) => {
      const [upper, sole] = c === BLACK_HOODIE ? ['#1b1d22', '#0d0e11'] : [c, isLight(c) ? '#c9ccd3' : SOLE];
      return `<rect x="79" y="239" width="18" height="8" rx="4" fill="${upper}" />
      <rect x="78" y="245" width="20" height="5" rx="2.5" fill="${sole}" />`;
    },
  },
  gruesas: {
    art: (c) => `${fill('M77.6 245Q77.4 238.4 83.4 236.6L84.6 233.6H95Q98.6 238 98.4 245Z', c)}
      ${fill('M78 243Q80 238.6 85 239.6Q89 241.6 98.2 238.6L98.4 245H78Z', lighter(c, 0.4))}${line('M86.6 235.8h6.2M86.2 238h6.8', '#fff', 1.1)}
      ${fill('M76.4 246Q76.4 242.6 79.6 243.2Q84 245.4 88 243.4Q93 241.6 99 243Q100 250.4 97 250.4H79Q76.4 250.4 76.4 246Z', SOLE)}${line('M78 248h20', '#a9adb6', 1)}`,
  },
  lona: {
    art: (c) => `${fill('M83 230.4Q89.4 228.6 96 230.4L97.6 246H78.6Q78.6 240.6 83.4 239Z', c)}
      ${fill('M78.4 246.6Q78.2 240.8 83.6 240.6Q86.6 242 86.4 246.6Z', SOLE)}${line('M86 232.6h5.6M86 235.2h5.6M86 237.8h5.4', '#fff', 1.1)}
      <circle cx="94" cy="235" r="2.2" fill="#fff" />${star(94, 235, 0.36, '#3566b8')}<rect x="77.8" y="245.4" width="20.4" height="4.8" rx="1.8" fill="${SOLE}" />${line('M79.4 247.4h17.4', '#b3323f', 0.8)}`,
  },
  chanclas: {
    isBare: true,
    // Seen from the front: five toes, the strap between two of them and a thick sole.
    art: (c, skin) => `${fill('M85 226H94Q94 234 96 237.4Q97.8 240 97.4 243H80.2Q80 239.6 83 236.8Q85 234 85 226Z', skin)}
      <g fill="${skin}"><circle cx="95" cy="242.4" r="2.5" /><circle cx="91" cy="243" r="1.9" /><circle cx="87.7" cy="243" r="1.8" /><circle cx="84.6" cy="242.8" r="1.7" /><circle cx="81.8" cy="242.2" r="1.6" /></g>
      ${line('M89.3 243.2V244.6M86.1 243V244.4M83.2 242.8V244', darker(skin, 0.2), 0.6)}
      ${line('M81.4 240.4Q87.4 236.6 92.8 241.8Q94.6 237.6 97.2 239.6', isLight(c) ? darker(c, 0.18) : lighter(c, 0.16), 2.1)}
      <rect x="78.4" y="243.8" width="20.4" height="6.6" rx="2.2" fill="${c}" />${line('M79.8 247.2H97.4', contrast(c), 1)}`,
  },
  peludas: {
    isBoot: true,
    foot: (c) => `${fill('M84 236H95.8Q97.4 240 97.6 246H78.4Q78.2 239.6 84 236Z', c)}${line('M83.6 240.4Q89 238 96.8 240', darker(c, 0.2), 1)}
      <rect x="77.6" y="245" width="20.8" height="5.2" rx="2" fill="${darker(c, 0.42)}" />`,
    art: (c) => `${fill('M81.4 225H96.8L97.6 246H78.4Q78.2 239.6 82.4 237.6Z', c)}${line('M83.6 240.4Q89 238 96.8 240', darker(c, 0.2), 1)}
      <g fill="${lighter(c, 0.62)}">${[82.4, 85.8, 89.2, 92.6, 96].map((x, i) => `<circle cx="${x}" cy="${i % 2 ? 223.6 : 224.8}" r="2.8" />`).join('')}</g>
      <rect x="77.6" y="245" width="20.8" height="5.2" rx="2" fill="${darker(c, 0.42)}" />`,
  },
  retro: {
    art: (c) => `${fill('M78.4 246Q78 240.6 84.6 238.6L86 235.6H95Q97.4 240 97.4 246Z', c)}${fill('M78.4 246Q78.2 240.6 83.4 239.4Q86.2 242 85.8 246Z', lighter(c, 0.36))}
      ${line('M88 244.6l2.2-5.6M91 244.6l2.2-5.6', contrast(c), 1.5)}<rect x="77.8" y="245" width="20.2" height="3" rx="1.4" fill="${SOLE}" /><rect x="77.8" y="247.4" width="20.2" height="2.8" rx="1.3" fill="#b9814a" />`,
  },
};

// ---------- From the waist down ----------

export interface Outfit { top: string; bottom: string; bottomColor: string; shoes: string; shoesColor: string }

// What is on the skin (character-skin.ts) goes under the clothes.
export interface OnSkin { body: string; leg: string }

// `widen` fits a drawing to the build. Shoes keep their size, but move with the legs. `lift` is what the height adds over
// the hips (negative is up): the legs stretch from the floor to meet it.
// In parts, from back to front: `garment` is what is worn, between the skin with its shoes and the boots that go over it.
export function lowerParts(o: Outfit, skin: string, scale: number, widen: (markup: string) => string, onSkin: OnSkin, lift: number): { under: string; garment: string; over: string; isSkirt: boolean } {
  const bottom = BOTTOMS[o.bottom] ?? BOTTOMS.bolsillos;
  const shoe = SHOES[o.shoes] ?? SHOES.clasicas;
  const shift = (-10.5 * (scale - 1)).toFixed(2);
  const one = bottom.isLong && shoe.foot ? shoe.foot(o.shoesColor) : shoe.art(o.shoesColor, skin);
  const pair = scale === 1 ? one : `<g transform="translate(${shift} 0)">${one}</g>`;
  const shoes = both(pair);
  const legs = `${both(`${bottom.legs ? fill(LEG[bottom.legs], skin) : ''}${shoe.isBoot || shoe.isBare ? '' : SOCK}`)}${onSkin.leg}`;
  const isUnder = !shoe.isBoot || bottom.isLong;
  // The first three garments start at the hip and need the rest up to the waist.
  const needsWaist = o.bottom === 'bolsillos' || o.bottom === 'corto' || o.bottom === 'mallas';
  const waist = needsWaist ? `${fill('M80.2 191H119.8L121 199H79Z', o.bottomColor)}${waistband(darker(o.bottomColor, 0.2))}` : '';
  // Tucked under a long top, so no height or low waist leaves a gap at its hem.
  const tuck = isCropped(o.top) ? '' : fill('M81.6 184H118.4L119.8 191V197H80.2V191Z', o.bottomColor);
  const body = bodyArt(o.top, skin, onSkin.body);
  const stretch = (markup: string): string => (lift ? `<g transform="matrix(1 0 0 ${1 - lift / 50} 0 ${lift * 5})">${markup}</g>` : markup);
  const raised = lift && body ? `<g transform="translate(0 ${lift})">${body}</g>` : body;
  return {
    under: `${widen(raised + stretch(legs))}${isUnder ? shoes : ''}`,
    garment: stretch(widen(tuck + waist + bottom.art(o.bottomColor))),
    over: isUnder ? '' : shoes,
    isSkirt: !!bottom.isSkirt,
  };
}
