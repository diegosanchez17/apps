// Hair of the character, in head coordinates: the face is a circle of 16 at 100,118.

import { mix } from '../shared/color';

// `back` goes behind the body, `front` over the head.
// `rise`: how far it sticks out over the original spikes, so the «!» of the fright moves up that much.
// `sit`: how far up goes what is worn on top of it (character-extras.ts), when it is not the same: a bun or a crest stick
// out without lifting it, and with no hair it comes down.
// `ears`: the hair covers them, so earrings are drawn on top of it.
// `capBack`, `capFront`: the same hair coming out from under a cap, when cutting it at the edge would not do: too big, or
// gathered higher up.
export interface HairArt { back?: string; capBack?: string; capFront?: string; front?: string; rise?: number; sit?: number; ears?: boolean }

export const darker = (color: string, amount: number): string => mix(color, '#000000', 1 - amount);

// The same markup on both sides of the face.
export const both = (markup: string): string => `${markup}<g transform="matrix(-1 0 0 1 200 0)">${markup}</g>`;

type Curl = [x: number, y: number, r: number];
const curls = (points: Curl[], color: string): string =>
  points.map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${color}" />`).join('');

const CURLY_TOP: Curl[] = [
  [85, 111, 4.4], [86, 104.5, 5], [91.5, 99.5, 5.4], [98.5, 97.5, 5.6], [106, 98.5, 5.4], [112.5, 103, 5.2], [115, 110, 4.4],
  [91, 106, 4.6], [97.5, 105, 4.8], [104.5, 105.2, 4.6], [110, 108, 4],
];
const CURLY_LIGHT: Curl[] = [[90, 98.5, 1.6], [98, 96, 1.7], [106.5, 97.2, 1.6], [112.8, 102, 1.4], [95.5, 104, 1.3]];
// Pulled back tight, for the ponytail and the bun.
const SLEEK = 'M83.8 117Q82.4 99.4 100 98.6Q117.6 99.4 116.2 117Q115 110.6 111.4 107.8Q100 103.4 88.6 107.8Q85 110.6 83.8 117Z';
const SLEEK_LIGHT = 'M89.6 104.6q4.6-3.4 10.4-3.6M102.8 101.2q4.6.4 8.2 3';
// Parted in the middle, for long hair and braids.
const CURTAINS = 'M100 97.2Q82.6 97.4 83.2 119Q90.4 113.4 100 101.4Q109.6 113.4 116.8 119Q117.4 97.4 100 97.2Z';
// A blunt fringe down to the eyebrows.
const FRINGE = 'M83.2 119Q80.6 96.2 100 95.8Q119.4 96.2 116.8 119Q116 115.4 114.8 112.2Q100 114.6 85.2 112.2Q84 115.4 83.2 119Z';
const FRINGE_LIGHT = 'M90 101.6q4.4-2.8 9-3M93 106.4v4.6M100 105.6v6M107 106.4v4.6';

// `H` is the hair colour, `L` its highlights.
export function hairArt(style: string, H: string, L: string, skin: string): HairArt {
  const fill = (d: string, color = H): string => `<path d="${d}" fill="${color}" />`;
  const line = (d: string, color: string, width: number): string => `<path d="${d}" fill="none" stroke="${color}" stroke-width="${width}" stroke-linecap="round" />`;
  const light = (d: string): string => line(d, L, 1.1);
  const behind = darker(H, 0.22);
  // Creases between strands: on the darkest hair, lighter instead of darker, or they would not be seen.
  const crease = H === '#1d1a1c' || H === '#3b2416' ? mix(H, '#ffffff', 0.78) : behind;
  const strand = (d: string, width = 0.8): string => line(d, crease, width);
  // A scrunchie: gathered cloth across the hair it holds. `turn` is 0 when that hair goes straight up or down.
  const isPink = ['#e879b0', '#d6247f', '#f4b8cf'].includes(H);
  const [tie, fold] = isPink ? ['#58b4c9', '#2f8196'] : ['#ef7fb0', '#c24f7e'];
  const scrunchie = (x: number, y: number, turn: number, size = 1): string => `<g transform="translate(${x} ${y}) rotate(${turn}) scale(${size})">
    <path d="M-4.2-1.5Q-3.4-3-2.2-2.2Q-1.2-3.3 0-2.5Q1.2-3.3 2.2-2.2Q3.4-3 4.2-1.5Q5 0 4.2 1.5Q3.4 3 2.2 2.2Q1.2 3.3 0 2.5Q-1.2 3.3-2.2 2.2Q-3.4 3-4.2 1.5Q-5 0-4.2-1.5Z" fill="${tie}" />${line('M-2.3-1.3Q-1.7 0-2.3 1.3M0-1.5V1.5M2.3-1.3Q1.7 0 2.3 1.3', fold, 0.7)}</g>`;
  // Under a cap a ponytail is tied low, behind the ear, and falls over the shoulder: the left one.
  const lowTail = fill('M87.6 122.8Q79 120 75.2 126.8Q71.4 135.4 76.6 147Q78.6 141.4 81.4 138.2Q85.4 133.2 84.4 129.6L88 129Z')
    + light('M80 126Q76.6 130.4 77.2 137.4') + strand('M82.6 128.4Q79.6 132.6 79.6 138.4') + scrunchie(84, 126, -74, 0.92);
  // Rolled up, seen from the front.
  const bun = (x: number, y: number, size: number): string => `<g transform="translate(${x} ${y}) scale(${size})"><circle r="8" fill="${H}" />
    ${line('M-5.6 2.4Q-6.4-4.4-.4-5.4Q5.6-5.4 5.4.2Q4.8 4.4.4 4Q-3 3.2-2.4-.4Q-1.4-2.6 1-1.8', crease, 0.9)}${light('M-6.2-1.6Q-5-5.6-1.4-6.6')}</g>`;
  // Crossed strands, one over the other, down the points given.
  const plait = (points: [x: number, y: number][], width: number): string => points.map(([x, y], i) =>
    `<ellipse cx="${(x + (i % 2 ? 0.8 : -0.8)).toFixed(1)}" cy="${y}" rx="${(width - i * 0.07).toFixed(2)}" ry="2.9" transform="rotate(${i % 2 ? -34 : 34} ${x} ${y})" fill="${H}" stroke="${crease}" stroke-width=".7" />`).join('');
  // A lock, or a thin braid: a cord with its turns marked.
  const cord = (d: string, width: number, color = H, every = 2.6): string =>
    line(d, color, width) + `<path d="${d}" fill="none" stroke="${color === H ? crease : darker(H, 0.42)}" stroke-width="${width - 0.8}" stroke-dasharray=".6 ${every}" />`;
  // The front lock of long hair, ending in a point.
  const LONG = 'M84 106Q77.6 124 78.2 144Q78.6 150.4 83.6 155Q87.4 149.6 87.4 143Q84.4 128 87.2 113Z';
  // Clipped short: `share` of hair over the skin.
  const buzz = (share: number): string => fill('M84.2 116.5Q83.2 102 100 101.4Q116.8 102 115.8 116.5Q114.6 110.4 111 108.2Q100 105 89 108.2Q85.4 110.4 84.2 116.5Z', mix(H, skin, share));
  // Blonde streaks; pink ones where blonde would not be seen.
  const streak = H === '#e6e6ea' || H === '#d9b061' ? '#f2a0c4' : mix(H, '#ffe9c4', 0.3);
  switch (style) {
    case 'rapado': return {
      sit: -4, front: buzz(0.62),
    };
    case 'calvo': return { sit: -4.5, front: '<path d="M90.5 108.5q2.6-3.4 6.4-4.2" fill="none" stroke="#fff" stroke-opacity=".45" stroke-width="1.6" stroke-linecap="round" />' };
    case 'corto': return {
      front: fill('M83.8 117.5Q81.8 100.4 94 98.4Q100 96.6 106 98.4Q118.2 100.4 116.2 117.5Q114.8 111.8 112 109.6Q104 111.6 97 107.4Q92 111 87.8 111Q85.2 113 83.8 117.5Z')
        + light('M90 103.5q4-2.6 8-2.8M102.5 101q4.4.2 7.6 2.6'),
    };
    case 'raya': return {
      front: fill('M83.8 118Q81.2 100 95 97.6Q117.6 94.2 116.4 118Q115.2 111.4 112.6 109.2Q102.6 110.4 94.2 103.4Q92 109 87.2 111.2Q85 114 83.8 118Z')
        + light('M94.2 103.4Q93.4 100.4 94.6 98M99.5 101.6q6 3 11.6 2.6'),
    };
    case 'tupe': return {
      rise: 4,
      front: fill('M84 117.5Q82.4 107.4 85.6 103.6Q83.4 93.6 94 91.2Q104.4 87 113.2 92.4Q119 96.6 115.4 103.4Q117.2 108 116 117.5Q114.6 111 112 108.2Q100 104.4 88.4 108.6Q85.4 111.6 84 117.5Z')
        + light('M89.4 101.6q3.4-6 11-6.6M97 102.4q4-5.2 11.6-5.2M105.6 103q2.6-2.8 6.6-3'),
    };
    case 'rizado-corto': return {
      capFront: both(curls([[84.6, 112.4, 3], [84.8, 116.8, 2.2], [90.4, 108.8, 2.5], [95.2, 107.6, 2.5]], H)) + curls([[100, 107.2, 2.5]], H) + curls([[95.4, 108.2, 0.8], [104.6, 108.2, 0.8], [84.2, 113.4, 0.9], [115.8, 113.4, 0.9]], L),
      rise: 1, front: curls(CURLY_TOP, H) + curls(CURLY_LIGHT, L) };
    case 'rizado-largo': return {
      rise: 1, ears: true,
      back: fill('M84 108H116V140H84Z', behind)
        + both(curls([[81, 112, 6], [79, 120, 6.4], [78.6, 128.5, 6.6], [80.5, 136.5, 6.4]], H)),
      capBack: fill('M84 112H116V140H84Z', behind) + both(curls([[81, 118, 5.2], [78.6, 125.5, 6.2], [78.6, 132, 6.4], [81, 138, 6]], H)),
      front: curls(CURLY_TOP, H) + curls(CURLY_LIGHT, L)
        + both(curls([[83.2, 117, 3.6], [82, 123.5, 4], [81.6, 130.5, 4.2], [83, 137.2, 4]], H) + curls([[80.6, 122, 1.3], [80.4, 129.6, 1.3]], L)),
    };
    case 'afro': return {
      rise: 12, ears: true,
      back: `<circle cx="100" cy="109" r="24.5" fill="${H}" />`,
      // Pressed down by the cap, it opens all round the face.
      capBack: fill('M82 110H118V136H82Z') + both(curls([[81.4, 115.4, 6], [78, 121.6, 6.4], [78.6, 128.6, 6.2], [83, 134, 5.8], [90, 136.4, 5]], H) + curls([[77.4, 117.6, 1.3], [75, 124.4, 1.3], [78.4, 131.8, 1.3]], L)),
      capFront: both(curls([[84.4, 113, 2.8], [84, 117.6, 2.4]], H)),
      front: fill('M82.6 117.5Q79.5 93 100 92.4Q120.5 93 117.4 117.5Q115.6 111 111.4 108.4Q106 106 100 106Q94 106 88.6 108.4Q84.4 111 82.6 117.5Z')
        + curls([[85, 97, 1.5], [93, 90.5, 1.6], [103, 89, 1.6], [112.5, 94, 1.5], [118.5, 103.5, 1.4], [81, 106, 1.4], [98, 98.5, 1.4], [107.5, 99.5, 1.4]], L),
    };
    case 'media-melena': return {
      ears: true,
      back: fill('M80.8 112Q79.6 96.4 100 96Q120.4 96.4 119.2 112L121 133.5Q112 138.6 100 138Q88 138.6 79 133.5Z', behind),
      front: fill('M83.4 119Q80.8 97.4 100 96.4Q119.2 97.4 116.6 119Q115.4 113 113.6 109.8Q100 113.6 86.4 109.8Q84.6 113 83.4 119Z')
        + both(fill('M83.4 106Q79 121 79.4 133.6Q83.4 136.6 87 133.6Q84.8 121 87.4 110Z'))
        + light('M90 101.6q4.4-2.8 9-3M103 99q5 .6 8.4 3.2'),
    };
    case 'lisa': return {
      ears: true,
      back: fill('M81 112Q80 96.6 100 96.2Q120 96.6 119 112L121.5 150H78.5Z', behind),
      front: fill(CURTAINS)
        + both(fill(LONG) + light('M83.4 119Q80.8 132 81.4 145') + strand('M85.4 122Q83.4 134 84.6 147'))
        + light('M100 97.6v3.6'),
    };
    case 'ondulada': return {
      ears: true,
      back: fill('M81 112Q80 96.6 100 96.2Q120 96.6 119 112L121.5 148H78.5Z', behind),
      front: fill(CURTAINS)
        + both(fill('M84 106Q77.4 114 80 121.6Q75.6 129 79.4 136Q76 144 81.6 153.6Q88 150.6 87.6 144Q85.8 140 88 136Q83.8 128.6 87 121.6Q84.8 117 87.2 112.6Z')
          + light('M83.2 115q-1.4 3.4.4 7q-2.6 7 .2 13.6q-2 6 .6 11'))
        + light('M100 97.6v3.6'),
    };
    case 'coleta': return {
      sit: -2,
      capBack: lowTail,
      back: fill('M87.4 99.6Q76.6 93.6 70.8 101.4Q66 110.4 69.4 123.6Q71.8 133.6 79.6 141.6Q79.2 135 81 130.6Q84.8 121.4 81.6 113.4Q80.4 109 88 105.6Z')
        + light('M79 100.4Q72 105.4 73.4 119') + strand('M82.4 103.8Q76 109 77.2 121Q78.6 127.6 77.8 133'),
      front: fill(SLEEK) + light(SLEEK_LIGHT) + scrunchie(85.6, 102.4, -62),
    };
    case 'mono': return {
      rise: 5, sit: -2,
      back: bun(100, 93.6, 1),
      front: fill(SLEEK) + light(SLEEK_LIGHT) + scrunchie(100, 100.2, 0, 0.94),
    };
    case 'trenzas': return {
      ears: true,
      front: fill(CURTAINS)
        + both(line('M85.6 112Q80.8 117 82.2 123', H, 5.2) + fill('M80 153.4Q82.2 152.4 84.4 153.4Q85.2 157.4 82 161Q79.2 157.4 80 153.4Z')
          + plait([[82.4, 124], [82.3, 128.4], [82.2, 132.8], [82.1, 137.2], [82.1, 141.6], [82.1, 146], [82.2, 150.2]], 4.1) + scrunchie(82.2, 153.6, 0, 0.6))
        + light('M100 97.6v3.6M93 101.4Q88 105.4 86.4 111M107 101.4Q112 105.4 113.6 111'),
    };
    case 'rastas': return {
      capBack: both(cord('M86 108Q80.4 122 80 141M89 108Q84.4 124 86.4 144', 4.4, behind)),
      capFront: both(cord('M86.4 109Q82.6 118 82.4 136', 4.2)),
      rise: 1, ears: true,
      back: both(cord('M85 104Q76.6 120 76.8 141M88 106Q82 124 83.6 144', 4.4, behind)),
      front: both(cord('M93 100.6Q85.6 107 84.8 127', 4.2) + cord('M89.4 101.2Q80.4 110 80.2 137', 4.2))
        + fill('M83.8 114Q81.8 97 100 96.4Q118.2 97 116.2 114Q113.4 108.4 108.6 105.8Q100 102 91.4 105.8Q86.6 108.4 83.8 114Z')
        + strand('M100 97v5.8M94.8 97.6Q92.8 100.6 92.6 104.6M105.2 97.6Q107.2 100.6 107.4 104.6M90 99.4Q87 103.4 86.4 108.4M110 99.4Q113 103.4 113.6 108.4', 0.9)
        + light('M96.2 99.2q-1.2 1.8-1.4 3.8M102.4 98.8q.8 1.8.9 3.6'),
    };
    case 'cortina': return {
      front: fill('M100 99.4Q97 95.8 91.6 96.8Q81 99 83.6 119Q88.8 116.6 91.6 110.6Q97.4 107.8 100 101.8Q102.6 107.8 108.4 110.6Q111.2 116.6 116.4 119Q119 99 108.4 96.8Q103 95.8 100 99.4Z')
        + light('M96.6 100.4Q89.4 101.4 87 109M103.4 100.4Q110.6 101.4 113 109'),
    };
    case 'degradado': return {
      rise: 1,
      front: buzz(0.4) + fill('M86.2 107.2Q84.6 97.4 94 95Q107 92 113.4 97.4Q116 102 113.8 107.2Q110 105.4 106.6 107.6Q103.4 105.6 100 107.8Q96.6 105.6 93.4 107.6Q90 105.4 86.2 107.2Z')
        + light('M90 102q1.6-3.4 5.4-4.4M97.6 102.4q1.6-3.6 5.6-4.4M105.6 102q1.6-2.6 4.4-3'),
    };
    case 'rizos-degradado': return {
      rise: 4,
      front: buzz(0.4) + curls([[88, 104.6, 4], [89.6, 98.6, 4.6], [95.4, 94.8, 4.8], [102.4, 94, 4.8], [108.8, 96.8, 4.6], [112.2, 103, 4.2], [93.6, 103.4, 4.4], [100, 102, 4.6], [106.4, 103, 4.4], [103, 98, 3.4]], H)
        + curls([[88.4, 97.6, 1.4], [95, 93.4, 1.5], [102.6, 92.4, 1.5], [109.4, 95.6, 1.4], [98.6, 100.6, 1.3], [105.8, 101.4, 1.2], [92.6, 102, 1.2]], L),
    };
    case 'cresta': return {
      rise: 8, sit: -2,
      front: buzz(0.28) + fill('M95 107.4Q92.6 101.6 89.8 95.8L94.6 97.4L93.6 88.4L98 92.6L100.4 84.6L103 92.4L107 88L106 97.2L110.2 95.4Q107.4 101.6 105 107.4Q103.6 110.4 100 111Q96.4 110.4 95 107.4Z')
        + light('M97 103.4L96.4 97.6M100.4 101.4L100 92.6M103.6 103.4L104.2 97'),
    };
    case 'mullet': return {
      back: fill('M83 110H117Q118 128 123 138.6Q117 138 113.6 143Q107 139 100 143Q93 139 86.4 143Q83 138 77 138.6Q82 128 83 110Z', behind) + line('M86 126Q85 133 82.6 136.6M114 126Q115 133 117.4 136.6M94 130v8M106 130v8', H, 1.4),
      front: fill('M83.6 119.6Q80.8 98.6 93.6 96.4Q100 94.4 106.4 96.4Q119.2 98.6 116.4 119.6Q114.4 115.4 113 110.6L109.4 113.6L106.6 109.8L102.6 113.4L99.4 109.6L95.4 113.4L92.4 109.8L88.6 113.4L87 110.6Q85.6 115.4 83.6 119.6Z')
        + light('M90 103.6q3-3.4 7-4M101.6 99.8q5 .4 7.8 3.8'),
    };
    case 'de-lado': return {
      ears: true,
      back: fill('M81.6 112Q80.6 96 100 95.6Q119.4 96 118.4 112L120.4 130.6L115.6 128.8L112 133L88 133L84.4 128.8L79.6 130.6Z', behind),
      front: fill('M108.6 97.4Q94 92.6 86.2 101Q80 108.4 80.4 130.6L84.4 127.4L86.4 130.4Q86 121 88.4 116.4Q98 117.4 108.4 106.4Q113.4 112 113.6 130.4L115.6 127.4L119.6 130.6Q120.6 102 108.6 97.4Z')
        + light('M107.6 100.4Q100 110 89.6 112.4M104.4 98.6Q94 100.4 88 107.6M110.6 101.4Q115.4 107.4 116 117'),
    };
    case 'bob': return {
      ears: true,
      back: fill('M81 112Q80 96 100 95.6Q120 96 119 112L120.4 129.4Q112 132.6 100 132.4Q88 132.6 79.6 129.4Z', behind),
      front: fill(FRINGE) + both(fill('M83.8 106Q79 117 79.4 129.6Q84.4 133 88.8 129.8Q85.8 120 87.2 111Z')) + light(FRINGE_LIGHT),
    };
    case 'flequillo': return {
      ears: true,
      back: fill('M81 112Q80 96.6 100 96.2Q120 96.6 119 112L121.5 150H78.5Z', behind),
      front: fill(FRINGE) + both(fill(LONG) + light('M83.4 121Q80.8 132 81.4 145') + strand('M85.4 122Q83.4 134 84.6 147')) + light(FRINGE_LIGHT),
    };
    case 'mechas': return {
      ears: true,
      back: fill('M81 112Q80 96.6 100 96.2Q120 96.6 119 112L121.5 150H78.5Z', behind),
      front: fill(CURTAINS)
        + both(fill(LONG)
          + fill('M99.6 98Q89.4 104 85 114Q81 130 83.6 153.4Q86.6 149 86.4 142Q84 127 88.4 115Q92 107.4 100 101.4Z', streak)),
    };
    case 'coletas': return {
      sit: -2,
      capBack: both(lowTail),
      back: both(fill('M87 98.6Q78 92 71.4 98.6Q65.6 106.4 67.4 119.6Q68.8 128.4 74.6 134.4Q74.4 129 76 125.4Q80.2 117.4 79 110.6Q78.8 106.8 87.4 104.4Z')
        + light('M78 97.8Q70.6 102.6 70.8 116') + strand('M81.4 102.4Q75 107.6 75.2 118Q75.2 123 73.8 127')),
      front: fill(SLEEK) + light('M100 98.8v5.4M90.6 104.4q3-2.2 6-3M109.4 104.4q-3-2.2-6-3') + both(scrunchie(85.4, 101.2, -64)),
    };
    case 'dos-monos': return {
      rise: 3, sit: -2,
      back: both(bun(85.6, 95.8, 0.86)),
      front: fill(SLEEK) + light('M100 98.8v5.4M90 104.4q3-2.2 6.4-3M110 104.4q-3-2.2-6.4-3') + both(fill('M90.8 105.6Q84.6 110.4 85 119Q85.2 123 86.8 126Q87.6 121.6 87.4 118Q87.6 112.4 92 107.6Z') + scrunchie(88.6, 100.6, -38, 0.74)),
    };
    case 'coleta-alta': return {
      rise: 9, sit: -2, capBack: `<g transform="matrix(-1 0 0 1 200 0)">${lowTail}</g>`,
      back: fill('M97 98Q93 88.6 100.6 85Q111.6 81 119.2 90.6Q125.8 100.4 124.2 116Q123 129 116.6 139.4Q116.4 131.6 115 126Q113 117 114.8 108.6Q115 99.4 108.8 96.2Q105.4 95 103.4 98Z')
        + light('M102.6 88.6Q113.4 88.4 118.2 99.6Q121 109.6 119.2 123') + strand('M101.6 94.4Q109.4 90.8 115 98.8Q118.2 106 116.8 118'),
      front: fill(SLEEK) + light(SLEEK_LIGHT) + scrunchie(100.2, 98.4, 4),
    };
    case 'trenza': return {
      ears: true,
      front: fill('M83.6 120Q80.8 98 98 96.2Q118.6 94.8 116.6 120Q115.2 112.6 110.6 109.4Q100 109.6 92.6 104Q90.4 110.6 86.8 113.4Q84.6 115.6 83.6 120Z') + light('M93 103.4Q92.4 99.6 94 97.2M98 101.8q6.4 3.4 12 3')
        + line('M85.4 112Q80.6 119 82.6 127', H, 5.4)
        + fill('M87 157.4Q89.4 156 91.6 157Q93.4 161.4 91 165.4Q87.4 162 87 157.4Z')
        + plait([[82.8, 127], [83.4, 131.6], [84.2, 136.2], [85.2, 140.8], [86.2, 145.2], [87.3, 149.6], [88.4, 153.8]], 4.6) + scrunchie(89.3, 157.4, -14, 0.66),
    };
    case 'pegadas': return {
      sit: -2,
      back: both(cord('M86 112Q81.4 122 82.6 134', 3, H, 1.8) + cord('M90 116Q87.4 126 88.6 136', 3, H, 1.8) + [[82.6, 134.6], [88.6, 136.6]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="1.7" fill="#e6b422" />`).join('')),
      front: fill('M83.8 117Q82.4 99.4 100 98.6Q117.6 99.4 116.2 117Q115 110.6 111.4 107.8Q100 103.4 88.6 107.8Q85 110.6 83.8 117Z', mix(H, skin, 0.45))
        + cord('M100 105V100M95.2 105.4Q95.6 102.4 97.2 100.4M104.8 105.4Q104.4 102.4 102.8 100.4M90.6 106.8Q91.6 103.2 94.4 100.8M109.4 106.8Q108.4 103.2 105.6 100.8M86.6 110.2Q87.4 105.2 91.2 102M113.4 110.2Q112.6 105.2 108.8 102', 2.3, H, 1.4),
    };
    default: return { // The original spikes and sideburns.
      front: `${fill('M84.5 116L83 104.5L88.8 106.6L87.6 98.5L93 102.6L94.6 94.5L98.8 100.8L103 93.5L105.2 100.6L110.4 95.6L110.8 103.4L116 100.4L114.8 107.6L117 116Q114.5 110.5 110.5 110.2L108.6 114L105.6 110.4L102.4 114.2L99.4 110.6L96.4 114.4L93.6 110.6L90.8 113.6Q88 111.5 84.5 116Z')}
        ${light('M91 104.5l2-4M99.5 101.5l2.6-4.4M107 101.5l2.6-3.4')}
        <rect x="84.6" y="111" width="2.4" height="7" rx="1.2" fill="${H}" /><rect x="113" y="111" width="2.4" height="7" rx="1.2" fill="${H}" />`,
    };
  }
}

// Under a cap only what hangs below its edge shows: the edge is higher over the forehead than at the sides, so there are
// two pieces. A nested <svg> clips without ids, which would repeat across drawings.
const below = (markup: string, x: number, y: number, width: number, height: number): string =>
  `<svg x="${x}" y="${y}" width="${width}" height="${height}" viewBox="${x} ${y} ${width} ${height}" overflow="hidden">${markup}</svg>`;
export const underCap = (markup: string): string => markup && below(markup, 85, 106, 30, 5) + below(markup, 50, 110.8, 100, 101.2);
