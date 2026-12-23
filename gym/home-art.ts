// The rooms where the Minimis live (homes.ts), drawn like the plaza: flat colours, no outlines. Every scene is the same
// 640 x 290 (y from -40) with its floor at 204, and the Minimi stands at x = 400, in the middle of
// «Perfil» and of the friend's sheet, so what matters sits around it. `hm-side` marks what would tangle with the words of
// a friend alone in its row; hm-glow, hm-blink, hm-flame and hm-flakes are the few things that move (home.css).

import type { Bedding } from './character-art';
import { boards, dumbbell, kettle, line, oval, p, r, range } from './home-bits';
import { castillo, dojo, nave, patio, playa, submarino, vestuario } from './home-rooms';
import type { HomeId } from './homes';

// ---------- The rooms ----------

// Everyone's first home: a window with curtains, a bed and a trophy on the drawers.
const habitacion = (): string => `
    ${r(0, -40, 640, 244, '#4b8590')}${range(16, (i) => r(i * 40, -40, 20, 244, '#508b96'))}
    ${r(0, 150, 640, 54, '#3b6f7a')}${r(0, 146, 640, 6, '#6aa3ac')}${line(range(16, (i) => `M${i * 40 + 20} 158v36`), '#33636d', 2)}
    ${r(0, 196, 640, 8, '#d9e6e2')}${boards(204, '#b87d4f', '#a36b40')}
    <!-- posters -->
    <g class="hm-side" transform="rotate(-2 268 66)">${r(244, 34, 48, 64, '#35656f', 2)}${r(248, 38, 40, 56, '#f0b957', 1)}${p('M248 94V74l12-14 10 11 8-8 10 13v18Z', '#cf5a45')}${oval(276, 50, 6, 6, '#fff3d6')}</g>
    ${r(302, 62, 34, 44, '#2f5c66', 2)}${r(305, 65, 28, 38, '#f4ece0', 1)}${p('M319 96C305 87 306 77 312 77c4 0 6 2 7 5 1-3 3-5 7-5 6 0 7 10-7 19Z', '#cd3b3b')}
    <!-- chest of drawers -->
    <g class="hm-side">${oval(268, 207, 48, 5, '#00000030')}${r(226, 142, 84, 60, '#e2b27c', 4)}${r(222, 137, 92, 8, '#f0c791', 3)}${r(232, 150, 72, 21, '#d29f68', 3)}${r(232, 175, 72, 21, '#d29f68', 3)}${r(262, 158, 12, 4, '#7c5433', 2)}${r(262, 183, 12, 4, '#7c5433', 2)}
    ${p('M288 137l-3-17h20l-3 17Z', '#f4ece0')}${p('M295 121q-20-6-18-24 15 3 18 24ZM295 121q-6-20 6-32 9 14-6 32ZM295 121q4-18 22-18-4 16-22 18Z', '#3f8f5b')}${p('M295 121q-3-14 5-27M295 121q-10-6-15-20', 'none', 'stroke="#2f7347" stroke-width="1.5"')}
    ${p('M240 137v-4h16v4ZM246 133v-6h4v6ZM240 112h16q0 15-8 16-8-1-8-16Z', '#f2c14b')}${line('M240 115q-6 0-4 5 2 4 6 3M256 115q6 0 4 5-2 4-6 3', '#f2c14b', 2)}</g>
    <!-- window behind the Minimi -->
    ${r(337, -2, 126, 130, '#f4ece0', 4)}${r(344, 5, 112, 116, '#a9dcf0', 1)}
    <svg x="344" y="5" width="112" height="116" viewBox="344 5 112 116">${oval(437, 26, 11, 11, '#fff0b8', 'class="hm-sun"')}<g fill="#fff">${oval(366, 34, 15, 6, '#fff')}${oval(373, 29, 9, 7, '#fff')}${oval(433, 58, 13, 5, '#fff')}${oval(427, 54, 7, 6, '#fff')}</g>${p('M340 98q26-24 54-8t66-14v50H340Z', '#8cc487')}${p('M340 110q40-15 70-5t50-6v30H340Z', '#6aad6d')}</svg>
    ${r(397, 5, 6, 116, '#f4ece0')}${r(344, 54, 112, 5, '#f4ece0')}${r(331, 124, 138, 9, '#fffaf0', 3)}${r(337, 133, 126, 3, '#2f5c66', 1)}
    ${p('M334-6h30q4 58-16 92-6 18-4 40h-15q-3-66 5-132Z', '#f2a65a')}${p('M466-6h-30q-4 58 16 92 6 18 4 40h15q3-66-5-132Z', '#f2a65a')}${line('M342-4q2 60-8 126M352-4q0 50-14 90M458-4q-2 60 8 126M448-4q0 50 14 90', '#dc8a3e', 2)}${r(320, -9, 160, 6, '#8a5a36', 3)}${r(327, 82, 21, 6, '#cf5a45', 3)}${r(452, 82, 21, 6, '#cf5a45', 3)}
    <!-- bed: at night it is the one they sleep in -->
    <g class="hm-bed">${oval(566, 210, 86, 7, '#00000030')}${r(624, 104, 12, 104, '#8a5a36', 5)}${r(484, 150, 9, 58, '#8a5a36', 4)}${r(488, 178, 140, 20, '#9d6a42', 3)}${r(490, 160, 138, 22, '#f4ece0', 7)}${p('M489 164q0-9 10-9h84q8 16 0 36h-94Z', '#cf5a45')}${p('M575 155h12q8 16 0 36h-12q6-18 0-36Z', '#f0c791')}${line('M504 156v34M524 156v34M544 156v34', '#b94a38', 3)}<rect x="588" y="142" width="36" height="20" rx="8" fill="#fffaf0" transform="rotate(-7 606 152)"/></g>
    <!-- shelf over the bed -->
    ${r(500, 82, 100, 6, '#f0c791', 2)}${r(508, 56, 8, 26, '#cd3b3b', 1)}${r(517, 60, 7, 22, '#f2c14b', 1)}${r(525, 54, 9, 28, '#f4ece0', 1)}${r(535, 62, 7, 20, '#2f5c66', 1)}${kettle(568, 82, .75, '#2b2d33', '#7d828c')}
    <!-- rug and weights -->
    ${oval(400, 234, 104, 15, '#f4ece0')}${oval(400, 234, 90, 11.5, '#cf5a45')}${oval(400, 234, 72, 8.5, '#f0c791')}${dumbbell(330, 212, .7, '#2b2d33', '#aeb4bf')}`;

// A painted garage with its roll-up door, a bench and a punching bag.
const garaje = (): string => `
    ${r(0, -40, 640, 244, '#5a7187')}${r(0, 128, 640, 76, '#44586c')}${r(0, 122, 640, 7, '#f2c14b')}${line('M60 20h44M150 76h44M20 96h36M206 30h30M488 14h30M600 60h40', '#516679', 3)}${r(0, 197, 640, 7, '#35465a')}
    ${r(0, 204, 640, 46, '#8a8f97')}${line('M-20 226H660', '#7b8089', 2)}${line(range(9, (i) => { const x = i * 80; return `M${x} 204L${Math.round(400 + (x - 400) * 1.35)} 250`; }), '#7b8089', 2)}
    <!-- roll-up door -->
    ${r(322, 4, 156, 200, '#35465a', 3)}${range(6, (i) => r(329, 11 + i * 32.2, 142, 30, i % 2 ? '#e6ddcd' : '#efe7d9', 2) + r(329, 37 + i * 32.2, 142, 4, '#cfc4b1', 1))}
    ${[336, 370, 404, 438].map((x) => r(x, 48, 27, 20, '#a9dcf0', 2) + p(`M${x} 68l12-20h8l-12 20Z`, '#d4eef8')).join('')}${r(388, 186, 24, 5, '#8a8172', 2)}
    ${line('M314 8V200M486 8V200', '#c9ced6', 4)}
    <!-- lamp -->
    ${line('M284-40V8', '#2b3442', 2)}<g class="hm-glow">${p('M264 24h40l24 60h-88Z', '#ffe6a0', 'opacity=".12"')}</g>${p('M262 25q2-19 22-19t22 19Z', '#cd3b3b')}${oval(284, 25, 10, 4, '#fff0c4')}
    <!-- punching bag -->
    <g class="hm-side">${line('M262 38L272 52M282 38L272 52M272-40V38', '#c9ced6', 2)}${oval(272, 208, 26, 4, '#00000030')}${r(252, 52, 40, 108, '#b8332f', 13)}${r(256, 56, 8, 100, '#d9564c', 4)}${r(252, 74, 40, 7, '#f4ece0')}${r(252, 132, 40, 7, '#f4ece0')}</g>
    <!-- tyres -->
    <g class="hm-side">${oval(214, 208, 38, 5, '#00000030')}${[192, 172, 152].map((y, i) => r(180 + i * 3, y, 64, 18, '#262a32', 9) + r(188 + i * 3, y + 4, 48, 3, '#474d59', 1.5)).join('')}</g>
    <!-- bench press -->
    ${oval(556, 210, 74, 6, '#00000030')}${line('M520 206V108M592 206V108M508 206h24M580 206h24', '#262a32', 6)}${line('M556 180V206M540 206h32', '#262a32', 6)}${r(526, 168, 60, 13, '#cd3b3b', 5)}${r(526, 178, 60, 4, '#8f2f2c', 2)}
    ${r(494, 107, 124, 5, '#d5dae2', 2)}${r(499, 84, 9, 50, '#262a32', 4)}${r(488, 91, 8, 36, '#f2c14b', 3)}${r(604, 84, 9, 50, '#262a32', 4)}${r(616, 91, 8, 36, '#f2c14b', 3)}
    <!-- shelf -->
    ${r(504, 50, 104, 6, '#d29f68', 2)}${line('M514 56v9M598 56v9', '#35465a', 4)}${r(512, 30, 26, 20, '#d9a066', 2)}${r(522, 30, 6, 8, '#f4ece0')}${r(544, 34, 13, 16, '#3f8f5b', 2)}${r(546, 29, 9, 6, '#f4ece0', 1)}${p('M566 50v-13q0-3 4-3h22q4 0 4 3v13Z', '#cd3b3b')}${line('M575 34v-5h12v5', '#cd3b3b', 3)}
    ${r(296, 224, 208, 24, '#2b2f38', 5)}${r(303, 228, 194, 15, '#383d48', 3)}${kettle(326, 218, 0.9, '#cd3b3b', '#f0a09a')}`;

// Logs, snow outside and the fire lit.
const cabana = (): string => `
    ${r(0, -40, 640, 244, '#7a4b30')}${range(10, (i) => { const y = -38 + i * 25; return r(0, y, 640, 22, i % 2 ? '#80502f' : '#87553a', 8) + r(0, y + 2, 640, 4, '#9a6545', 2) + r(0, y + 22, 640, 3, '#4f2d1d'); })}
    ${line('M60-2q12 4 24 0M178 48q14 5 28 0M560 23q14 4 26 0M300 123q8 3 18 0M500 98q12 4 26 0M210 148q12 4 22 0', '#5f3823', 2)}
    ${boards(204, '#6b4029', '#55301f')}${r(0, 200, 640, 6, '#4f2d1d')}
    <!-- window with snow -->
    ${r(236, 38, 78, 86, '#4f2d1d', 4)}${r(242, 44, 66, 74, '#1e3354', 1)}
    <svg x="242" y="44" width="66" height="74" viewBox="0 0 66 74">${oval(50, 15, 7, 7, '#f5ecd0')}${p('M0 58q20-14 38-5t28-6v27H0Z', '#dfeaf5')}${p('M14 60l9-24 9 24ZM16 48l7-20 7 20Z', '#234a47')}${p('M44 57l7-18 7 18Z', '#234a47')}<g class="hm-flakes" fill="#fff">${range(22, (i) => `<circle cx="${(i * 29) % 66}" cy="${(i * 17) % 80 - 80}" r="1.3"/><circle cx="${(i * 29) % 66}" cy="${(i * 17) % 80}" r="1.3"/>`)}</g></svg>
    ${r(273, 44, 4, 74, '#6b4029')}${r(242, 78, 66, 4, '#6b4029')}${p('M242 118v-5q9-7 20-3 14-6 26 0 12-5 20 1v7Z', '#fff')}${r(231, 118, 88, 8, '#9a6545', 3)}
    <!-- logs -->
    ${oval(276, 209, 46, 5, '#00000040')}${[[250, 196], [274, 196], [298, 196], [262, 176], [286, 176], [274, 156]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="11.5" fill="#5f3823"/><circle cx="${x}" cy="${y}" r="9" fill="#d9a066"/><circle cx="${x}" cy="${y}" r="5.5" fill="none" stroke="#b67c46" stroke-width="1.5"/><circle cx="${x}" cy="${y}" r="1.5" fill="#b67c46"/>`).join('')}
    <!-- chimney -->
    ${r(346, -40, 108, 132, '#8d8783')}${r(322, 100, 156, 106, '#8d8783', 3)}
    ${[[350, -20, 40, 20], [394, -20, 56, 20], [350, 4, 58, 20], [412, 4, 38, 20], [350, 28, 34, 22], [388, 28, 62, 22], [350, 54, 60, 20], [414, 54, 36, 20], [326, 108, 26, 20], [326, 132, 18, 24], [326, 160, 24, 18], [326, 182, 18, 20], [448, 108, 26, 20], [456, 132, 18, 24], [450, 160, 24, 18], [456, 182, 18, 20], [356, 108, 40, 15], [400, 108, 44, 15]].map(([x, y, w, h], i) => r(x, y, w, h, ['#a39c97', '#b3aba4', '#99918d'][i % 3], 5)).join('')}
    ${p('M348 206v-52q0-26 52-26t52 26v52Z', '#21140f')}
    <g class="hm-glow">${oval(400, 192, 50, 34, '#ff7a2f', 'opacity=".28"')}</g>
    ${[[367, 1], [388, .8], [414, .85], [434, 1.050]].map(([x, s], i) => `<g transform="translate(${x} 198) scale(${s})"><g class="hm-flame${i % 2 ? ' is-quick' : ''}">${p('M0 0c-17 0-18-17-10-28 2 5 4 6 5 6-2-12 2-22 9-28 0 12 13 18 13 34 0 10-7 16-17 16Z', '#f47b2a')}${p('M1 0c-10 0-11-10-5-17 1 3 3 3 3 3 0-7 2-11 5-14 1 8 7 11 7 18 0 6-4 10-10 10Z', '#ffc84a')}</g></g>`).join('')}
    ${r(356, 195, 88, 9, '#5f3823', 4)}${r(366, 189, 68, 8, '#7a4b30', 4)}${r(338, 204, 124, 8, '#6f6965', 3)}
    ${r(312, 88, 176, 13, '#5a3421', 3)}${r(312, 88, 176, 4, '#9a6545', 2)}
    <!-- mantel -->
    ${r(322, 70, 9, 18, '#f7eddc', 2)}${r(335, 62, 9, 26, '#f7eddc', 2)}<g class="hm-blink">${p('M326.5 69q-4-4 0-10 4 6 0 10ZM339.5 61q-4-4 0-10 4 6 0 10Z', '#ffc84a')}</g>
    ${kettle(468, 88, .8, '#c8962e', '#ffe6a0')}
    ${line('M314 100q44 20 86 6t86-6', '#2f6b48', 7)}${line('M314 100q44 20 86 6t86-6', '#4b9163', 2.5, 'stroke-dasharray="2 7"')}${[[330, 107], [352, 111], [376, 111], [424, 103], [448, 101], [470, 101]].map(([x, y], i) => `<circle class="hm-blink" cx="${x}" cy="${y}" r="3" fill="${i % 2 ? '#ffd76a' : '#e2503f'}" style="animation-delay:${-i * 700}ms"/>`).join('')}
    <!-- armchair -->
    ${oval(552, 212, 56, 6, '#00000040')}${p('M512 130q0-26 38-26t40 26v52h-78Z', '#a63a35')}${p('M520 132q0-19 30-19t32 19v36h-62Z', '#bd4a42')}${r(496, 150, 24, 52, '#a63a35', 11)}${r(582, 150, 24, 52, '#a63a35', 11)}${r(514, 168, 74, 20, '#c9564c', 8)}${r(516, 186, 70, 17, '#8f2f2c', 3)}${r(504, 200, 8, 10, '#4f2d1d', 2)}${r(590, 200, 8, 10, '#4f2d1d', 2)}${p('M586 122q18 4 20 30v16l-14-4q0-26-14-38Z', '#f0dfc0')}${line('M592 130q8 10 8 32', '#cf5a45', 2.5)}
    <!-- skis over the armchair -->
    ${line('M508 78Q534 40 566 2l6-2M592 78Q566 40 534 2l-6-2', '#d9a066', 5)}${line('M526 60l16-20M574 60l-16-20', '#cf5a45', 5)}
    ${oval(400, 236, 110, 14, '#efe3cf')}${oval(400, 235, 96, 10, '#fbf4e6')}`;

// Brick, a big steel window over the park and plants everywhere.
const loft = (): string => {
  const bricks = range(17, (row) => { const y = -36 + row * 14; return range(12, (i) => { const x = i * 58 + (row % 2 ? -29 : 0); const k = (row * 5 + i * 7) % 9; return k < 5 ? r(x, y, 54, 10, ['#bf6b4e', '#b05d42', '#c47758'][k % 3], 2) : ''; }); });
  const leaf = (x: number, y: number, turn: number, size: number, fill: string): string => `<g transform="translate(${x} ${y}) rotate(${turn}) scale(${size})">${p('M0 0q-15-16 0-42 15 26 0 42Z', fill)}${line('M0 0v-32', '#2c7550', 1.2)}</g>`;
  return `
    ${r(0, -40, 640, 244, '#a8573d')}${bricks}${r(0, 196, 640, 8, '#efe6da')}${boards(204, '#cfa477', '#b98c60')}
    <!-- window over the park -->
    ${r(326, -40, 234, 180, '#2b2d33', 2)}${r(333, -33, 220, 167, '#bfe5f3')}
    <svg x="333" y="-33" width="220" height="167" viewBox="333 -33 220 167"><g fill="#fff">${oval(362, 24, 18, 6, '#fff')}${oval(371, 19, 10, 8, '#fff')}${oval(516, 14, 20, 6, '#fff')}${oval(507, 9, 11, 8, '#fff')}</g>
      ${p('M330 134V72h22V54h20v28h16V62h9l5-14 5 14h9v26h18V50h24v34h18V64h22v-18h18v36h18v-14h22v66Z', '#93bfd6')}${p('M330 134V92h26v-10h20v16h30V84h22v12h32V80h24v18h28V86h20v10h30v38Z', '#6fa3c0')}
      ${p('M330 134v-20q12-16 28-7 14-14 32-2 18-13 34 1 18-11 32 1 16-14 34-1 16-12 34 0 14-8 32 6v22Z', '#5aa565')}${p('M330 134v-10q30-12 60-4t70-3 96 4v13Z', '#7cc077')}</svg>
    ${r(403, -40, 5, 180, '#2b2d33')}${r(478, -40, 5, 180, '#2b2d33')}${r(326, 46, 234, 5, '#2b2d33')}${r(320, 138, 246, 8, '#efe6da', 2)}
    <!-- lamp -->
    ${line('M306-40V22', '#2b2d33', 2)}<circle cx="306" cy="32" r="11" fill="#fff0c4"/><g class="hm-glow"><circle cx="306" cy="32" r="22" fill="#fff0c4" opacity=".16"/></g>${r(301, 17, 10, 7, '#2b2d33', 2)}
    <!-- shelves with plants -->
    <g class="hm-side">${r(228, 62, 68, 6, '#6b4029', 2)}${r(228, 112, 68, 6, '#6b4029', 2)}${r(234, 40, 8, 22, '#2f8f8a', 1)}${r(243, 36, 7, 26, '#f2c14b', 1)}${r(251, 42, 9, 20, '#efe6da', 1)}${p('M274 62l-3-13h20l-3 13Z', '#efe6da')}${leaf(281, 50, 0, .55, '#4fa869')}${leaf(281, 50, -42, .5, '#3f8f5b')}${leaf(281, 50, 42, .5, '#3f8f5b')}${line('M240 118q-4 14 2 24M247 118q4 18-2 34M254 118q-2 10 4 18', '#4fa869', 4)}${p('M234 112v-11h26v11Z', '#cf5a45')}${kettle(280, 112, 0.62, '#2b2d33', '#8d929c')}</g>
    <g class="hm-side">${oval(272, 209, 30, 5, '#00000030')}<circle cx="272" cy="183" r="25" fill="#2f8f8a"/>${line('M254 172q18-12 36 0M249 184q23-12 46 0M254 197q18-9 36 0', '#267a76', 2)}${oval(263, 171, 7, 4, '#5fb8b2')}</g>
    <!-- big plant -->
    ${oval(496, 209, 24, 4, '#00000030')}${leaf(496, 176, 0, 1.75, '#4fa869')}${leaf(496, 176, -36, 1.6, '#3f8f5b')}${leaf(496, 176, 36, 1.6, '#3f8f5b')}${leaf(496, 178, -70, 1.25, '#4fa869')}${leaf(496, 178, 70, 1.25, '#4fa869')}${p('M482 206l-5-32h38l-5 32Z', '#efe6da')}${r(475, 171, 42, 7, '#fffaf0', 2)}
    <!-- sofa -->
    ${oval(592, 211, 70, 6, '#00000030')}${r(536, 144, 120, 52, '#e0a13c', 13)}${r(543, 149, 72, 36, '#edb351', 9)}${r(526, 158, 24, 46, '#cc8f2f', 11)}${r(546, 178, 110, 18, '#f3c063', 8)}${r(544, 194, 110, 10, '#a87320', 3)}<rect x="556" y="152" width="28" height="28" rx="7" fill="#2f8f8a" transform="rotate(-9 570 166)"/>
    ${oval(400, 235, 106, 14, '#2f8f8a')}${oval(400, 234.5, 94, 10.5, '#efe6da')}${oval(400, 234.5, 78, 7.5, '#5fb8b2')}`;
};

// Dark, with strips of light, a wide screen and an arcade machine.
const gamer = (): string => {
  const hex = (x: number, y: number, fill: string, delay: number): string => p(`M${x} ${y - 15}l13 7.500v15l-13 7.5-13-7.500v-15Z`, fill, `class="hm-blink" style="animation-delay:${delay}s"`);
  return `
    ${r(0, -40, 640, 244, '#1d2a44')}${range(8, (i) => r(i * 80, -40, 2, 236, '#24334f'))}${r(0, -40, 640, 46, '#17223a')}${r(0, 6, 640, 4, '#39d5e0')}<g class="hm-glow">${r(0, 10, 640, 16, '#39d5e0', 0, 'opacity=".12"')}</g>
    ${r(0, 197, 640, 7, '#101a2e')}${r(0, 195, 640, 2.5, '#ff5f8f')}${r(0, 204, 640, 46, '#2a3550')}${line(range(17, (i) => { const x = i * 40; return `M${x} 204L${Math.round(400 + (x - 400) * 1.35)} 250`; }), '#222c45', 1.5)}
    <!-- light panels -->
    <g class="hm-side">${hex(248, 52, '#39d5e0', 0)}${hex(275, 52, '#ff5f8f', -1)}${hex(261.5, 75.5, '#ffc84a', -2)}${hex(288.5, 75.5, '#39d5e0', -1.5)}</g>
    <!-- desk with a wide screen -->
    ${r(322, 38, 156, 88, '#0c1222', 6)}${r(328, 44, 144, 74, '#2f6fd0', 2)}
    <svg x="328" y="44" width="144" height="74" viewBox="0 0 144 74">${r(0, 0, 144, 74, '#5ab7ee')}<g fill="#fff">${r(12, 12, 20, 5, '#fff')}${r(16, 8, 10, 5, '#fff')}${r(112, 16, 22, 5, '#fff')}${r(117, 12, 11, 5, '#fff')}</g>${p('M0 62h144v12H0Z', '#8a5a36')}${p('M0 58h144v6H0Z', '#57b560')}${r(8, 38, 24, 7, '#cf7a45')}${r(112, 40, 26, 7, '#cf7a45')}${p('M110 58v-8h8v8Z', '#2f8f4a')}<g class="hm-blink">${r(14, 27, 6, 7, '#ffd34d', 2)}${r(121, 29, 6, 7, '#ffd34d', 2)}${r(24, 27, 6, 7, '#ffd34d', 2)}</g></svg>
    <g class="hm-glow">${r(316, 126, 168, 14, '#5ab7ee', 7, 'opacity=".28"')}</g>${r(388, 126, 24, 12, '#0c1222')}${r(306, 138, 188, 9, '#3b4a6b', 3)}${r(306, 145, 188, 3, '#39d5e0', 1)}${line('M318 148V204M482 148V204', '#0c1222', 6)}
    ${r(312, 116, 13, 22, '#0c1222', 3)}<circle cx="318.5" cy="123" r="3" fill="#ff5f8f"/><circle cx="318.5" cy="131" r="4" fill="#3b4a6b"/>${p('M478 138v-13h12v13Z', '#ff5f8f')}${line('M490 128q6 1 5 5-1 3-5 3', '#ff5f8f', 2)}
    ${r(328, 156, 36, 48, '#0c1222', 4)}${r(332, 160, 28, 40, '#17223a', 2)}<g class="hm-glow"><circle cx="346" cy="171" r="8" fill="none" stroke="#39d5e0" stroke-width="2.5"/><circle cx="346" cy="190" r="8" fill="none" stroke="#ff5f8f" stroke-width="2.5"/></g>
    <!-- arcade machine -->
    ${oval(544, 209, 46, 6, '#00000050')}${p('M504 206V74q0-8 8-8h64q8 0 8 8v132Z', '#cd3b3b')}${p('M504 206V74q0-8 8-8h4v140Z', '#a52d2d')}${r(516, 72, 62, 18, '#ffc84a', 3)}${dumbbell(547, 81, 0.62, '#a52d2d', '#a52d2d')}${r(518, 95, 58, 42, '#0c1222', 4)}
    <g class="hm-blink">${p('M526 104h7v4h-7ZM541 104h7v4h-7ZM556 104h7v4h-7ZM533 113h7v4h-7ZM549 113h7v4h-7Z', '#7ee08a')}</g>${p('M543 131v-4h3v-3h3v3h3v4Z', '#39d5e0')}${p('M512 142h72l6 16h-78Z', '#0c1222')}${line('M530 150v-9', '#c9ced6', 3)}<circle cx="530" cy="139" r="4.5" fill="#ff5f8f"/><circle cx="553" cy="149" r="3.5" fill="#39d5e0"/><circle cx="566" cy="149" r="3.5" fill="#ffc84a"/>${r(530, 170, 34, 24, '#a52d2d', 3)}${r(543, 176, 8, 3, '#ffc84a', 1)}
    <!-- armchair of beans -->
    <g class="hm-side">${oval(268, 209, 46, 5, '#00000050')}${p('M226 206q-8-22 14-44 16-18 36-6 34 14 34 40 0 10-10 10Z', '#2f8f8a')}${p('M238 176q16-26 38-14 18 10 14 26-26 12-52-12Z', '#45aca6')}</g>
    ${oval(400, 235, 104, 14, '#39d5e0')}${oval(400, 235, 100, 12.5, '#17223a')}${oval(400, 235, 80, 8.5, 'none', 'stroke="#ff5f8f" stroke-width="2"')}${dumbbell(490, 216, 0.7, '#ff5f8f', '#c9ced6')}`;
};

// Two rows of towers with some of their windows lit.
function skyline(): string {
  let back = '';
  let front = '';
  let lit = '';
  let gold = '';
  for (let i = 0, x = -4; x < 640; i++) {
    const w = 24 + ((i * 13) % 20);
    back += `M${x} 204V${122 - ((i * 41) % 58)}h${w}V204Z`;
    x += w;
  }
  for (let i = 0, x = -10; x < 640; i++) {
    const w = 26 + ((i * 17) % 22);
    const top = 166 - ((i * 37) % 62);
    front += `M${x} 204V${top}h${w}V204Z`;
    if (i % 4 === 1) front += `M${x + w / 2 - 1} ${top}v-16h2v16Z`;
    for (let y = top + 6; y < 192; y += 9) {
      for (let at = x + 5; at < x + w - 5; at += 8) {
        const pick = (at * 7 + y * 13 + i * 5) % 11;
        if (pick < 4) lit += `M${at} ${y}h4v4h-4Z`;
        else if (pick === 5) gold += `M${at} ${y}h4v4h-4Z`;
      }
    }
    x += w + 2;
  }
  return p(back, '#27426c') + p(front, '#14223f') + p(lit, '#ffd27a') + `<g class="hm-blink">${p(gold, '#ffab5e')}</g>`;
}

// Glass from side to side, with the city at night.
const atico = (night: string): string => `
    <defs><linearGradient id="${night}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#101c3d"/><stop offset=".62" stop-color="#2b4a78"/><stop offset="1" stop-color="#e08a63"/></linearGradient></defs>
    ${r(0, -40, 640, 244, `url(#${night})`)}
    <g fill="#fff">${range(44, (i) => `<circle cx="${(i * 97) % 640}" cy="${(i * 53) % 96 - 32}" r="${i % 4 ? .8 : 1.4}" opacity="${i % 3 ? .55 : .95}"/>`)}</g>
    ${oval(460, 50, 14, 14, '#fbeecb')}${oval(456, 46, 3.5, 3, '#ead8a8')}${oval(465, 55, 2.5, 2, '#ead8a8')}
    ${skyline()}
    <!-- glazing -->
    ${[208, 312, 504, 608, 104].map((x) => r(x - 3, -40, 6, 244, '#0c1222')).join('')}${r(0, 194, 640, 10, '#0c1222')}${p('M224-40h26L112 204H92ZM548-40h14L440 204h-10Z', '#fff', 'opacity=".045"')}
    ${r(0, -40, 640, 44, '#1b2238')}${r(0, 2, 640, 4, '#0c1222')}
    ${r(0, 204, 640, 46, '#3a3f55')}${line(range(17, (i) => { const x = i * 40; return `M${x} 204L${400 + (x - 400) * 1.35} 250`; }), '#30354a', 1.5)}${p('M340 204h120l28 46H312Z', '#ffbf7a', 'opacity=".1"')}
    <!-- lamps -->
    ${[[330, 34], [512, 44], [580, 30]].map(([x, y]) => line(`M${x} 4V${y}`, '#0c1222', 2) + `<g class="hm-glow">${p(`M${x - 13} ${y + 13}h26l22 46h-70Z`, '#ffd27a', 'opacity=".12"')}</g>` + p(`M${x - 14} ${y + 14}q1-16 14-16t14 16Z`, '#d9563f') + oval(x, y + 15, 7, 3.5, '#fff0c4')).join('')}
    <!-- dumbbell rack -->
    <g class="hm-side">${oval(276, 208, 50, 5, '#00000050')}${line('M238 206l6-62M314 206l-6-62', '#0c1222', 6)}${r(234, 150, 84, 6, '#59617c', 3)}${r(231, 182, 90, 6, '#59617c', 3)}${dumbbell(256, 142, .72, '#d9563f', '#cfd5e2')}${dumbbell(297, 142, .72, '#d9563f', '#cfd5e2')}${dumbbell(255, 173, .82, '#8fa0c4', '#cfd5e2')}${dumbbell(299, 173, .82, '#8fa0c4', '#cfd5e2')}</g>
    <!-- sofa -->
    ${oval(556, 212, 84, 6, '#00000050')}${r(486, 142, 150, 54, '#2f8f8a', 14)}${r(492, 146, 68, 38, '#38a39d', 10)}${r(563, 146, 68, 38, '#38a39d', 10)}${r(474, 156, 26, 48, '#2a7d7a', 12)}${r(496, 176, 140, 18, '#45b5ad', 8)}${r(494, 192, 144, 13, '#246b69', 3)}${r(486, 203, 7, 8, '#d9a066', 2)}<rect x="506" y="150" width="30" height="30" rx="7" fill="#f2b25a" transform="rotate(-10 521 165)"/>
    <!-- plant -->
    ${p('M342 204l-4-28h28l-4 28Z', '#efe6da')}${p('M352 178q-24-10-20-40 22 8 20 40ZM352 178q-10-34 6-56 16 24-6 56ZM352 178q2-28 26-36 2 28-26 36Z', '#3f9a6b')}${line('M352 176q-4-26 6-46M352 176q-12-12-17-30', '#2c7550', 1.8)}
    ${oval(400, 236, 106, 13, '#d9563f')}${oval(400, 235.5, 92, 9.5, '#e8775c')}`;

// ---------- Night ----------

const moon = (x: number, y: number, size = 11): string => `<circle cx="${x}" cy="${y}" r="${size * 1.9}" fill="#f6efcf" opacity=".14"/><circle cx="${x}" cy="${y}" r="${size}" fill="#f6efcf"/>${oval(x - size * .3, y - size * .25, size * .24, size * .2, '#ddd3a8')}${oval(x + size * .35, y + size * .3, size * .17, size * .14, '#ddd3a8')}`;
const stars = (...at: [x: number, y: number][]): string => `<g class="hm-blink" fill="#fff">${at.map(([x, y], i) => `<circle cx="${x}" cy="${y}" r="${i % 3 ? 1 : 1.6}"/>`).join('')}</g>`;
type Lamp = (x: number, y: number, size: number) => string;

// ---------- Out ----------

// `shade`, the room's own colour, goes under the words in «Perfil» and in the list of friends. `bed` is what they sleep in there.
// `night` goes over the dark: the moon in its window and the lights still on. `dim` is how dark, less where it already is.
interface Room { draw: (uid: string) => string; shade: string; bed: Bedding; dim?: string; night?: (lamp: Lamp) => string }
const DIM = '#48549a';
const bed = (cloth: string, trim: string, wood: string): Bedding => ({ cloth, trim, wood });
const ROOMS: Record<HomeId, Room> = {
  habitacion: { draw: habitacion, shade: '#274f58cc', bed: bed('#cf5a45', '#fff3df', '#9d6a42'), night: () => moon(436, 28) + stars([356, 20], [376, 42], [388, 16], [412, 18], [366, 76], [446, 72]) },
  garaje: { draw: garaje, shade: '#27384acc', bed: bed('#3d6fa8', '#f4ece0', '#4a5566'), night: (lamp) => stars([344, 54], [356, 62], [380, 53], [414, 60], [424, 53]) + moon(452, 58, 5) + lamp(284, 40, 80) },
  patio: { draw: patio, shade: '#173f63f5', bed: bed('#e0a13c', '#fffaf0', '#a8653a'), night: (lamp) => moon(476, -14, 12) + stars([330, -26], [358, -6], [392, -22], [420, -8], [528, -24], [566, -4], [610, -22], [260, -12]) + lamp(400, 40, 120) },
  vestuario: { draw: vestuario, shade: '#173f46f5', bed: bed('#2f9e8f', '#fff3df', '#5a6b86'), night: (lamp) => lamp(400, -20, 150) },
  cabana: { draw: cabana, shade: '#2a1710cc', bed: bed('#a63a35', '#f0dfc0', '#5a3421'), dim: '#8088c4', night: (lamp) => lamp(400, 180, 190) },
  playa: { draw: playa, shade: '#0f4a5df5', bed: bed('#2fb0b8', '#fff3df', '#c08d43'), night: () => moon(446, 14, 13) + stars([340, 0], [372, 22], [402, 4], [482, 34], [530, 2], [572, 18], [612, 36]) + line('M430 94h32M436 102h20M426 112h38M438 122h16', '#f6efcf', 2, 'opacity=".55"') },
  loft: { draw: loft, shade: '#4a2015d0', bed: bed('#e0a13c', '#efe6da', '#4b3a30'), night: (lamp) => moon(526, 0) + stars([346, -18], [372, 0], [392, -22], [424, -10], [452, 8], [494, -20], [464, -24]) + p('M340 82h4v4h-4ZM358 66h4v4h-4ZM358 78h4v4h-4ZM382 74h4v4h-4ZM418 66h4v4h-4ZM426 84h4v4h-4ZM442 88h4v4h-4ZM456 62h4v4h-4ZM462 78h4v4h-4ZM500 58h4v4h-4ZM508 76h4v4h-4ZM530 74h4v4h-4ZM544 82h4v4h-4Z', '#ffd27a') + lamp(306, 32, 90) },
  dojo: { draw: dojo, shade: '#341d13ee', bed: bed('#c8473c', '#fff3df', '#4a2f22'), night: (lamp) => moon(434, 44, 14) + stars([362, 50], [382, 60], [408, 52], [414, 26]) + lamp(316, 44, 70) + lamp(484, 44, 70) + lamp(604, 30, 60) },
  gamer: { draw: gamer, shade: '#0f182bb8', bed: bed('#6a3fd0', '#39d5e0', '#0c1222'), dim: '#8d98d6', night: () => r(0, 6, 640, 4, '#39d5e0') + r(0, 195, 640, 2.5, '#ff5f8f') },
  castillo: { draw: castillo, shade: '#2b2e40cc', bed: bed('#b5302f', '#f2c14b', '#5b3a29'), night: (lamp) => moon(426, 22, 10) + stars([358, 34], [376, 14], [388, 40], [440, 48], [412, -4]) + lamp(312, 78, 90) + lamp(488, 78, 90) },
  atico: { draw: atico, shade: '#0d1730b8', bed: bed('#d9563f', '#efe6da', '#2a3350'), dim: '#8f9ad8', night: (lamp) => lamp(330, 50, 60) + lamp(512, 60, 60) + lamp(580, 46, 60) },
  submarino: { draw: submarino, shade: '#0f3a47cc', bed: bed('#e0a63c', '#fff3df', '#a8502f'), dim: '#6472b8', night: (lamp) => lamp(588, 82, 60) },
  nave: { draw: nave, shade: '#25284fee', bed: bed('#6a4fc0', '#dfe4f5', '#7f89ad'), dim: '#5f6bb4', night: () => line('M0-6H300M556-6H640', '#7ff0ff', 2) },
};

export const homeShade = (id: HomeId): string => ROOMS[id].shade;
export const homeBed = (id: HomeId): Bedding => ROOMS[id].bed;

// Lights out. The last glow, faint, is on whoever sleeps in the middle.
function nightfall({ dim = DIM, night }: Room, uid: string): string {
  const lamp: Lamp = (x, y, size) => `<circle cx="${x}" cy="${y}" r="${size}" fill="url(#${uid})"/>`;
  return `<defs><radialGradient id="${uid}"><stop offset="0" stop-color="#ffd590" stop-opacity=".5"/><stop offset=".45" stop-color="#ffc270" stop-opacity=".18"/><stop offset="1" stop-color="#ffc270" stop-opacity="0"/></radialGradient></defs>
    ${r(0, -40, 640, 290, dim, 0, 'style="mix-blend-mode:multiply"')}${night?.(lamp) ?? ''}${lamp(400, 170, 150)}`;
}

// Several can be on screen at once, so each drawing gets ids of its own.
let drawn = 0;
// `homeThumb` is the same room in a small frame that clips it (home.css).
export const homeThumb = (id: HomeId): string => `<span class="home-thumb">${homeSvg(id)}</span>`;

export function homeSvg(id: HomeId, isNight = false): string {
  const uid = `home${++drawn}`;
  return `<svg class="home${isNight ? ' is-night' : ''}" data-home="${id}" viewBox="0 -40 640 290" aria-hidden="true">${ROOMS[id].draw(uid)}${isNight ? nightfall(ROOMS[id], `${uid}n`) : ''}</svg>`;
}
