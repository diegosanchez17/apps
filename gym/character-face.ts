// The face of a character: eyes, eyebrows, beard and freckles, in head coordinates: a circle of 16 at 100,118.
// The mouth and what each mood changes are in character-mood.ts. The light comes from the left, as on the clothes.

import { mix } from '../shared/color';
import { both, darker, fill, isDark, lighter, line, lightness } from './character-cloth';

export const LINE = '#1b1d22';
// Where the usual line would be lost.
const DEEP_LINE = '#0f0a0a';
export const isDeep = (skin: string): boolean => lightness(skin) < 80;

// A little volume: the cheek away from the light, and the inside of the ears.
export const headArt = (skin: string): string =>
  `<circle cx="100" cy="118" r="16" fill="${skin}" />${fill('M107.4 103.8A16 16 0 0 1 98 133.9Q112 130 112.6 117Q112.6 109 107.4 103.8Z', darker(skin, 0.06))}`;
export const earsArt = (skin: string): string => both(`<circle cx="84" cy="119" r="3" fill="${skin}" />${line('M83.6 117.4Q81.9 118.4 82.8 120.4', darker(skin, 0.2), 0.7)}`);

// ---------- Eyes ----------

// One iris: a dark rim, light coming in from below, the pupil and two glints, on the same side in both eyes.
const look = (r: number, iris: string, y = 0): string => {
  const at = (share: number): string => (r * share).toFixed(2);
  return `<circle cy="${y}" r="${r}" fill="${darker(iris, 0.36)}" /><circle cy="${(y + 0.1).toFixed(1)}" r="${at(0.8)}" fill="${iris}" />
    ${line(`M-${at(0.46)} ${(y + r * 0.46).toFixed(2)}Q0 ${(y + r * 0.84).toFixed(2)} ${at(0.46)} ${(y + r * 0.46).toFixed(2)}`, lighter(iris, 0.36), 0.5)}
    <circle cy="${y}" r="${at(0.46)}" fill="${LINE}" /><circle cx="-.7" cy="${(y - 0.8).toFixed(1)}" r=".66" fill="#fff" /><circle cx=".8" cy="${(y + 0.8).toFixed(1)}" r=".28" fill="#fff" opacity=".75" />`;
};
const lid = (d: string, width = 1.1): string => line(d, LINE, width);

// The right eye; `white` and `lid` are mirrored for the left one, the iris is not.
interface Eye { white: string; iris(color: string): string; lid(eyelid: string): string; lashes?: string }
const EYES: Record<string, Eye> = {
  redondos: { white: '<ellipse rx="3.3" ry="2.7" fill="#fff" />', iris: (color) => look(2.1, color), lid: () => lid('M-3.3-.7Q0-3.9 3.3-.7', 1.2) },
  almendrados: { white: fill('M-3.8.8Q-1-3.2 3.8-1Q1.6 2.8-3.8.8Z', '#fff'), iris: (color) => look(1.8, color, -0.3), lid: () => lid('M-3.8.8Q-1-3.2 3.9-1.1', 1.25) },
  rasgados: { white: fill('M-3.8.5Q0-2 3.9-.6Q.6 2-3.8.5Z', '#fff'), iris: (color) => look(1.35, color), lid: () => lid('M-3.9.5Q0-2.2 4-.8', 1.35) },
  grandes: { white: '<ellipse rx="3.7" ry="4.3" fill="#fff" />', iris: (color) => look(2.6, color, 0.2), lid: () => lid('M-3.5-1.8Q0-5.8 3.5-1.8', 1.2) },
  pestanas: {
    white: '<ellipse rx="3.1" ry="3.4" fill="#fff" />', iris: (color) => look(2.1, color, 0.1),
    lid: () => lid('M-3-1.2Q0-4.8 3.2-1.4', 1.3) + fill('M2.4-2.3Q4.3-2.2 5.3-3.7Q5-1.5 3.1-1Z', LINE) + lid('M1.6-3.1L2.6-4.9M.2-3.6L.6-5.3', 0.9),
    lashes: 'M90.8 114.6l-1.9-1.5M92 113.6l-1.1-1.9M109.2 114.6l1.9-1.5M108 113.6l1.1-1.9',
  },
  caidos: { white: fill('M-3.4-.9Q.6-3.5 3.8 1.3Q0 3.3-3.1.7Q-3.9-.2-3.4-.9Z', '#fff'), iris: (color) => look(1.9, color, 0.1), lid: () => lid('M-3.6-.9Q.6-3.8 4 1.5', 1.25) },
  // With the line drawn past the corner.
  gatunos: {
    white: fill('M-3.4 1Q-.8-3.5 3.3-1.5Q1.9 2.7-3.4 1Z', '#fff'), iris: (color) => look(1.85, color, -0.2),
    lid: () => lid('M-3.5 1Q-.8-3.7 3.4-1.6', 1.5) + fill('M1.7-2.6Q4-2.3 6-4.1Q5.4-.9 2.9-.6Z', LINE),
    lashes: 'M109.2 114.4l2.8-1.9M90.8 114.4l-2.8-1.9',
  },
  dormilones: {
    white: '<ellipse rx="3.5" ry="2.9" fill="#fff" />', iris: (color) => look(2.1, color, 0.5),
    lid: (eyelid) => fill('M-3.8.1Q-3.7-3.5 0-3.5Q3.7-3.5 3.8.1Z', eyelid) + lid('M-3.8 0Q0-.7 3.8 0', 1.25),
  },
  // All iris, full of light.
  brillantes: {
    white: '<ellipse rx="3.6" ry="4.1" fill="#fff" />',
    iris: (color) => `<ellipse cy=".3" rx="2.9" ry="3.5" fill="${darker(color, 0.42)}" /><ellipse cy="1" rx="2.4" ry="2.6" fill="${color}" /><ellipse cy="2.2" rx="1.6" ry="1.1" fill="${lighter(color, 0.42)}" /><ellipse cy=".2" rx="1.2" ry="1.5" fill="${LINE}" />
      <path d="M-1-3.1Q-.8-1.5.6-1.2Q-.8-.9-1 .7Q-1.2-.9-2.6-1.2Q-1.2-1.5-1-3.1Z" fill="#fff" stroke="#fff" stroke-width=".4" /><circle cx="1.2" cy="1.4" r=".6" fill="#fff" />`,
    lid: () => lid('M-3.6-1.7Q-.6-5.7 3.7-1.9L4.9-2.6', 1.4),
  },
  // Two buttons, without white.
  puntos: { white: '', iris: (color) => `<ellipse rx="2" ry="2.5" fill="${darker(color, 0.3)}" /><ellipse cy="1" rx="1.2" ry="1" fill="${color}" /><circle cx="-.6" cy="-.9" r=".72" fill="#fff" />`, lid: () => '' },
};

// Open eyes of the calm pose, centred on 93.5 and 106.5: `iris` from left to right. With a wink, only the first.
export function eyesArt(style: string, iris: readonly [string, string], eyelid: string, isWink = false): string {
  const eye = EYES[style] ?? EYES.redondos;
  return `<g transform="translate(93.5 118)"><g transform="scale(-1 1)">${eye.white}</g>${eye.iris(iris[0])}<g transform="scale(-1 1)">${eye.lid(eyelid)}</g></g>`
    + (isWink ? '' : `<g transform="translate(106.5 118)">${eye.white}${eye.iris(iris[1])}${eye.lid(eyelid)}</g>`);
}

// On the wide-open eyes that follow the kettlebell, which are the same for everyone.
export const lashesArt = (style: string): string => (EYES[style]?.lashes ? lid(EYES[style].lashes!) : '');

// Closed in other ways, by some moods. On deep skin the line alone would be lost.
export const shutLine = (skin: string) => (d: string, width: number): string =>
  (isDeep(skin) ? line(d, lighter(skin, 0.17), width + 1.8, 'class="lid"') + line(d, DEEP_LINE, width) : line(d, LINE, width));

// The happy ones: there, the eyelid shines a little.
export const shutEyes = (skin: string): string => (isDeep(skin) ? `<g class="lid">${both(fill('M102.7 119Q103.2 113.4 106.5 113.4Q109.8 113.4 110.3 119Q106.5 115.6 102.7 119Z', lighter(skin, 0.17)))}</g>` : '')
  + line('M90.5 118.5q3-3.2 6 0M103.5 118.5q3-3.2 6 0', isDeep(skin) ? DEEP_LINE : LINE, isDeep(skin) ? 1.9 : 1.7);

// ---------- Eyebrows ----------

// `width`: of the line some moods draw instead. `d` is the right one.
interface Brows { width: number; d: string; hairs?: string; isCut?: boolean; bridge?: string }
const STRANDS = 'M104.2 112.9L105.2 110.9M106 112.2L107 110.5M107.9 111.9L108.8 110.9';
const THICK = 'M102.7 110.7Q106.8 108.5 111.2 112.5Q107.4 112.1 103.6 114.4Q101.9 112.8 102.7 110.7Z';
const USUAL = 'M102.9 111.5Q106.6 109.3 110.9 112.7Q107 111.9 103.5 113.8Q102.3 112.8 102.9 111.5Z';
const BROWS: Record<string, Brows> = {
  finas: { width: 1.1, d: 'M103 113.1Q106.4 109.2 110.8 112.4Q106.6 110.7 103.5 113.8Q102.6 113.8 103 113.1Z' },
  normales: { width: 2, d: USUAL },
  gruesas: { width: 3, d: THICK, hairs: STRANDS },
  rectas: { width: 1.9, d: 'M103 111.2L110.2 111.3Q111.3 112 110.3 112.7L103.2 113.2Q102.3 112.2 103 111.2Z' },
  arqueadas: { width: 1.6, d: 'M102.9 113.5Q105.3 109 108 109Q110.2 109.7 111.4 113.2Q109.3 111.1 107.8 110.9Q105.7 111.1 103.8 114.1Q102.6 114.2 102.9 113.5Z' },
  corte: { width: 2, d: USUAL, isCut: true },
  pobladas: { width: 3.4, d: 'M102.3 113.6L102.2 110.9L103.6 111.1L104.2 109.3L105.6 110.2L106.9 108.7L108 110.2L109.8 109.4L109.9 111.2L111.9 112.2Q107.2 112.9 104.2 114.9Q102.6 114.8 102.3 113.6Z', hairs: STRANDS },
  unidas: { width: 3, d: THICK, hairs: STRANDS, bridge: 'M103.2 110.9Q100 112.1 96.8 110.9L96.6 113.9Q100 114.5 103.4 113.9Z' },
};
export const browWidth = (kind: string): number => BROWS[kind]?.width ?? 1.6;

// Not quite the colour of the hair, or a fringe would swallow them.
export const browColor = (hair: string, shine: string, skin: string): string => (!isDark(hair) ? darker(hair, 0.26) : isDeep(skin) ? darker(hair, 0.4) : mix(hair, shine, 0.66));

export function browsArt(kind: string, color: string, skin: string): string {
  const it = BROWS[kind];
  if (!it) return '';
  return both(fill(it.d, color) + (it.hairs ? line(it.hairs, isDark(color) ? lighter(color, 0.16) : darker(color, 0.22), 0.45) : ''))
    + (it.bridge ? fill(it.bridge, color) : '') + (it.isCut ? line('M109 110.4L108.3 113', skin, 0.9) : '');
}

// ---------- Beard ----------

// Short hairs of a three-day beard: along the jaw, the chin and over the lip, sparser towards the cheeks. Scattered
// with a fixed recipe, so every drawing is the same.
const STUBBLE = (() => {
  const hairs: string[] = [];
  for (let row = 0; row < 13; row++) {
    for (let col = 0; col < 29; col++) {
      const noise = (seed: number): number => { const n = Math.sin((row * 37 + col + 1) * seed) * 1000; return n - Math.floor(n); };
      const dx = (col - 14) * 1.1 + (row % 2) * 0.55 + (noise(12.9) - 0.5) * 1;
      const y = 121.4 + row * 0.95 + (noise(78.2) - 0.5) * 0.9;
      const side = Math.abs(dx);
      const top = side > 12.5 ? 120.4 : side > 6 ? 123.6 + (12.5 - side) * 0.22 : 121.9;
      const isMouth = (dx / 5) ** 2 + ((y - 126.3) / 1.9) ** 2 < 1;
      if (dx ** 2 + (y - 117.6) ** 2 > 15.1 ** 2 || y < top || isMouth || (y < top + 1.4 && side > 6 && noise(4.7) < 0.5)) continue;
      hairs.push(`M${(100 + dx).toFixed(1)} ${y.toFixed(1)}l${(dx * 0.02 + (noise(3.3) - 0.5) * 0.3).toFixed(2)} .5`);
    }
  }
  return hairs.join('');
})();

// Cheeks, moustache and jaw of a full beard, down to where each one ends.
const full = (bottom: string): string =>
  `M84.4 119Q85.6 122.4 88.4 123.4Q92 125 94.4 123.4Q100 121 105.6 123.4Q108 125 111.6 123.4Q114.4 122.4 115.6 119Q117.4 130 ${bottom}Q82.6 130 84.4 119Z`;
const JAW = 'M87.4 125Q88.4 130.6 92.6 133.6M112.6 125Q111.6 130.6 107.4 133.6';
const GOLD = '#e6b422';

// The mouth is drawn over the face, so these beards leave it a hole as big as it is, and the goatee starts under it. The
// moustache is apart (moustacheArt): it goes over the mouth. `L`: the highlights of the hair.
// `wide`: the mood opens the mouth down to about y 131 (see opensMouth).
export function beardArt(style: string, H: string, L: string, wide: boolean): string {
  const lips = wide ? 'M93.4 127.7a6.6 4.6 0 1 0 13.2 0a6.6 4.6 0 1 0-13.2 0Z' : 'M94.2 126.6a5.8 2.8 0 1 0 11.6 0a5.8 2.8 0 1 0-11.6 0Z';
  const around = (d: string): string => fill(d + lips, H, 'fill-rule="evenodd"');
  const dark = isDark(H) ? mix(H, L, 0.55) : darker(H, 0.24);
  const strands = (light: string, deep: string): string => line(deep, dark, 0.8) + line(light, L, 0.8, 'opacity=".85"');
  switch (style) {
    case 'tres-dias': {
      // Three soft shadows, darker towards the jaw, and the hairs on top.
      const shadow = (d: string, opacity: number): string => fill(d, H, `opacity="${opacity}"`);
      return `${shadow('M84.3 119.4Q86.6 123.6 91 124.2Q94 124.4 95.6 122.8Q100 121 104.4 122.8Q106 124.4 109 124.2Q113.4 123.6 115.7 119.4A15.8 15.8 0 0 1 84.3 119.4Z', 0.12)}
      ${shadow('M84.9 122.4Q88 127 93.4 127.8Q100 130.6 106.6 127.8Q112 127 115.1 122.4A15.8 15.8 0 0 1 84.9 122.4Z', 0.12)}
      ${shadow('M87 127Q93 130.6 100 130.8Q107 130.6 113 127A15.8 15.8 0 0 1 87 127Z', 0.1)}
      ${line(STUBBLE, H, 0.36, 'opacity=".5"')}`;
    }
    case 'perilla': return `<g transform="translate(0 ${wide ? 2 : 0})">${fill('M95.4 130.4Q100 128.8 104.6 130.4Q105 135.6 102.2 138.2Q101 139.6 100 140.4Q99 139.6 97.8 138.2Q95 135.6 95.4 130.4Z', H)}${strands('M97.4 131.8Q97.4 135 99 137.6', 'M100 131.6V138M102.8 131.8Q102.8 135 101.4 137.4')}</g>`;
    case 'mosca': return `<g transform="translate(0 ${wide ? 2.4 : 0})">${fill('M97.4 130.2Q100 129.2 102.6 130.2Q102.6 133.4 100 134.6Q97.4 133.4 97.4 130.2Z', H)}${line('M99.2 131.2V133', L, 0.6, 'opacity=".85"')}</g>`;
    // Moustache and goatee in one piece.
    case 'candado': return around(`M91.4 125.4Q94.6 120.6 100 122Q105.4 120.6 108.6 125.4Q109.8 131.8 105.8 136Q100 ${wide ? 141 : 139.4} 94.2 136Q90.2 131.8 91.4 125.4Z`)
      + strands('M92.8 125.4Q92.2 130 94.6 133.8', `M107.2 125.4Q107.8 130 105.4 133.8M100 ${wide ? 134 : 131.4}V137.4M97 ${wide ? 134 : 131.4}Q97 135 98 137`);
    case 'patillas': return both(fill('M84.2 115.6Q85.8 120.6 88.6 122.2Q92 123.8 92.4 127.4Q92.6 131.4 96.2 133.6Q88 133.2 85.2 126.4Q83.8 121.6 84.2 115.6Z', H)
      + strands('M85.4 119.6Q86.2 125.6 89.2 129.4', 'M87.4 123Q88.6 128.4 92.4 131.6'));
    case 'corta': return around(full('109.6 134Q100 138.4 90.4 134')) + strands('M86 122.6Q86.6 128.6 90 132M96.6 131.6Q97 133.8 98.2 135.4', `${JAW}M100 132.6V135.8M103.4 131.6Q103 133.8 101.8 135.4`);
    case 'poblada': return around(full('113.6 134.6Q113.2 141.4 107.4 141.6Q104.4 146 100 145Q95.6 146 92.6 141.6Q86.8 141.4 86.4 134.6'))
      + strands('M85.8 123Q85.6 131.4 89.4 138.4M95.4 133.6Q95 139 97 143', `${JAW}M100 133.6V143M104.6 133.6Q105 139 103 143M91.4 134.6Q91.6 138 93.6 140.4M108.6 134.6Q108.4 138 106.4 140.4`);
    case 'larga': return around(full('112.4 139Q111.6 146.4 106 149Q103.6 153.4 100 153.6Q96.4 153.4 94 149Q88.4 146.4 87.6 139'))
      + strands('M85.8 123Q86 134 90 143.6M95.2 133.4Q94.6 142 97.4 149.6', `${JAW}M100 133.6Q99.4 142 100.4 151M104.8 133.4Q105.4 142 102.8 149.6M91.4 135Q91 141 93.6 146.4M108.6 135Q109 141 106.4 146.4`);
    // One thick plait down the chin, tied with two gold rings.
    case 'vikinga': {
      const turn = (y: number, size: number, side: number): string => `<path transform="translate(100 ${y}) scale(${(size * side).toFixed(2)} ${size})" d="M-5-2.6Q-5.4 1.6 1 3.6Q5 1.8 4.4-1.2Q.4-3.8-5-2.6Z" fill="${H}" stroke="${dark}" stroke-width=".7" stroke-linejoin="round" />`;
      return around(full('110.4 135.6Q107.4 140.4 104.6 141L95.4 141Q92.6 140.4 89.6 135.6')) + [[142, 1, 1], [145.8, 0.94, -1], [149.6, 0.86, 1], [153, 0.78, -1]].map(([y, size, side]) => turn(y, size, side)).join('')
        + fill('M97.2 156.4Q96.6 160 100 162.4Q103.4 160 102.8 156.4Z', H) + strands('M86 122.6Q86.6 129.6 90.6 134.4M96 133Q95.8 136.4 97 139', `${JAW}M100 133.2V139M104 133Q104.2 136.4 103 139`)
        + [[139.9, 8.4], [155.4, 6.2]].map(([y, w]) => `<rect x="${100 - w / 2}" y="${y - 1.2}" width="${w}" height="2.4" rx="1.2" fill="${GOLD}" />${line(`M${(100 - w * 0.3).toFixed(1)} ${(y - 0.4).toFixed(1)}h${(w * 0.24).toFixed(1)}`, '#fbe39a', 0.7)}`).join('');
    }
    default: return '';
  }
}

// Drawn after the mouth of every face, so it covers the upper lip as a real one does.
const MOUSTACHES: Record<string, string> = {
  bigote: 'M100 122.6Q97 120.4 93.6 122.4Q91.2 124 90.6 126.2Q96 126.8 100 124.3Q104 126.8 109.4 126.2Q108.8 124 106.4 122.4Q103 120.4 100 122.6Z',
  poblada: 'M100 122Q95.8 119.6 91.8 123.4Q90.6 124.8 90 126.8Q96 127.4 100 124.3Q104 127.4 110 126.8Q109.4 124.8 108.2 123.4Q104.2 119.6 100 122Z',
  // Its tips, waxed and curled up.
  manillar: 'M100 122.5Q96.8 120.4 93.2 123.2Q90.4 125.4 88.4 124.2Q87 122.9 88.6 121.3Q85.4 121.4 85.5 124.4Q86.6 128.2 91.4 127.4Q96.4 126.8 100 124.4Q103.6 126.8 108.6 127.4Q113.4 128.2 114.5 124.4Q114.6 121.4 111.4 121.3Q113 122.9 111.6 124.2Q109.6 125.4 106.8 123.2Q103.2 120.4 100 122.5Z',
};
export const moustacheArt = (style: string, H: string, L: string): string => {
  const d = MOUSTACHES[style];
  return d ? fill(d, H) + line('M100 122.8V124', isDark(H) ? mix(H, L, 0.55) : darker(H, 0.24), 0.6) + line('M97.8 122.8Q95 122.6 92.8 124.8', L, 0.7, 'opacity=".85"') : '';
};

// ---------- Freckles ----------

type Spot = readonly [x: number, y: number, r: number];
const CHEEKS: readonly Spot[] = [[88.4, 121.4, 0.42], [90.8, 122.5, 0.52], [89.2, 124.4, 0.46], [92.6, 124.1, 0.4], [87.4, 123.2, 0.34], [107.4, 124.1, 0.4], [109.2, 122.5, 0.52], [111.6, 121.4, 0.42], [110.8, 124.4, 0.46], [112.6, 123.2, 0.34]];
const NOSE: readonly Spot[] = [[96, 121.2, 0.44], [98, 120.2, 0.38], [99.2, 122, 0.52], [101, 120.6, 0.46], [102.6, 121.9, 0.4], [104.4, 121, 0.44], [97.4, 122.8, 0.34], [101.6, 123, 0.32]];
const FRECKLES: Record<string, readonly Spot[]> = {
  si: CHEEKS, nariz: NOSE,
  muchas: [...CHEEKS, ...NOSE, [94.4, 122.4, 0.4], [105.8, 122.6, 0.42], [91.2, 126.4, 0.38], [109, 126.4, 0.4], [88.2, 126.2, 0.34], [111.8, 126, 0.34], [97.6, 111.2, 0.4], [101.4, 110.2, 0.36], [104.6, 111.6, 0.4], [95, 109.8, 0.34], [97, 130.6, 0.38], [102.4, 131.2, 0.36], [106.2, 129.6, 0.34], [93.4, 129.2, 0.34]],
};
export const frecklesArt = (kind: string, skin: string): string => (FRECKLES[kind]
  ? `<g fill="${isDeep(skin) ? darker(skin, 0.5) : mix('#8a4a28', skin, 0.62)}">${FRECKLES[kind].map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" />`).join('')}</g>` : '');
