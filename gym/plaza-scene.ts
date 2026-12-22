// The park of the plaza, without its people: a still drawing (`sceneSvg`) and, over and under it, small layers that move
// on their own (`skyAir`, `parkAir`, `frontAir`). Each of those is a separate element that only changes transform or
// opacity, so the big drawing is never painted again. Colours, and what shows at each hour, live in plaza.css.

// What must always be in sight, in units of the scene, 390 wide; around it, only sky and grass.
// `sky` is where the sun and the pennants start: seen too before anything is drawn larger than life.
export const SCENE = { width: 390, sky: 70, top: 240, bottom: 748 } as const;

const n = (value: number): string => String(Math.round(value * 10) / 10);
const range = (count: number): number[] => Array.from({ length: count }, (_, i) => i);
// Always the same park: a small generator with a fixed seed.
const seeded = (seed: number) => (): number => (seed = (seed * 48271) % 2147483647) / 2147483647;

// ---------- Behind ----------

// Two rows of buildings, wider than any screen. Their windows light up at night.
function city(): string {
  const random = seeded(4711);
  const row = (base: number, low: number, high: number, fill: string, withWindows: boolean): string => {
    let walls = '';
    let windows = '';
    for (let x = -900; x < 1300;) {
      const width = 20 + Math.floor(random() * 22);
      const top = base - low - random() * (high - low);
      const peak = random();
      walls += `M${x} ${base}V${n(top)}${peak > 0.8 ? `l${width / 2}-10l${width / 2} 10` : peak > 0.6 ? `h${width / 2 - 1}v-13h2v13h${width / 2 - 1}` : `h${width}`}V${base}Z`;
      if (withWindows && x > -300 && x < 700) {
        for (let y = top + 7; y < base - 8; y += 9) for (let at = x + 5; at < x + width - 6; at += 7) if (random() > 0.5) windows += `M${n(at)} ${n(y)}h3v4h-3Z`;
      }
      x += width + (random() > 0.75 ? 8 : 0);
    }
    return `<path d="${walls}" fill="${fill}" />${windows && `<path d="${windows}" fill="var(--pz-window)" />`}`;
  };
  return row(300, 70, 138, 'var(--pz-city-2)', false) + row(300, 34, 96, 'var(--pz-city)', true);
}

const shade = (x: number, y: number, rx: number, ry = rx * 0.22): string => `<ellipse cx="${x}" cy="${y}" rx="${n(rx)}" ry="${n(ry)}" fill="var(--pz-shade)" />`;
const snow = (markup: string): string => `<g class="pz-snowy" fill="#fff">${markup}</g>`;

// A round tree, lit from the left.
const tree = (x: number, y: number, size: number): string => `${shade(x + 8 * size, y, 46 * size)}<g transform="translate(${x} ${y}) scale(${size})">
  <path d="M-8 1q5-46-1-94H8q-4 46 3 94Z" fill="var(--pz-trunk)" /><path d="M1-60l20-26M-2-72l-18-20" stroke="var(--pz-trunk)" stroke-width="5" stroke-linecap="round" />
  <path d="M-59-110a32 32 0 0 1 22-50 40 40 0 0 1 72-6 34 34 0 0 1 20 60 34 34 0 0 1-50 17 36 36 0 0 1-64-21Z" fill="var(--pz-leaf)" />
  <path d="M-52-116a27 27 0 0 1 22-38 34 34 0 0 1 60-7 27 27 0 0 1 11 44 30 30 0 0 1-42 8 32 32 0 0 1-51-7Z" fill="var(--pz-leaf-2)" />
  <path d="M-44-130a18 18 0 0 1 20-22 24 24 0 0 1 38-9 18 18 0 0 1-8 28 28 28 0 0 1-26 3 20 20 0 0 1-24 0Z" fill="var(--pz-leaf-3)" />
  ${snow('<path d="M-46-139a20 20 0 0 1 21-18 34 34 0 0 1 54-6 24 24 0 0 1 19 19q-14 6-23-3-13 10-26 0-10 10-22 2-9 10-23 6Z" />')}</g>`;

const fir = (x: number, y: number, size: number): string => `${shade(x + 5 * size, y, 32 * size)}<g transform="translate(${x} ${y}) scale(${size})">
  <path d="M-5 0v-18H5V0Z" fill="var(--pz-trunk)" /><path d="M-36-14 0-66 36-14Q0-4-36-14ZM-29-46 0-94 29-46Q0-36-29-46ZM-21-76 0-120 21-76Q0-67-21-76Z" fill="var(--pz-fir)" />
  <path d="M-36-14 0-66 4-9Q-18-8-36-14ZM-29-46 0-94 3-41Q-14-41-29-46ZM-21-76 0-120 2-71Q-12-71-21-76Z" fill="var(--pz-leaf)" />
  ${snow('<path d="M0-120 11-97q-6 5-11 0-6 5-11 0ZM-29-46l10-17q6 7 12 1 7 8 14 0 6 6 12-1l10 17q-29 10-58 0Z" opacity=".95" />')}</g>`;

const COLOURS = ['var(--pz-bloom-1)', 'var(--pz-bloom-2)', 'var(--pz-bloom-3)', 'var(--pz-bloom-4)'];

// A strip of bushes in flower, `width` long, growing up from `y`.
function hedge(x: number, y: number, width: number, seed: number): string {
  const random = seeded(seed);
  const bumps = (height: number, fill: string, step: number): string =>
    `<path d="${range(Math.floor(width / step)).map((i) => { const r = height * (0.85 + random() * 0.3); return `M${n(x + i * step - 2)} ${y}a${n(step * 0.7)} ${n(r)} 0 0 1 ${n(step * 1.4)} 0Z`; }).join('')}" fill="${fill}" />`;
  const blooms = range(Math.floor(width / 7)).map((i) => `<circle cx="${n(x + 5 + i * 7 + random() * 3)}" cy="${n(y - 5 - random() * 12)}" r="${n(2 + random() * 1.2)}" fill="${COLOURS[Math.floor(random() * COLOURS.length)]}" />`).join('');
  return bumps(21, 'var(--pz-leaf)', 17) + bumps(14, 'var(--pz-leaf-2)', 13) + blooms;
}

// Flowers and blades of grass all over the lawn, but not on the paving nor under who sleeps.
function meadow(): string {
  const random = seeded(977);
  let blades = '';
  let flowers = '';
  for (let i = 0; i < 420; i++) {
    const x = -500 + random() * 1390;
    const y = 330 + random() * 470;
    const size = 0.6 + (y - 330) / 600;
    if (((x - 195) / 236) ** 2 + ((y - 558) / 128) ** 2 < 1 || Math.abs(y - 548) < 34 || (y > 690 && y < 745 && x > -10 && x < 400)) continue;
    if (random() > 0.3) blades += `M${n(x)} ${n(y)}q${n(-1 * size)}${n(-5 * size)} ${n(-3 * size)}${n(-7 * size)}M${n(x)} ${n(y)}v${n(-9 * size)}M${n(x)} ${n(y)}q${n(size)}${n(-5 * size)} ${n(3 * size)}${n(-7 * size)}`;
    else flowers += `<circle cx="${n(x)}" cy="${n(y)}" r="${n(2.1 * size)}" fill="${COLOURS[Math.floor(random() * COLOURS.length)]}" /><circle cx="${n(x)}" cy="${n(y)}" r="${n(0.8 * size)}" fill="#fff6d8" />`;
  }
  return `<path d="${blades}" fill="none" stroke="var(--pz-blade)" stroke-width="1.3" stroke-linecap="round" />${flowers}`;
}

// ---------- The square ----------

const HEART = 'M0 54C-74 10-72-46-34-46-14-46-3-34 0-24 3-34 14-46 34-46 72-46 74 10 0 54Z';

// Rings of slabs in perspective and, in the middle, a heart with a dumbbell cut out of it.
function paving(): string {
  const [cx, cy] = [195, 555];
  const on = (angle: number, r: number): string => `${n(cx + Math.cos(angle) * 208 * r)} ${n(cy + Math.sin(angle) * 105 * r)}`;
  const ring = (from: number, to: number, slabs: number, fill: string): string => {
    const step = (Math.PI * 2) / slabs;
    const d = range(slabs / 2).map((i) => {
      const [a, b] = [i * 2 * step, (i * 2 + 1) * step];
      return `M${on(a, from)}L${on(a, to)}A${n(208 * to)} ${n(105 * to)} 0 0 1 ${on(b, to)}L${on(b, from)}A${n(208 * from)} ${n(105 * from)} 0 0 0 ${on(a, from)}Z`;
    }).join('');
    return `<path d="${d}" fill="${fill}" />`;
  };
  const oval = (r: number, attrs: string): string => `<ellipse cx="${cx}" cy="${cy}" rx="${n(208 * r)}" ry="${n(105 * r)}" ${attrs} />`;
  return `
    <path d="M-900 528Q-200 520 195 526T1300 528V572Q600 584 195 580T-900 572Z" fill="var(--pz-pave-3)" /><path d="M-900 528Q-200 520 195 526T1300 528V566Q600 578 195 574T-900 566Z" fill="var(--pz-pave)" />
    <ellipse cx="${cx}" cy="${cy + 9}" rx="216" ry="111" fill="var(--pz-pave-3)" />${oval(1.04, 'fill="var(--pz-stone)"')}${oval(1, 'fill="var(--pz-pave)"')}
    ${ring(0.8, 0.97, 44, 'var(--pz-pave-2)')}${ring(0.61, 0.78, 32, 'var(--pz-pave-2)')}
    ${oval(0.79, 'fill="none" stroke="var(--pz-pave-3)" stroke-width="2"')}${oval(0.6, 'fill="none" stroke="var(--pz-pave-3)" stroke-width="2"')}
    ${oval(0.54, 'fill="var(--pz-inlay)"')}${oval(0.5, 'fill="none" stroke="var(--pz-pave)" stroke-width="2.5"')}
    <g transform="translate(${cx} ${cy + 1}) scale(1.12 .74)"><path d="${HEART}" transform="translate(0 6)" fill="var(--pz-pave-3)" /><path d="${HEART}" fill="var(--pz-pave)" />
      <g transform="translate(0 -8) rotate(-16)" fill="var(--pz-inlay)"><rect x="-24" y="-5" width="48" height="10" /><rect x="-34" y="-20" width="13" height="40" rx="4.500" /><rect x="21" y="-20" width="13" height="40" rx="4.500" />
        <rect x="-44" y="-13" width="8" height="26" rx="3.500" /><rect x="36" y="-13" width="8" height="26" rx="3.500" /></g></g>
    ${snow('<path d="M6 600q26-14 46 4 20 12 34 26-52-6-80-30ZM300 634q30-8 48-26 18-8 34-6-22 28-82 32Z" opacity=".8" />')}`;
}

// A low wall for two, with its flower bed behind.
const wall = (x: number, y: number, height: number): string => {
  const joints = `M${x + 27} ${y + 7}v${height * 0.45}M${x + 81} ${y + 7}v${height * 0.45}M${x + 54} ${y + 7 + height * 0.45}V${y + height}M${x + 2} ${n(y + 7 + height * 0.45)}h104`;
  return `${shade(x + 54, y + height, 60, 6)}<rect x="${x}" y="${y}" width="108" height="${height}" rx="4" fill="var(--pz-stone-2)" /><path d="${joints}" stroke="var(--pz-stone-3)" stroke-width="1.5" />
    <rect x="${x - 4}" y="${y - 4}" width="116" height="11" rx="4" fill="var(--pz-stone)" /><path d="M${x} ${y - 2.5}h108" stroke="#fff" stroke-opacity=".45" stroke-width="1.6" stroke-linecap="round" />
    ${snow(`<path d="M${x - 5} ${y - 1}q2-7 12-7h94q11 0 12 7-8 5-15 1-9 6-18 0-10 5-20 0-12 6-24 0-9 5-18 0-12 5-23-1Z" />`)}`;
};

// In the middle of the back: a gold kettlebell over the water.
const fountain = `
  ${shade(195, 448, 64, 12)}<path d="M139 420v14c0 9 25 16 56 16s56-7 56-16v-14Z" fill="var(--pz-stone-2)" /><ellipse cx="195" cy="420" rx="58" ry="15" fill="var(--pz-stone)" />
  <ellipse cx="195" cy="420" rx="50" ry="11.500" fill="var(--pz-water-2)" /><ellipse cx="195" cy="422" rx="46" ry="9" fill="var(--pz-water)" />
  <path d="M183 420l3-22h18l3 22q-12 5-24 0Z" fill="var(--pz-stone-2)" /><path d="M183 420l3-22h7l-2 24q-5 0-8-2Z" fill="var(--pz-stone)" /><ellipse cx="195" cy="397" rx="17" ry="4.500" fill="var(--pz-stone)" />
  <path d="M185 377c-7-18-3-25 10-25s17 7 10 25" fill="none" stroke="var(--pz-gold-2)" stroke-width="5.500" stroke-linecap="round" /><circle cx="195" cy="382" r="15" fill="var(--pz-gold-2)" /><path d="M181 387a15 15 0 0 1 23-17 17 17 0 0 1-23 17Z" fill="var(--pz-gold)" />
  <path d="M188 376q2-4 6-4" fill="none" stroke="#fff" stroke-opacity=".8" stroke-width="2.500" stroke-linecap="round" />`;

const bench = `${shade(300, 377, 72, 8)}
  <path d="M245 318v56M355 318v56M239 375h12M349 375h12" stroke="var(--pz-steel)" stroke-width="6" stroke-linecap="round" />
  <rect x="232" y="313" width="136" height="9" rx="4" fill="var(--pz-wood)" /><rect x="232" y="325" width="136" height="9" rx="4" fill="var(--pz-wood-2)" /><rect x="232" y="337" width="136" height="7" rx="3.500" fill="var(--pz-wood-2)" />
  <rect x="228" y="346" width="144" height="11" rx="5" fill="var(--pz-wood)" /><path d="M233 348h134" stroke="#fff" stroke-opacity=".35" stroke-width="1.600" stroke-linecap="round" />
  ${snow('<path d="M231 315q4-7 14-6h110q12-1 14 6-12 4-24 0-16 5-30 0-18 5-34 0-14 4-26 0-12 4-24 0Z" />')}`;

// The bars, on their own rubber floor.
const bars = `<path d="M14 372h188l16 26H-4Z" fill="var(--pz-rubber)" /><path d="M14 372h188l3 5H11Z" fill="#fff" opacity=".12" />
  <g stroke-linecap="round"><path d="M30 388V254M182 388V254" stroke="var(--pz-steel)" stroke-width="8" /><path d="M28 384V262M180 384V262" stroke="#fff" stroke-opacity=".28" stroke-width="2" />
    <path d="M30 330h-15v58M182 330h15v58" fill="none" stroke="var(--pz-steel)" stroke-width="5" /><path d="M26 260H186" stroke="var(--pz-inlay)" stroke-width="7" /><path d="M30 258H182" stroke="#fff" stroke-opacity=".4" stroke-width="1.600" /></g>
  <path d="M26 344h8M178 344h8" stroke="var(--pz-gold)" stroke-width="6" />`;

// ---------- Lights ----------

const LAMPS = [[8, 456], [382, 456]] as const;
const lamp = ([x, y]: readonly [number, number]): string => `${shade(x, y, 16, 4)}<path d="M${x} ${y}V176" stroke="var(--pz-steel)" stroke-width="6" stroke-linecap="round" /><path d="M${x - 8} ${y}h16l-4-13h-8Z" fill="var(--pz-steel)" />
  <path d="M${x - 11} 176h22l-4-22h-14Z" fill="var(--pz-lamp)" /><path d="M${x - 11} 154h22l-6-8h-10Z" fill="var(--pz-steel)" />`;

// A string between the lamps, and what hangs from it every so often.
const along = (t: number, sag: number, y = 184): [number, number] => [8 + 374 * t, y + 4 * sag * t * (1 - t)];
const string = (sag: number, y = 184): string => `<path d="M8 ${y}Q195 ${y + sag * 2} 382 ${y}" fill="none" stroke="var(--pz-steel)" stroke-width="1.500" />`;
const pennants = string(26) + range(17).map((i) => {
  const [x, y] = along((i + 1) / 18, 26);
  return `<path d="M${n(x - 7)} ${n(y - 0.5)}h14l-7 14Z" fill="${COLOURS[i % 4]}" />`;
}).join('');
const BULBS = range(13).map((i) => along((i + 1) / 14, 40, 190));
const bulbs = string(40, 190) + BULBS.map(([x, y]) => `<path d="M${n(x)} ${n(y)}v4" stroke="var(--pz-steel)" stroke-width="3" /><circle cx="${n(x)}" cy="${n(y + 7)}" r="3.800" fill="var(--pz-lamp)" />`).join('');

const mat = (x: number, fill: string): string => `<g transform="translate(${x} 724)">${shade(0, 9, 62, 7)}<path d="M-53-10H53L61 9H-61Z" fill="${fill}" /><path d="M-48-7H48L54 6H-54Z" fill="none" stroke="#fff" stroke-opacity=".4" stroke-width="1.500" /></g>`;

// Wider than what must be seen, for landscape screens.
export const sceneSvg = (view = `0 0 ${SCENE.width} ${SCENE.bottom}`): string => `
  <svg class="pz-scene" viewBox="${view}" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
    <defs>
      <linearGradient id="pz-lawn" x1="0" y1="300" x2="0" y2="760" gradientUnits="userSpaceOnUse"><stop offset="0" style="stop-color:var(--pz-grass)" /><stop offset="1" style="stop-color:var(--pz-grass-2)" /></linearGradient>
      <radialGradient id="pz-glow"><stop offset="0" stop-color="#ffdf8f" stop-opacity=".75" /><stop offset=".35" stop-color="#ffcf70" stop-opacity=".26" /><stop offset="1" stop-color="#ffcf70" stop-opacity="0" /></radialGradient>
    </defs>
    ${city()}
    <path d="M-900 292Q-640 236-430 280T-90 270Q-40 256 20 276T210 262T420 270T640 248T960 284L1300 276V420H-900Z" fill="var(--pz-far)" />
    ${fir(-190, 316, 0.6)}${fir(-62, 312, 0.5)}${fir(12, 312, 0.42)}${fir(208, 304, 0.4)}${fir(228, 308, 0.5)}${fir(430, 312, 0.55)}${fir(600, 306, 0.6)}
    <path d="M-900 318Q100 288 390 312T1300 306V1400H-900Z" fill="url(#pz-lawn)" />
    <path d="M-900 352Q100 322 390 344T1300 340V372Q700 376 390 378T-900 392ZM-900 440Q100 400 390 420T1300 416V470Q700 466 390 476T-900 500ZM-900 636Q200 700 1300 636V690Q200 756-900 700Z" fill="#fff" opacity=".06" />
    ${snow('<path d="M-900 318Q100 288 390 312T1300 306V346Q980 336 700 352T330 340Q200 352 90 338T-900 364Z" opacity=".85" /><path d="M-900 780Q-300 690 0 762T230 758T480 752T1300 740V1400H-900Z" opacity=".85" />')}
    ${meadow()}
    ${tree(-120, 380, 0.9)}${fir(-215, 420, 1.1)}${tree(-330, 440, 1.15)}${tree(520, 400, 1)}${fir(620, 400, 1)}${tree(740, 380, 0.9)}
    ${pennants}${tree(362, 350, 0.98)}${bars}${bench}
    ${paving()}${fountain}
    ${bulbs}${LAMPS.map(lamp).join('')}
    ${hedge(16, 464, 100, 31)}${hedge(272, 464, 100, 57)}${wall(13, 466, 28)}${wall(269, 466, 28)}
    ${wall(13, 620, 33)}${wall(269, 620, 33)}${hedge(14, 660, 104, 83)}${hedge(272, 660, 104, 19)}
    ${mat(66, 'var(--pz-mat-1)')}${mat(195, 'var(--pz-mat-2)')}${mat(324, 'var(--pz-mat-3)')}
    <g class="pz-lit">${LAMPS.map(([x]) => `<circle cx="${x}" cy="166" r="70" fill="url(#pz-glow)" /><ellipse cx="${x}" cy="462" rx="110" ry="40" fill="url(#pz-glow)" />`).join('')}
      ${BULBS.map(([x, y]) => `<circle cx="${n(x)}" cy="${n(y + 7)}" r="17" fill="url(#pz-glow)" />`).join('')}<ellipse cx="195" cy="552" rx="230" ry="110" fill="url(#pz-glow)" opacity=".55" /></g>
  </svg>`;

// ---------- What moves ----------

// A drawing of its own with its corner at (x, y), all in units; --k is the pixels per unit.
const piece = (name: string, [x, y, width, height]: readonly number[], markup: string, style = ''): string =>
  `<svg class="${name}" viewBox="0 0 ${width} ${height}" style="--x:${n(x)};--y:${n(y)};--w:${width};--h:${height};${style}">${markup}</svg>`;
const air = (name: string, markup: string): string => `<div class="pz-air ${name}" aria-hidden="true">${markup}</div>`;
const wait = (seconds: number, lasts: number): string => `animation-delay:${n(-seconds)}s;animation-duration:${n(lasts)}s`;

const CLOUD = '<path d="M14 44a13 13 0 0 1 2-26 20 20 0 0 1 36-9 16 16 0 0 1 26 9 13 13 0 0 1 6 26Z" fill="var(--pz-cloud)" /><path d="M14 44a13 13 0 0 1-9-20q8 12 26 10 22 8 36-2 16 4 26-6a13 13 0 0 1-9 18Z" fill="var(--pz-cloud-2)" />';

// The sky, behind everything.
export function skyAir(): string {
  const random = seeded(86);
  const stars = range(70).map((i) => `<circle cx="${n(random() * 1100)}" cy="${n(random() * 420)}" r="${n(0.7 + random() * 1.1)}" ${i % 3 ? 'opacity=".6"' : ''} />`).join('');
  return air('is-sky', `
    ${piece('pz-stars', [-355, -200, 1100, 420], `<g fill="#fff">${stars}</g>`)}
    ${piece('pz-stars is-late', [-300, -170, 1100, 420], `<g fill="#fff">${stars}</g>`)}
    ${piece('pz-sun', [246, 62, 120, 120], '<circle cx="60" cy="60" r="56" fill="var(--pz-orb)" opacity=".18" /><circle cx="60" cy="60" r="42" fill="var(--pz-orb)" opacity=".3" /><circle cx="60" cy="60" r="28" fill="var(--pz-orb)" />')}
    ${piece('pz-moon', [256, 72, 100, 100], '<circle cx="50" cy="50" r="46" fill="#f3efd8" opacity=".1" /><circle cx="50" cy="50" r="27" fill="#f3efd8" /><g fill="#d9d3b8"><circle cx="41" cy="43" r="6" /><circle cx="59" cy="55" r="4.500" /><circle cx="47" cy="63" r="3" /></g>')}
    ${piece('pz-cloud', [20, 84, 98, 48], CLOUD, wait(20, 90))}${piece('pz-cloud', [210, 128, 74, 36], `<g transform="scale(.75)">${CLOUD}</g>`, wait(70, 120))}${piece('pz-cloud', [-260, 40, 98, 48], CLOUD, wait(45, 100))}${piece('pz-cloud', [560, 70, 98, 48], CLOUD, wait(10, 110))}
    ${piece('pz-balloon', [112, 66, 46, 72], `<path d="M23 1C9 1 1 11 1 23c0 13 12 20 15 29h14c3-9 15-16 15-29C45 11 37 1 23 1Z" fill="var(--pz-inlay)" /><path d="M23 1c-7 0-11 10-11 22 0 13 5 20 7 29h8c2-9 7-16 7-29C34 11 30 1 23 1Z" fill="#fff3df" /><path d="M23 1c-3 0-4 10-4 22 0 13 1 20 2 29h4c1-9 2-16 2-29C27 11 26 1 23 1Z" fill="var(--pz-inlay)" />
      <path d="M17 52l2 9M29 52l-2 9" stroke="#6d4b3f" stroke-width="1" /><rect x="17.500" y="60" width="11" height="9" rx="2.500" fill="#a86d3c" />`)}
    ${piece('pz-birds', [40, 150, 60, 24], '<path d="M2 10q6-7 10 0 5-7 10 0M26 18q5-6 8 0 4-6 8 0M40 6q4-5 7 0 4-5 7 0" fill="none" stroke="var(--pz-bird)" stroke-width="1.800" stroke-linecap="round" />')}`);
}

// Between the park and the people: the water.
export const parkAir = (): string => air('is-park', `
    ${range(2).map((i) => piece('pz-ripple', [149, 411, 92, 22], '<ellipse cx="46" cy="11" rx="44" ry="9" fill="none" stroke="#fff" stroke-opacity=".7" stroke-width="1.500" />', wait(i * 1.3, 2.6))).join('')}
    ${range(8).map((i) => piece('pz-drop', [193 + (i % 2 ? 11 : -11), 392, 4, 6], '<ellipse cx="2" cy="3" rx="1.800" ry="2.800" fill="var(--pz-foam)" />', `--to:${i % 2 ? 1 : -1};${wait(i * 0.16, 1.28)}`)).join('')}`);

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
