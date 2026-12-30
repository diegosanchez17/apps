// What the characters wear from the waist up.

import {
  BLACK_HOODIE, bloom, both, bow, contrast, CREAM, darker, dashes, dot, edge, fill, gleam, GOLD, isDark, isLight, isWarm, lighter, line, METAL, neck, shade, star, STITCH, tropical,
} from './character-cloth';
import type { Bottom } from './character-bottoms';
import { DRESSES } from './character-dresses';
import { HOODIE_PRINT } from './character-print';

export interface Sleeve {
  length: 'larga' | 'codo' | 'corta' | 'nada';
  color: string;
  cuff?: string;
  // Two lines down a long sleeve.
  stripes?: string;
  // Bands round the whole sleeve, and how they are spaced when they are not the wide ones.
  rings?: string;
  ringDash?: string;
  // Edge of a short sleeve.
  trim?: string;
  // A long sleeve under the short one.
  under?: string;
  // How much wider than the arm a short sleeve is, when it is gathered.
  puff?: number;
  // Without a sleeve, a gathered band round the arm under a bare shoulder.
  frill?: string;
  // Printed on the upper arm, around 0,0.
  motif?: string;
}

export interface Top {
  // Of a dress (character-dresses.ts): it goes in place of what is worn below.
  skirt?: Bottom;
  // The belly shows, so the bare body is drawn.
  isCropped?: boolean;
  // How much of the waist and the hips it hides, from 0 (it follows the figure) to 1.
  ease?: number;
  // Where it ends, for its shadow; `null` when it brings its own.
  hem?: number | null;
  // It has a drawing where the folds would go.
  isPrinted?: boolean;
  sleeve(color: string): Sleeve;
  art(color: string, skin: string): string;
}

const roundNeck = (skin: string, trim: string, width = 1.6): string =>
  `${neck(skin)}${fill('M92 140.2Q100 150.5 108 140.2Z', skin)}${line('M91.6 140.4Q100 151.5 108.4 140.4', trim, width)}`;
// Long tops end at the waistband (y 191), so the trousers are seen whole.
const teeBody = (color: string): string =>
  fill('M77.5 156Q77.5 142 92 140.2H108Q122.5 142 122.5 156L121.4 187Q120.8 191.6 115 191.6H85Q79.2 191.6 78.6 187Z', color);
const cropBody = (color: string, bottom: number): string =>
  fill(`M77.5 156Q77.5 142 92 140.2H108Q122.5 142 122.5 156L120.4 ${bottom}H79.6Z`, color);
const jacketBody = (color: string): string =>
  fill('M76.5 157Q76 142 92 140H108Q124 142 123.5 157Q125 172 122.5 184.5Q121.5 191 115 191.4H85Q78.5 191 77.5 184.5Q75 172 76.5 157Z', color);
// The ribbed band at the bottom of a jacket or a jumper.
const band = (y: number, color: string, height = 6.8): string => `<rect x="78.5" y="${y}" width="43" height="${height}" rx="${height * 0.44}" fill="${color}" />
      ${line([82, 86, 90, 94, 98, 102, 106, 110, 114, 118].map((x) => `M${x} ${(y + 1.5).toFixed(1)}v${(height - 3).toFixed(1)}`).join(''), edge(color), 0.7, 'opacity=".7"')}`;

const long = (color: string): Sleeve => ({ length: 'larga', color, cuff: color === BLACK_HOODIE ? '#141519' : darker(color, 0.22) });
const short = (color: string): Sleeve => ({ length: 'corta', color, trim: edge(color) });
const none = (color: string): Sleeve => ({ length: 'nada', color });

// The hood, lying round the neck.
const hood = (color: string, skin: string, inside: string): string => {
  const cloth = isDark(color) ? lighter(color, 0.07) : darker(color, 0.09);
  return `${fill('M87 144.4Q87.4 137.6 94 136.8H106Q112.6 137.6 113 144.4Q108.6 153 100 153.6Q91.4 153 87 144.4Z', cloth)}
      ${fill('M91.2 139.4H108.8Q107 147.6 100 148.4Q93 147.6 91.2 139.4Z', inside)}${neck(skin)}
      ${line('M87.4 145Q91.8 153 100 153.5Q108.2 153 112.6 145', edge(color), 0.9)}`;
};
const strings = (color: string): string => `${line('M95.6 152.2v7.2M104.4 152.2v5.6', color, 1.2)}${line('M95.6 159.6v1.8M104.4 158v1.8', color, 2)}`;

// `collar` goes in place of the hood.
function hoodie(color: string, skin: string, print: string, collar?: string): string {
  const [hem, pocket, seam] = color === BLACK_HOODIE ? ['#141519', '#17181c', '#2e3138'] : [darker(color, 0.22), darker(color, 0.1), darker(color, 0.3)];
  return `<path d="M76.5 157Q76 142 92 140H108Q124 142 123.5 157Q126 171 122.5 184.5Q121.5 191 115 191.4H85Q78.5 191 77.5 184.5Q74 171 76.5 157Z" fill="${color}" />
      ${band(185, hem, 6.6)}
      <path d="M87.5 174H112.5L114.6 184H85.4Z" fill="${pocket}" />
      <path d="M88.4 175.2L86.6 183M111.6 175.2L113.4 183" stroke="${seam}" stroke-width="1" />
      ${print}
      ${collar ?? hood(color, skin, hem)}`;
}

const dyes = (c: string): string[] => (isLight(c) ? ['#f2a154', '#e2689c', '#5aa9d6'] : ['#ffd45e', lighter(c, 0.62), isDark(c) ? '#8a5bd0' : darker(c, 0.3)]);

// Panels of an open shirt or jacket over a T-shirt, drawn as the left one.
const openPanel = 'M76.5 157Q76 142 92 140L95.6 152L94.8 189.4H81Q78 189 77.6 183Q75.4 169 76.5 157Z';

export const TOPS: Record<string, Top> = {
  estampada: { ease: 0.35, isPrinted: true, sleeve: long, art: (c, skin) => hoodie(c, skin, `<image href="${HOODIE_PRINT}" x="88" y="155" width="24" height="18.67" />`, roundNeck(skin, edge(c), 2.2)) },
  sudadera: { ease: 0.35, isPrinted: true, sleeve: long, art: (c, skin) => `${hoodie(c, skin, '')}${strings(contrast(c))}${line('M86.6 168.6q3.6 2.2 7 1.2M113 165.6q-2.6 2.8-6 2.8', edge(c), 1, 'opacity=".8"')}` },
  camiseta: {
    sleeve: short,
    art: (c, skin) => `${teeBody(c)}${roundNeck(skin, edge(c), 2.2)}${line('M80.2 188.4h39.6', edge(c), 0.9)}
      ${fill('M104.6 156.6H112.6V164L108.6 166.4L104.6 164Z', isDark(c) ? lighter(c, 0.06) : darker(c, 0.07))}${line('M104.6 156.6H112.6M104.6 156.6V164L108.6 166.4L112.6 164V156.6', edge(c), 0.8)}`,
  },
  tirantes: {
    sleeve: none,
    art: (c, skin) => `${neck(skin)}${fill('M87 141.6L91.4 141Q92 154 100 154Q108 154 108.6 141L113 141.6Q113.4 156 121.2 160.6L121.4 187Q121 191.6 115 191.6H85Q79 191.6 78.6 187L78.8 160.6Q86.6 156 87 141.6Z', c)}
      ${line('M91.4 141Q92 154 100 154Q108 154 108.6 141', edge(c), 1.7)}${line('M87.2 141.8Q86.8 155.6 79.2 160.4M112.8 141.8Q113.2 155.6 120.8 160.4', edge(c), 1.3)}${line('M80.2 188.4h39.6', edge(c), 0.9)}`,
  },
  top: {
    isCropped: true, hem: null, sleeve: none,
    art: (c, skin) => `${neck(skin)}${fill('M87.4 141.6L91 141Q91.6 153 100 153Q108.4 153 109 141L112.6 141.6Q113 155 121.4 160L119.7 173.6Q100 177.6 80.3 173.6L78.6 160Q87 155 87.4 141.6Z', c)}
      ${shade(c, 'M114.6 157Q118 159.2 121.4 160L119.7 173.6Q115.6 174.6 112 175Q116 166 114.6 157Z')}${fill('M79.8 169.4Q100 173.6 120.2 169.4L119.7 173.6Q100 177.6 80.3 173.6Z', isDark(c) ? lighter(c, 0.1) : darker(c, 0.16))}
      ${line('M91 141.2Q91.6 153 100 153Q108.4 153 109 141.2', edge(c), 1.2)}${line('M87.6 164.4Q93 168.6 98.6 165.4M112.4 164.4Q107 168.6 101.4 165.4M100 156.4v7', edge(c), 1)}${gleam(c, 'M86 160Q85.4 163 86 166', 1.5)}`,
  },

  // --- Now ---
  oversize: {
    ease: 0.7, isPrinted: true, sleeve: (color) => ({ length: 'codo', color }),
    art: (c, skin) => {
      const ink = contrast(c);
      return `${fill('M75.4 158Q75.4 142 91 140H109Q124.6 142 124.6 158L124.8 187.4Q124.4 191.6 119 191.6H81Q75.6 191.6 75.2 187.4Z', c)}${roundNeck(skin, edge(c), 2.6)}
      <circle cx="100" cy="167" r="7" fill="${ink}" />${line('M94 165.4h12M93.4 168.4h13.2M94.8 171.4h10.4', c, 1.1)}
      ${line('M91 178.4h18M94 181.6h12', ink, 1.3)}${line('M77.4 188.4h45.2', edge(c), 0.9)}`;
    },
  },
  culturista: {
    isPrinted: true, hem: null, sleeve: none,
    // Thin straps and sides cut down to the ribs.
    art: (c, skin) => {
      const ink = contrast(c);
      return `${neck(skin)}${fill('M89.6 141L92.4 140.6Q92 158 100 159Q108 158 107.6 140.6L110.4 141Q109.6 160 120.6 171.6L121.2 187Q120.8 191.6 115 191.6H85Q79.2 191.6 78.8 187L79.4 171.6Q90.4 160 89.6 141Z', c)}
      ${line('M92.4 140.8Q92 158 100 159Q108 158 107.6 140.8M89.6 141.2Q90.4 160 79.6 171.4M110.4 141.2Q109.6 160 120.4 171.4', ink, 1)}
      ${line('M90.6 173.6H109.4', ink, 1.7)}${line('M93 169.8v7.6M107 169.8v7.6', ink, 2.6)}${line('M89.8 171.4v4.4M110.2 171.4v4.4', ink, 2)}${line('M94 182h12', ink, 1.3)}${shade(c, 'M116.4 167.6Q118.4 170 120.2 171.8L120 187Q119.4 190.4 115 190.8H111.8Q117.2 180 116.4 167.6Z')}`;
    },
  },
  compresion: {
    isPrinted: true, sleeve: long,
    art: (c, skin) => `${neck(skin)}${fill('M78.2 156Q78.2 142 92 140.4H108Q121.8 142 121.8 156L118.9 176L119.9 191.6H80.1L81.1 176Z', c)}
      ${both(fill('M78.4 160Q80.6 157 82.4 158.4Q88.4 172 87.2 191.6H80.1L81.1 176Z', isDark(c) ? lighter(c, 0.08) : darker(c, 0.13)))}${both(line('M82.4 158.6Q88.4 172 87.2 191', edge(c), 1))}
      <rect x="93.6" y="135.6" width="12.8" height="7.4" rx="2.4" fill="${isDark(c) ? lighter(c, 0.08) : darker(c, 0.14)}" />
      ${line('M91 141.4Q89 156 79.4 162M109 141.4Q111 156 120.6 162', contrast(c), 0.9, 'opacity=".75"')}${line('M97.4 151l2.6-2.4 2.6 2.4', contrast(c), 1.4)}
      ${line('M90.4 162.6Q95 167 99.4 163.4M109.6 162.6Q105 167 100.6 163.4M100 168v14M94 173.6h3.4M102.6 173.6h3.4M94.6 179.6h3M102.4 179.6h3', edge(c), 0.9, 'opacity=".7"')}`,
  },
  corta: {
    isCropped: true, hem: 175, sleeve: long,
    art: (c, skin) => `${cropBody(c, 178)}${band(174.8, isDark(c) ? darker(c, 0.3) : darker(c, 0.2))}${hood(c, skin, darker(c, 0.24))}${strings(contrast(c))}`,
  },
  asimetrico: {
    isCropped: true, hem: null, sleeve: none,
    art: (c, skin) => `${neck(skin)}${fill('M107.4 141L113 141.6Q113.4 155 121.4 160L119.7 175Q100 178 80.3 175L78.6 160.6Q98.6 160 107.4 141Z', c)}
      ${shade(c, 'M114.6 157Q118 159.2 121.4 160L119.7 175Q115.6 175.6 111.6 175.8Q116 166 114.6 157Z')}${line('M79.2 161.6Q99.6 161 107.8 142', edge(c), 1.5)}
      ${line('M108.4 150Q102 163 87 166M110 156Q104.6 166 95 169.6', edge(c), 0.9, 'opacity=".8"')}${line('M80.6 172.4Q100 175.4 119.4 172.4', contrast(c), 1.7)}`,
  },
  camisola: {
    isPrinted: true, sleeve: none,
    // Satin, with lace round the neckline and the hem.
    art: (c, skin) => {
      const lace = isLight(c) ? '#fff' : lighter(c, 0.55);
      const top = 'M79.2 161.4Q84.8 159 87.8 153.6Q94.2 153.2 100 158.8Q105.8 153.2 112.2 153.6Q115.2 159 120.8 161.4';
      return `${neck(skin)}${line('M91.6 141L88.8 154.6M108.4 141L111.2 154.6', c, 1.6)}${fill('M78.6 161Q84.6 158.6 87.4 153Q94.4 152.8 100 158.2Q105.6 152.8 112.6 153Q115.4 158.6 121.4 161L121.4 187Q121 191.6 115 191.6H85Q79 191.6 78.6 187Z', c)}
      ${line(top, edge(c), 3)}${line(top, lace, 2.2)}${line(top, c, 1, 'stroke-dasharray=".1 2.3"')}${fill('M78.9 185.4H121.1L121.4 187Q121 191.6 115 191.6H85Q79 191.6 78.6 187Z', lace)}${line('M81 188.4H119.4', edge(lace), 1.1, 'stroke-dasharray=".1 2.6"')}${line('M79 185.4H121', edge(c), 0.7)}
      ${line('M90 166Q88.4 175 89.6 183M110.4 167Q111.8 176 110.6 183M99.4 166Q98.4 171 99 175', edge(c), 0.9, 'opacity=".75"')}${gleam(c, 'M85.4 165Q84.4 173 84.8 181M104.6 163.6Q105.6 168 105.2 173', 1.8)}${bow(100, 160.4, 0.5, lace)}`;
    },
  },
  halter: {
    isCropped: true, hem: null, sleeve: none,
    art: (c, skin) => `${neck(skin)}${fill('M94 139.8Q100 142.6 106 139.8Q108.4 152 121.4 160.6L119.7 175.2Q100 178.6 80.3 175.2L78.6 160.6Q91.6 152 94 139.8Z', c)}${shade(c, 'M113 155.8Q117 158.6 121.4 160.6L119.7 175.2Q115.6 175.9 112 176.2Q115.6 166 113 155.8Z')}
      ${fill('M100 146.6Q96.4 153.4 100 158.4Q103.6 153.4 100 146.6Z', skin)}${line('M100 146.6Q96.4 153.4 100 158.4Q103.6 153.4 100 146.6Z', edge(c), 0.9)}${line('M94 139.8Q91.6 152 79.2 160.4M106 139.8Q108.4 152 120.8 160.4', edge(c), 1.1)}<rect x="93.4" y="137.4" width="13.2" height="4.4" rx="2" fill="${edge(c)}" />
      ${line('M100 158.4V175.6M97 162Q92 165 86 165.4M103 162Q108 165 114 165.4M97 168Q92.6 170.6 87.4 171M103 168Q107.4 170.6 112.6 171', edge(c), 0.9, 'opacity=".85"')}${gleam(c, 'M90.4 156.4Q87 160 84.6 161.6', 1.6)}`,
  },
  corse: {
    isCropped: true, hem: null, sleeve: none,
    art: (c, skin) => {
      const ink = contrast(c);
      return `${neck(skin)}${fill('M78.6 161Q82.6 153 91 153Q97.2 153.2 100 158.4Q102.8 153.2 109 153Q117.4 153 121.4 161L119.7 174L119.2 182.6Q108 183.6 100 189.4Q92 183.6 80.8 182.6L80.3 174Z', c)}${shade(c, 'M114.4 154.4Q119 156.4 121.4 161L119.7 174L119.2 182.6Q115 182.8 112 183.6Q116.4 170 114.4 154.4Z')}
      ${both(line('M86.4 156Q88.4 170 86 182.6M91.8 154.6Q93.8 170 92.4 184.4', edge(c), 1))}${line('M97 161.4V184.6M103 161.4V184.6', edge(c), 0.9)}${line('M97 163.6L103 167.4M103 163.6L97 167.4M97 169.6L103 173.4M103 169.6L97 173.4M97 175.6L103 179.4M103 175.6L97 179.4', ink, 1)}
      ${line('M79.1 161.2Q83 153.4 91 153.4Q97 153.6 100 159Q103 153.6 109 153.4Q117 153.4 120.9 161.2', ink, 1.4)}${bow(100, 182.6, 0.55, ink)}${gleam(c, 'M84.4 162Q85.4 170 84.4 178', 1.6)}`;
    },
  },
  volantes: {
    isCropped: true, hem: null, sleeve: (c) => ({ length: 'nada', color: c, frill: lighter(c, isDark(c) ? 0.1 : 0) }),
    // Off the shoulders: a deep ruffle all the way round.
    art: (c, skin) => {
      const frill = isDark(c) ? lighter(c, 0.1) : c;
      return `${neck(skin)}${fill('M78.4 158H121.6L119.7 175.4Q100 179 80.3 175.4Z', c)}${line('M88 169Q87 173 87.6 176M100 169V177.4M112 169Q113 173 112.4 176', edge(c), 0.9, 'opacity=".85"')}
      ${fill('M77.6 153.6Q100 160.4 122.4 153.6L124.4 165.6Q120.6 169.4 116.4 166.6Q112.4 170.6 108.2 167.6Q104 171.4 100 168.2Q96 171.4 91.8 167.6Q87.6 170.6 83.6 166.6Q79.4 169.4 75.6 165.6Z', edge(c))}${fill('M77.6 152.6Q100 159.4 122.4 152.6L124.4 164.2Q120.6 168 116.4 165.2Q112.4 169.2 108.2 166.2Q104 170 100 166.8Q96 170 91.8 166.2Q87.6 169.2 83.6 165.2Q79.4 168 75.6 164.2Z', frill)}
      ${line('M84.4 156.6L83.4 163M92 158.2L91.6 164.2M100 158.6V164.6M108 158.2L108.4 164.2M115.6 156.6L116.6 163', edge(c), 0.9)}${line('M78 153.6Q100 160.4 122 153.6', contrast(c), 1.1)}`;
    },
  },
  nudo: {
    isCropped: true, hem: 174, isPrinted: true, sleeve: short,
    art: (c, skin) => `${cropBody(c, 175)}${roundNeck(skin, edge(c), 2.2)}
      ${both(fill('M100 162.6Q97.8 158 94 159.4Q91.4 162 94 165L100 170.4Z', isLight(c) ? '#e2689c' : contrast(c)))}${line('M96.6 175.6Q90 171.6 82.6 172M97 173.4Q91 167.4 84 165.6M103.4 175.6Q110 171.6 117.4 172M103 173.4Q109 167.4 116 165.6', edge(c), 1)}
      ${both(fill('M99.6 176Q94.6 178.4 91.4 184.4Q95.6 185.8 99 184Q101 180 100.6 176.4Z', isDark(c) ? lighter(c, 0.07) : darker(c, 0.06)))}${both(line('M97.6 178.6Q95 181 93.8 183.6', edge(c), 0.8))}<rect x="96.6" y="172.8" width="6.8" height="5.6" rx="2.4" fill="${isDark(c) ? lighter(c, 0.12) : darker(c, 0.13)}" />`,
  },
  cruzado: {
    isCropped: true, hem: 173, isPrinted: true, sleeve: long,
    // A ballet wrap, tied at the side.
    art: (c, skin) => {
      const flap = isDark(c) ? lighter(c, 0.07) : darker(c, 0.05);
      return `${cropBody(c, 174)}${neck(skin)}${fill('M91.6 140L100.6 160L108.4 140Z', skin)}${fill('M108 139.8L111.6 140.4L117 146L92 175H79.8L80.4 168.6Q99 162 108 139.8Z', c)}${fill('M92 139.8L88.4 140.4L82 147L108 175H120.4L119.8 168.6Q101 162 92 139.8Z', flap)}
      ${line('M92 140Q101 162 119.6 168.6', edge(c), 1.4)}${line('M108 140Q105.4 151 99.4 158.4', edge(c), 1.4)}${line('M91.4 149.6Q101 164.6 118.6 171.6M88.4 154Q97 167 108.6 173.8', edge(c), 0.8, 'opacity=".75"')}
      <rect x="79.6" y="171.4" width="40.8" height="4.2" rx="1.6" fill="${isDark(c) ? lighter(c, 0.12) : darker(c, 0.14)}" />${bow(113, 174, 0.82, isDark(c) ? lighter(c, 0.2) : darker(c, 0.2))}`;
    },
  },
  entallada: {
    isPrinted: true, sleeve: long,
    // For training: zipped up and shaped by its seams.
    art: (c, skin) => {
      const panel = isDark(c) ? lighter(c, 0.08) : darker(c, 0.11);
      return `${neck(skin)}${fill('M78 156Q78 142 92 140.2H108Q122 142 122 156L118.4 174L121 191.6H79L81.6 174Z', c)}${both(fill('M78.2 159Q82 157.4 83.6 152Q90.4 166 86 177Q85.4 184 87.4 191.6H79L81.6 174Z', panel))}${both(line('M83.6 152Q90.4 166 86 177Q85.4 184 87.4 191.2', edge(c), 1.1))}
      ${fill('M91 144.6Q90.4 136.4 93.2 134.4Q100 139.4 106.8 134.4Q109.6 136.4 109 144.6Q100 149.4 91 144.6Z', c)}${line('M91.2 144.4Q100 149.2 108.8 144.4M92.6 138Q100 142.6 107.4 138', edge(c), 0.9)}${line('M100 142.6V191.4', edge(c), 1.6)}${line('M100 142.6V191.4', METAL, 0.7, 'stroke-dasharray=".8 1"')}
      <rect x="98.8" y="146" width="2.4" height="5.4" rx="1" fill="${contrast(c)}" />${line('M90.4 178.6L93.4 186.4M109.6 178.6L106.6 186.4', edge(c), 1.2)}${line('M108 160.4l1.8-1.7 1.8 1.7', contrast(c), 1.2)}${gleam(c, 'M93.4 152Q95 162 93.2 172', 1.9)}`;
    },
  },
  cortavientos: {
    isPrinted: true, sleeve: (c) => ({ ...long(contrast(c)), cuff: c }),
    art: (c, skin) => {
      const ink = contrast(c);
      const flash = isLight(c) ? '#27a39c' : '#f0a63a';
      return `${jacketBody(c)}${band(184.8, isDark(c) ? darker(c, 0.3) : darker(c, 0.18))}${fill('M76.4 158Q76 142 92 140H108Q124 142 123.6 158L112 166L100 156.6L88 166Z', ink)}
      ${line('M77 162L88 169.4L100 160.2L112 169.4L123 162', flash, 2.6)}${neck(skin)}
      ${fill('M89.6 143.4Q89 136.4 93.4 135.2Q100 142 106.6 135.2Q111 136.4 110.4 143.4Q100 149.6 89.6 143.4Z', c)}${line('M90 143.2Q100 149.2 110 143.2', edge(c), 0.9)}
      ${line('M100 146V185', edge(ink), 1.3)}<rect x="98.8" y="150" width="2.4" height="5" rx="1" fill="${METAL}" />${line('M85.6 174l4 6.4M114.4 174l-4 6.4', edge(c), 1.4)}`;
    },
  },
  acolchada: {
    ease: 0.6, isPrinted: true, sleeve: (c) => ({ ...long(c), rings: edge(c), ringDash: '1.1 7' }),
    art: (c, skin) => `${fill('M75.4 157Q75 141.4 91 139.4H109Q125 141.4 124.6 157Q126.6 164 124.8 169Q126.4 175 124 181Q124.4 191.6 117 191.6H83Q75.6 191.6 76 181Q73.6 175 75.2 169Q73.4 164 75.4 157Z', c)}
      ${line('M76 157Q88 160.6 99 157.6M101 157.6Q112 160.6 124 157M75.8 168.6Q88 172.2 99 169.2M101 169.2Q112 172.2 124.2 168.6M76.4 180Q88 183.6 99 180.6M101 180.6Q112 183.6 123.6 180', edge(c), 1.4)}
      ${gleam(c, 'M85.4 162Q90 163.6 95.6 162.6M85 173.6Q90 175.2 95.6 174.2M103.6 162.8Q107 163.6 111 162.8M103.6 174.4Q107 175.2 111 174.4M88 149.4Q91 151.4 95.6 150.8', 1.8)}${neck(skin)}
      ${fill('M88.4 144.6Q87 134.6 92.4 133Q100 141.6 107.6 133Q113 134.6 111.6 144.6Q100 152 88.4 144.6Z', c)}${line('M88.6 144.6Q100 152 111.4 144.6M89 139.6Q94 144.6 100 144.8Q106 144.6 111 139.6', edge(c), 1.1)}
      ${line('M100 145V191', contrast(c), 1.5)}<rect x="98.8" y="150.6" width="2.4" height="5" rx="1" fill="${METAL}" />`,
  },

  // --- 2000s ---
  chandal: {
    isPrinted: true, sleeve: (c) => ({ ...long(c), stripes: contrast(c) }),
    art: (c, skin) => `${jacketBody(c)}${band(184.8, isDark(c) ? darker(c, 0.3) : darker(c, 0.2))}${neck(skin)}
      ${both(fill('M77 154Q78 142 92 140L94 146Q86 150 77 154Z', contrast(c), 'opacity=".95"'))}
      ${both(fill('M100 152L91 141.6Q90.6 137.4 93.4 136.6Q95.6 142 100 146Z', isDark(c) ? lighter(c, 0.1) : darker(c, 0.2)))}
      ${line('M100 148V191.4', contrast(c), 1.2)}<rect x="98.9" y="154" width="2.2" height="5" rx="1" fill="${METAL}" />
      ${line('M84.6 173l3.6 8M115.4 173l-3.6 8', edge(c), 1.3)}${star(109.6, 163, 0.75, contrast(c))}`,
  },
  terciopelo: {
    isCropped: true, hem: 181, isPrinted: true, sleeve: long,
    art: (c, skin) => {
      const shine = lighter(c, 0.34);
      return `${cropBody(c, 184)}${band(180.4, isDark(c) ? darker(c, 0.3) : darker(c, 0.18))}
      ${neck(skin)}${fill('M93 141L100 160L107 141Z', skin)}${fill('M95.4 151.4Q100 154 104.6 151.4L100 160Z', '#fbfbfd')}
      ${both(fill('M100 162L90 141.4Q91 137.4 94 138.4Q95 148 100 156Z', isDark(c) ? lighter(c, 0.1) : darker(c, 0.14)))}
      ${line('M100 160v27', '#e6e9ef', 1.1)}<circle cx="100" cy="162" r="1.5" fill="#f5d66b" />
      ${line('M87.6 154Q86.4 166 88 177M112.4 156Q113.4 167 112 177M92.4 162Q91.4 171 92.8 177', shine, 1.5, 'opacity=".45"')}
      <g fill="${isLight(c) ? contrast(c) : '#fff'}">${[[106, 168], [108.4, 166.6], [110.6, 168], [110, 170.4], [108.3, 172.4], [106.6, 170.4]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r=".8" />`).join('')}</g>`;
    },
  },
  baby: {
    isCropped: true, hem: 175, isPrinted: true, sleeve: (c) => ({ ...short(c), trim: contrast(c) }),
    art: (c, skin) => `${cropBody(c, 177)}${roundNeck(skin, contrast(c), 2)}${line('M80.4 176H119.6', contrast(c), 2.2)}
      ${both(`<path d="M100 164.6Q96.6 156.4 91.4 158.4Q89.4 163 95 165.4Q91.6 168 94 171Q98.4 171.6 100 165.6Z" fill="${isLight(c) ? '#e2689c' : '#fff'}" />${line('M97.6 163.6Q94.6 160.4 92.8 160.8M97.8 166.8Q95.8 168.4 95.2 169.8', isLight(c) ? '#f7c3d8' : lighter(c, 0.5), 0.8)}`)}
      ${line('M100 162.6v6.4M100 162.4l-1.8-2.6M100 162.4l1.8-2.6', isDark(c) ? '#8d93a1' : darker(c, 0.5), 1)}`,
  },
  superpuesta: {
    isPrinted: true, sleeve: (c) => ({ ...short(c), under: contrast(c), rings: darker(contrast(c), 0.32) }),
    art: (c, skin) => `${teeBody(c)}<rect x="79.4" y="187.6" width="41.2" height="4.2" rx="2" fill="${contrast(c)}" />${roundNeck(skin, contrast(c), 2.6)}
      ${line('M91 143Q100 155 109 143', edge(c), 1.2)}${star(100, 171, 2, contrast(c))}${star(100, 171, 1.15, c)}`,
  },
  bandana: {
    isCropped: true, hem: null, sleeve: none,
    art: (c, skin) => {
      const ink = contrast(c);
      return `${neck(skin)}${line('M94 140.6L90.4 152M106 140.6L109.6 152', c, 1.8)}
      ${fill('M88.4 151Q100 157 111.6 151Q115 157 121.4 160.6L120.4 167.6L100 188L79.6 167.6L78.6 160.6Q85 157 88.4 151Z', c)}${shade(c, 'M111.6 151Q115 157 121.4 160.6L120.4 167.6L100 188L98 186Q113 170 111.6 151Z')}
      ${line('M88.6 151.4Q100 157.2 111.4 151.4', edge(c), 1.1)}${line('M84 161.4L84.4 167L100 183.6L115.6 167L116 161.4', ink, 0.9)}
      <g fill="${ink}"><circle cx="100" cy="166" r="2.4" /><circle cx="93" cy="163" r="1.1" /><circle cx="107" cy="163" r="1.1" /><circle cx="94.4" cy="169.6" r="1.1" /><circle cx="105.6" cy="169.6" r="1.1" /><circle cx="100" cy="173.6" r="1.1" /><circle cx="88.6" cy="165.4" r=".9" /><circle cx="111.4" cy="165.4" r=".9" /><circle cx="100" cy="159.4" r=".9" /></g><circle cx="100" cy="166" r="1" fill="${c}" />`;
    },
  },
  baloncesto: {
    isPrinted: true, sleeve: none,
    art: (c, skin) => {
      const ink = contrast(c);
      return `${neck(skin)}${fill('M84.6 141.8L91 141Q93 154 100 156Q107 154 109 141L115.4 141.8Q115 155 122 161L122.8 187.6Q122.4 191.6 117 191.6H83Q77.6 191.6 77.2 187.6L78 161Q85 155 84.6 141.8Z', c)}
      ${both(fill('M78 161Q81 159 82.4 157.4Q86.6 166 86.4 191.6H83Q77.6 191.6 77.2 187.6Z', ink))}${line('M91 141Q93 154 100 156Q107 154 109 141', ink, 1.8)}
      ${line('M84.8 142Q85 155 78.4 160.8M115.2 142Q115 155 121.6 160.8', ink, 1.4)}
      ${line('M90.6 168.6Q90.6 165.6 93.4 165.6H94.4Q97.2 165.6 97.2 168.6V179.4Q97.2 182.4 94.4 182.4H93.4Q90.6 182.4 90.6 179.4ZM107 165.6L102 177.4H110M107.6 172V182.4', ink, 2.6)}`;
    },
  },
  futbol: {
    isPrinted: true, sleeve: (c) => ({ ...short(c), trim: contrast(c) }),
    art: (c, skin) => {
      const ink = contrast(c);
      return `${teeBody(c)}<g fill="${ink}"><path d="M96.8 141H103.2V191.6H96.8Z" /><path d="M84.6 142.2Q87.4 141 90.4 140.6V191.6H85L84.6 191.5Z" /><path d="M115.4 142.2Q112.6 141 109.6 140.6V191.6H115L115.4 191.5Z" /></g>
      ${neck(skin)}${fill('M92 140.2L100 151.4L108 140.2Z', skin)}${line('M91.6 140.6L100 152L108.4 140.6', isDark(c) ? lighter(c, 0.16) : darker(c, 0.22), 2.2)}
      ${fill('M103.4 157.4H110.6V162.6Q110.6 165.8 107 167.4Q103.4 165.8 103.4 162.6Z', GOLD)}${fill('M104.8 158.8H107V165.4Q104.8 164.4 104.8 162.4Z', c)}${line('M90.6 160.6l2.2 2.2 3.8-4.4', isLight(c) ? ink : '#fff', 1.5)}`;
    },
  },
  tiedye: {
    isPrinted: true,
    sleeve: (c) => {
      const [sun, pale, deep] = dyes(c);
      return { ...short(c), motif: `${line('M-3.4-3.6Q.4-5 3.4-3', pale, 2)}${line('M-3.8 0Q0-1.8 3.4.4', sun, 2)}${line('M-3.8 3.6Q0 1.8 3 3.8', deep, 2)}` };
    },
    art: (c, skin) => {
      const [sun, pale, deep] = dyes(c);
      // Arms of a spiral round the chest.
      return `${teeBody(c)}<g transform="translate(100 168)">${[pale, sun, deep, pale, sun, deep].map((color, i) => `<path transform="rotate(${i * 60})" d="M0 0Q8.4-1.6 9.6-9.4Q9.8-15.6 4-20.4Q14.6-17.8 16.6-9.4Q12.4 1.6 0 0Z" fill="${color}" />`).join('')}<circle r="2.2" fill="${sun}" /></g>${roundNeck(skin, edge(c), 2.2)}`;
    },
  },

  pelito: {
    ease: 0.4, isPrinted: true, sleeve: (c) => ({ ...long(c), cuff: isLight(c) ? '#fff' : lighter(c, 0.3), rings: isLight(c) ? darker(c, 0.05) : lighter(c, 0.12), ringDash: '1.6 3.4' }),
    // Fake fur, worn open: tufts all over and a big collar.
    art: (c, skin) => {
      const tuft = isLight(c) ? darker(c, 0.12) : lighter(c, 0.26);
      const puffs = (at: number[][], color: string): string => `<g fill="${color}">${at.map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" />`).join('')}</g>`;
      return `${teeBody('#f6f5f1')}${roundNeck(skin, '#d8d5cb', 1.4)}${line('M97 171q2.6 1.4 5.6.4M97.4 180.4q2.4 1.2 5 .2', '#dcd8cd', 0.9)}
      ${both(`${fill('M75.6 157Q75 142 90 140L95 154L94.4 187H80Q76.4 186 76.4 181Q74 169 75.6 157Z', c)}${puffs([[78, 187, 2.9], [82.4, 188.6, 3], [87, 188.8, 3], [91.6, 188, 3], [94.2, 183.6, 2.3], [94.8, 178, 2.3], [95, 172.4, 2.3], [95.2, 166.8, 2.3], [95.2, 161.2, 2.4]], c)}
      ${line('M80 160q1.6 2 3.4.2M86.4 163.6q1.6 2 3.4.2M80.6 168.4q1.6 2 3.4.2M87 172q1.6 2 3.4.2M80.8 176.8q1.6 2 3.4.2M87 180.4q1.6 2 3.4.2M80.6 185q1.6 2 3.4.2', tuft, 1.1)}${puffs([[85.4, 143, 3.6], [84.4, 148.4, 3.8], [86.6, 153.6, 3.8], [91, 157.4, 3.4], [90, 141, 3.2]], isDark(c) ? lighter(c, 0.1) : isLight(c) ? '#fff' : lighter(c, 0.16))}
      ${line('M83 146.6q1.6 1.8 3 .2M85.6 152.6q1.6 1.8 3.2.2M89.4 156.8q1.4 1.4 2.6.2', tuft, 1)}`)}`;
    },
  },

  // --- Vintage ---
  blusa: {
    isPrinted: true, sleeve: (c) => ({ ...short(c), trim: isLight(c) ? darker(c, 0.16) : lighter(c, 0.4), puff: 5 }),
    art: (c, skin) => {
      const collar = isLight(c) ? '#fff' : CREAM;
      return `${teeBody(c)}${neck(skin)}${fill('M93 140.4L100 148L107 140.4Z', skin)}${line('M100 152V191', edge(c), 1)}${[165.4, 173.4, 181.4].map((y) => dot(100, y, 1, collar)).join('')}
      ${line('M90.6 158Q89.4 172 90.6 186M109.4 158Q110.6 172 109.4 186M95.4 160Q95 172 95.4 186M104.6 160Q105 172 104.6 186', edge(c), 0.8, 'opacity=".7"')}
      ${both(`${fill('M100 149.6Q95.6 156.4 89.2 154.4Q84.4 150.6 86.8 142.6L93 139.2Q95.4 145.6 100 149.6Z', collar)}${line('M100 149.6Q95.6 156.4 89.2 154.4Q84.4 150.6 86.8 142.6', isLight(c) ? edge(c) : '#cfc6b2', 0.8)}`)}${bow(100, 152.4, 1, isLight(c) ? contrast(c) : darker(c, 0.3))}`;
    },
  },
  rebeca: {
    isCropped: true, hem: 178, isPrinted: true, sleeve: (c) => ({ ...long(c), cuff: darker(c, 0.12) }),
    art: (c, skin) => {
      const petals = isLight(c) ? '#e2689c' : '#fff6e6';
      const daisy = (x: number, y: number): string => `<g transform="translate(${x} ${y})"><g fill="${petals}">${[0, 72, 144, 216, 288].map((turn) => `<circle cy="-1.9" r="1.45" transform="rotate(${turn})" />`).join('')}</g><circle r="1.1" fill="${GOLD}" /></g>`;
      return `${cropBody(c, 180)}${neck(skin)}${fill('M91.4 140L100 158.4L108.6 140Z', skin)}${fill('M94 146Q100 150.4 106 146L100 158.4Z', '#fbfbfd')}${band(176.6, isDark(c) ? lighter(c, 0.08) : darker(c, 0.12), 5.4)}
      ${line('M90.8 140L100 159.4L109.2 140', isDark(c) ? lighter(c, 0.1) : darker(c, 0.12), 2.6)}${line('M100 159.4V181.6', isDark(c) ? lighter(c, 0.1) : darker(c, 0.12), 3)}${[162.6, 168.8, 175].map((y) => dot(100, y, 1.15, isLight(c) ? '#b9a78a' : '#fff')).join('')}
      ${daisy(88.4, 160)}${daisy(91.6, 169.6)}${daisy(85.4, 170.8)}${daisy(111.6, 160)}${daisy(108.4, 169.6)}${daisy(114.6, 170.8)}`;
    },
  },
  universitaria: {
    isPrinted: true, sleeve: (c) => ({ length: 'larga', color: contrast(c), cuff: c }),
    art: (c, skin) => {
      const ink = contrast(c);
      const G = 'M96 160.4Q94.8 158.4 92.4 158.4Q88.6 158.4 88.6 163.2Q88.6 168 92.6 168Q96 168 96 164.4H93.2';
      return `${jacketBody(c)}${band(184.8, isDark(c) ? darker(c, 0.3) : darker(c, 0.14))}${line('M80 187h40M80 189.4h40', ink, 0.9)}${neck(skin)}
      ${line('M91 140.6Q100 152 109 140.6', isDark(c) ? lighter(c, 0.1) : darker(c, 0.2), 3.6)}${line('M91.4 141Q100 151.6 108.6 141', ink, 0.9)}
      ${line('M100 148.6V184.8', edge(c), 1.2)}<g fill="${ink}">${[155, 163.4, 171.8, 180.2].map((y) => `<circle cx="102.6" cy="${y}" r="1.2" />`).join('')}</g>
      ${line(G, edge(c), 4.4)}${line(G, ink, 2.5)}${line('M84.6 173l4.4 5M115.4 173l-4.4 5', ink, 1.5)}`;
    },
  },
  rugby: {
    isPrinted: true, sleeve: (c) => ({ ...long(c), rings: contrast(c), cuff: CREAM }),
    art: (c, skin) => `${teeBody(c)}<g fill="${contrast(c)}"><path d="M77.6 156H122.4L122.2 163H77.8Z" /><path d="M78 169.5H122L121.8 176.5H78.2Z" /><path d="M78.4 183H121.6L121.4 187L120.8 189.4H79.2L78.6 187Z" /></g>
      ${neck(skin)}${fill('M93.6 141L100 151L106.4 141Z', skin)}<rect x="97.8" y="149" width="4.4" height="13" rx="1" fill="#fbfaf5" />
      ${both(fill('M100 150.4L92 139.4L88.4 142.4L94.6 152.6Z', '#fbfaf5'))}${line('M100 150.4L94.6 152.6M100 150.4l5.4 2.2M88.6 142.6L94.6 152.4M111.4 142.6L105.4 152.4', '#cfcabb', 0.8)}<circle cx="100" cy="155" r=".8" fill="#8b8778" /><circle cx="100" cy="159" r=".8" fill="#8b8778" />`,
  },
  vaquera: {
    isPrinted: true, sleeve: long,
    art: (c, skin) => `${teeBody('#f6f5f1')}${roundNeck(skin, '#d8d5cb', 1.4)}${line('M97 171q2.6 1.4 5.6.4M97.4 180.4q2.4 1.2 5 .2', '#dcd8cd', 0.9)}
      ${both(`${fill('M76.5 157Q76 142 92 140L95.6 152L94.8 187H79Q77.4 183 77.4 180Q75.4 169 76.5 157Z', c)}
      ${fill('M92.4 138.6L96.4 151L88.4 153.6L86.4 141.6Z', isDark(c) ? lighter(c, 0.1) : darker(c, 0.14))}<rect x="78" y="185.6" width="17" height="6" rx="1.4" fill="${isDark(c) ? darker(c, 0.3) : darker(c, 0.14)}" />
      ${dashes('M79 161H94.4M85.4 168L84 184.4M91.6 168L92 184.4M88.6 152L87 143')}
      ${fill('M82 161.6H92V166.4L87 168.6L82 166.4Z', isDark(c) ? lighter(c, 0.1) : darker(c, 0.18))}<circle cx="87" cy="165" r=".9" fill="${STITCH}" /><circle cx="93.4" cy="158" r=".8" fill="${STITCH}" /><circle cx="93.2" cy="173" r=".8" fill="${STITCH}" /><circle cx="93.2" cy="181.6" r=".8" fill="${STITCH}" />`)}
      ${gleam(c, 'M88 172.4v9M112.4 172.4v9', 2)}`,
  },
  rombos: {
    isPrinted: true, sleeve: (c) => ({ length: 'larga', color: isLight(c) ? '#a9c4e0' : '#f4f5f7', cuff: isLight(c) ? '#8fb0d2' : '#d9dce2' }),
    art: (c, skin) => {
      const shirt = isLight(c) ? '#a9c4e0' : '#f4f5f7';
      const ink = contrast(c);
      const diamond = (x: number, y: number, color: string): string => fill(`M${x} ${y - 8}L${x + 4.75} ${y}L${x} ${y + 8}L${x - 4.75} ${y}Z`, color);
      return `${teeBody(shirt)}${neck(skin)}${fill('M85 141.6L91 140.6L100 158L109 140.6L115 141.6Q114.6 155 121.6 160.4L121.4 187Q120.8 191.6 115 191.6H85Q79.2 191.6 78.6 187L78.4 160.4Q85.4 155 85 141.6Z', c)}
      ${[90.5, 100, 109.5].map((x) => diamond(x, 174.5, x === 100 ? lighter(c, 0.3) : ink)).join('')}
      ${dashes('M88.1 162.5L102.4 186.5M102.4 162.5L88.1 186.5M97.6 162.5L111.9 186.5M111.9 162.5L97.6 186.5', edge(c), 0.7)}
      ${line('M91 141L100 158L109 141', ink, 1.6)}${band(186.6, isDark(c) ? darker(c, 0.3) : darker(c, 0.2), 5.2)}
      ${both(fill('M100 150L93 139L89.6 141.6L95.4 152Z', shirt))}${line('M100 150L95.4 152L92 146M100 150L104.6 152L108 146', '#b9bec8', 0.7)}`;
    },
  },
  hawaiana: {
    isPrinted: true, sleeve: (c) => { const [one, , leaves] = tropical(c); return { ...short(c), motif: bloom(-0.6, 0.6, 0.8, one, leaves) }; },
    art: (c, skin) => {
      const [one, two, leaves] = tropical(c);
      return `${teeBody(c)}${bloom(89.4, 161, 1.15, one, leaves)}${bloom(110.6, 157.6, 0.95, two, leaves)}${bloom(107.6, 172, 1.2, one, leaves)}${bloom(91, 180.6, 1.05, two, leaves)}${bloom(112, 184.6, 0.8, one, leaves)}
      ${neck(skin)}${fill('M92.6 140.4L100 156L107.4 140.4Z', skin)}${line('M100 156V191', edge(c), 1.1)}
      ${both(`${fill('M100 158L91.8 139.4L86.6 142.6L91.4 153.4L95 151.4Z', isDark(c) ? lighter(c, 0.1) : lighter(c, 0.14))}${line('M100 158L95 151.4L91.4 153.4L86.6 142.6', edge(c), 0.8)}`)}${[164, 173.4, 182.8].map((y) => dot(100, y, 0.95, isLight(c) ? '#8b8778' : CREAM)).join('')}`;
    },
  },
  cuadros: {
    isPrinted: true, sleeve: (c) => ({ ...long(c), rings: isDark(c) ? '#8f2f3b' : darker(c, 0.32), ringDash: '3.4 6.2' }),
    art: (c, skin) => {
      const deep = isDark(c) ? '#8f2f3b' : darker(c, 0.32);
      return `${teeBody('#f6f5f1')}${roundNeck(skin, '#d8d5cb', 1.4)}${line('M97 171q2.6 1.4 5.6.4M97.4 180.4q2.4 1.2 5 .2', '#dcd8cd', 0.9)}
      ${both(`${fill(openPanel, c)}<g fill="${deep}" opacity=".62"><path d="M84 141.8L87.4 140.8V189.4H84Z" /><path d="M76.6 155.4H95.5V158.8H76.4Z" /><path d="M76.4 166.6H95.3V170H76.7Z" /><path d="M77 177.8H95V181.2H77.4Z" /></g>
      ${line('M91.4 144V189M77 162.6H95M77 174H95M78.4 185.4H94.6M80.4 146V188.6', isLight(c) ? '#fff' : lighter(c, 0.5), 0.7, 'opacity=".8"')}${line('M95.6 152L94.8 189.2', edge(c), 1)}
      ${fill('M92.4 138.6L96.6 151.4L88.6 154L86.2 141.8Z', isDark(c) ? lighter(c, 0.1) : darker(c, 0.12))}`)}${[160, 169, 178].map((y) => dot(93.4, y, 0.8, CREAM)).join('')}`;
    },
  },
  punto: {
    isPrinted: true, sleeve: long,
    art: (c, skin) => {
      const braid = (x: number): string => line(`M${x - 2} 150.6q5.4 3 4 5.6t-4 5.6q5.4 3 4 5.6t-4 5.6q5.4 3 4 5.6t-4 5.6M${x + 2} 150.6q-5.4 3-4 5.6t4 5.6q-5.4 3-4 5.6t4 5.6q-5.4 3-4 5.6t4 5.6`, edge(c), 1.3);
      return `${teeBody(c)}${gleam(c, 'M96.4 152V183M106.6 152V183', 1)}${line('M86.4 146V184M95 152V184M105 152V184M113.6 146V184', edge(c), 0.8, 'opacity=".75"')}${braid(90.6)}${braid(100)}${braid(109.4)}
      ${band(185.4, isDark(c) ? darker(c, 0.3) : darker(c, 0.14), 6.4)}${neck(skin)}
      ${fill('M91.4 146.4Q90 137 93 134.4H107Q110 137 108.6 146.4Q100 151.4 91.4 146.4Z', isDark(c) ? lighter(c, 0.08) : darker(c, 0.08))}${line('M94.4 141v6M97.2 141v7M100 141v7.4M102.8 141v7M105.6 141v6M91.6 146.4Q100 151.4 108.4 146.4', edge(c), 0.8)}`;
    },
  },
  navideno: {
    isPrinted: true, sleeve: (c) => ({ ...long(c), cuff: contrast(c) }),
    art: (c, skin) => {
      const ink = contrast(c);
      const flake = (x: number, y: number): string => line(`M${x} ${y - 2.3}v4.6M${x - 2} ${y - 1.15}l4 2.3M${x - 2} ${y + 1.15}l4-2.3`, ink, 0.8);
      return `${teeBody(c)}${line('M80 157.4l3-3 3 3 3-3 3 3 3-3M105 154.4l3 3 3-3 3 3 3-3 3 3', ink, 1.4)}${band(185.4, ink, 6.4)}
      ${line('M94.6 163.4Q90 162.4 88.6 157.8M92 162.6L88 162.6M105.4 163.4Q110 162.4 111.4 157.8M108 162.6L112 162.6', isDark(c) ? '#c08a5a' : '#6d4526', 1.7)}${both(fill('M94.4 165.6Q90 163.6 88.8 166.2Q90.4 169 94.4 168Z', '#9a643b'))}
      ${fill('M94 163.6Q100 160.4 106 163.6Q107.4 171 104.6 176.4Q100 180.6 95.4 176.4Q92.6 171 94 163.6Z', '#b67a4a')}${fill('M96 172.6Q100 169.6 104 172.6Q105 178.6 100 179.2Q95 178.6 96 172.6Z', '#e6c09a')}
      ${dot(97.2, 168, 1, '#1b1d22')}${dot(102.8, 168, 1, '#1b1d22')}${dot(100, 173.6, 2.1, '#e5383b')}${dot(99.3, 172.9, 0.6, '#ffb3b0')}
      ${flake(88, 173.4)}${flake(112, 173.4)}${flake(90, 181.4)}${flake(110, 181.4)}${roundNeck(skin, ink, 2.6)}`;
    },
  },
  cuero: {
    isPrinted: true, sleeve: long,
    art: (c, skin) => {
      const flap = isDark(c) ? lighter(c, 0.1) : darker(c, 0.16);
      return `${jacketBody(c)}${neck(skin)}${fill('M92 140L100.4 163L108 140Z', '#f6f5f1')}${fill('M93.6 140.2Q100 148.4 106.4 140.2Z', skin)}
      ${line('M99 160L106.4 184.6', METAL, 1.6)}${line('M99.4 161.4L106 183.6', '#7d8591', 0.8, 'stroke-dasharray=".7 1.1"')}
      ${fill('M100.6 165L91.4 139.4L86.4 142.6L85.6 155L91.6 153.4Z', flap)}${fill('M99.4 162L108.6 139.4L113.6 142.6L114.4 155L108.4 153.4Z', flap)}${line('M100.6 165L91.6 153.4L85.6 155M99.4 162L108.4 153.4L114.4 155', edge(c), 0.9)}
      ${dot(88.2, 151.8, 0.8, METAL)}${dot(111.8, 151.8, 0.8, METAL)}${line('M87 170.4l6.4-3.2M113.6 169l-5.4-2.6', METAL, 1.4)}
      <rect x="78" y="183.6" width="44" height="5.6" rx="1.6" fill="${flap}" />${line('M79 183.8H121M79 189H121', edge(c), 0.7)}<rect x="92.4" y="182.6" width="7.4" height="7.4" rx="1.5" fill="${METAL}" /><rect x="94.2" y="184.4" width="3.8" height="3.8" rx=".7" fill="${flap}" />${gleam(c, 'M87.6 159.6Q86.6 165 87.4 176.6M110.6 172Q111.4 177 110.6 180.4', 2)}`;
    },
  },
  traje: {
    isPrinted: true, sleeve: (c) => ({ ...long(c), cuff: '#f4f5f7' }),
    art: (c, skin) => {
      const flap = isDark(c) ? lighter(c, 0.09) : darker(c, 0.12);
      const tie = isWarm(c) && !isLight(c) ? '#2c3a63' : '#b3323f';
      return `${jacketBody(c)}${fill('M91 140L100 171.4L109 140Z', '#fbfbfd')}${neck(skin)}${fill('M98 147.4H102L101.2 150.8L103 163.6L100 168.6L97 163.6L98.8 150.8Z', tie)}${line('M98.6 156.4l3-2M98 161.4l4.4-3', lighter(tie, 0.35), 0.8)}
      ${both(fill('M100 148L93.6 138.8L91 141.8L95.6 151.4Z', '#fff'))}${line('M100 148L95.6 151.4L91.4 142.4M100 148L104.4 151.4L108.6 142.4', '#c9ced8', 0.8)}
      ${line('M100 171V190.8', edge(c), 1.2)}${both(`${fill('M100 172.4L90.6 139.6Q87 140.6 85.8 142.6L84.8 152.4L88.6 153.6L86.6 156.6Z', flap)}${line('M100 172.4L86.6 156.6L88.6 153.6L84.8 152.4', edge(c), 0.8)}`)}
      ${fill('M107 160.4L109 157.6L110.6 160L112.4 158.4V161.4H107Z', '#fbfbfd')}${line('M106.4 161.6H113M85.6 177.4H92.4M107.6 177.4H114.4', edge(c), 1.3)}${dot(100.2, 176, 1.1, edge(c))}${dot(100.2, 183, 1.1, edge(c))}`;
    },
  },
  karategi: {
    isPrinted: true, sleeve: (c) => ({ ...long(c), cuff: edge(c) }),
    art: (c, skin) => {
      const belt = isDark(c) ? '#c8343c' : '#1f2127';
      const flap = isDark(c) ? lighter(c, 0.08) : darker(c, 0.07);
      return `${jacketBody(c)}${neck(skin)}${fill('M92.4 140L100 160.4L107.6 140Z', skin)}
      ${fill('M107.2 139.2L111.6 141.4L96.4 178H90.6Z', flap)}${line('M107.2 139.2L90.6 178M111.6 141.4L96.4 178', edge(c), 0.9)}${fill('M92.8 139.2L88.4 141.4L105 178H110.4Z', flap)}${line('M92.8 139.2L110.4 178M88.4 141.4L105 178', edge(c), 0.9)}
      ${line('M99.4 182L96.6 191', edge(c), 1)}<rect x="78" y="176.6" width="44" height="5.2" rx="1.4" fill="${belt}" />${line('M79.4 179.2H120.6', lighter(belt, 0.3), 0.6)}
      ${line('M98.6 180L94.4 189.6M101.4 180L105.2 188.8', belt, 3)}${line('M95.4 187.2L94.4 189.6M104.4 186.8L105.2 188.8', GOLD, 3)}<rect x="96.4" y="176" width="7.2" height="6.4" rx="1.8" fill="${lighter(belt, 0.12)}" />
      <rect x="106.6" y="156" width="5.6" height="7" rx=".8" fill="${isLight(c) ? '#fff' : CREAM}" />${dot(109.4, 159.5, 1.6, '#c8343c')}`;
    },
  },

  ...DRESSES,
};

// The body turns away from the light on its right, and the cloth gathers a little over the hips.
function finish(top: Top, color: string): string {
  if (top.hem === null) return '';
  const hem = top.hem ?? 191.6;
  const isBare = top.sleeve(color).length === 'nada';
  // A dress is closer to the waist than any other top.
  const side = top.skirt && isBare ? `M115.6 160Q118.4 161.6 120.8 162.4L119.4 174L119.1 ${hem - 0.2}H111.8Q116.6 174 115.6 160Z`
    : isBare ? `M115.6 160Q118.4 162.4 120.2 163.4L120 ${hem - 4.6}Q119.4 ${hem - 1.2} 115 ${hem - 0.8}H111.8Q116.6 174 115.6 160Z`
    : `M112.6 142.6Q121.6 146 121.6 157L120.2 ${hem - 4.6}Q119.6 ${hem - 1.2} 115 ${hem - 0.8}H111.4Q117 164 112.6 142.6Z`;
  return `${shade(color, side)}${top.isPrinted ? '' : line(`M86 ${(hem - 11.6).toFixed(1)}q4.6 2.8 8.6 1.2M113.4 ${(hem - 15).toFixed(1)}q-3 3.2-7 3.2`, edge(color), 1, 'opacity=".85"')}
      ${isBare ? '' : gleam(color, 'M88.6 146.6Q86.8 150.6 86.6 155')}`;
}

export const topOf = (id: string): Top => TOPS[id] ?? TOPS.estampada;
export const isCropped = (top: string): boolean => !!topOf(top).isCropped;
export const easeOf = (top: string): number => topOf(top).ease ?? 0;
export const sleeveOf = (top: string, color: string): Sleeve => topOf(top).sleeve(color);
export const topArt = (top: string, color: string, skin: string): string => `${topOf(top).art(color, skin)}${finish(topOf(top), color)}`;
