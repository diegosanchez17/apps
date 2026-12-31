// The rooms that are free (homes.ts), with the rules of home-art.ts: 640 x 290 from y = -40, the floor at 204 and the
// Minimi at x = 400. A phone shows from 221 to 579 and from 14 down: what matters is inside, and the rest is a bonus.

import { air, beam, boards, books, contact, disc, dumbbell, gleam, glow, kettle, leaf, line, oval, p, r, range, rug, shade, short, slabs, solid, swayFrom } from './home-bits';

// Everyone's first home: a window with curtains, a bed with its quilt and what has been won so far.
export const habitacion = (uid: string): string => {
  const medal = (x: number, y: number, ribbon: string, metal: string): string => `${p(`M${x - 5} 44h10l-2 ${y - 48}h-6Z`, ribbon)}${r(x - 1.5, 44, 3, y - 48, '#fff', 0, 'opacity=".5"')}${disc(x, y, 6.5, metal)}${disc(x, y, 4, '#fff', 'opacity=".35"')}`;
  return `
    ${r(0, -40, 640, 244, '#4f909b')}${range(16, (i) => r(i * 40, -40, 20, 244, '#5a9da8'))}
    ${r(0, 150, 640, 54, '#3a717d')}${range(12, (i) => r(i * 56 - 10, 160, 46, 32, '#44808c', 3) + r(i * 56 - 10, 160, 46, 2, '#2f626d', 1))}${r(0, 145, 640, 7, '#8cc3ca')}${r(0, 152, 640, 2, '#2f626d')}
    ${r(0, 196, 640, 8, '#eaf2ec')}${boards('#bd8253', '#b2764a', '#a2693f')}${air(uid)}${beam(352, 96)}${line('M400 204V250', '#bd8253', 4, 'opacity=".5"')}
    <!-- the door, for wide screens -->
    <g class="hm-side">${solid(126, 34, 74, 170, '#efe3cd', 3)}${r(136, 46, 54, 62, '#dccdb1', 3)}${r(136, 118, 54, 74, '#dccdb1', 3)}${disc(190, 114, 4, '#d9a43a')}</g>
    <!-- poster and medals -->
    <g class="hm-side"><g transform="translate(-6 0) rotate(-2 250 60)">${r(230, 28, 46, 64, '#2c5b66', 2)}${r(233, 31, 40, 58, '#f3bd5e', 1)}${p('M233 89V66l12-13 10 11 8-8 10 12v21Z', '#d9634c')}${p('M233 89V77l14-9 12 8 14-6v19Z', '#a83f33')}${disc(262, 44, 6, '#fff3d6')}${gleam('M233 31h16l-16 26Z', 0.22)}</g>
    ${short(solid(277, 38, 28, 6, '#8a5a36', 2) + medal(284, 78, '#d9434a', '#f2c14b') + medal(297, 68, '#3d6fa8', '#d3dae4'))}</g>
    <!-- drawers with a lamp, a cup and a plant -->
    <g class="hm-side">${contact(271, 50)}${solid(228, 143, 86, 60, '#e6b680', 4)}${solid(224, 138, 94, 8, '#f3cd98', 3)}${[150, 176].map((y) => `${solid(234, y, 74, 22, '#d6a26b', 3)}${r(263, y + 8, 16, 4, '#7c5433', 2)}`).join('')}
    <g class="hm-glow">${disc(242, 114, 24, '#ffe6a0', 'opacity=".22"')}</g>${r(240, 118, 4, 18, '#d9a43a')}${oval(242, 137, 9, 2.6, '#d9a43a')}${p('M235 102h14l7 19h-28Z', '#ffe9b4')}${gleam('M235 102h5l-5 19h-7Z', 0.5)}
    ${short(p('M264 138v-4h16v4ZM270 134v-6h4v6ZM263 111h18q0 16-9 17-9-1-9-17Z', '#f2c14b') + gleam('M265 112h4q0 9 2 13-6-3-6-13Z', 0.55) + line('M263 114q-6 0-4 5 2 4 6 3M281 114q6 0 4 5-2 4-6 3', '#e0a92f', 2))}
    ${leaf(301, 130, 0, 0.5, '#4fa869')}${leaf(301, 130, -44, 0.46, '#3f8f5b')}${leaf(301, 130, 44, 0.46, '#3f8f5b')}${leaf(301, 130, -76, 0.34, '#4fa869')}${leaf(301, 130, 76, 0.34, '#4fa869')}${p('M293 128h16l-2.5 10h-11Z', '#f4ece0')}${shade('M304 128h5l-2.5 10h-4Z')}</g>
    <!-- window behind the Minimi -->
    ${r(322, -10, 156, 140, '#2f626d', 4, 'opacity=".35"')}${r(324, -10, 152, 136, '#f7f0e4', 4)}
    <svg x="332" y="-2" width="136" height="120" viewBox="332 -2 136 120">${r(332, -2, 136, 120, '#9fd9f0')}${r(332, 44, 136, 40, '#c4eaf5')}<g class="hm-sun">${disc(446, 24, 19, '#fff3b8', 'opacity=".5"')}${disc(446, 24, 12, '#ffe98f')}</g>${oval(356, 28, 16, 6, '#fff')}${oval(363, 22, 10, 8, '#fff')}${oval(350, 24, 7, 5, '#fff')}${oval(440, 56, 14, 5, '#fff')}${oval(434, 52, 7, 6, '#fff')}
      ${p('M328 88q24-22 52-10t92-12v60H328Z', '#a5d49a')}${p('M328 102q40-18 72-8t72-10v40H328Z', '#7dbd78')}${p('M328 112q34-10 72-3t72-5v20H328Z', '#5da563')}${line('M352 108V94M458 106V90', '#7a5636', 3)}${disc(352, 88, 9, '#4b965a')}${disc(349, 85, 4, '#6bb374')}${disc(458, 84, 10, '#4b965a')}${disc(455, 81, 4.5, '#6bb374')}</svg>
    ${r(397, -2, 6, 120, '#f7f0e4')}${r(332, 50, 136, 5, '#f7f0e4')}${r(397, -2, 1.5, 120, '#d9cdb8')}${gleam('M338-2h20l-22 60V22ZM408 55h16l-14 44Z', 0.25)}${solid(318, 122, 164, 9, '#fffaf0', 3)}${shade('M326 131h148v4H326Z', 0.22)}
    ${p('M306-14h40q6 60-18 96-8 14-4 66h-20q-6-80 2-162Z', '#f5ae63')}${p('M494-14h-40q-6 60 18 96 8 14 4 66h20q6-80-2-162Z', '#f5ae63')}${line('M314-12q0 60-6 154M324-12q2 60-8 154M335-12q3 56-14 96M486-12q0 60 6 154M476-12q-2 60 8 154M465-12q-3 56 14 96', '#df9046', 2)}${gleam('M306-14h7q-5 80-3 162h-6q-6-80 2-162ZM454-14h6q0 50 14 90l-3 4q-22-34-17-94Z', 0.22)}${solid(303, 84, 26, 7, '#cf5a45', 3)}${solid(471, 84, 26, 7, '#cf5a45', 3)}
    <!-- shelf over the bed -->
    ${shade('M502 78h72v5h-72Z', 0.2)}${solid(500, 71, 76, 7, '#f3cd98', 2)}${books(504, 71, [7, 24, '#cd3b3b'], [6, 20, '#f2c14b'], [8, 27, '#f4ece0'], [6, 22, '#2f5c66'])}${kettle(554, 71, 0.72, '#2b2d33', '#8d929c')}
    <!-- bed: at night it is the one they sleep in -->
    <g class="hm-bed">${contact(516, 68)}${solid(568, 106, 11, 100, '#8a5a36', 5)}${disc(573.5, 105, 6, '#a56d42')}${solid(452, 146, 10, 60, '#8a5a36', 4)}${disc(457, 145, 5.5, '#a56d42')}${solid(458, 180, 114, 18, '#a87148', 3)}${r(460, 160, 110, 22, '#f4ece0', 7)}
    ${p('M459 166q0-12 12-12h66q9 18 0 38h-78Z', '#d9634c')}${p('M528 154h13q9 18 0 38h-13q8-19 0-38Z', '#f6dcae')}${line('M474 155v36M490 155v36M506 155v36M521 155v36M460 168h74M460 180h74', '#bd4a3a', 1.6)}${range(8, (i) => disc(482 + (i % 4) * 16, i < 4 ? 162 : 174, 2, '#f6dcae'))}${gleam('M463 158q3-3 8-3h64l2 4h-72Z', 0.25)}<rect x="543" y="142" width="28" height="19" rx="8" fill="#fffaf0" transform="rotate(-8 557 152)"/>${line('M549 156q6 2 14-1', '#dcd3c2', 1.5)}</g>
    <!-- wardrobe, for wide screens -->
    ${contact(626, 40)}${solid(590, 12, 74, 192, '#e6b680', 4)}${r(597, 22, 40, 174, '#d6a26b', 3)}${r(629, 100, 4, 16, '#7c5433', 2)}
    ${rug(['#f4ece0', '#cf5a45', '#f3cd98', '#e38a63'], '#f4ece0')}${contact(326, 20, 219)}${dumbbell(326, 212, 0.72, '#2b2d33', '#aeb4bf')}`;
};

// A garage with the door up: the street outside, a punching bag, tools and a bench press.
export const garaje = (uid: string): string => `
    ${r(0, -40, 640, 244, '#64809a')}${r(0, 128, 640, 76, '#4b6480')}${r(0, 121, 640, 8, '#f2c14b')}${r(0, 129, 640, 2, '#35485e')}${line(range(9, (i) => `M${i * 80 - 20} 6h44M${i * 80 + 18} 50h40M${i * 80 - 34} 92h36`), '#5a748d', 2.5)}${r(0, 197, 640, 7, '#35485e')}
    ${slabs('#9ca2aa', '#8a9098', 80)}${air(uid)}${beam(334, 132, '#fff6d0', 0.42)}${p('M250 238q22-6 40 0t-6 8-34-8Z', '#5c626c', 'opacity=".35"')}
    <!-- bicycle on its hook, for wide screens -->
    <g class="hm-side">${[[142, 160], [200, 160]].map(([x, y]) => disc(x, y, 22, 'none', 'stroke="#262a32" stroke-width="4"') + disc(x, y, 3, '#c9ced6')).join('')}${line('M142 160l18-32h28l12 32M160 128l14 32 14-32M142 160h32M184 118h12M158 122h-8', '#2f9e8f', 4)}</g>
    <!-- the street, seen through the open door -->
    ${r(318, -20, 164, 224, '#35485e', 3)}<svg x="328" y="20" width="144" height="184" viewBox="328 20 144 184">${r(328, 20, 144, 130, '#a4dcf1')}${r(328, 84, 144, 40, '#c9ecf6')}${oval(352, 62, 15, 5, '#fff')}${oval(359, 57, 9, 7, '#fff')}${oval(456, 76, 13, 4.5, '#fff')}
      ${p('M320 142v-34l24-20 26 20v34Z', '#f4e6cf')}${p('M314 110l30-26 32 26-4 5-28-22-26 22Z', '#c85a41')}${r(330, 118, 13, 14, '#7fb9d6', 1)}${r(350, 120, 12, 22, '#8a5a36', 1)}
      ${line('M452 146V112', '#7a5636', 5)}${disc(452, 98, 19, '#4b965a')}${disc(440, 106, 12, '#57a566')}${disc(464, 108, 12, '#3f8a4f')}${disc(446, 91, 7, '#7cc385')}
      ${p('M328 134q10-7 20 0t20 0 20 0 20 0 20 0 20 0 20 0v26H328Z', '#5da563')}${r(328, 150, 144, 10, '#d9d4c8')}${r(328, 158, 144, 46, '#a9aeb5')}${p('M328 178h144v3H328Z', '#f7f3e6', 'opacity=".7"')}</svg>
    ${shade('M328 20h144v24H328Z', 0.18)}${r(322, -20, 6, 224, '#c9ced6')}${r(472, -20, 6, 224, '#aab1bc')}
    ${range(3, (i) => solid(328, -22 + i * 20, 144, 19, i % 2 ? '#e9dfcd' : '#f3ebdd', 2))}${r(328, 36, 144, 3, '#b9ad97')}${r(386, 27, 28, 5, '#6f7680', 2)}
    <!-- lamp -->
    <g transform="translate(0 14)">${line('M400-54V6', '#2b3442', 2.5)}${glow(400, 22, 66, 62)}${p('M376 23q2-19 24-19t24 19Z', '#d9434a')}${gleam('M379 21q3-14 18-15-10 5-11 15Z', 0.4)}${oval(400, 23, 12, 4, '#fff4cf')}</g>
    <!-- tools on their board -->
    <g class="hm-side">${shade('M229 34h50v66h-50Z', 0.2)}${solid(226, 30, 50, 66, '#e2b47c', 3)}<g fill="#b98a55">${range(30, (i) => `<circle cx="${231 + (i % 6) * 8}" cy="${38 + Math.floor(i / 6) * 12}" r="1"/>`)}</g>
    ${line('M238 50V78', '#8a5a36', 4)}${solid(230, 40, 17, 9, '#59616e', 2)}${line('M255 46v32', '#c9ced6', 4)}${disc(255, 43, 5.5, '#c9ced6')}${p('M252.5 36h5v7h-5Z', '#e2b47c')}${line('M267 58v14', '#c9ced6', 2.5)}${r(264, 40, 6, 18, '#d9434a', 2.5)}${line('M232 88h38', '#59616e', 2.5)}</g>
    <!-- tyres -->
    <g class="hm-side">${contact(248, 36)}${[186, 168, 150].map((y, i) => `${r(218 + i * 2, y, 58, 17, '#2b303a', 8)}${line(range(9, (k) => `M${225 + i * 2 + k * 5.5} ${y + 3}v4`), '#454b57', 1.6)}${r(224 + i * 2, y + 9, 46, 3, '#505766', 1.5)}`).join('')}${oval(251, 151, 22, 4, '#14171d')}${kettle(251, 151, 0.7, '#f2c14b', '#ffeeb0')}</g>
    <!-- punching bag -->
    <g class="hm-side">${line('M298-40V34M298 34l-10 14M298 34l10 14', '#c9ced6', 2)}${contact(298, 20)}${r(279, 46, 38, 112, '#c23a36', 12)}${shade('M306 47q11 2 11 12v86q0 12-11 13Z', 0.22)}${gleam('M283 60q0-9 6-11v104q-6-2-6-10Z', 0.28)}${r(279, 72, 38, 7, '#f4ece0')}${r(279, 130, 38, 7, '#f4ece0')}${dumbbell(298, 104, 0.52, '#f4ece0', '#f4ece0')}</g>
    <!-- shelf -->
    ${shade('M494 48h82v5h-82Z', 0.2)}${solid(492, 41, 84, 7, '#d6a26b', 2)}${solid(497, 21, 24, 20, '#dda868', 2)}${r(507, 21, 5, 20, '#f4ece0')}${solid(526, 24, 11, 17, '#3f8f5b', 2)}${r(528, 19, 7, 6, '#f4ece0', 1)}${line('M550 26v-6h14v6', '#a92f33', 3)}${solid(542, 25, 30, 16, '#d9434a', 3)}${r(554, 31, 7, 4, '#f2c14b', 1)}
    <!-- bench press -->
    ${contact(533, 52)}${line('M506 206V66M562 206V66', '#262a32', 7)}${line('M504 206V68M560 206V68', '#4a505d', 1.6)}${line('M494 206h24M550 206h24', '#262a32', 6)}${line('M506 90h9M562 90h9', '#f2c14b', 4)}${line('M534 176V206M520 206h28', '#262a32', 6)}${solid(506, 164, 56, 13, '#d9434a', 5)}${r(508, 176, 52, 4, '#8f2f2c', 2)}
    ${r(484, 84, 98, 5, '#dfe4ec', 2)}${[[488, 62], [571, 62]].map(([x, y]) => solid(x, y, 9, 50, '#262a32', 4)).join('')}${[[480, 69], [580, 69]].map(([x, y]) => solid(x, y, 7, 36, '#f2c14b', 3)).join('')}
    <!-- boxes, for wide screens -->
    ${contact(624, 34)}${solid(596, 156, 60, 48, '#dda868', 2)}${r(620, 156, 9, 48, '#f4e2c0')}${solid(602, 116, 44, 40, '#cf9756', 2)}${r(619, 116, 8, 40, '#f4e2c0')}
    <!-- rubber mat -->
    ${r(294, 226, 212, 22, '#0b1020', 6, 'opacity=".25"')}${r(294, 223, 212, 23, '#2b303a', 6)}${r(301, 226, 198, 16, '#3b414e', 4)}${line('M314 234h172', '#f2c14b', 2, 'stroke-dasharray="10 8" opacity=".8"')}`;

// Geraniums in their pot; its rim is at `y` + 2.
export const pot = (x: number, y: number, bloom: string, light: string): string => `${oval(x + 2, y + 18, 12, 2.5, '#0b1020', 'opacity=".12"')}${[[-8, -2], [8, -2], [0, -6], [-4, 2], [5, 2]].map(([a, b]) => disc(x + a, y + b, 6, a > 0 ? '#3f8a4a' : '#57a862')).join('')}${[[-9, -5], [-2, -10], [6, -8], [10, -1], [-5, 0], [3, -2]].map(([a, b], i) => disc(x + a, y + b, i % 2 ? 3.2 : 3.8, bloom) + disc(x + a - 1, y + b - 1, 1.2, light)).join('')}${p(`M${x - 10} ${y + 4}h20l-3 14h-14Z`, '#3d7fb8')}${shade(`M${x + 4} ${y + 4}h6l-3 14h-4Z`)}${solid(x - 11.5, y + 2, 23, 4.5, '#6aa9dc', 1.5)}`;
// The curved tiles along the top of a wall, at `y`.
export const eaves = (y: number): string => `${range(33, (i) => { const x = i * 20; return p(`M${x - 10} ${y + 20}v-11q0-9 10-9t10 9v11Z`, i % 2 ? '#df7f57' : '#cc6b43') + p(`M${x - 7} ${y + 17}v-8q0-5 5-6-2 4-2 14Z`, '#fff', 'opacity=".25"'); })}${r(0, y + 17, 640, 4, '#a9502f')}${shade(`M0 ${y + 21}h640v7H0Z`, 0.16)}`;

// A whitewashed Andalusian patio: blue door, tiles, geraniums, a barred window and a cat asleep on the bench.
export const patio = (uid: string): string => {
  // Scattered with no rows to see, thicker and lower towards the right.
  const chance = (i: number, k: number): number => { const v = Math.sin(i * 12.9898 + k * 78.233) * 43758.5453; return v - Math.floor(v); };
  const vine = Array.from({ length: 62 }, (_, i) => { const away = chance(i, 1); return { x: Math.round(494 + away * 150), y: Math.round(4 + chance(i, 2) * (14 + away * away * 74)), i }; });
  const lemons = [[246, 100], [262, 118], [283, 104], [272, 84], [250, 80], [290, 122], [238, 120]];
  const tiles = (dx: number, dy: number, size: number): string => range(64, (i) => { const x = (i % 32) * 20 + 10 + dx; const y = (i < 32 ? 163 : 183) + dy; return `M${x} ${y - size}L${x + size} ${y} ${x} ${y + size} ${x - size} ${y}Z`; });
  return `
    ${short(`${r(0, -40, 640, 70, '#8fd8f2')}${r(0, -6, 640, 34, '#b9e8f6')}<g class="hm-sun">${disc(300, -16, 18, '#fff3b8', 'opacity=".5"')}${disc(300, -16, 11, '#ffeb9a')}</g>${oval(446, -18, 20, 6, '#fff')}${oval(438, -23, 10, 7, '#fff')}${oval(150, -8, 18, 5, '#fff')}`)}
    ${r(0, 20, 640, 184, '#fbf3e4')}${line('M210 56h24M316 128h12M470 44h16M590 128h22M330 66h10M150 110h24', '#ecdcbd', 3)}
    ${short(eaves(7))}
    <!-- tiled wall -->
    ${r(0, 150, 640, 50, '#fbf8ee')}${p(tiles(0, 0, 9), '#3d7fb8')}${p(tiles(0, 0, 5), '#fbf8ee')}${p(tiles(0, 0, 2.6), '#eda43c')}${p(tiles(10, 10, 3.4), '#2f9e8f')}${line(`M0 173H640${range(33, (i) => `M${i * 20} 153V193`)}`, '#d9e0dc', 1)}${solid(0, 147, 640, 6, '#2c6396', 0)}${r(0, 193, 640, 11, '#2c6396')}
    ${slabs('#d68f64', '#bd774c', 48)}<g fill="#3d7fb8">${range(9, (i) => `<ellipse cx="${88 + i * 78}" cy="230" rx="4.5" ry="2"/>`)}</g>${air(uid, '#fff6dc', '#5b2d12', 0.2)}${p('M452 28h188v120H560Z', '#fff', 'opacity=".28"')}
    <!-- door -->
    ${shade('M336 204V98q0-58 66-58t66 58v106Z', 0.12)}${p('M340 204V96q0-54 60-54t60 54v108Z', '#efdfc0')}${line('M346 200V97q0-48 54-48t54 48v103', '#dcc69c', 2)}${p('M352 204V98q0-44 48-44t48 44v106Z', '#2f74ad')}${p('M400 54q48 0 48 44v106h-48Z', '#3a84c0')}${line('M368 64v138M384 56v146M416 56v146M432 64v138', '#255f90', 1.5)}${line('M400 54v150', '#1e4f7a', 2.5)}${gleam('M352 200V98q0-26 20-38-12 14-12 38v102Z', 0.2)}
    ${solid(352, 104, 96, 6, '#255f90', 0)}${solid(352, 172, 96, 6, '#255f90', 0)}${[358, 376, 392, 408, 424, 442].map((x) => disc(x, 107, 1.9, '#f0cf67') + disc(x, 175, 1.9, '#f0cf67')).join('')}${disc(408, 140, 5, 'none', 'stroke="#f0cf67" stroke-width="2.2"')}${disc(408, 135, 2.4, '#f0cf67')}
    ${solid(332, 198, 136, 8, '#efdfc0', 2)}
    <!-- lights from side to side -->
    ${line('M296 34Q400 76 504 34', '#5b4a3a', 1.5)}${[[318, 42], [346, 50], [374, 54], [400, 55.5], [426, 54], [454, 50], [482, 42]].map(([x, y], i) => `<g class="hm-blink" style="animation-delay:${-i * 500}ms">${disc(x, y + 4, 8, '#ffe08a', 'opacity=".38"')}${disc(x, y + 4, 3.8, '#ffcf45')}</g>`).join('')}
    ${pot(324, 86, '#e5484d', '#ff9a94')}${pot(324, 126, '#f27fae', '#ffc4da')}${pot(478, 86, '#f27fae', '#ffc4da')}${pot(478, 126, '#e5484d', '#ff9a94')}
    <!-- window with its iron bars -->
    ${solid(502, 50, 70, 78, '#efdfc0', 3)}${r(508, 56, 58, 66, '#2c4a5a', 1)}${p('M508 56h29v66h-29Z', '#35586a')}${gleam('M512 56h12l-16 34V68Z', 0.2)}${p('M508 56h10q2 30-10 44ZM566 56h-10q-2 30 10 44Z', '#fffaf0')}
    ${line('M519 52V126M531 52V126M543 52V126M555 52V126M506 72H568M506 108H568', '#20262e', 2.2)}${line('M525 90a5 5 0 1 0 0 .1M537 90a5 5 0 1 0 0 .1M549 90a5 5 0 1 0 0 .1', '#20262e', 1.6)}${solid(498, 126, 78, 7, '#efdfc0', 2)}
    <!-- lemon tree -->
    <g class="hm-side">${contact(266, 36)}${line('M266 178V120M266 146l14-14M266 154l-12-14', '#7a5636', 6)}${[[266, 96, 30], [244, 112, 20], [288, 112, 21], [254, 82, 18], [280, 82, 18]].map(([x, y, s], i) => disc(x, y, s, ['#3f8a4a', '#4c9a55', '#37803f', '#57a862', '#4c9a55'][i])).join('')}${[[252, 84, 12], [240, 106, 9], [276, 78, 9], [282, 104, 9]].map(([x, y, s]) => disc(x, y, s, '#6fbb78', 'opacity=".75"')).join('')}${lemons.map(([x, y]) => oval(x, y, 5, 6.2, '#ffd83d') + oval(x + 1.6, y + 1, 3, 4.8, '#eeb71f', 'opacity=".5"') + disc(x - 1.5, y - 2, 1.4, '#fff7c4')).join('')}${p('M244 172h44l-6 35h-32Z', '#dd7d54')}${shade('M274 172h14l-6 35h-9Z')}${solid(240, 167, 52, 9, '#ee976f', 2)}${line('M250 188h32', '#fbf3e4', 3)}${range(5, (i) => p(`M${252 + i * 7} 191l3 5 3-5Z`, '#fbf3e4'))}</g>
    <!-- bench and cat -->
    ${contact(530, 50)}${line('M490 204v-34M572 204v-34M488 170v-26M574 170v-26', '#7f5230', 6)}${solid(482, 138, 98, 7, '#cd935d', 3)}${solid(482, 150, 98, 7, '#bd834f', 3)}${solid(480, 163, 102, 10, '#d39c66', 3)}
    ${p('M524 163q-4-20 20-21 27 0 29 14 1 7-6 7Z', '#f4a751')}${shade('M556 143q16 3 17 13 1 7-6 7h-13q8-9 2-20Z', 0.12)}${line('M571 159q12 2 9-9', '#f4a751', 5)}${line('M546 143l-2 8M555 144l-1 8M563 147l-2 7', '#d17f2b', 2.5)}${disc(527, 154, 9.5, '#f4a751')}${p('M518 149l1-9 7 5ZM529 145l7-5 1 9Z', '#f4a751')}${p('M520.5 147l.5-4 3 2.5ZM531 145l3.5-2 .5 4Z', '#ef8f9a')}${line('M521 154q2 2 4 0M529 154q2 2 4 0', '#6b3f14', 1.4)}${disc(527, 158, 1.3, '#c9563a')}
    <!-- bougainvillea over the wall -->
    ${line('M634 204Q640 130 622 70', '#7a5636', 5)}${vine.map(({ x, y, i }) => disc(x, y, 9 + (i % 4), i % 2 ? '#4c9a55' : '#3f8a4a')).join('')}${vine.map(({ x, y, i }) => disc(x + (i % 5) - 2, y - 2 + (i % 3), 5 + (i % 3), ['#e0408f', '#f070b0', '#c92f7c'][i % 3])).join('')}${vine.filter(({ i }) => i % 3 === 0).map(({ x, y }) => disc(x, y - 1, 1.8, '#fff3c4')).join('')}
    ${rug(['#c49a58', '#f0dcab', '#dcb872', '#f0dcab', '#dcb872'], '#d8b577')}${kettle(318, 222, 0.85, '#2c6396', '#a4cdee')}`;
};

// The light of the changing room, on its two rods.
export const tubes = line('M356-40v44M444-40v44', '#8b8577', 2) + solid(330, 2, 140, 10, '#d3ccbc', 3) + `<g class="hm-glow">${r(337, 11, 126, 6, '#fffbe6', 3)}${p('M326 17h148l40 52H286Z', '#fff7cf', 'opacity=".35"')}</g>`;

// The changing room of the gym: lockers, a basin and the bag ready on the bench.
export const vestuario = (uid: string): string => {
  const locker = (x: number, i: number): string => `${solid(x, 34, 36, 162, i % 2 ? '#4470bd' : '#3b63ac', 2)}${r(x + 3, 38, 2.5, 154, '#7ea3e2', 1.2)}${line(`M${x + 11} 48h15M${x + 11} 54h15M${x + 11} 60h15M${x + 11} 180h15M${x + 11} 186h15`, '#28477f', 2.5)}${r(x + 10, 72, 16, 11, '#f5efe0', 2)}${line(`M${x + 14} 77.5h8`, '#3b63ac', 2)}${solid(x + 27, 108, 4.5, 17, '#f2c14b', 2)}`;
  return `
    ${r(0, -40, 640, 244, '#f6eedd')}${r(0, 86, 640, 118, '#55bdaf')}${p(range(40, (i) => `M${((i * 7) % 26) * 25 + 8} ${88 + (i % 5) * 22}h25v20h-25Z`), '#67cabd')}${line(range(26, (i) => `M${i * 25 + 8} 88v110`) + 'M0 108h640M0 130h640M0 152h640M0 174h640', '#44a597', 1.5)}${solid(0, 79, 640, 8, '#f39355', 0)}${r(0, 196, 640, 8, '#2f7f76')}
    ${slabs('#cfdcdc', '#b3c4c5', 48)}${air(uid)}${p('M318 206h164l38 26H280Z', '#fff', 'opacity=".4"')}
    <!-- light -->
    ${short(tubes)}
    <!-- weighing machine, for wide screens -->
    <g class="hm-side">${contact(176, 24)}${solid(156, 194, 40, 10, '#59616e', 3)}${solid(172, 90, 8, 106, '#c3cad3', 2)}${disc(176, 82, 18, '#59616e')}${disc(176, 82, 14, '#fffdf6')}${line('M176 82l6-9', '#e5484d', 2.5)}</g>
    <!-- mirror and basin -->
    <g class="hm-side">${shade('M229 32h64v70h-64Z', 0.14)}${solid(225, 26, 66, 74, '#f39355', 8)}${r(231, 32, 54, 62, '#c5e6ee', 5)}${p('M236 94l28-62h13l-28 62Z', '#e9f7fa')}${p('M256 94l28-62h1v20l-19 42Z', '#e9f7fa', 'opacity=".6"')}${line('M260 138v-14q0-9 11-9', '#b4bdc8', 5)}${line('M259 136v-12', '#eef2f6', 1.5)}${p('M222 140h72q-2 30-30 30h-12q-28 0-30-30Z', '#fffdf6')}${shade('M276 140h18q-2 30-30 30h-6q18-8 18-30Z', 0.09)}${solid(218, 135, 80, 8, '#ffffff', 4)}${p('M249 170h20l4 34h-28Z', '#ece5d5')}${contact(259, 22)}${solid(280, 124, 9, 12, '#f27fae', 2)}${line('M284 124v-4h-4', '#f27fae', 2)}${r(228, 126, 14, 10, '#8ed36f', 3)}</g>
    <!-- lockers -->
    ${contact(398, 108)}${solid(302, 28, 194, 170, '#26427a', 4)}${r(302, 196, 194, 8, '#1f3560')}${[0, 1, 2, 3].map((i) => locker(306 + i * 37.5, i)).join('')}
    ${r(456, 34, 36, 162, '#16264a', 2)}${line('M459 48h30', '#c3cad3', 2.5)}${swayFrom(473, 48, p('M464 50h18l3 58h-24Z', '#e5484d') + shade('M476 50h6l3 58h-8Z') + line('M473 50v56', '#c0353a', 2))}${r(456, 158, 36, 4, '#3b63ac')}${p('M460 158v-6q6 1 8-4l12 6q6 1 6 4Z', '#fffdf6')}${line('M460 157h26', '#f39355', 2)}${solid(460, 174, 28, 20, '#f2c14b', 3)}${p('M492 34l18 9v158l-18-5Z', '#5583cc')}${gleam('M492 34l5 2.5v161l-5-1.5Z', 0.3)}${p('M498 50l9 4v24l-9-3Z', '#f5efe0')}${p('M502.5 71c-3.5-3-3.5-7-1-6 1 0 1 1 1 1s1-1 2 0c1.5 1 1 4-2 5Z', '#e5484d')}
    <!-- clock and towels -->
    ${disc(546, 46, 17, '#2b2d33')}${disc(546, 46, 13.5, '#fffdf6')}${line('M546 46v-8M546 46l6 4', '#2b2d33', 2.2)}${disc(546, 46, 1.8, '#e5484d')}
    ${solid(516, 80, 62, 6, '#b57a47', 3)}${swayFrom(531, 84, p('M520 86h22v48q-5 3-11 0t-11 0Z', '#fffdf6') + shade('M536 86h6v48q-3 2-6 0Z', 0.08) + r(520, 118, 22, 5, '#f39355') + r(520, 110, 22, 3, '#f39355'))}${swayFrom(559, 85, p('M548 90q11-8 22 0l7 40-8 2-2-12v24h-16v-24l-2 12-8-2Z', '#f2c14b') + shade('M563 88q4 0 7 2l7 40-8 2-2-12v24h-6Z', 0.12) + p('M553 88q6 8 12 0l-2 12h-8Z', '#d9a22e'))}
    <!-- bench with the bag -->
    ${contact(540, 46)}${line('M508 206v-26M572 206v-26', '#59616e', 6)}${solid(498, 172, 84, 10, '#cd935d', 3)}${line('M528 152q14-20 28 0', '#a92f33', 4)}${solid(510, 150, 64, 23, '#e5484d', 10)}${r(521, 150, 6, 23, '#a92f33')}${r(557, 150, 6, 23, '#a92f33')}${r(532, 156, 20, 9, '#fffdf6', 2)}${p('M522 206v-7q7 1 9-5l13 7q6 1 6 5Z', '#fffdf6')}${line('M522 205h28', '#e5484d', 2.5)}
    <!-- water, for wide screens -->
    ${contact(616, 24)}${solid(598, 126, 38, 78, '#f5f7fa', 5)}${r(603, 76, 28, 50, '#8fd3ee', 9)}${gleam('M607 84q0-5 4-5v42h-4Z', 0.55)}${r(610, 142, 6, 7, '#e5484d', 2)}${r(620, 142, 6, 7, '#3d6fa8', 2)}
    ${r(292, 226, 216, 22, '#0b1020', 6, 'opacity=".2"')}${r(292, 223, 216, 23, '#2b3f66', 6)}${r(298, 226, 204, 16, '#4470bd', 4)}${line('M312 234h176', '#f39355', 3)}
    <g transform="translate(-14 194)">${contact(326, 15, 27)}${disc(326, 14, 14, '#f39355')}${shade('M331 1a14 14 0 0 1 0 26q8-12 0-26Z', 0.16)}${line('M312 14h28M326 0v28M316 4q8 10 0 20M336 4q-8 10 0 20', '#a9502f', 1.6)}</g>`;
};
