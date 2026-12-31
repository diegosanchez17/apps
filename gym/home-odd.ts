// The least ordinary rooms of «Tienda», with the rules of home-free.ts.

import { air, beam, contact, disc, dumbbell, gleam, glow, kettle, leaf, line, oval, p, r, range, rug, seams, shade, short, slabs, solid, swayFrom } from './home-bits';

// Dark, with strips of light, a wide screen and an arcade machine.
export const gamer = (uid: string): string => {
  const hex = (x: number, y: number, fill: string, delay: number): string => `<g class="hm-blink" style="animation-delay:${delay}s">${p(`M${x} ${y - 20}l17 10v20l-17 10-17-10v-20Z`, fill, 'opacity=".22"')}${p(`M${x} ${y - 15}l13 7.5v15l-13 7.5-13-7.5v-15Z`, fill)}${gleam(`M${x} ${y - 15}l13 7.5-13 7.5-13-7.5Z`, 0.25)}</g>`;
  const boxes = (x: number, y: number, fills: readonly string[]): string => fills.map((fill, i) => solid(x + i * 7, y - 20, 6.2, 20, fill, 1)).join('');
  return `
    ${r(0, -40, 640, 244, '#27345c')}${range(8, (i) => r(i * 80 + 4, 18, 72, 172, '#2d3c69', 4) + r(i * 80 + 4, 18, 72, 2, '#3b4d80', 1))}${short(r(0, -40, 640, 46, '#1c2647'))}
    <g class="hm-glow">${oval(262, 64, 120, 90, '#39d5e0', 'opacity=".09"')}${oval(400, 90, 170, 110, '#5ab7ee', 'opacity=".12"')}${oval(536, 110, 110, 110, '#ff5f8f', 'opacity=".1"')}${r(0, 10, 640, 20, '#39d5e0', 0, 'opacity=".16"')}</g>${r(0, 5, 640, 5, '#39d5e0')}${r(0, 6, 640, 1.5, '#d3fbff')}
    ${r(0, 197, 640, 7, '#141d38')}${r(0, 193, 640, 3.5, '#ff5f8f')}${r(0, 194, 640, 1, '#ffd3e0')}${r(0, 204, 640, 46, '#323f69')}${seams('#273259')}${line('M-10 224H650', '#273259', 1.5)}${air(uid, '#8fd8ff', '#080c1c', 0.3)}<g class="hm-glow">${r(0, 204, 640, 7, '#ff5f8f', 0, 'opacity=".22"')}${beam(336, 128, '#5ab7ee', 0.2)}</g>
    <!-- shelves, for wide screens -->
    <g class="hm-side">${[70, 116].map((y) => solid(122, y, 78, 6, '#141d38', 2) + r(122, y + 6, 78, 2, '#8a5cf0')).join('')}${boxes(128, 70, ['#e5484d', '#f2c14b', '#39d5e0', '#f4ece0', '#8a5cf0'])}${disc(182, 60, 9, '#57b560')}${disc(179, 58, 1.6, '#0c1222')}${disc(186, 58, 1.6, '#0c1222')}${boxes(160, 116, ['#ff5f8f', '#2f9e8f', '#f2c14b'])}${p('M132 116q-2-24 9-26 11 2 9 26Z', '#ffb23e')}</g>
    <!-- light panels -->
    <g class="hm-side">${hex(247, 46, '#39d5e0', 0)}${hex(275, 46, '#ff5f8f', -1)}${hex(261, 70.5, '#ffc84a', -2)}${hex(289, 70.5, '#8a5cf0', -1.5)}</g>
    <!-- desk with a wide screen -->
    ${shade('M326 36h160v90h-160Z', 0.35)}${solid(318, 30, 164, 92, '#0f1730', 6)}
    <svg x="324" y="36" width="152" height="78" viewBox="0 0 152 78">${r(0, 0, 152, 78, '#58b9f2')}${r(0, 36, 152, 28, '#8bd4f7')}${r(12, 12, 22, 5, '#fff')}${r(17, 8, 11, 5, '#fff')}${r(116, 14, 24, 5, '#fff')}${r(122, 10, 12, 5, '#fff')}${p('M0 62V50h10v-6h12v6h12v-4h14v8h10v8ZM100 62V50h12v-8h14v8h12v-4h14v16Z', '#7cc8a0')}${r(0, 62, 152, 16, '#8a5a36')}${r(0, 60, 152, 5, '#57b560')}${line(range(10, (i) => `M${8 + i * 16} 71h6`), '#6f4527', 2)}${r(8, 38, 26, 7, '#cf7a45')}${r(118, 36, 26, 7, '#cf7a45')}${p('M107 60v-10h12v10Z', '#2f8f4a')}${r(105, 47, 16, 5, '#3cab5b', 1)}${r(22, 50, 7, 10, '#e5484d', 1)}${r(22, 47, 9, 4, '#e5484d', 1)}<g class="hm-blink">${[[12, 27], [22, 27], [124, 25], [134, 25]].map(([x, y]) => oval(x + 3, y + 3.5, 3, 4, '#ffd34d')).join('')}</g>${gleam('M0 0h46l-34 78H0Z', 0.12)}</svg>
    ${solid(386, 122, 28, 10, '#0f1730', 0)}<g class="hm-glow">${r(316, 122, 168, 14, '#5ab7ee', 7, 'opacity=".3"')}</g>${solid(302, 134, 196, 10, '#4a5a86', 3)}${r(302, 143, 196, 2.5, '#39d5e0', 1)}${line('M314 146V204M486 146V204', '#0f1730', 7)}
    ${solid(306, 108, 15, 26, '#0f1730', 3)}${disc(313.5, 116, 3.4, '#ff5f8f')}${disc(313.5, 126, 5, '#4a5a86')}${solid(479, 108, 15, 26, '#0f1730', 3)}${disc(486.5, 116, 3.4, '#ff5f8f')}${disc(486.5, 126, 5, '#4a5a86')}${solid(330, 129, 36, 5, '#141d38', 1.5)}${range(7, (i) => r(332.5 + i * 4.6, 130, 3, 2.2, ['#ff5f8f', '#ffc84a', '#54e08a', '#39d5e0'][i % 4], 0.6))}${p('M440 134v-13h13v13Z', '#ff5f8f')}${line('M453 124q6 1 5 5-1 3-5 3', '#ff5f8f', 2)}
    ${solid(322, 154, 38, 50, '#0f1730', 4)}${r(326, 158, 30, 42, '#1f2a4f', 2)}<g class="hm-glow">${disc(341, 169.5, 10.5, '#39d5e0', 'opacity=".25"')}${disc(341, 189.5, 10.5, '#ff5f8f', 'opacity=".25"')}${disc(341, 169.5, 8, 'none', 'stroke="#39d5e0" stroke-width="2.6"')}${disc(341, 189.5, 8, 'none', 'stroke="#ff5f8f" stroke-width="2.6"')}</g>${line('M341 163v13M334.5 169.5h13M341 183v13M334.5 189.5h13', '#4a5a86', 1.5)}
    <!-- shelf over the machine -->
    ${solid(498, 44, 78, 6, '#141d38', 2)}<g class="hm-glow">${r(498, 50, 78, 3, '#8a5cf0', 1)}</g>${boxes(503, 44, ['#57b560', '#ffc84a', '#e5484d', '#5ab7ee'])}${short(p('M542 44v-4h14v4ZM547 40v-5h4v5ZM541 20h16q0 14-8 15-8-1-8-15Z', '#f2c14b') + gleam('M543 21h3q0 8 2 12-5-3-5-12Z', 0.5))}${p('M563 44V32q0-5 4.5-5t4.5 5v12Z', '#ff8fb1')}
    <!-- arcade machine -->
    ${contact(535, 48)}<g class="hm-glow">${oval(535, 120, 58, 78, '#ff5f8f', 'opacity=".12"')}</g>${p('M496 206V68q0-8 8-8h62q8 0 8 8v138Z', '#db4444')}${p('M496 206V68q0-8 8-8h4v146Z', '#ad2f33')}${shade('M564 60h2q8 0 8 8v138h-10Z')}${solid(507, 65, 57, 18, '#ffc84a', 3)}${dumbbell(535.5, 74, 0.6, '#ad2f33', '#ad2f33')}${solid(508, 88, 55, 43, '#0f1730', 4)}${r(512, 92, 47, 35, '#16264a', 2)}
    <g class="hm-blink">${p('M517 97h6v4h-6ZM532 97h6v4h-6ZM547 97h6v4h-6ZM524 105h6v4h-6ZM540 105h6v4h-6Z', '#7ee08a')}${r(534, 112, 2, 5, '#ffc84a')}</g>${p('M530 124v-4h3.5v-3h3v3h3.5v4Z', '#39d5e0')}${gleam('M512 92h16l-14 35h-2Z', 0.12)}${p('M502 136h66l6 16h-78Z', '#0f1730')}${line('M518 145v-9', '#c9ced6', 3)}${disc(518, 133, 5, '#ff5f8f')}${disc(516.5, 131.5, 1.6, '#fff', 'opacity=".6"')}${disc(539, 144, 4, '#39d5e0')}${disc(551, 144, 4, '#ffc84a')}${solid(520, 164, 32, 26, '#ad2f33', 3)}${r(532, 171, 8, 3, '#ffc84a', 1)}${r(533, 179, 6, 5, '#0f1730', 1)}
    <!-- fridge, for wide screens -->
    ${contact(622, 24)}${solid(598, 120, 50, 84, '#1f2a4f', 4)}${r(604, 126, 38, 72, '#5ab7ee', 2, 'opacity=".35"')}${[148, 172].map((y) => r(604, y, 38, 2, '#0f1730')).join('')}${[[609, 134], [619, 134], [629, 134], [609, 158], [619, 158], [609, 182], [629, 182]].map(([x, y], i) => r(x, y, 6, 14, ['#e5484d', '#57b560', '#ffc84a'][i % 3], 1.5)).join('')}
    <!-- armchair of beans -->
    <g class="hm-side">${contact(262, 48)}${p('M218 206q-8-24 14-46 16-19 38-7 34 15 34 42 0 11-10 11Z', '#2f9e96')}${p('M230 176q17-28 40-15 18 11 14 28-28 13-54-13Z', '#4dbdb4')}${shade('M280 158q24 16 24 37 0 11-10 11h-22q22-20 8-48Z')}${line('M236 198q18 6 40 2', '#26807a', 1.8)}<g transform="rotate(-10 258 176)">${p('M242 172q0-6 7-6h18q7 0 7 6l3 9q1 5-3 5-3 0-6-6h-20q-3 6-6 6-4 0-3-5Z', '#f4ece0')}${line('M248 173h6M251 170v6', '#0f1730', 1.8)}${disc(265, 171, 1.7, '#ff5f8f')}${disc(269, 174, 1.7, '#39d5e0')}</g></g>
    ${rug(['#39d5e0', '#1b2547', '#ff5f8f', '#1b2547', '#27345c'])}${contact(486, 20, 224)}${dumbbell(486, 217, 0.7, '#ff5f8f', '#c9ced6')}`;
};

// Stone, torches, banners and a throne.
export const castillo = (uid: string): string => {
  const stones = range(12, (row) => { const y = -40 + row * 21; return range(13, (i) => { const x = i * 54 + (row % 2 ? -27 : 0); const k = (row * 7 + i * 5) % 8; return r(x + 1, y + 1, 52, 19, ['#a3a9bc', '#969cb0', '#afb5c6', '#8e94a8', '#9aa0b4', '#a0a6b9', '#9399ad', '#a8aebf'][k], 3) + (k < 4 ? r(x + 4, y + 2.5, 46, 2, '#fff', 1, 'opacity=".22"') : '') + (k === 5 ? line(`M${x + 18} ${y + 8}l6 4 5-2`, '#7c8296', 1.3) : ''); }); });
  const torch = (x: number): string => `<g class="hm-glow">${disc(x, 72, 50, '#ffb04a', 'opacity=".13"')}${disc(x, 72, 32, '#ffc56a', 'opacity=".2"')}</g>${line(`M${x} 122V100`, '#3a3d4c', 5)}${solid(x - 9, 116, 18, 7, '#3a3d4c', 2)}${p(`M${x - 9} 88h18l-4 16h-10Z`, '#5f6478')}${solid(x - 11, 85, 22, 5, '#f2c14b', 2)}<g transform="translate(${x} 87) scale(.86)"><g class="hm-flame">${p('M0 0c-14 0-15-14-8-23 1 4 3 5 4 5-2-10 2-18 8-23 0 10 10 15 10 28 0 8-6 13-14 13Z', '#f47b2a')}${p('M1 0c-8 0-9-8-4-14 1 3 2 3 2 3 0-6 2-9 4-12 1 7 6 9 6 15 0 5-3 8-8 8Z', '#ffd34d')}</g></g>`;
  const banner = (x: number, paint: string, dark: string): string => `${shade(`M${x - 18}-18h44v112l-22-16-22 16Z`, 0.2)}${solid(x - 27, -26, 54, 5, '#f2c14b', 2.5)}${p(`M${x - 22}-22h44v112l-22-16-22 16Z`, paint)}${p(`M${x - 22}-22h5v108l-5 4ZM${x + 17}-22h5v112l-5-4Z`, dark)}${line(`M${x - 17} 84L${x} 71 ${x + 17} 84`, '#f2c14b', 2)}${dumbbell(x, 42, 0.62, '#f2c14b', '#f2c14b')}${p(`M${x - 9} 28l0-10 5 5 4-8 4 8 5-5v10Z`, '#f2c14b')}`;
  return `
    ${r(0, -40, 640, 244, '#7f859a')}${stones}${solid(0, 193, 640, 11, '#6b7086', 0)}
    ${slabs('#7e8399', '#666b80', 64)}${air(uid, '#ffdf9e', '#141626', 0.34)}
    ${shade('M340 204h122l28 46H312Z', 0.2)}${p('M344 204h112l24 46H320Z', '#f0bb45')}${p('M349 204h102l23 46H326Z', '#b5302f')}${p('M364 204h72l17 46H347Z', '#d5524a')}${line('M356 212h88M352 224h96M347 238h106', '#b5302f', 1.5, 'opacity=".6"')}
    <!-- window over the valley -->
    ${shade('M338 152V68Q338 4 404-32q66 36 66 100v84Z', 0.18)}${p('M334 150V66Q334 2 400-34 466 2 466 66v84Z', '#666b80')}${line('M338 146V67Q338 6 400-29', '#a8aebf', 2)}
    <svg x="344" y="-22" width="112" height="166" viewBox="344 -22 112 166">${p('M344 144V68Q344 10 400-22 456 10 456 68v76Z', '#9bdcf2')}${p('M344 86q56-14 112 0v58H344Z', '#c6ecf5')}<g class="hm-sun">${disc(438, 36, 15, '#fff3b8', 'opacity=".5"')}${disc(438, 36, 9, '#ffe98f')}</g>${oval(366, 44, 13, 4.5, '#fff')}${oval(374, 40, 7, 5.5, '#fff')}${p('M344 112l20-26 16 18 14-14 24 26v30h-74Z', '#8aa7c9')}${p('M364 86l7 8-6 2-4 5-5-4Z', '#fff')}${p('M344 144v-30q22-18 48-4t64-10v44Z', '#7fb79a')}${p('M344 144v-16q30-14 58-4t54-8v28Z', '#5fa56b')}
    ${p('M428 108V78h5v5h4v-5h5v5h4v-5h5v30Z', '#e2d3ba')}${shade('M442 83h4v-5h5v30h-9Z')}${line('M439 78V62', '#7a5636', 1.6)}${p('M439 62l11 4-11 4Z', '#d8393f')}${r(437, 92, 5, 9, '#6b5a48', 2.5)}${p('M392 144q-6-12 14-18t24-16l4 2q-4 12-20 18-10 6-8 14Z', '#e9ddc0')}</svg>
    ${line('M400-22V144M344 72h112M344 72Q372 60 400 24 428 60 456 72', '#666b80', 5)}${disc(400, 14, 9, '#666b80')}${disc(400, 14, 6, '#f2c14b')}${gleam('M350 78h18l-22 60V92ZM404 78h12l-12 34Z', 0.25)}${solid(324, 143, 152, 11, '#b3b9ca', 3)}
    ${torch(318)}${torch(482)}
    <!-- the armour of the house, with its barbell -->
    <g class="hm-side">${banner(256, '#3566ad', '#264a85')}${contact(262, 36)}${line('M291 204V46', '#dbe1ea', 4)}${[[277, 54, 28], [280, 63, 22], [277, 188, 28], [280, 179, 22]].map(([x, y, w], i) => solid(x, y, w, 7, i % 2 ? '#d8393f' : '#2b2d33', 3)).join('')}
    <g transform="translate(-8 0)">${solid(254, 162, 11, 40, '#c4ccd9', 4)}${solid(271, 162, 11, 40, '#b0b9ca', 4)}${solid(250, 196, 17, 9, '#8b94a8', 3)}${solid(269, 196, 17, 9, '#8b94a8', 3)}${p('M246 112q22-10 44 0l-4 40q-18 9-36 0Z', '#d5dbe6')}${p('M268 107q13 0 22 5l-4 40q-9 5-18 5Z', '#b8c0d0')}${gleam('M250 114q5-3 10-4l-2 40-5-1Z', 0.6)}${dumbbell(268, 130, 0.42, '#7c8296', '#7c8296')}${p('M249 150h38l5 17h-48Z', '#8b94a8')}${line('M256 152l-3 14M268 152v14M280 152l3 14', '#6b7388', 1.3)}${disc(244, 116, 9, '#e1e6ee')}${disc(292, 116, 9, '#d0d7e2')}${line('M242 122l-3 26M294 122l4 16', '#b8c0d0', 8)}${disc(298, 139, 5.5, '#8b94a8')}${disc(239, 150, 5, '#8b94a8')}${swayFrom(268, 105, `${p('M255 104V88q0-14 13-14t13 14v16q-13 6-26 0Z', '#e1e6ee')}${shade('M272 74.5q9 2.5 9 13.5v16q-4 2-9 2.5Z')}${r(257, 88, 22, 4, '#2b2d33', 2)}${line('M268 94v9M262 96v6M274 96v6', '#7c8296', 1.6)}${p('M268 75q-3-16 14-18-7 7-6 18Z', '#d8393f')}`)}</g></g>
    <!-- throne -->
    ${banner(532, '#b5302f', '#8d2222')}${contact(532, 54)}${p('M496 184V88l10 9 8-17 8 13 10-22 10 22 8-13 8 17 10-9v96Z', '#e0ab3e')}${shade('M560 97l8-9v96h-10Z')}${line('M499 180V96', '#ffe29a', 2)}${p('M506 176v-66q26-14 52 0v66Z', '#b5302f')}${p('M513 170v-54q19-9 38 0v54Z', '#d5524a')}${[[532, 126], [522, 142], [542, 142], [532, 158]].map(([x, y]) => disc(x, y, 2.6, '#f2c14b')).join('')}${[496, 568].map((x) => disc(x, 87, 5, '#f6cf6a')).join('')}${disc(532, 71, 6.5, '#d8393f')}${disc(530, 69, 2, '#fff', 'opacity=".6"')}
    ${solid(482, 142, 18, 62, '#c9952f', 5)}${solid(564, 142, 18, 62, '#c9952f', 5)}${solid(478, 134, 26, 12, '#f5c95c', 5)}${solid(560, 134, 26, 12, '#f5c95c', 5)}${solid(498, 168, 68, 16, '#d5524a', 6)}${solid(498, 183, 68, 21, '#c9952f', 3)}${r(506, 188, 52, 6, '#f5c95c', 3)}
    ${p('M516 168l-3-15 9 6 10-11 10 11 9-6-3 15Z', '#ffd34d')}${gleam('M516 168l-3-15 6 4 1 11Z', 0.4)}${solid(516, 164, 32, 5, '#e0a92f', 2)}${disc(532, 160, 2.2, '#d8393f')}${disc(522, 162, 1.5, '#3566ad')}${disc(542, 162, 1.5, '#3566ad')}
    <!-- chests and shield, for wide screens -->
    <g class="hm-side">${contact(164, 34)}${solid(134, 166, 60, 38, '#8a5a36', 3)}${p('M134 168q0-20 30-20t30 20Z', '#a56d42')}${r(134, 164, 60, 5, '#f2c14b')}${r(146, 152, 6, 52, '#f2c14b')}${r(176, 152, 6, 52, '#f2c14b')}${r(159, 162, 10, 12, '#ffe29a', 2)}</g>${p('M600 62h44v30q0 26-22 34-22-8-22-34Z', '#f2c14b')}${p('M605 67h34v25q0 21-17 28-17-7-17-28Z', '#3566ad')}${dumbbell(622, 88, 0.62, '#f2c14b', '#f2c14b')}`;
};

// Two rows of towers with some of their windows lit.
function skyline(): string {
  let back = '';
  let front = '';
  let lit = '';
  let gold = '';
  for (let i = 0, x = -4; x < 640; i++) {
    const w = 24 + ((i * 13) % 20);
    back += `M${x} 204V${112 - ((i * 41) % 62)}h${w}V204Z`;
    x += w;
  }
  for (let i = 0, x = -10; x < 640; i++) {
    const w = 26 + ((i * 17) % 22);
    const top = 156 - ((i * 37) % 66);
    front += `M${x} 204V${top}h${w}V204Z`;
    if (i % 4 === 1) front += `M${x + w / 2 - 1} ${top}v-18h2v18Z`;
    if (i % 5 === 3) front += `M${x + 4} ${top}l${w / 2 - 4}-12 ${w / 2 - 4} 12Z`;
    for (let y = top + 6; y < 192; y += 9) {
      for (let at = x + 5; at < x + w - 5; at += 8) {
        const pick = (at * 7 + y * 13 + i * 5) % 11;
        if (pick < 4) lit += `M${at} ${y}h4v5h-4Z`;
        else if (pick === 5) gold += `M${at} ${y}h4v5h-4Z`;
      }
    }
    x += w + 2;
  }
  return p(back, '#35558a') + p(front, '#1a2b52') + p(lit, '#ffd98a') + `<g class="hm-blink">${p(gold, '#ff9f5e')}</g>`;
}

// Glass from side to side, with the city at night.
export const atico = (uid: string): string => `
    <defs><linearGradient id="${uid}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#16244d"/><stop offset=".5" stop-color="#3d5490"/><stop offset=".78" stop-color="#b0688a"/><stop offset="1" stop-color="#f0986a"/></linearGradient></defs>
    ${r(0, -40, 640, 244, `url(#${uid})`)}
    <g fill="#fff">${range(44, (i) => `<circle cx="${(i * 97) % 640}" cy="${(i * 53) % 96 - 32}" r="${i % 4 ? 0.9 : 1.5}" opacity="${i % 3 ? 0.55 : 0.95}"/>`)}</g>
    ${disc(338, 35, 28, '#fbeecb', 'opacity=".12"')}${disc(338, 35, 20, '#fbeecb', 'opacity=".16"')}${disc(338, 35, 14, '#fbeecb')}${oval(334, 31, 3.5, 3, '#ead8a8')}${oval(343, 40, 2.5, 2, '#ead8a8')}${oval(566, 34, 26, 4, '#fff', 'opacity=".14"')}${oval(262, 26, 30, 4, '#fff', 'opacity=".12"')}
    ${skyline()}<g class="hm-blink">${disc(473, 26, 1.8, '#ff6f6f')}${line('M477 27l12 4', '#fff', 1.4, 'opacity=".5"')}</g>
    <!-- glazing -->
    ${[104, 214, 312, 488, 590].map((x) => solid(x - 3, -40, 6, 244, '#141b33', 0)).join('')}${r(0, 116, 640, 3, '#141b33')}${solid(0, 192, 640, 12, '#141b33', 0)}${gleam('M250-40h34L172 192h-34ZM548-40h22L458 192h-14ZM440-40h10L350 192h-8Z', 0.06)}
    ${short(`${r(0, -40, 640, 44, '#222b4a')}${r(0, 2, 640, 5, '#141b33')}<g class="hm-glow">${r(0, 7, 640, 2.5, '#ffcf8a', 0, 'opacity=".8"')}${r(0, 9, 640, 16, '#ffcf8a', 0, 'opacity=".09"')}</g>`)}
    ${r(0, 204, 640, 46, '#5a4650')}${seams('#4a3943')}${line('M-10 214H70M150 222H260M330 212H410M470 226H560M560 212H650', '#4a3943', 1.5)}${p('M340 204h120l28 46H312Z', '#ffbf7a', 'opacity=".22"')}<g opacity=".18" fill="#ffd98a">${range(14, (i) => `<rect x="${i * 47 + 8}" y="206" width="5" height="${14 + (i * 7) % 18}" rx="2"/>`)}</g>${air(uid, '#ffd9a0', '#0a0e20', 0.22)}
    <!-- lamps over the sofa and the table -->
    ${[[262, 30], [522, 30]].map(([x, y]) => line(`M${x} 4V${y}`, '#141b33', 2.5) + glow(x, y + 16, 46, 74, '#ffd27a', 0.18) + p(`M${x - 18} ${y + 16}q1-19 18-19t18 19Z`, '#e2624a') + gleam(`M${x - 15} ${y + 14}q2-13 12-15-6 6-7 15Z`, 0.4) + oval(x, y + 16.5, 9, 3.6, '#fff4cf')).join('')}
    <!-- dumbbell rack -->
    <g class="hm-side">${contact(268, 50)}${line('M230 206l7-64M306 206l-7-64', '#141b33', 6)}${solid(226, 152, 84, 7, '#8791b3', 3)}${solid(223, 184, 90, 7, '#8791b3', 3)}${dumbbell(248, 143, 0.74, '#e2624a', '#e4e9f3')}${dumbbell(289, 143, 0.74, '#e2624a', '#e4e9f3')}${dumbbell(247, 174, 0.84, '#a9b8da', '#e4e9f3')}${dumbbell(291, 174, 0.84, '#a9b8da', '#e4e9f3')}</g>
    <!-- plant -->
    ${contact(334, 20)}${[[0, 1.45, '#4fae79'], [-30, 1.3, '#3f9a6b'], [30, 1.3, '#3f9a6b'], [-58, 1, '#4fae79'], [58, 1, '#4fae79']].map(([turn, size, fill]) => leaf(334, 178, turn as number, size as number, fill as string)).join('')}${p('M324 205l-4-29h28l-4 29Z', '#f3ebdf')}${shade('M340 176h8l-4 29h-6Z')}${solid(318, 173, 32, 6, '#fffaf0', 2)}
    <!-- sofa -->
    ${contact(524, 64)}${solid(462, 138, 122, 56, '#2f918b', 14)}${solid(472, 144, 51, 40, '#40aea6', 10)}${solid(525, 144, 50, 40, '#40aea6', 10)}${solid(454, 156, 23, 47, '#2a7d7a', 11)}${solid(571, 156, 23, 47, '#2a7d7a', 11)}${solid(474, 177, 100, 17, '#54c3ba', 7)}${r(472, 193, 104, 9, '#1f625f', 3)}${line('M480 202v5M568 202v5', '#d9a066', 4)}<rect x="482" y="147" width="28" height="28" rx="7" fill="#f5bd66" transform="rotate(-10 496 161)"/>${line('M488 152l18 18M484 164l14 10', '#e09a3c', 1.6)}<rect x="545" y="149" width="25" height="25" rx="7" fill="#e2624a" transform="rotate(9 557 161)"/>
    <!-- telescope, for wide screens -->
    ${contact(620, 22)}${line('M620 150L606 204M620 150V204M620 150L634 204', '#d9a066', 4)}<g transform="rotate(-28 620 146)">${solid(596, 138, 50, 13, '#e4e9f3', 4)}${solid(642, 135, 10, 19, '#8791b3', 3)}</g>
    ${rug(['#e2624a', '#f3ebdf', '#e2624a', '#ef8a6d'], '#f3ebdf')}`;

// Under the sea: brass porthole, pipes and the sonar on.
export const submarino = (uid: string): string => {
  const rivets = (x: number, y: number, count: number, dx: number, dy: number): string => range(count, (i) => disc(x + i * dx, y + i * dy, 2.4, '#256272') + disc(x + i * dx - 0.6, y + i * dy - 0.6, 1, '#7fc0cc'));
  const fish = (x: number, y: number, s: number, paint: string, fin: string): string => `<g transform="translate(${x} ${y}) scale(${s} ${Math.abs(s)})">${p('M-9 0l-9-7v14Z', fin)}${oval(0, 0, 11, 7, paint)}${oval(-1, -3, 6, 2, '#fff', 'opacity=".3"')}${p('M-2-6q4-6 8 0Z', fin)}${line('M1-6q3 6 0 12', fin, 2)}${disc(6, -1.5, 1.9, '#fff')}${disc(6.5, -1.5, 1, '#1b1d22')}</g>`;
  const wheel = (x: number, y: number, size: number, paint: string): string => `<g transform="translate(${x} ${y})">${disc(1.5, 2, size, 'none', `stroke="#0b1020" stroke-opacity=".2" stroke-width="${size * 0.28}"`)}${disc(0, 0, size, 'none', `stroke="${paint}" stroke-width="${size * 0.28}"`)}${line(`M${-size} 0h${size * 2}M0 ${-size}v${size * 2}`, paint, size * 0.2)}${disc(0, 0, size * 0.28, paint)}</g>`;
  return `
    <defs><clipPath id="${uid}"><circle cx="400" cy="74" r="62"/></clipPath></defs>
    ${r(0, -40, 640, 244, '#3f8c9d')}${[0, 160, 320, 480].map((x, i) => r(x, -40, 158, 244, i % 2 ? '#4798a9' : '#3c8696') + r(x + 158, -40, 2, 244, '#256272') + r(x, -40, 2, 244, '#fff', 0, 'opacity=".16"')).join('')}${line('M0 146h640', '#2c6f80', 3)}${line('M0 148.5h640', '#6fb5c3', 1)}${[0, 160, 320, 480].map((x) => rivets(x + 10, -10, 8, 0, 28) + rivets(x + 150, -10, 8, 0, 28)).join('')}${solid(0, 190, 640, 14, '#256272', 0)}
    ${r(0, 204, 640, 46, '#5a7480')}${seams('#4a616d', 20, 1.5)}${line('M-10 214H650M-10 229H650', '#4a616d', 2)}${air(uid, '#c6f4ff', '#04161c', 0.3)}<g class="hm-glow">${beam(346, 108, '#8fe6f5', 0.24)}</g>
    <!-- pipes -->
    ${short(r(0, -40, 640, 24, '#2c6f80') + solid(0, -20, 640, 14, '#eab54c', 0) + solid(0, 2, 640, 11, '#d0664a', 0) + [60, 200, 312, 484, 590].map((x) => solid(x, -24, 12, 42, '#256272', 3)).join('') + line('M280 13V30M280 30h-22', '#d0664a', 5))}
    <!-- porthole -->
    ${disc(404, 79, 80, '#0b1020', 'opacity=".2"')}${disc(400, 74, 79, '#256272')}${disc(400, 74, 75, '#dfa33a')}${disc(399, 73, 71, '#f7cd70')}${disc(400, 74, 65, '#9a6a1d')}${line('M336 52a68 68 0 0 1 42-42', '#fff3cd', 3)}${Array.from({ length: 12 }, (_, i) => disc(400 + 70 * Math.cos((i * Math.PI) / 6 + 0.26), 74 + 70 * Math.sin((i * Math.PI) / 6 + 0.26), 3.2, '#9a6a1d') + disc(399.4 + 70 * Math.cos((i * Math.PI) / 6 + 0.26), 73.3 + 70 * Math.sin((i * Math.PI) / 6 + 0.26), 1.4, '#ffe9b4')).join('')}
    <g clip-path="url(#${uid})">${r(334, 8, 132, 132, '#1789c0')}${r(334, 8, 132, 44, '#35add9')}${r(334, 98, 132, 42, '#0f6a9c')}<g class="hm-glow">${p('M352 0h18l-26 140h-34ZM392 0h22l8 140h-40ZM436 0h16l44 140h-34Z', '#d3f6ff', 'opacity=".22"')}</g>
      ${p('M334 116q16-20 32-6t30-6 34 6 40-8v38H334Z', '#0c5884')}${p('M330 140v-16q24-10 44-2t40-2 56-2v22Z', '#e8d08c')}${line('M350 130q-7-12 0-22t0-22M360 130q6-10 0-20t2-16', '#46c088', 5)}${line('M452 130q7-12 0-24t2-26M442 130q-5-10 0-18', '#37a272', 5)}${p('M426 126q-2-14-10-16M426 126q0-18 4-22M426 126q4-12 10-14', 'none', 'stroke="#ff8099" stroke-width="4.5" stroke-linecap="round"')}
      <!-- an octopus that comes to look -->
      ${line('M440 66q-8 14-2 22M447 68q-2 14 4 22M454 66q6 10 4 20M434 62q-10 6-12 16', '#c65fb0', 5)}${oval(447, 52, 14, 16, '#dc7cc6')}${oval(442, 45, 5, 6, '#fff', 'opacity=".25"')}${disc(441, 55, 3.4, '#fff')}${disc(451, 55, 3.4, '#fff')}${disc(440, 55.5, 1.7, '#1b1d22')}${disc(450, 55.5, 1.7, '#1b1d22')}${line('M443 62q3 2.5 6 0', '#8d3a7c', 1.5)}
      ${fish(362, 44, 0.95, '#ffb23e', '#f0782d')}${fish(354, 84, 0.6, '#ffe36b', '#e0a63c')}${fish(372, 24, 0.5, '#ff7f9f', '#d9527a')}
      <svg x="336" y="12" width="128" height="80" viewBox="0 0 128 80"><g transform="translate(0 80) scale(1 -1)"><g class="hm-flakes" fill="none" stroke="#d6f6fb" stroke-width="1.3">${range(9, (i) => [0, -80].map((up) => `<circle cx="${(i * 47) % 124 + 2}" cy="${(i * 29) % 80 + up}" r="${1.6 + (i % 3)}"/>`).join(''))}</g></g></svg>
      ${p('M348 54Q356 24 392 14l-4 7Q362 32 354 58Z', '#fff', 'opacity=".5"')}</g>
    <!-- hatch, for wide screens -->
    <g class="hm-side">${solid(120, 30, 78, 174, '#256272', 36)}${solid(127, 37, 64, 160, '#d0664a', 30)}${r(133, 60, 6, 110, '#ee927a', 3)}${wheel(159, 110, 17, '#f7cd70')}</g>
    <!-- periscope and chest -->
    <g class="hm-side">${shade('M256-40h24v150h-24Z', 0.14)}${solid(251, -40, 19, 124, '#d8e1e8', 3)}${solid(246, 24, 29, 9, '#93a1ad', 3)}${solid(242, 80, 37, 38, '#647684', 8)}${line('M240 100h-14M281 100h14', '#2b2d33', 8)}${disc(260.5, 99, 11, '#2b3a45')}${disc(260.5, 99, 8, '#8fe0f2')}${p('M255 96q3-5 8-4-5 2-6 7Z', '#fff', 'opacity=".8"')}
    <g class="hm-short">${contact(262, 40)}${solid(232, 170, 60, 34, '#96633c', 3)}${p('M232 172q0-24 30-24t30 24Z', '#b57a4b')}${p('M237 171q6-11 12-5 6-10 12 0 6-9 12 0 7-6 14 5Z', '#ffd34d')}${[[246, 167], [260, 164], [274, 167]].map(([x, y]) => disc(x, y, 2, '#fff3c4')).join('')}${r(232, 170, 60, 5, '#6b4527')}${r(241, 173, 6, 31, '#eab54c')}${r(277, 173, 6, 31, '#eab54c')}${solid(257, 172, 10, 12, '#f7cd70', 2)}${disc(262, 178, 1.7, '#6b4527')}</g></g>
    <!-- controls -->
    ${contact(536, 52)}${shade('M498 38h82v84h-82Z', 0.2)}${solid(494, 32, 82, 82, '#2c3943', 7)}${disc(530, 72, 29, '#134838')}<g class="hm-glow">${disc(530, 72, 29, 'none', 'stroke="#54e08a" stroke-width="2.5"')}${disc(530, 72, 19, 'none', 'stroke="#54e08a" stroke-width="1.3" opacity=".7"')}${disc(530, 72, 9, 'none', 'stroke="#54e08a" stroke-width="1.3" opacity=".7"')}${line('M530 43v58M501 72h58', '#54e08a', 1, 'opacity=".5"')}${p('M530 72V43a29 29 0 0 1 25 14.5Z', '#54e08a', 'opacity=".55"')}</g><g class="hm-blink">${disc(518, 62, 3, '#c9ffdc')}${disc(538, 86, 2.6, '#c9ffdc')}</g>${[46, 63, 80, 97].map((y, i) => disc(567.5, y, 4.6, ['#ffd34d', '#e5484d', '#54e08a', '#6fe0f0'][i], `class="hm-blink" style="animation-delay:${-i * 700}ms"`)).join('')}
    ${p('M488 204v-66l10-14h86v80Z', '#647684')}${p('M498 124h86v14H488Z', '#8fa0ad')}${gleam('M498 124h86v3H496Z', 0.4)}${[506, 532, 558].map((x, i) => disc(x, 157, 11, '#2c3943') + disc(x, 157, 9, '#fbf4e4') + line(`M${x} 157l${[5, -4, 1][i]} ${[-4, -5, -6][i]}`, '#e5484d', 2) + disc(x, 157, 1.5, '#2c3943')).join('')}${solid(496, 180, 76, 7, '#2c3943', 3)}${[504, 522, 540, 558].map((x, i) => solid(x, 174, 7, 15, ['#ffd34d', '#e5484d', '#54e08a', '#ffd34d'][i], 2.5)).join('')}
    ${wheel(616, 84, 19, '#e5484d')}
    ${rug(['#eab54c', '#256272', '#eab54c', '#256272', '#2f7f90'])}${kettle(322, 222, 0.85, '#d0664a', '#f7b8a4')}`;
};

// Among the stars: a wide window, a sleeping pod and a robot.
export const nave = (uid: string): string => `
    <defs><clipPath id="${uid}"><rect x="312" y="-14" width="176" height="142" rx="34"/></clipPath></defs>
    ${r(0, -40, 640, 244, '#e2e7f4')}${r(0, 128, 640, 76, '#c9d0e4')}${range(7, (i) => r(i * 100 - 40, 24, 92, 98, '#eef1fa', 8) + r(i * 100 - 40, 24, 92, 3, '#fff', 1.5))}${line('M0 128h640', '#aab2ca', 3)}${range(7, (i) => r(i * 100 - 40, 136, 92, 54, '#d3d9ea', 6))}${short(`${p('M0-40h640v26q-320 30-640 0Z', '#8d96b8')}<g class="hm-glow">${line('M0-10q320 30 640 0', '#7de8f5', 12, 'opacity=".25"')}${line('M0-11q320 30 640 0', '#7de8f5', 5)}</g>`)}
    ${solid(0, 197, 640, 8, '#8d96b8', 0)}${r(0, 204, 640, 46, '#b9c1d8')}${seams('#a2abc7', 80)}${line('M-10 216H650M-10 232H650', '#a2abc7', 1.5)}${air(uid, '#ffffff', '#1a1f4a', 0.22)}<g class="hm-glow">${line('M216 204L152 250M584 204L648 250', '#7de8f5', 8, 'opacity=".25"')}${line('M216 204L152 250M584 204L648 250', '#7de8f5', 3)}${beam(344, 112, '#8a6cf0', 0.18)}</g>
    <!-- window -->
    ${r(303, -21, 204, 170, '#0b1020', 48, 'opacity=".12"')}${solid(298, -28, 204, 170, '#9aa3c4', 48)}${solid(305, -21, 190, 156, '#5d6690', 41)}
    <g clip-path="url(#${uid})">${r(312, -14, 176, 142, '#1a1e4b')}${oval(350, 100, 90, 36, '#332d78')}${oval(470, 10, 80, 34, '#2b2468')}${oval(344, 108, 60, 20, '#5a3fa8')}${oval(470, 0, 44, 16, '#46318a')}
      <g fill="#fff">${range(44, (i) => `<circle cx="${(i * 71) % 176 + 312}" cy="${(i * 41) % 142 - 14}" r="${i % 5 ? 0.9 : 1.6}" opacity="${i % 3 ? 0.6 : 1}"/>`)}</g><g class="hm-blink">${[[330, 86], [446, 104], [404, 8], [476, 92]].map(([x, y]) => p(`M${x} ${y - 7}l1.7 5.3 5.3 1.7-5.3 1.7-1.7 5.3-1.7-5.3-5.3-1.7 5.3-1.7Z`, '#fff')).join('')}</g>
      ${disc(450, 48, 28, '#f39355')}${p('M424 40q26 10 53-3l1.5 8q-28 12-56 4ZM425 60q26 9 51-3l-5 9q-20 8-41 1Z', '#dd6f39')}${p('M456 21a28 28 0 0 1 0 54q18-26 0-54Z', '#0b1020', 'opacity=".2"')}${oval(441, 35, 8, 4.5, '#ffc597')}${p('M406 68q-12-7 11-14-7 7 30 5 38-4 40-17 22 0 5 12-18 12-46 16-28 3-40-2Z', '#ffd98a')}${p('M406 68q-6-3-3-7 4 6 40 3 34-4 46-16-2 8-13 14-16 9-34 11-26 2-36-5Z', '#e8b04c', 'opacity=".6"')}
      ${disc(340, 44, 13, '#dde3f2')}${shade('M344 32a13 13 0 0 1-2 25q10-12 2-25Z', 0.2)}${disc(336, 40, 3, '#aeb7d3')}${disc(344, 48, 2.2, '#aeb7d3')}
      ${p('M366 22q10-10 24-10-1 13-11 23l-6-1-6-6Z', '#fff')}${p('M368 27l-8 1 5-7 6-1ZM376 35l-1 8 6-6 1-5Z', '#ff6f91')}${disc(382, 20, 2.8, '#5fd3e8')}${p('M366 30l6 6-10 5Z', '#ffc84a')}</g>
    ${p('M320 40Q322 0 350-8h12Q332 6 328 46Z', '#fff', 'opacity=".22"')}
    <!-- console -->
    ${p('M308 146h184l-10 24H318Z', '#5d6690')}${solid(302, 138, 196, 10, '#fff', 5)}${[322, 336, 350, 440, 454, 468].map((x, i) => r(x, 153, 9, 6, ['#ff6f91', '#7de8f5', '#ffd34d'][i % 3], 3, `class="hm-blink" style="animation-delay:${-i * 600}ms"`)).join('')}${line('M330 170v34M470 170v34', '#8d96b8', 9)}
    <!-- robot -->
    <g class="hm-side">${contact(258, 30)}${line('M258 78V60', '#8d96b8', 3)}<g class="hm-blink">${disc(258, 57, 9, '#ff6f91', 'opacity=".25"')}${disc(258, 57, 5, '#ff6f91')}</g>${solid(230, 74, 56, 43, '#ffffff', 17)}${r(236, 82, 44, 27, '#232750', 12)}${oval(249, 95, 4, 5.5, '#7de8f5')}${oval(267, 95, 4, 5.5, '#7de8f5')}${disc(250.5, 93, 1.4, '#fff')}${disc(268.5, 93, 1.4, '#fff')}${line('M254 104q4 2.5 8 0', '#7de8f5', 1.8)}${gleam('M240 84h12l-8 22q-6-3-6-10V90Z', 0.14)}${line('M233 138q-14 6-10 24M283 138q18-6 20-26', '#8d96b8', 7)}${disc(223, 164, 5, '#5d6690')}${disc(303, 110, 5, '#5d6690')}${p('M229 123h58q6 36-6 56h-46q-12-20-6-56Z', '#f7f9fe')}${p('M270 123h17q6 36-6 56h-17q12-22 6-56Z', '#d3daea')}${solid(243, 135, 30, 18, '#5d6690', 5)}<g class="hm-glow">${line('M247 144h6l3-5 4 9 3-4h6', '#7de8f5', 2)}</g>${disc(249, 165, 3, '#ff6f91')}${disc(259, 165, 3, '#ffd34d')}${solid(238, 180, 42, 10, '#5d6690', 5)}${disc(258, 197, 10, '#343a63')}${disc(258, 197, 4, '#aab2ca')}</g>
    <!-- sleeping pod -->
    ${contact(538, 48)}${solid(500, 12, 78, 194, '#8d96b8', 36)}${solid(506, 18, 66, 182, '#f3f5fc', 31)}${r(512, 28, 54, 134, '#2c6f96', 26)}<g class="hm-glow">${r(512, 28, 54, 134, '#5fd3e8', 26, 'opacity=".5"')}</g><rect x="520" y="44" width="38" height="24" rx="10" fill="#fff"/>${line('M528 54q10 4 22 0', '#cfd8ea', 1.6)}${p('M512 92q27-11 54 0v44q0 26-27 26t-27-26Z', '#8a6cf0')}${p('M512 92q27-11 54 0v11q-27-10-54 0Z', '#c4b3ff')}${line('M526 112v42M539 109v52M552 112v42', '#7455dc', 1.6)}${p('M516 62q2-22 19-29l7 1q-19 12-21 40Z', '#fff', 'opacity=".5"')}${solid(522, 174, 34, 9, '#5d6690', 4)}${disc(530, 178.5, 2.6, '#7de8f5')}${disc(539, 178.5, 2.6, '#ffd34d')}${disc(548, 178.5, 2.6, '#ff6f91')}
    <!-- plant in its tube, for wide screens -->
    ${contact(616, 22)}${solid(598, 172, 36, 32, '#5d6690', 6)}${leaf(616, 166, 0, 0.9, '#55b26c')}${leaf(616, 166, -40, 0.7, '#3f9a5c')}${leaf(616, 166, 40, 0.7, '#3f9a5c')}${r(601, 104, 30, 70, '#bff0f5', 14, 'opacity=".5"')}${gleam('M606 116q0-6 4-7v58h-4Z', 0.6)}
    ${rug(['#7de8f5', '#3b4170', '#b7a3ff', '#3b4170', '#4a5288'])}
    <!-- floating -->
    <g transform="rotate(-24 318 186)">${dumbbell(318, 186, 0.6, '#ff6f91', '#e4e9f3')}</g>${oval(318, 222, 14, 2.6, '#0b1020', 'opacity=".14"')}`;
