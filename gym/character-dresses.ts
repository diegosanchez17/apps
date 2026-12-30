// The dresses: a top that brings its own skirt, in its colour, in place of what is worn below.

import { bloom, both, bow, contrast, darker, dashes, dot, edge, fill, gleam, isDark, isLight, lighter, line, neck, shade, star, STITCH, tropical } from './character-cloth';
import type { Bottom } from './character-bottoms';
import type { Top } from './character-tops';

export interface Dress extends Top { skirt: Bottom }

// Where the bodice ends and the skirt begins; the skirt goes on up under it, so no height opens a gap.
const WAIST = 187.6;
const bodice = (neckline: string, color: string): string => fill(`${neckline}L119.7 174L119.4 ${WAIST}H80.6L80.3 174Z`, color);
const flare = (hem: string, color: string): string => fill(`M81.4 183H118.6${hem}Z`, color);
const side = (color: string, hem: string): string => shade(color, `M113.6 186H118.6${hem}Q117.6 199 113.6 186Z`);

// Stripes of a sailor shirt, under the pinafore.
const SHIRT = '#f6f5f1';

export const DRESSES: Record<string, Dress> = {
  'vestido-flores': {
    hem: WAIST, isPrinted: true, sleeve: (color) => ({ length: 'nada', color }),
    art: (c, skin) => {
      const [one, two, leaves] = tropical(c);
      return `${neck(skin)}${line('M91.6 141L89 154.4M108.4 141L111 154.4', c, 2)}${bodice('M78.6 160.8Q84.6 158.6 87.4 152.8Q94.4 152.6 100 158Q105.6 152.6 112.6 152.8Q115.4 158.6 121.4 160.8', c)}
      ${bloom(89.6, 164.6, 0.86, one, leaves)}${bloom(110.6, 167, 0.86, two, leaves)}${bloom(97.4, 175.4, 0.86, one, leaves)}${bloom(112, 180.6, 0.62, one, leaves)}${bloom(86.4, 181, 0.62, two, leaves)}
      ${line('M79.1 161Q84.8 158.8 87.8 153.2Q94.4 153 100 158.6Q105.6 153 112.2 153.2Q115.2 158.8 120.9 161', isLight(c) ? '#fff' : lighter(c, 0.45), 1.3)}
      <rect x="80.6" y="184.4" width="38.8" height="3.6" rx="1.2" fill="${edge(c)}" />${bow(100, 186, 0.72, isLight(c) ? contrast(c) : lighter(c, 0.5))}`;
    },
    skirt: {
      legs: 'todo', isSkirt: true,
      art: (c) => {
        const [one, two, leaves] = tropical(c);
        const hem = 'L126 212.6Q122.8 216.2 118.8 214Q114.6 217.4 110 214.8Q105 218 100 215.2Q95 218 90 214.8Q85.4 217.4 81.2 214Q77.2 216.2 74 212.6';
        return `${flare(hem, c)}${side(c, 'L126 212.6Q123.4 215.6 119.6 214.2')}
      ${bloom(84.6, 197, 0.9, one, leaves)}${bloom(98, 200.6, 1, two, leaves)}${bloom(112.6, 196.6, 0.9, one, leaves)}${bloom(117.4, 206.4, 0.66, two, leaves)}${bloom(88, 207.4, 0.66, two, leaves)}${bloom(107, 208, 0.7, one, leaves)}
      ${line('M90 191L84.8 206M100 192V206M110 191L115.2 206', edge(c), 0.9, 'opacity=".65"')}${line('M75.6 208Q100 213 124.4 208', isLight(c) ? '#fff' : lighter(c, 0.45), 1.1)}`;
      },
    },
  },
  'vestido-padel': {
    hem: WAIST, isPrinted: true, sleeve: (color) => ({ length: 'nada', color }),
    art: (c, skin) => {
      const ink = contrast(c);
      return `${neck(skin)}${fill(`M86 141.6L92 140.2H108L114 141.6Q114.2 155 121.4 160.6L119.7 174L119.4 ${WAIST}H80.6L80.3 174L78.6 160.6Q85.8 155 86 141.6Z`, c)}
      ${both(fill('M78.7 161Q81.6 159.6 83.4 158Q87.6 170 85.8 187.6H80.6L80.3 174Z', ink, 'opacity=".95"'))}${fill('M93.4 139.6L100 153.6L106.6 139.6Z', skin)}
      ${both(`${fill('M100 154.6L92 139L87.8 142.2L93.8 153.4L96.4 151Z', isLight(c) ? '#fff' : ink)}${line('M100 154.6L96.4 151L93.8 153.4L87.8 142.2', edge(isLight(c) ? '#ffffff' : ink), 0.8)}`)}
      ${line('M86.2 142Q86 155 79.1 160.6M113.8 142Q114 155 120.9 160.6', ink, 1.2)}${line('M107.4 163l1.7-1.6 1.7 1.6', ink, 1.2)}<rect x="80.6" y="184.4" width="38.8" height="3.6" rx="1.2" fill="${ink}" />`;
    },
    skirt: {
      legs: 'todo', isSkirt: true,
      art: (c) => `${flare('L124.8 209.6L119.6 211.8L114.8 210L110 212.4L105 210.4L100 212.8L95 210.4L90 212.4L85.2 210L80.4 211.8L75.2 209.6', c)}
      ${shade(c, 'M86.8 188L80.4 211.8L85.2 210L89 188ZM95.6 188L90 212.4L95 210.4L97.8 188ZM104.4 188L110 212.4L105 210.4L102.2 188ZM113.2 188L119.6 211.8L114.8 210L111 188Z')}
      ${line('M86.8 188L80.4 211.4M95.6 188L90 212M100 188V212.4M104.4 188L110 212M113.2 188L119.6 211.4', edge(c), 0.9)}${line('M76.2 206Q100 210.4 123.8 206', contrast(c), 1.5)}`,
    },
  },
  'vestido-fiesta': {
    hem: WAIST, isPrinted: true, sleeve: (color) => ({ length: 'nada', color }),
    // Satin above and tulle below, with glitter falling down it.
    art: (c, skin) => {
      const shine = isLight(c) ? '#fff' : lighter(c, 0.6);
      return `${neck(skin)}${bodice('M78.6 161Q82.6 153.4 91 153Q97.2 153.2 100 158.6Q102.8 153.2 109 153Q117.4 153.4 121.4 161', c)}
      ${both(line('M87.2 156Q89 170 87 187M93.4 155Q95 170 94.4 187', edge(c), 0.9))}${line('M79.1 161.2Q83 153.8 91 153.4Q97 153.6 100 159.2Q103 153.6 109 153.4Q117 153.8 120.9 161.2', shine, 1.3)}
      ${star(90.4, 163.4, 0.42, shine)}${star(110.6, 169, 0.5, shine)}${dot(97.4, 168, 0.7, shine)}${dot(104.6, 163.4, 0.6, shine)}${dot(90.6, 174.6, 0.8, shine)}${dot(107, 178.6, 0.7, shine)}${dot(99.6, 180, 0.6, shine)}
      <rect x="80.6" y="183.6" width="38.8" height="4.4" rx="1.4" fill="${isLight(c) ? darker(c, 0.12) : lighter(c, 0.22)}" />${bow(112, 185.8, 0.95, isLight(c) ? contrast(c) : lighter(c, 0.4))}`;
    },
    skirt: {
      legs: 'todo', isSkirt: true,
      art: (c) => {
        const shine = isLight(c) ? '#fff' : lighter(c, 0.7);
        const veil = isDark(c) ? lighter(c, 0.24) : lighter(c, 0.32);
        return `${fill('M81.4 183H118.6Q131 200 130.4 215.6Q125 219.6 119.4 217Q113.4 221 106.8 218.2Q100 221.6 93.2 218.2Q86.6 221 80.6 217Q75 219.6 69.6 215.6Q69 200 81.4 183Z', veil, 'opacity=".62"')}
      ${flare('Q127.4 198 127 211Q121.6 214.6 116 212.4Q108 216 100 213.4Q92 216 84 212.4Q78.4 214.6 73 211Q72.6 198 81.4 183', c)}
      ${line('M88 189Q81 200 80 211.4M96 190Q92.6 201 92 213M104 190Q107.4 201 108 213M112 189Q119 200 120 211.4', edge(c), 0.9, 'opacity=".75"')}${gleam(c, 'M84 191Q78.6 199 77.6 207', 2)}
      ${star(86.4, 201, 0.5, shine)}${star(113.4, 205.6, 0.55, shine)}${star(100, 197.6, 0.4, shine)}${[[78.6, 210, 0.8], [93.6, 207.4, 0.8], [106, 203, 0.7], [121, 199, 0.7], [97.4, 211, 0.7], [84, 193.4, 0.6], [110, 194, 0.7], [118.6, 211, 0.8], [104, 215.6, 0.7], [76, 215, 0.7], [125, 214.4, 0.7]].map(([x, y, r]) => dot(x, y, r, shine)).join('')}`;
      },
    },
  },
  pichi: {
    hem: WAIST, isPrinted: true, sleeve: () => ({ length: 'corta', color: SHIRT, trim: '#c94a52' }),
    // A denim pinafore over a sailor shirt.
    art: (c, skin) => `${fill('M77.5 156Q77.5 142 92 140.2H108Q122.5 142 122.5 156L119.8 187H80.2Z', SHIRT)}${line('M79 152.6H121M78.6 159.4H121.4M79 166.2H121M79.6 173H120.4M80 179.8H120', '#c94a52', 1.7)}
      ${neck(skin)}${fill('M92 140.2Q100 150.5 108 140.2Z', skin)}${line('M91.6 140.4Q100 151.5 108.4 140.4', '#c94a52', 1.4)}
      ${both(`${line('M88.4 141.4L89.8 163', c, 3.6)}${line('M87.2 142.4L88.4 160', edge(c), 0.7, 'opacity=".8"')}`)}${fill(`M87 161.4H113L116 175Q119.4 180 119.4 ${WAIST}H80.6Q80.6 180 84 175Z`, c)}
      ${dashes('M88.4 163.4H111.6L114.4 175.6M88.4 163.4L85.6 175.6')}${both(`${dot(89.8, 164, 1.9, '#d9a441')}${dot(89.4, 163.6, 0.7, '#f3d58c')}`)}
      ${fill('M94.4 168.4H105.6V176.4L100 179.2L94.4 176.4Z', isDark(c) ? lighter(c, 0.1) : darker(c, 0.12))}${dashes('M95.4 170.4H104.6')}${line('M82.4 182.4Q84.8 183.4 86.4 187', edge(c), 0.9)}`,
    skirt: {
      legs: 'todo', isSkirt: true,
      art: (c) => `${flare('L123.6 213Q100 217.6 76.4 213', c)}${side(c, 'L123.6 213Q120.6 213.8 118.6 214')}<rect x="80.4" y="186" width="39.2" height="4.4" rx="1.2" fill="${isDark(c) ? lighter(c, 0.08) : darker(c, 0.14)}" />
      ${line('M100 190.4V214.6', edge(c), 1)}${dashes('M101.8 190.8V214.4M77.4 209.6Q100 213.8 122.6 209.6')}${[195, 202, 208.6].map((y) => dot(98.2, y, 1, STITCH)).join('')}
      ${both(`${fill('M82.4 194H92.4V202.4L87.4 205L82 202.4Z', isDark(c) ? lighter(c, 0.1) : darker(c, 0.12))}${dashes('M83.2 196H91.6')}`)}`,
    },
  },
  'vestido-largo': {
    hem: WAIST, isPrinted: true, sleeve: (color) => ({ length: 'nada', color, frill: color }),
    art: (c, skin) => `${neck(skin)}${fill(`M84.6 143L92.6 140.4L100 163.4L107.4 140.4L115.4 143Q116 154 121.5 159.6L119.7 174L119.4 ${WAIST}H80.6L80.3 174L78.5 159.6Q84 154 84.6 143Z`, c)}
      ${line('M92.8 140.8L100 163.4L107.2 140.8', edge(c), 1.2)}${line('M100 163.4L89.4 184M97.4 157L86 176M102.6 157L114 176', edge(c), 0.9, 'opacity=".7"')}${gleam(c, 'M88 150Q87 160 87.4 168', 1.8)}
      <rect x="80.6" y="181.6" width="38.8" height="6.2" rx="1.6" fill="${isDark(c) ? lighter(c, 0.1) : darker(c, 0.16)}" />${bow(88.6, 184.8, 0.9, isDark(c) ? lighter(c, 0.2) : darker(c, 0.24))}`,
    skirt: {
      isLong: true, isSkirt: true,
      // Light, open on one side up to the knee.
      art: (c, skin) => `${flare('Q121.6 200 124.4 214L128.6 239.6Q123.6 243 118 240.8Q111.6 244 105 241.4Q99 244 93 241.6Q86.6 244 80.6 241Q75.8 242.8 71.4 239.6L75.6 214Q78.4 200 81.4 183', c)}
      ${side(c, 'Q121.6 200 124.4 214L128.2 239.6Q125.6 241.6 122.4 241.2')}${fill('M106.6 213Q108.4 226 106.8 241.8Q111.6 243.6 116 241.4Q113.6 226 106.6 213Z', darker(skin, 0.12))}${fill('M107.4 216Q109.8 228 108.8 242Q112 243 115 241.8Q112.8 227.6 107.4 216Z', skin)}
      ${line('M106.4 212.4Q113.6 226 116.2 241.2M106.4 212.4Q108.4 226 106.8 241.4', edge(c), 1.1)}${line('M88 189Q83.4 212 80.8 238.6M95 189.4Q92 214 91.6 239.4M103.4 189.4Q104 200 104.6 207M112.4 189Q117 210 119.6 238.6', edge(c), 0.9, 'opacity=".75"')}
      ${gleam(c, 'M84 193Q79.8 210 77.8 226', 2)}${line('M74 235.4Q90 240 105.4 237.6M117.2 237.2Q122.6 237.4 126 235.4', isLight(c) ? '#fff' : lighter(c, 0.4), 1.2)}`,
    },
  },
};
