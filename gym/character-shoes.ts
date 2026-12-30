// The shoes, drawn as the left one; the right one is its mirror.

import { BLACK_HOODIE, bow, contrast, darker, dot, edge, fill, gleam, GOLD, isDark, isLight, laces, lighter, line, METAL, star } from './character-cloth';

export interface Shoe {
  isBoot?: boolean;
  isBare?: boolean;
  art(color: string, skin: string): string;
  // What is drawn of a boot under long trousers: its shaft would bulge out of them.
  foot?(color: string): string;
}

export const SOCK = `<rect x="85" y="228" width="9" height="14" rx="3" fill="#f8fafc" />${line('M85.6 230.8h7.8M85.6 232.8h7.8', '#cfd6e0', 0.7)}`;
const SOLE = '#f4f2ec';
const accent = (color: string): string => (isLight(color) ? contrast(color) : isDark(color) ? '#fff' : lighter(color, 0.72));

const bootSole = (color: string): string => `<rect x="77.4" y="244.8" width="21.2" height="5.6" rx="1.8" fill="${color}" />`;
const militaryFoot = (c: string): string => `${fill('M83.4 235.6H96.8L97.8 246H78Q77.8 239.6 83.4 237.4Z', c)}${gleam(c, 'M80.4 243Q81 240.6 83.4 239.8')}
      ${bootSole(isDark(c) ? '#0e0f12' : '#26221f')}${line('M78.8 245.4h18.6', GOLD, 0.9, 'stroke-dasharray="1.2 1"')}${line('M80 248.6v1.4M83.6 248.6v1.4M87.2 248.6v1.4M90.8 248.6v1.4M94.4 248.6v1.4', '#6b625a', 0.9)}`;
const rainFoot = (c: string): string => `${fill('M83.6 235H96.8L97.8 246H78.2Q77.6 238.6 83.6 237Z', c)}${gleam(c, 'M80.6 243Q80.8 240 83.6 239', 2)}${bootSole(isDark(c) ? lighter(c, 0.24) : darker(c, 0.34))}${line('M79 247.4h18', edge(c), 0.8)}`;

// A bare foot, flat on the ground or up on a heel.
const flatFoot = (skin: string): string => fill('M85.2 226H93.8Q93.8 234 95.6 238.4L97 246H79.4Q79.6 241.6 83.4 239Q85.2 235 85.2 226Z', skin);
const raisedFoot = (skin: string): string => fill('M85.2 226H93.8Q93.8 232 96 235.6L96.4 240Q91 246.6 84 248H79.4Q79.6 243.6 83.4 240Q85.2 235 85.2 226Z', skin);
const tallShaft = 'M83 214.4Q89.8 212.4 97 214.4L96.4 230Q97 236 97.4 240H83.6Q84.6 234 83.4 230Z';
const heeledFoot = (c: string): string => `${fill('M83.8 234.6H96.6Q98.2 238 97.8 243.4L92.6 244.6Q87.6 247 79 247.6Q77.2 242.6 83.8 239.4Z', c)}${gleam(c, 'M81 244.4Q81.6 242 84.4 240.8', 1.5)}
      ${fill('M92.4 242.8L98 241.6L97.4 250.2H93Z', isDark(c) ? '#0e0f12' : darker(c, 0.4))}${fill('M77.8 246.6Q86.6 247 92.6 243.6L92.8 245.6Q87 249.6 78.4 250.2Q77.4 248.4 77.8 246.6Z', isDark(c) ? '#0e0f12' : darker(c, 0.4))}`;

export const SHOES: Record<string, Shoe> = {
  clasicas: {
    art: (c) => {
      const [upper, sole] = c === BLACK_HOODIE ? ['#1b1d22', '#0d0e11'] : [c, isLight(c) ? '#c9ccd3' : SOLE];
      return `${fill('M79 245.6Q78.4 239.8 84 238.8L86.2 236.6H95.2Q97.4 240 97.2 245.6Z', upper)}${fill('M79 245.6Q78.6 240.4 83.4 239.4Q86.4 241.8 86 245.6Z', isDark(upper) ? lighter(upper, 0.12) : isLight(c) ? darker(c, 0.08) : lighter(upper, 0.2))}
      ${line('M87.4 238.4h4.6M87.8 240.6h4.6', laces(c), 1.1)}<rect x="78" y="245" width="20" height="5" rx="2.5" fill="${sole}" />${line('M80 247.6h16', edge(sole), 0.7)}`;
    },
  },
  gruesas: {
    art: (c) => `${fill('M77.6 245Q77.4 238.4 83.4 236.6L84.6 233.6H95Q98.6 238 98.4 245Z', c)}
      ${fill('M78 243Q80 238.6 85 239.6Q89 241.6 98.2 238.6L98.4 245H78Z', isLight(c) ? darker(c, 0.12) : lighter(c, 0.4))}${line('M89.4 244L93.6 239.6L98 239', accent(c), 1.4)}${line('M86.6 235.8h6.2M86.2 238h6.8', laces(c), 1.1)}
      ${fill('M76.4 246Q76.4 242.6 79.6 243.2Q84 245.4 88 243.4Q93 241.6 99 243Q100 250.4 97 250.4H79Q76.4 250.4 76.4 246Z', SOLE)}${line('M78 248h20', '#a9adb6', 1)}<rect x="90" y="245" width="6.4" height="2.2" rx="1.1" fill="${isLight(c) ? '#8ccdf0' : c}" opacity=".75" />`,
  },
  lona: {
    art: (c) => `${fill('M83 230.4Q89.4 228.6 96 230.4L97.6 246H78.6Q78.6 240.6 83.4 239Z', c)}${line('M84 231.6Q89.4 230 95.6 231.6M93.4 240.6L93.8 245', edge(c), 0.8)}
      ${fill('M78.4 246.6Q78.2 240.8 83.6 240.6Q86.6 242 86.4 246.6Z', SOLE)}${line('M86 233.4h5.4M86 235.8h5.4M86 238.2h5.2', laces(c), 1.1)}
      <circle cx="94" cy="235.6" r="2.3" fill="#fff" stroke="${isLight(c) ? '#c4c9d2' : 'none'}" stroke-width=".6" />${star(94, 235.6, 0.36, '#3566b8')}<rect x="77.8" y="245.4" width="20.4" height="4.8" rx="1.8" fill="${SOLE}" />${line('M79.4 247.4h17.4', '#b3323f', 0.8)}`,
  },
  altas: {
    art: (c) => `${fill('M83.4 230.6Q88.6 227 96.4 229.6L98.2 246H78.2Q77.8 240 83.8 238.2Z', c)}${fill('M83.4 230.6Q88.6 227 96.4 229.6L96.8 233Q89.4 231 83.5 234Z', accent(c))}${fill('M78.2 245.6Q78 240.4 83 239.2Q86.4 241.8 86.2 245.6Z', accent(c))}
      ${line('M88.4 244.2Q94 243.6 97.4 237.6', accent(c), 1.9)}${line('M85.8 235.4h5M85.6 237.8h5M85.8 240.2h4.8', laces(c), 1.1)}<rect x="77.4" y="244.8" width="21" height="5.6" rx="2.2" fill="${SOLE}" />${line('M79.4 248.2h17', isLight(c) ? contrast(c) : c, 1.2)}`,
  },
  halterofilia: {
    // Of weightlifting: a strap across and a hard raised heel.
    art: (c) => `${fill('M78.4 245.4Q78 239.4 84 237.6L85.8 234.2H95.4Q98.2 239 98 243.6L90 245.4Z', c)}${line('M86.6 235.8h5.4', laces(c), 1.1)}${fill('M83 240L96.6 236.4L97.8 240.2L85 243.6Z', accent(c))}<rect x="85.6" y="239.6" width="3" height="3.4" rx=".6" transform="rotate(-15 87 241.3)" fill="${METAL}" />
      ${fill('M77.8 246Q77.8 245 79 245H89L98.6 243.2V250.2H78.6Q77.8 250.2 77.8 249Z', SOLE)}${fill('M90.4 246.4L98.6 244.8V250.2H90.4Z', '#c08a50')}${line('M92 248h5.4', '#8d5f31', 0.8)}`,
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
  zuecos: {
    // Rubber clogs, holes and all, over the sock.
    art: (c) => `${fill('M78 247Q76.8 237.6 86.4 236.4Q95 235.4 98 240.4V247Z', c)}${line('M85.4 237.2Q91 233.4 97.4 238.6', edge(c), 2)}${dot(97, 239, 1.1, accent(c))}
      ${[[81.6, 242.4], [84.6, 239.9], [85.4, 243.2], [88.6, 240.6], [89.4, 243.8], [92.2, 241.4]].map(([x, y]) => dot(x, y, 0.95, isDark(c) ? '#0d0e11' : darker(c, 0.34))).join('')}<rect x="77.2" y="245.2" width="21.2" height="5" rx="2.3" fill="${isDark(c) ? lighter(c, 0.1) : darker(c, 0.12)}" />${line('M79.6 247.8h16.4', edge(c), 0.8)}`,
  },
  conejo: {
    art: (c) => {
      const fur = isLight(c) ? '#fff' : lighter(c, 0.3);
      return `${line('M83.6 238Q80.4 232.4 82 229.4M88.4 237.4Q87.8 231.4 90.2 229', c, 4.2)}${line('M83.4 236.6Q81.6 232.8 82.2 230.6M88.6 236Q88.4 232.4 89.8 230.4', '#f6b6c6', 1.5)}
      ${fill('M77.6 247Q76.6 236.8 87.4 236.4Q98.6 236.4 98.6 247Z', c)}${fill('M80.6 247Q80.4 242.6 86 242.6Q91.4 242.6 91.2 247Z', fur)}${dot(82.8, 241.4, 0.95, isDark(c) ? '#fff' : '#1b1d22')}${dot(89, 241.4, 0.95, isDark(c) ? '#fff' : '#1b1d22')}${dot(85.9, 243.8, 1.1, '#e2689c')}
      ${line('M85.9 244.8v1', '#9c4668', 0.7)}<rect x="77.4" y="246" width="21" height="4.4" rx="2" fill="${isDark(c) ? '#3a3d45' : darker(c, 0.2)}" />`;
    },
  },
  peludas: {
    isBoot: true,
    foot: (c) => `${fill('M84 236H95.8Q97.4 240 97.6 246H78.4Q78.2 239.6 84 236Z', c)}${line('M83.6 240.4Q89 238 96.8 240', edge(c), 1)}
      <rect x="77.6" y="245" width="20.8" height="5.2" rx="2" fill="${darker(c, 0.42)}" />`,
    art: (c) => `${fill('M81.4 225H96.8L97.6 246H78.4Q78.2 239.6 82.4 237.6Z', c)}${line('M83.6 240.4Q89 238 96.8 240M89.6 228V238.4', edge(c), 1)}${gleam(c, 'M84.4 229.6V235')}
      <g fill="${isLight(c) ? '#fff' : lighter(c, 0.62)}">${[82.4, 85.8, 89.2, 92.6, 96].map((x, i) => `<circle cx="${x}" cy="${i % 2 ? 223.6 : 224.8}" r="2.8" />`).join('')}</g>
      <rect x="77.6" y="245" width="20.8" height="5.2" rx="2" fill="${darker(c, 0.42)}" />`,
  },
  militares: {
    isBoot: true, foot: militaryFoot,
    art: (c) => `${fill('M83 224.6Q89.6 222.8 96.6 224.6L97 238H83Z', c)}${militaryFoot(c)}${line('M83.4 226.4Q89.6 224.6 96.4 226.4', edge(c), 0.9)}${line('M95.8 224.6Q98.8 222.6 97.4 227', GOLD, 1)}
      ${line('M85.6 228.4h6M85.6 231.2h6M85.6 234h6M85.4 236.8h6', isDark(c) ? '#e8e2d2' : laces(c), 1.1)}${gleam(c, 'M94.6 229V235', 1.4)}`,
  },
  agua: {
    isBoot: true, foot: rainFoot,
    art: (c) => `${fill('M82.4 223H97.4L96.8 238H83.4Z', c)}${rainFoot(c)}<rect x="81.6" y="221.4" width="16.4" height="4" rx="1.6" fill="${isDark(c) ? lighter(c, 0.24) : darker(c, 0.2)}" />${gleam(c, 'M85.6 228.4L86 235', 2.2)}${line('M92.8 228.8h2.6', accent(c), 1.8)}`,
  },
  retro: {
    art: (c) => `${fill('M78.4 246Q78 240.6 84.6 238.6L86 235.6H95Q97.4 240 97.4 246Z', c)}${fill('M78.4 246Q78.2 240.6 83.4 239.4Q86.2 242 85.8 246Z', isLight(c) ? darker(c, 0.12) : lighter(c, 0.36))}${line('M86.6 237h4.6M86.2 239h4.2', laces(c), 1)}${fill('M93.6 235.6H95Q97.4 240 97.4 246H94.6Q95.2 240 93.6 235.6Z', isLight(c) ? darker(c, 0.12) : lighter(c, 0.36))}
      ${line('M88 244.6l2.2-4.2M91 244.6l2.2-4.2', contrast(c), 1.5)}<rect x="77.8" y="245" width="20.2" height="3" rx="1.4" fill="${SOLE}" /><rect x="77.8" y="247.4" width="20.2" height="2.8" rx="1.3" fill="#b9814a" />`,
  },
  zapatos: {
    art: (c) => `${fill('M78.2 246.8Q77.4 241 85 238.8L87 235.4H95.4Q97.8 240.4 97.6 246.8Z', c)}${fill('M87 235.4H93.4L91 240.4H85Z', edge(c))}${line('M86.4 237.2h4.8M85.8 239.2h4.6', isLight(c) ? darker(c, 0.4) : darker(c, 0.45), 0.9)}${line('M84.4 239.4Q87.4 242.4 86.4 246.4', edge(c), 0.9)}${gleam(c, 'M80.4 244Q80.8 242 83 241', 1.5)}
      ${fill('M77.8 246.4H98V250.2H91.6V248.6H79.4Q77.8 248.4 77.8 246.4Z', isDark(c) ? '#0d0e11' : '#3b2a20')}`,
  },
  patines: {
    isBoot: true,
    // Of four wheels, two of them seen, and a stop at the toe.
    art: (c) => `${fill('M83 225.4Q89.6 223.6 96.6 225.4L97.6 242.6H78.8Q78.4 237.4 83.4 236Z', c)}${line('M83.4 227.2Q89.6 225.4 96.4 227.2', accent(c), 1.5)}${line('M85.6 229.6h5.6M85.6 232.2h5.6M85.4 234.8h5.6M84.8 237.4h5.4', laces(c), 1.1)}${line('M92.4 240.6Q95.4 238 96 234', accent(c), 1.5)}
      <rect x="79" y="241.8" width="18.8" height="2.6" rx="1" fill="#8b93a1" /><rect x="77" y="242.4" width="3" height="4" rx="1.2" fill="#e2689c" />${[83.4, 93.4].map((x) => `${dot(x, 247, 3.3, isLight(c) || isDark(c) ? '#f0a63a' : accent(c))}${dot(x, 247, 1.2, '#6d7480')}`).join('')}`,
  },
  bailarinas: {
    isBare: true,
    art: (c, skin) => `${flatFoot(skin)}${fill('M78 248Q77 241.6 82 240.4Q85.4 245.4 90.6 244.4Q95 243 95.8 237.6Q98.6 241.6 98 248Z', c)}${line('M82 240.6Q85.4 245.4 90.6 244.4Q95 243 95.8 237.8', edge(c), 0.9)}${gleam(c, 'M80 245.6Q80 243.4 81.4 242.6', 1.3)}
      ${bow(83, 243, 0.52, isDark(c) ? lighter(c, 0.22) : darker(c, 0.2))}<rect x="77.8" y="247.4" width="20.4" height="2.8" rx="1.4" fill="${isDark(c) ? '#0d0e11' : '#8d6a4a'}" />`,
  },
  merceditas: {
    // Over a sock with a lace edge.
    art: (c) => `${line('M86 229.6Q89.6 231.4 93.2 229.6', '#fff', 3)}${line('M85 231Q89.6 233.2 94.2 231', '#cfd6e0', 0.8, 'stroke-dasharray="1.2 1.4"')}${fill('M77.8 246.4Q77 239.6 83 238.6Q86 243.4 91 242.6Q94.4 241.8 95.6 236.4Q98.6 240.6 98.2 246.4Z', c)}
      ${line('M84.6 237.4Q90.4 240.4 95.8 236.8', c, 2.4)}${dot(93.4, 238.4, 1, METAL)}${line('M83 238.8Q86 243.4 91 242.6Q94.4 241.8 95.6 236.8', edge(c), 0.8)}${gleam(c, 'M80 243.6Q80 241.4 81.8 240.6', 1.5)}
      <rect x="77.4" y="245.4" width="21.2" height="5" rx="1.8" fill="${isDark(c) ? lighter(c, 0.1) : darker(c, 0.36)}" />${line('M79.4 247.6h17.2', isDark(c) ? '#0d0e11' : darker(c, 0.5), 0.8)}`,
  },
  tacones: {
    isBare: true,
    art: (c, skin) => `${raisedFoot(skin)}${fill('M77.4 249.4Q77.4 244.6 81.6 243.6Q86.4 245.2 90.4 241.6Q94 238 95.6 233.8Q98.8 236.6 98.4 241.6L97.4 250.2H95L94.4 243.6Q90.6 247.8 85.6 250.2H78.6Q77.4 250.2 77.4 249.4Z', c)}
      ${line('M81.6 243.8Q86.4 245.2 90.4 241.6Q94 238 95.6 234.2', edge(c), 0.9)}${line('M79 250H85.6Q90.6 247.6 94.2 243.4', isLight(c) || isDark(c) ? '#b3323f' : darker(c, 0.4), 1)}${gleam(c, 'M79.4 247.4Q79.8 245.8 81.6 245.2', 1.3)}`,
  },
  alpargatas: {
    isBare: true,
    // A wedge of rope, with ribbons tied up the ankle.
    art: (c, skin) => `${raisedFoot(skin)}${line('M84.4 236.6L94.4 229.8M94.8 235.6L85 229M85 226.6L94 224.6', c, 1.5)}${bow(91.6, 226, 0.42, c)}${fill('M77.8 246.4Q77.4 241 82.4 239.6Q87.6 243.2 90 239.6L93.4 238.4Q94.4 235.6 95.8 234Q98.6 237 98.4 241.4Q90 247 77.8 246.4Z', c)}${line('M82.4 239.8Q87.6 243.2 90 239.8M93.6 238.2Q94.4 235.6 95.8 234.2', edge(c), 0.8)}
      ${fill('M77.4 245.4Q90 246.6 98.8 239.6V250.2H79Q77.4 250.2 77.4 248.6Z', '#d8b27a')}${line('M78 247.6Q90 248.6 98.4 243M85 249.8Q93 249.2 98.4 246.4', '#a97f48', 0.9, 'stroke-dasharray="1.6 1.1"')}`,
  },
  'botas-altas': {
    isBoot: true, foot: heeledFoot,
    art: (c) => `${fill(tallShaft, c)}${heeledFoot(c)}${line('M83.2 216.4Q89.8 214.4 96.8 216.4', edge(c), 0.9)}${line('M93 217V236', isDark(c) ? METAL : edge(c), 0.9)}${dot(93, 218, 1.1, METAL)}${line('M84.6 233.4q3 1.6 5.4.4M85 236.6q3 1.4 5.4 0', edge(c), 0.9)}${gleam(c, 'M86.4 219Q86.8 226 86.2 231.6', 2)}`,
  },
};
