// Hair of the character, in head coordinates: the face is a circle of 16 at 100,118.

import { mix } from '../shared/color';

// `back` goes behind the body, `front` over the head.
// `rise`: how far it sticks out over the original spikes, so the «!» of the fright moves up that much.
// `sit`: how far up goes what is worn on top of it (character-extras.ts), when it is not the same: a bun or a crest stick
// out without lifting it, and with no hair it comes down.
// `ears`: the hair covers them, so earrings are drawn on top of it.
// `capBack`: what puffs out at the sides of a cap, for hair too big to be simply cut at its edge.
export interface HairArt { back?: string; capBack?: string; front?: string; rise?: number; sit?: number; ears?: boolean }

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
    case 'rizado-corto': return { rise: 1, front: curls(CURLY_TOP, H) + curls(CURLY_LIGHT, L) };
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
      capBack: both(curls([[82, 117.5, 6.4], [80, 123, 5.6]], H) + curls([[78.6, 118.5, 1.3]], L)),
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
        + both(fill('M84 106Q78 124 78.6 151.4Q83.4 155 88.2 151.4Q84.4 130 87.2 113Z') + light('M83.4 119Q81.4 133 83 147'))
        + light('M100 97.6v3.6'),
    };
    case 'ondulada': return {
      ears: true,
      back: fill('M81 112Q80 96.6 100 96.2Q120 96.6 119 112L121.5 148H78.5Z', behind),
      front: fill(CURTAINS)
        + both(fill('M84 106Q77.4 114 80 121.6Q75.6 129 79.4 136Q75.4 143.6 80.4 151.6Q86.6 153.6 88.4 148.4Q84.6 142 88 136Q83.8 128.6 87 121.6Q84.8 117 87.2 112.6Z')
          + light('M83.2 115q-1.4 3.4.4 7q-2.6 7 .2 13.6q-2 6 .6 11'))
        + light('M100 97.6v3.6'),
    };
    case 'coleta': return {
      back: fill('M90 100Q74 96.6 74 112Q74 128 81.4 139.6Q82.4 127 87 116Z') + light('M80.6 106Q77.4 117 80.4 130'),
      front: fill(SLEEK) + light(SLEEK_LIGHT),
    };
    case 'mono': return {
      rise: 5, sit: 0,
      back: `<circle cx="100" cy="95" r="8" fill="${H}" />${light('M95.4 94.4q3.6-4 8.4-1.6M97 98.6q4 1.6 6.6-1.6')}`,
      front: fill(SLEEK) + light(SLEEK_LIGHT),
    };
    case 'trenzas': return {
      ears: true,
      front: fill(CURTAINS)
        + both(line('M85.6 112Q80.8 118 82.6 125', H, 5)
          + [126, 131.6, 137.2, 142.8, 148.4].map((y, i) => `<ellipse cx="${(82.4 - i * 0.2).toFixed(1)}" cy="${y}" rx="3.7" ry="3.5" fill="${i % 2 ? H : mix(H, L, 0.72)}" />`).join('')
          + fill('M79.8 152.8h3.8l-1 4.6h-1.8z') + '<rect x="79.6" y="151" width="4.2" height="2" rx="1" fill="#e6b422" />')
        + light('M100 97.6v3.6'),
    };
    case 'rastas': return {
      rise: 1, ears: true,
      back: line('M83 108Q76.8 122 78.4 141M87 106Q81.8 124 84.4 144M117 108Q123.2 122 121.6 141M113 106Q118.2 124 115.6 144', darker(H, 0.2), 4.6),
      front: fill('M83.4 115Q81.4 97 100 96.4Q118.6 97 116.6 115Q113.6 108.6 109.8 107.4Q100 104.4 90.2 107.4Q86.4 108.6 83.4 115Z')
        + both(line('M86.4 106Q80.6 116 80.8 136', H, 4.4) + line('M78.9 120h3.8M79 128.6h3.8', L, 1))
        + line('M92.4 100.6Q88 104.6 87.4 111M98 99.6Q94.6 104 94 110.4M104 99.6Q106.4 104 106.4 110M109 101Q112.4 105 112.8 111', H, 4)
        + light('M92 101.6q-2.6 2.6-3.6 6M98.4 100.8q-2.2 3-2.8 6.4M104 100.8q1.8 3 2 6.4M109 102q2.2 2.8 2.8 6'),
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
      front: buzz(0.4) + curls([[88, 104.6, 4], [89.6, 98.6, 4.6], [95.4, 94.8, 4.8], [102.4, 94, 4.8], [108.8, 96.8, 4.6], [112.2, 103, 4.2], [93.6, 103.4, 4.4], [100, 102, 4.6], [106.4, 103, 4.4]], H)
        + curls([[88.4, 97.6, 1.4], [95, 93.4, 1.5], [102.6, 92.4, 1.5], [109.4, 95.6, 1.4], [98.6, 100.6, 1.3], [105.8, 101.4, 1.2], [92.6, 102, 1.2]], L),
    };
    case 'cresta': return {
      rise: 8, sit: -2,
      front: buzz(0.28) + fill('M93.4 109.4L91 100.8L94.6 101.4L92.6 91.6L97 94.8L99.4 84.8L102.8 94L107 90.2L105.8 100.6L109.2 99.8L106.6 109.4Q100 106 93.4 109.4Z')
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
      front: fill(FRINGE) + both(fill('M84 106Q78 124 78.6 151.4Q83.4 155 88.2 151.4Q84.4 130 87.2 112Z') + light('M82.6 121Q81.2 134 82.8 147')) + light(FRINGE_LIGHT),
    };
    case 'mechas': return {
      ears: true,
      back: fill('M81 112Q80 96.6 100 96.2Q120 96.6 119 112L121.5 150H78.5Z', behind),
      front: fill(CURTAINS)
        + both(fill('M84 106Q78 124 78.6 151.4Q83.4 155 88.2 151.4Q84.4 130 87.2 113Z')
          + line('M98.6 99.6Q88.6 107.4 85.8 117Q82.8 133 84.6 149.6', streak, 3.2)),
    };
    case 'coletas': return {
      // Lower under a hat, behind the ears.
      capBack: both(fill('M86 114Q75 112.6 71.6 122Q69.6 133 75.4 142.6Q81 136.6 81.6 127Q82.4 121.6 87 119.6Z') + light('M77.6 119Q73.8 125 75.8 135') + '<circle cx="82.4" cy="117" r="2.7" fill="#ef7fb0" />'),
      back: both(fill('M87 100Q75.4 92.6 70 104.6Q66.4 119 72.6 133.4Q78.8 128.6 79.4 117Q79.8 109.4 87 106.6Z') + light('M77.6 101.4Q71.4 109 73.4 124')),
      front: fill(SLEEK) + light('M100 98.8v5.4M90 104.4q3-2.2 6.4-3M110 104.4q-3-2.2-6.4-3') + both('<circle cx="83" cy="102.8" r="2.7" fill="#ef7fb0" /><circle cx="82.2" cy="102" r=".8" fill="#fff" opacity=".7" />'),
    };
    case 'dos-monos': return {
      rise: 3, sit: 0,
      back: both(`<circle cx="86" cy="97" r="6.8" fill="${H}" />${light('M82 96.6q2.4-4 6.4-2.8M83.6 100q3 1.4 5.4-1')}`),
      front: fill(SLEEK) + light('M100 98.8v5.4M90 104.4q3-2.2 6.4-3M110 104.4q-3-2.2-6.4-3') + both(line('M89.4 107.6Q85.4 113 86.4 124.4', H, 2.2)),
    };
    case 'coleta-alta': return {
      rise: 7, sit: 0,
      back: fill('M95 101Q90 88.6 101 86.6Q117.6 85 122.4 102Q126.6 121 119.4 141Q112.6 130 114 115Q113 103.4 105 101Z') + light('M105 90.4Q117.6 93.4 119.2 111Q120 122 118 131'),
      front: fill(SLEEK) + light(SLEEK_LIGHT) + '<rect x="94.6" y="96" width="10.8" height="4.6" rx="2.3" fill="#ef7fb0" /><path d="M97.4 97v2.6M100 96.8v2.6M102.6 97v2.6" stroke="#c9527f" stroke-width=".7" stroke-linecap="round" />',
    };
    case 'trenza': return {
      ears: true,
      front: fill('M83.6 120Q80.8 98 98 96.2Q118.6 94.8 116.6 120Q115.2 112.6 110.6 109.4Q100 109.6 92.6 104Q90.4 110.6 86.8 113.4Q84.6 115.6 83.6 120Z') + light('M93 103.4Q92.4 99.6 94 97.2M98 101.8q6.4 3.4 12 3')
        + line('M85.4 112Q80.6 119 82.6 127', H, 5.4)
        + [[82.8, 128.4], [83.6, 134], [84.8, 139.6], [86.2, 145.2], [87.6, 150.8], [89, 156]].map(([x, y], i) => `<ellipse cx="${x}" cy="${y}" rx="${(4.6 - i * 0.2).toFixed(1)}" ry="3.7" fill="${i % 2 ? H : mix(H, L, 0.72)}" />`).join('')
        + fill('M87.6 160.4h4l.6 6.4q-2.6 1.4-4 0z') + '<rect x="87.4" y="158.6" width="4.6" height="2.4" rx="1.2" fill="#ef7fb0" />',
    };
    case 'pegadas': return {
      back: line('M86 112Q81.6 124 83.4 138M114 112Q118.4 124 116.6 138M90 116Q87.6 128 89 140M110 116Q112.4 128 111 140', H, 3.2) + [[83.4, 139], [116.6, 139], [89, 141], [111, 141]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="1.5" fill="#e6b422" />`).join(''),
      front: fill('M83.8 117Q82.4 100 100 99.2Q117.6 100 116.2 117Q115 110.6 111.4 107.8Q100 103.4 88.6 107.8Q85 110.6 83.8 117Z', mix(H, skin, 0.5))
        + line('M85.6 112.6Q85.8 105.6 90.6 101.6M90 107Q91 102.6 95 100M95.4 105.4Q96 102 98.4 99.6M114.4 112.6Q114.2 105.6 109.4 101.6M110 107Q109 102.6 105 100M104.6 105.4Q104 102 101.6 99.6', H, 2.5),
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
export const underCap = (markup: string): string => markup && below(markup, 85, 106, 30, 6.2) + below(markup, 50, 112, 100, 100);
