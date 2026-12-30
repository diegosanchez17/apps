// The park of the plaza, without its people: a still drawing (`sceneSvg`) and, over and under it, small layers that move
// on their own (`skyAir`, `parkAir`, `frontAir`). Each of those is a separate element that only changes transform or
// opacity, so the big drawing is never painted again. Colours, and what shows at each hour, live in plaza.css.
// The ground is calm on purpose: the colour is for the Minimis, and what is drawn in detail stays behind them.

// What must always be in sight, in units of the scene, 390 wide; around it, only sky and grass.
// `sky` is where the sun and the lights start: seen too before anything is drawn larger than life.
export const SCENE = { width: 390, sky: 70, top: 204, bottom: 748 } as const;
// The square: an oval wider than the screen. Its middle is the flower of the paving.
export const SQUARE = { x: 195, y: 548, rx: 300, ry: 150 } as const;

const n = (value: number): string => String(Math.round(value * 10) / 10);
const range = (count: number): number[] => Array.from({ length: count }, (_, i) => i);
// Always the same park: a small generator with a fixed seed.
const seeded = (seed: number) => (): number => (seed = (seed * 48271) % 2147483647) / 2147483647;

type Round = readonly [x: number, y: number, r: number];
// Many circles as one shape: foliage.
const rounds = (all: readonly Round[], fill: string): string => `<path d="${all.map(([x, y, r]) => `M${n(x - r)} ${n(y)}a${n(r)} ${n(r)} 0 1 1 ${n(2 * r)} 0a${n(r)} ${n(r)} 0 1 1 ${n(-2 * r)} 0Z`).join('')}" fill="${fill}" />`;
const shade = (x: number, y: number, rx: number, ry = rx * 0.22): string => `<ellipse cx="${n(x)}" cy="${n(y)}" rx="${n(rx)}" ry="${n(ry)}" fill="var(--pz-shade)" />`;
const snow = (markup: string): string => `<g class="pz-snowy" fill="var(--pz-snow)">${markup}</g>`;

// ---------- Behind ----------

// Two rows of buildings in the haze, wider than any screen. Their windows light up at night.
function city(): string {
  const random = seeded(4711);
  const row = (low: number, high: number, fill: string, withWindows: boolean): string => {
    const base = 270;
    let walls = '';
    let windows = '';
    for (let x = -900; x < 1300;) {
      const width = 22 + Math.floor(random() * 24);
      const top = base - low - random() * (high - low);
      const peak = random();
      walls += `M${x} ${base}V${n(top)}${peak > 0.85 ? `h${width / 2 - 1}v-12h2v12h${width / 2 - 1}` : peak > 0.6 ? `q${width / 2}-9 ${width} 0` : `h${width}`}V${base}Z`;
      if (withWindows && x > -300 && x < 700) {
        for (let y = top + 8; y < base - 20; y += 10) for (let at = x + 5; at < x + width - 6; at += 8) if (random() > 0.55) windows += `M${n(at)} ${n(y)}h3v4h-3Z`;
      }
      x += width + (random() > 0.6 ? 10 : 0);
    }
    return `<path d="${walls}" fill="${fill}" />${windows && `<path d="${windows}" fill="var(--pz-window)" />`}`;
  };
  return row(46, 98, 'var(--pz-city-2)', false) + row(26, 66, 'var(--pz-city)', true);
}

// The trees at the end of the lawn, which close the park.
function grove(y: number, small: number, big: number, fill: string, seed: number): string {
  const random = seeded(seed);
  const crowns: Round[] = [];
  for (let x = -900; x < 1300;) {
    const r = small + random() * (big - small);
    crowns.push([x, y - r * 0.5, r]);
    x += r * (0.9 + random() * 0.5);
  }
  return rounds(crowns, fill);
}

const CROWN: readonly (readonly [fill: string, rounds: readonly Round[]])[] = [
  ['var(--pz-leaf)', [[-44, -116, 25], [-36, -146, 29], [-4, -166, 33], [32, -150, 31], [47, -119, 26], [20, -108, 27], [-14, -106, 27]]],
  ['var(--pz-leaf-2)', [[-44, -124, 18], [-34, -150, 22], [-6, -170, 25], [26, -156, 21], [42, -128, 16], [8, -132, 24], [-20, -124, 20]]],
  ['var(--pz-leaf-3)', [[-40, -146, 11], [-26, -163, 14], [-6, -178, 14], [-10, -154, 12], [13, -170, 10], [-50, -126, 8], [24, -140, 7]]],
];
// A round tree, lit from the left; `size` below zero, from the right.
const tree = (x: number, y: number, size: number): string => `${shade(x, y + 3, 62 * Math.abs(size), 11 * Math.abs(size))}<g transform="translate(${x} ${y}) scale(${size} ${Math.abs(size)})">
  <path d="M-10 2q7-50-1-104H10q-5 54 3 104-11 3-22 0Z" fill="var(--pz-trunk)" /><path d="M2 3q4-52 0-105h8q-5 54 3 104-5 2-11 1Z" fill="var(--pz-shade)" /><path d="M-3-72l-22-26M3-64l24-32" stroke="var(--pz-trunk)" stroke-width="6" stroke-linecap="round" />
  ${CROWN.map(([fill, all]) => rounds(all, fill)).join('')}
  ${snow(rounds([[-52, -136, 12], [-42, -153, 14], [-26, -169, 16], [-6, -182, 18], [14, -174, 16], [32, -163, 14], [48, -146, 12], [59, -130, 9]], 'inherit'))}</g>`;

const COLOURS = ['var(--pz-bloom-1)', 'var(--pz-bloom-2)', 'var(--pz-bloom-3)', 'var(--pz-bloom-4)'];

// A strip of bushes in flower, `width` long, growing up from `y`. In the snow, no flowers.
function hedge(x: number, y: number, width: number, seed: number): string {
  const random = seeded(seed);
  const bumps = (height: number, step: number, lift = 0): Round[] => range(Math.floor(width / step) + 1).map((i) => [x + i * step + random() * 3, y - height * (0.3 + random() * 0.25) - lift, height * (0.62 + random() * 0.16)]);
  const blooms = range(Math.floor(width / 9)).map((i) => ({ x: x + 3 + i * 9 + random() * 4, y: y - 9 - random() * 13, r: 2.3 + random() * 1.1, fill: COLOURS[Math.floor(random() * 3)] }));
  return `${rounds(bumps(20, 14), 'var(--pz-leaf)')}${rounds(bumps(13, 12, 5), 'var(--pz-leaf-2)')}
    <g class="pz-bloomy">${blooms.map((one) => `<circle cx="${n(one.x)}" cy="${n(one.y)}" r="${n(one.r)}" fill="${one.fill}" /><circle cx="${n(one.x)}" cy="${n(one.y)}" r="${n(one.r * 0.36)}" fill="var(--pz-gold)" />`).join('')}</g>
    ${snow(rounds(range(Math.floor(width / 9) + 1).map((i) => [x + i * 9, y - 18 - random() * 3, 5.5 + random() * 2]), 'inherit'))}`;
}

const isPaved = (x: number, y: number): boolean => ((x - SQUARE.x) / (SQUARE.rx + 14)) ** 2 + ((y - SQUARE.y) / (SQUARE.ry + 14)) ** 2 < 1 || Math.abs(y - SQUARE.y) < 30 || (Math.abs(x - 204) < 34 && y < 420);

// Tufts of grass here and there and flowers in little groups, never on the paving.
function meadow(): string {
  const random = seeded(977);
  let blades = '';
  let flowers = '';
  for (let i = 0; i < 230; i++) {
    const [x, y] = [-500 + random() * 1390, 296 + random() * 480];
    const size = 0.6 + (y - 296) / 560;
    const isPatch = random() > 0.8;
    const fill = COLOURS[Math.floor(random() * COLOURS.length)];
    if (isPaved(x, y)) continue;
    blades += `M${n(x)} ${n(y)}q${n(-1 * size)}${n(-5 * size)} ${n(-4 * size)}${n(-7 * size)}M${n(x)} ${n(y)}v${n(-10 * size)}M${n(x)} ${n(y)}q${n(size)}${n(-5 * size)} ${n(4 * size)}${n(-7 * size)}`;
    if (!isPatch) continue;
    for (let j = 0; j < 5; j++) {
      const [fx, fy] = [x + (random() - 0.5) * 44 * size, y + (random() - 0.5) * 16 * size];
      if (!isPaved(fx, fy)) flowers += `<circle cx="${n(fx)}" cy="${n(fy)}" r="${n(2.3 * size)}" fill="${fill}" /><circle cx="${n(fx)}" cy="${n(fy)}" r="${n(0.8 * size)}" fill="var(--pz-gold)" />`;
    }
  }
  return `<path d="${blades}" fill="none" stroke="var(--pz-blade)" stroke-width="1.4" stroke-linecap="round" /><g class="pz-bloomy">${flowers}</g>`;
}

// ---------- The square ----------

// Rings of big slabs in perspective, all of one stone, and in the middle a flower barely darker than them.
function paving(): string {
  const { x: cx, y: cy, rx, ry } = SQUARE;
  const on = (angle: number, r: number): string => `${n(cx + Math.cos(angle) * rx * r)} ${n(cy + Math.sin(angle) * ry * r)}`;
  const oval = (r: number, attrs: string, down = 0): string => `<ellipse cx="${cx}" cy="${cy + down}" rx="${n(rx * r)}" ry="${n(ry * r)}" ${attrs} />`;
  const random = seeded(311);
  const RINGS = [[0.34, 0.5, 14], [0.5, 0.67, 20], [0.67, 0.84, 26], [0.84, 1, 32]] as const;
  let joints = '';
  let tinted = '';
  RINGS.forEach(([from, to, slabs], row) => {
    const step = (Math.PI * 2) / slabs;
    for (let i = 0; i < slabs; i++) {
      const [a, b] = [(i + (row % 2) / 2) * step, (i + 1 + (row % 2) / 2) * step];
      joints += `M${on(a, from)}L${on(a, to)}`;
      if (random() > 0.72) tinted += `M${on(a, from)}L${on(a, to)}A${n(rx * to)} ${n(ry * to)} 0 0 1 ${on(b, to)}L${on(b, from)}A${n(rx * from)} ${n(ry * from)} 0 0 0 ${on(a, from)}Z`;
    }
  });
  const petals = range(8).map((i) => {
    const angle = ((i + 0.5) * Math.PI) / 4;
    return `M${on(angle, 0.05)}Q${on(angle - 0.48, 0.19)} ${on(angle, 0.28)}Q${on(angle + 0.48, 0.19)} ${on(angle, 0.05)}Z`;
  }).join('');
  return `
    <path d="M-900 ${cy - 20}H1300v44H-900Z" fill="var(--pz-pave-3)" /><path d="M-900 ${cy - 20}H1300v38H-900Z" fill="var(--pz-pave)" />
    <path d="M168 410Q182 352 178 304H230Q228 352 240 410Z" fill="var(--pz-pave-3)" /><path d="M172 410Q186 352 182 304H226Q224 352 236 410Z" fill="var(--pz-pave)" /><ellipse cx="204" cy="307" rx="54" ry="13" fill="var(--pz-pave-3)" /><ellipse cx="204" cy="305" rx="54" ry="13" fill="var(--pz-pave)" />
    ${oval(1.035, 'fill="var(--pz-stone-3)"', 8)}${oval(1.035, 'fill="var(--pz-stone)"')}${oval(1, 'fill="var(--pz-pave)"')}
    <path d="${tinted}" fill="var(--pz-pave-2)" opacity=".55" />
    <g fill="none" stroke="var(--pz-pave-2)" stroke-width="1.8">${RINGS.map(([from]) => oval(from, '')).join('')}<path d="${joints}" /></g>
    ${oval(0.34, 'fill="var(--pz-pave-2)"')}${oval(0.31, 'fill="var(--pz-pave)"')}<path d="${petals}" fill="var(--pz-pave-2)" />${oval(0.045, 'fill="var(--pz-pave-3)"')}
    ${oval(1, 'fill="url(#pz-sunny)"')}
    ${snow('<path d="M-115 548A310 155 0 0 1 505 548Q470 411 195 407T-115 548ZM-60 640Q-20 690 90 700 40 708-20 690T-60 640ZM450 640Q410 690 300 700 350 708 410 690T450 640Z" />')}`;
}

// A low wall to sit on, two places wide, with a wooden seat.
const wall = (x: number, y: number, height: number): string => `${shade(x + 58, y + height + 1, 66, 7)}
  <rect x="${x + 2}" y="${y}" width="112" height="${height}" rx="5" fill="var(--pz-stone-2)" /><path d="M${x + 2} ${n(y + height * 0.62)}h112v${n(height * 0.38 - 5)}q0 5-5 5h-102q-5 0-5-5Z" fill="var(--pz-stone-3)" opacity=".55" />
  <rect x="${x - 2}" y="${y - 6}" width="120" height="13" rx="4" fill="var(--pz-wood-2)" /><rect x="${x - 2}" y="${y - 6}" width="120" height="8" rx="4" fill="var(--pz-wood)" /><path d="M${x + 2} ${y - 3.4}h112" stroke="#fff" stroke-opacity=".3" stroke-width="1.5" stroke-linecap="round" />
  ${snow(`<path d="M${x - 4} ${y - 1}q1-9 12-9h100q11 0 12 9-8 5-16 1-10 6-20 0-10 5-20 0-12 6-26 0-9 5-20 0-12 5-22-1Z" />`)}`;

// Where the path ends, small and far: a gold kettlebell over the water. Drawn around (195, 448) and brought to its place.
const FOUNTAIN = { x: 204, y: 308, size: 0.62 } as const;
const inFountain = (x: number, y: number): [number, number] => [FOUNTAIN.x + (x - 195) * FOUNTAIN.size, FOUNTAIN.y + (y - 448) * FOUNTAIN.size];
const fountain = `<g transform="translate(${FOUNTAIN.x} ${FOUNTAIN.y}) scale(${FOUNTAIN.size}) translate(-195 -448)">
  ${shade(195, 449, 68, 12)}<path d="M139 420v14c0 9 25 16 56 16s56-7 56-16v-14Z" fill="var(--pz-stone-2)" /><path d="M205 436v14c26-1 46-8 46-16v-14Z" fill="var(--pz-stone-3)" opacity=".5" /><ellipse cx="195" cy="420" rx="58" ry="15" fill="var(--pz-stone)" />
  <ellipse cx="195" cy="420" rx="50" ry="11.500" fill="var(--pz-water-2)" /><ellipse cx="195" cy="422" rx="46" ry="9" fill="var(--pz-water)" />
  <path d="M183 420l3-22h18l3 22q-12 5-24 0Z" fill="var(--pz-stone-2)" /><path d="M183 420l3-22h7l-2 24q-5 0-8-2Z" fill="var(--pz-stone)" /><ellipse cx="195" cy="397" rx="17" ry="4.500" fill="var(--pz-stone)" />
  <path d="M185 377c-7-18-3-25 10-25s17 7 10 25" fill="none" stroke="var(--pz-gold-2)" stroke-width="5.500" stroke-linecap="round" /><circle cx="195" cy="382" r="15" fill="var(--pz-gold-2)" /><path d="M181 387a15 15 0 0 1 23-17 17 17 0 0 1-23 17Z" fill="var(--pz-gold)" />
  <path d="M188 376q2-4 6-4" fill="none" stroke="#fff" stroke-opacity=".8" stroke-width="2.500" stroke-linecap="round" /></g>`;

// In the shade of the tree.
const bench = `${shade(304, 339, 74, 8)}
  <path d="M250 276v60M358 276v60M243 336h14M351 336h14" stroke="var(--pz-steel)" stroke-width="5.500" stroke-linecap="round" />
  <rect x="240" y="274" width="128" height="9" rx="4" fill="var(--pz-wood)" /><rect x="240" y="287" width="128" height="8" rx="4" fill="var(--pz-wood-2)" />
  <rect x="236" y="312" width="136" height="9" rx="4" fill="var(--pz-wood-2)" /><rect x="236" y="306" width="136" height="9" rx="4" fill="var(--pz-wood)" /><path d="M241 308.500h126M245 276.500h118" stroke="#fff" stroke-opacity=".32" stroke-width="1.500" stroke-linecap="round" />
  ${snow('<path d="M239 276q3-7 13-6h104q11-1 13 6-11 4-22 0-15 5-28 0-17 5-32 0-13 4-24 0-12 4-24 0Z" />')}`;

// The bars, on their own rubber floor.
const bars = `<path d="M26 322H180q4 0 6 4l12 24q2 5-4 5H12q-6 0-4-5l12-24q2-4 6-4Z" fill="var(--pz-rubber-2)" /><path d="M26 320H180q4 0 6 4l12 24q2 4-4 4H12q-6 0-4-4l12-24q2-4 6-4Z" fill="var(--pz-rubber)" />
  ${shade(104, 337, 78, 7)}
  <g stroke-linecap="round" fill="none"><path d="M34 338V218M174 338V218" stroke="var(--pz-steel)" stroke-width="7.500" /><path d="M32 334V226M172 334V226" stroke="#fff" stroke-opacity=".25" stroke-width="1.800" />
    <path d="M26 339h16M166 339h16" stroke="var(--pz-steel)" stroke-width="5" /><path d="M28 222H180" stroke="var(--pz-inlay)" stroke-width="6.500" /><path d="M32 220.400H176" stroke="#fff" stroke-opacity=".4" stroke-width="1.500" /></g>`;

// ---------- Lights ----------

const LAMPS = [[12, 412], [378, 412]] as const;
const lamp = ([x, y]: readonly [number, number]): string => `${shade(x, y, 14, 3.5)}<path d="M${x} ${y}V158" stroke="var(--pz-steel)" stroke-width="5" stroke-linecap="round" /><path d="M${x - 7} ${y}h14l-3.500-12h-7Z" fill="var(--pz-steel)" />
  <path d="M${x - 7} 157h14l3.500-20h-21Z" fill="var(--pz-lamp)" /><path d="M${x - 12} 137h24q-3-9-12-10-9 1-12 10Z" fill="var(--pz-steel)" /><path d="M${x - 8} 157h16" stroke="var(--pz-steel)" stroke-width="3" stroke-linecap="round" />`;

// One string of lights between the lamps; at Christmas, in colours (plaza.css).
const BULBS = range(13).map((i): [number, number] => { const t = (i + 1) / 14; return [12 + 366 * t, 162 + 120 * t * (1 - t)]; });
const bulbs = `<path d="M12 162Q195 222 378 162" fill="none" stroke="var(--pz-steel)" stroke-width="1.500" />${BULBS.map(([x, y], i) => `<path d="M${n(x)} ${n(y)}v4" stroke="var(--pz-steel)" stroke-width="3.400" /><circle class="pz-bulb-${i % 3}" cx="${n(x)}" cy="${n(y + 7.5)}" r="4.200" fill="var(--pz-lamp)" /><circle cx="${n(x - 1.3)}" cy="${n(y + 6)}" r="1.200" fill="#fff" opacity=".85" />`).join('')}`;

// Wider than what must be seen, for landscape screens.
export const sceneSvg = (view = `0 0 ${SCENE.width} ${SCENE.bottom}`): string => `
  <svg class="pz-scene" viewBox="${view}" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
    <defs>
      <linearGradient id="pz-lawn" x1="0" y1="268" x2="0" y2="760" gradientUnits="userSpaceOnUse"><stop offset="0" style="stop-color:var(--pz-grass)" /><stop offset="1" style="stop-color:var(--pz-grass-2)" /></linearGradient>
      <radialGradient id="pz-sunny" cx=".56" cy=".3" r=".62"><stop offset="0" stop-color="#fff" style="stop-opacity:var(--pz-sunny)" /><stop offset="1" stop-color="#fff" stop-opacity="0" /></radialGradient>
      <radialGradient id="pz-glow"><stop offset="0" stop-color="#ffdf8f" stop-opacity=".75" /><stop offset=".35" stop-color="#ffcf70" stop-opacity=".26" /><stop offset="1" stop-color="#ffcf70" stop-opacity="0" /></radialGradient>
    </defs>
    ${city()}
    <path d="M-900 262Q-640 212-430 250T-90 242Q-30 214 50 234T216 246T420 226T640 220T960 252L1300 240V400H-900Z" fill="var(--pz-far)" />
    ${grove(270, 13, 24, 'var(--pz-grove)', 53)}${grove(280, 9, 17, 'var(--pz-grove-2)', 71)}
    <path d="M-900 284Q100 266 390 276T1300 272V1400H-900Z" fill="url(#pz-lawn)" />
    <path d="M-900 306Q100 288 390 298T1300 296V320Q700 326 390 322T-900 334ZM-900 372Q100 344 390 356T1300 352V398Q700 404 390 396T-900 420ZM-900 640Q200 712 1300 640V700Q200 772-900 706Z" fill="#fff" opacity=".07" />
    ${meadow()}
    ${tree(-120, 352, 0.9)}${tree(-330, 420, 1.15)}${tree(-560, 380, 1)}${tree(520, 372, -1)}${tree(700, 420, -1.15)}${tree(930, 372, -0.95)}
    ${tree(2, 298, -0.8)}${tree(350, 304, 1)}
    ${paving()}${fountain}${bars}${bench}
    ${bulbs}${LAMPS.map(lamp).join('')}
    ${hedge(12, 430, 104, 31)}${hedge(274, 430, 104, 57)}${wall(7, 432, 27)}${wall(267, 432, 27)}
    ${wall(7, 676, 30)}${wall(267, 676, 30)}${hedge(-46, 760, 66, 83)}${hedge(372, 760, 66, 19)}
    <g class="pz-lit">${LAMPS.map(([x, y]) => `<circle cx="${x}" cy="147" r="66" fill="url(#pz-glow)" /><ellipse cx="${x}" cy="${y + 8}" rx="120" ry="38" fill="url(#pz-glow)" />`).join('')}
      ${BULBS.map(([x, y]) => `<circle cx="${n(x)}" cy="${n(y + 7.5)}" r="17" fill="url(#pz-glow)" />`).join('')}<ellipse cx="195" cy="538" rx="250" ry="130" fill="url(#pz-glow)" opacity=".5" /></g>
  </svg>`;

// ---------- What moves ----------

// A drawing of its own with its corner at (x, y), all in units; --k is the pixels per unit.
const piece = (name: string, [x, y, width, height]: readonly number[], markup: string, style = '', size = 1): string =>
  `<svg class="${name}" viewBox="0 0 ${width} ${height}" style="--x:${n(x)};--y:${n(y)};--w:${n(width * size)};--h:${n(height * size)};${style}">${markup}</svg>`;
const air = (name: string, markup: string): string => `<div class="pz-air ${name}" aria-hidden="true">${markup}</div>`;
const wait = (seconds: number, lasts: number): string => `animation-delay:${n(-seconds)}s;animation-duration:${n(lasts)}s`;

const CLOUD = '<path d="M14 44a13 13 0 0 1 2-26 20 20 0 0 1 36-9 16 16 0 0 1 26 9 13 13 0 0 1 6 26Z" fill="var(--pz-cloud)" /><path d="M14 44a13 13 0 0 1-9-20q8 12 26 10 22 8 36-2 16 4 26-6a13 13 0 0 1-9 18Z" fill="var(--pz-cloud-2)" />';

// Fireworks of New Year's Eve: where each one opens, how wide, its two colours and its turn. Behind the city and the trees.
const BOOMS = [
  [92, 128, 62, '#ffd25c', '#fff3c4', 0, 5.2], [292, 112, 70, '#ff6f7d', '#ffd1c9', 1.7, 6.1], [196, 168, 50, '#62dcc0', '#dcfff4', 3.1, 4.7],
  [340, 186, 44, '#ffd25c', '#fff3c4', 4.1, 5.7], [40, 196, 46, '#7db4ff', '#e2efff', 2.4, 6.6], [212, 70, 58, '#ff9ed2', '#ffe3f3', 4.9, 7.3],
] as const;
// Open, around (r, r): sparks that thin out towards the middle, and a shorter ring between them.
function boom(r: number, color: string, light: string): string {
  const ring = (count: number, from: number, to: number, turn: number, stroke: string, width: number): string => range(count).map((i) => {
    const angle = ((i + turn) / count) * Math.PI * 2;
    const on = (at: number): string => `${n(r + Math.cos(angle) * r * at)} ${n(r + Math.sin(angle) * r * at)}`;
    return `<path d="M${on(from)}L${on(to)}" stroke="${stroke}" stroke-width="${width}" /><path d="M${on(to)}h.01" stroke="${light}" stroke-width="${width * 1.7}" />`;
  }).join('');
  return `<g fill="none" stroke-linecap="round">${ring(16, 0.42, 0.94, 0, color, 1.9)}${ring(10, 0.2, 0.56, 0.5, light, 1.3)}</g>`;
}
// Still, for the way in (plaza-view.ts). `view` is that of its scene.
export const boomsSvg = (view: string): string => `<svg class="pz-booms" viewBox="${view}" aria-hidden="true">${BOOMS.slice(0, 5).map(([x, y, r, color, light]) =>
  `<g transform="translate(${x - r * 0.7} ${y + 26 - r * 0.7}) scale(.7)">${boom(r, color, light)}</g>`).join('')}</svg>`;
// Each one goes up as a spark and opens where it stops: two layers in step.
const fireworks = (): string => BOOMS.map(([x, y, r, color, light, turn, lasts]) => `
    ${piece('pz-rocket', [x - 1.5, y, 3, 22], `<path d="M1.5 1.5V20" stroke="${light}" stroke-width="2" stroke-linecap="round" />`, wait(turn, lasts))}
    ${piece('pz-boom', [x - r, y - r, r * 2, r * 2], boom(r, color, light), wait(turn, lasts))}`).join('');

// The sky, behind everything. `isParty`: with the fireworks, which plaza.css only lets off that night.
export function skyAir(isParty = false): string {
  const random = seeded(86);
  const stars = range(70).map((i) => `<circle cx="${n(random() * 1100)}" cy="${n(random() * 420)}" r="${n(0.7 + random() * 1.1)}" ${i % 3 ? 'opacity=".6"' : ''} />`).join('');
  return air('is-sky', `
    ${piece('pz-stars', [-355, -200, 1100, 420], `<g fill="#fff">${stars}</g>`)}
    ${piece('pz-stars is-late', [-300, -170, 1100, 420], `<g fill="#fff">${stars}</g>`)}
    ${piece('pz-sun', [200, 48, 120, 120], '<circle cx="60" cy="60" r="56" fill="var(--pz-orb)" opacity=".18" /><circle cx="60" cy="60" r="42" fill="var(--pz-orb)" opacity=".3" /><circle cx="60" cy="60" r="28" fill="var(--pz-orb)" />')}
    ${piece('pz-moon', [212, 56, 100, 100], '<circle cx="50" cy="50" r="46" fill="#f3efd8" opacity=".1" /><circle cx="50" cy="50" r="27" fill="#f3efd8" /><g fill="#d9d3b8"><circle cx="41" cy="43" r="6" /><circle cx="59" cy="55" r="4.500" /><circle cx="47" cy="63" r="3" /></g>')}
    ${piece('pz-cloud', [20, 72, 98, 48], CLOUD, wait(20, 90))}${piece('pz-cloud', [210, 112, 74, 36], `<g transform="scale(.75)">${CLOUD}</g>`, wait(70, 120))}${piece('pz-cloud', [-260, 40, 98, 48], CLOUD, wait(45, 100))}${piece('pz-cloud', [560, 70, 98, 48], CLOUD, wait(10, 110))}
    ${piece('pz-balloon', [84, 60, 46, 72], `<path d="M23 1C9 1 1 11 1 23c0 13 12 20 15 29h14c3-9 15-16 15-29C45 11 37 1 23 1Z" fill="var(--pz-inlay)" /><path d="M23 1c-7 0-11 10-11 22 0 13 5 20 7 29h8c2-9 7-16 7-29C34 11 30 1 23 1Z" fill="#fff3df" /><path d="M23 1c-3 0-4 10-4 22 0 13 1 20 2 29h4c1-9 2-16 2-29C27 11 26 1 23 1Z" fill="var(--pz-inlay)" />
      <path d="M17 52l2 9M29 52l-2 9" stroke="#6d4b3f" stroke-width="1" /><rect x="17.500" y="60" width="11" height="9" rx="2.500" fill="#a86d3c" />`)}
    ${piece('pz-birds', [40, 136, 60, 24], '<path d="M2 10q6-7 10 0 5-7 10 0M26 18q5-6 8 0 4-6 8 0M40 6q4-5 7 0 4-5 7 0" fill="none" stroke="var(--pz-bird)" stroke-width="1.800" stroke-linecap="round" />')}${isParty ? fireworks() : ''}`);
}

// Between the park and the people: the water.
export const parkAir = (): string => air('is-park', `
    ${range(2).map((i) => piece('pz-ripple', [...inFountain(149, 411), 92, 22], '<ellipse cx="46" cy="11" rx="44" ry="9" fill="none" stroke="#fff" stroke-opacity=".7" stroke-width="2" />', wait(i * 1.3, 2.6), FOUNTAIN.size)).join('')}
    ${range(8).map((i) => piece('pz-drop', [...inFountain(193 + (i % 2 ? 11 : -11), 392), 4, 6], '<ellipse cx="2" cy="3" rx="1.800" ry="2.800" fill="var(--pz-foam)" />', `--to:${i % 2 ? 1 : -1};${wait(i * 0.16, 1.28)}`, FOUNTAIN.size)).join('')}`);

// In front of everyone: butterflies by day, fireflies at night and, at Christmas, the snow.
export function frontAir(isChristmas: boolean): string {
  const random = seeded(2024);
  const flakes = (size: number): string => range(26).map(() => `<circle cx="${n(random() * 400)}" cy="${n(random() * 400)}" r="${n(size * (0.6 + random() * 0.7))}" />`).join('');
  // Two equal halves one over the other: falling by one half is falling for ever.
  const fall = (name: string, size: number): string => {
    const id = `pz-${name}`;
    return `<svg class="pz-fall is-${name}"><defs><pattern id="${id}" width="400" height="400" patternUnits="userSpaceOnUse"><g fill="#fff">${flakes(size)}</g></pattern></defs><rect width="100%" height="100%" fill="url(#${id})" /></svg>`;
  };
  const wing = (fill: string): string => `<g class="pz-wing"><path d="M8 7C3-1-1 2 1 7c1 3 5 3 7 1-4 2-4 7-1 7 2 0 2-4 1-8Z" fill="${fill}" /></g><g class="pz-wing"><path d="M8 7c5-8 9-5 7 0-1 3-5 3-7 1 4 2 4 7 1 7-2 0-2-4-1-8Z" fill="${fill}" /></g><path d="M8 5v8" stroke="#3a2f33" stroke-width="1.400" stroke-linecap="round" />`;
  return air('is-front', `
    ${isChristmas ? '' : piece('pz-fly', [60, 420, 16, 16], wing('var(--pz-bloom-2)'), wait(3, 19)) + piece('pz-fly', [300, 610, 16, 16], wing('var(--pz-bloom-4)'), `animation-direction:reverse;${wait(9, 23)}`)}
    ${range(12).map((i) => piece('pz-spark', [10 + random() * 370, 400 + random() * 320, 14, 14], '<circle cx="7" cy="7" r="7" fill="#ffe27a" opacity=".25" /><circle cx="7" cy="7" r="2.200" fill="#fff3b0" />', wait(i * 0.9, 5 + random() * 4))).join('')}`)
    + (isChristmas ? `<div class="pz-snow" aria-hidden="true">${fall('far', 1.3)}${fall('near', 2.4)}</div>` : '');
}
