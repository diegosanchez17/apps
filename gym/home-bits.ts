// The strokes every room is drawn with (home-art.ts and the three home-*.ts files with the rooms): flat shapes, the light
// they share and the things that turn up in several.

export const n = (value: number): number => Number(value.toFixed(2));
export const range = (count: number, draw: (i: number) => string): string => Array.from({ length: count }, (_, i) => draw(i)).join('');
export const r = (x: number, y: number, w: number, h: number, fill: string, rx = 0, more = ''): string => `<rect x="${n(x)}" y="${n(y)}" width="${n(w)}" height="${n(h)}" rx="${n(rx)}" fill="${fill}" ${more}/>`;
export const p = (d: string, fill: string, more = ''): string => `<path d="${d}" fill="${fill}" ${more}/>`;
export const line = (d: string, stroke: string, w = 2, more = ''): string => `<path d="${d}" fill="none" stroke="${stroke}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" ${more}/>`;
export const oval = (x: number, y: number, rx: number, ry: number, fill: string, more = ''): string => `<ellipse cx="${n(x)}" cy="${n(y)}" rx="${n(rx)}" ry="${n(ry)}" fill="${fill}" ${more}/>`;
export const disc = (x: number, y: number, radius: number, fill: string, more = ''): string => `<circle cx="${n(x)}" cy="${n(y)}" r="${n(radius)}" fill="${fill}" ${more}/>`;

// ---------- Light ----------

// It comes from the left, as on the Minimi: a gleam there and a soft shade on the other side.
export const gleam = (d: string, opacity = 0.3): string => p(d, '#fff', `opacity="${opacity}"`);
export const shade = (d: string, opacity = 0.14): string => p(d, '#0b1020', `opacity="${opacity}"`);
// The strip in shade, following the corners when they are very round.
const shadow = (right: number, y: number, h: number, w: number, rx: number): string =>
  rx <= 4 ? r(right - w, y, w, h, '#0b1020', Math.min(rx, w / 2), 'opacity=".13"')
    : shade(`M${n(right - rx)} ${n(y)}a${n(rx)} ${n(rx)} 0 0 1 ${n(rx)} ${n(rx)}V${n(y + h - rx)}a${n(rx)} ${n(rx)} 0 0 1 ${n(-rx)} ${n(rx)}Q${n(right - w)} ${n(y + h)} ${n(right - w)} ${n(y + h - rx)}V${n(y + rx)}Q${n(right - w)} ${n(y)} ${n(right - rx)} ${n(y)}Z`, 0.13);
// A box of a piece of furniture: lit along the top, in shade on the right.
export const solid = (x: number, y: number, w: number, h: number, fill: string, rx = 2): string =>
  r(x, y, w, h, fill, rx) + shadow(x + w, y, h, Math.min(w * 0.18, 8), Math.min(rx, w / 2, h / 2)) + r(x + Math.max(rx, 1), y + 0.8, w - Math.max(rx, 1) * 2, Math.min(2.4, h * 0.22), '#fff', 1, 'opacity=".32"');
// On the floor, darker right under the thing.
export const contact = (x: number, rx: number, y = 208): string => oval(x, y, rx, 5.5, '#0b1020', 'opacity=".16"') + oval(x, y - 1, rx * 0.78, 3.4, '#0b1020', 'opacity=".2"');
// Over the wall and the floor and under the furniture: clear around the Minimi, darker into the corners.
export const air = (uid: string, warm = '#fff6dc', dark = '#0b1020', depth = 0.24): string =>
  `<defs><radialGradient id="${uid}a" cx=".62" cy=".5" r=".72"><stop offset="0" stop-color="${warm}" stop-opacity=".24"/><stop offset=".48" stop-color="${warm}" stop-opacity="0"/><stop offset=".5" stop-color="${dark}" stop-opacity="0"/><stop offset="1" stop-color="${dark}" stop-opacity="${depth}"/></radialGradient></defs>${r(0, -40, 640, 290, `url(#${uid}a)`, 0, 'class="hm-air"')}`;
// What only the room of 290 has: the tall one (home-tall.ts) has a ceiling of its own, higher up.
export const short = (art: string): string => `<g class="hm-short">${art}</g>`;
// What comes in through a window and lies on the floor.
export const beam = (x: number, w: number, color = '#fff3c4', opacity = 0.3): string => p(`M${x} 204h${w}l${n(w * 0.28)} 46H${n(x - w * 0.28)}Z`, color, `opacity="${opacity}"`);

// ---------- Floors ----------

export const far = (x: number, y: number): number => Math.round(400 + (x - 400) * (1 + (0.35 * (y - 204)) / 46));
// Floor lines running towards the viewer.
export const seams = (color: string, step = 40, w = 1.5): string => line(range(Math.floor(640 / step) + 1, (i) => `M${i * step} 204L${far(i * step, 250)} 250`), color, w);
// Boards of two tones, each cut at a different point.
export const boards = (base: string, other: string, seam: string): string =>
  r(0, 204, 640, 46, base) + p(range(16, (i) => (i % 3 === 1 ? `M${i * 40} 204h40L${far(i * 40 + 40, 250)} 250H${far(i * 40, 250)}Z` : '')), other) + seams(seam)
  + line(range(16, (i) => { const y = 210 + ((i * 17) % 34); return `M${far(i * 40, y)} ${y}H${far(i * 40 + 40, y)}`; }), seam, 1.5);
// Slabs in rows, wider the nearer they are.
export const slabs = (base: string, joint: string, step = 56): string =>
  r(0, 204, 640, 46, base) + line('M-10 215H650M-10 230H650', joint, 1.5)
  + line(range(Math.ceil(640 / step) + 1, (i) => { const x = i * step; const half = x + step / 2; return `M${far(x, 204)} 204L${far(x, 215)} 215M${far(half, 215)} 215L${far(half, 230)} 230M${far(x, 230)} 230L${far(x, 250)} 250`; }), joint, 1.5);
// The same floors on this side of the room, for the tall one: from 249 down to 620, wider the nearer they are.
const NEAR = 620;
export const boardsOn = (base: string, other: string, seam: string): string =>
  r(-700, 249, 2200, NEAR - 249, base) + p(range(16, (i) => (i % 3 === 1 ? `M${far(i * 40, 249)} 249H${far(i * 40 + 40, 249)}L${far(i * 40 + 40, NEAR)} ${NEAR}H${far(i * 40, NEAR)}Z` : '')), other) + seamsOn(seam, 40, 2)
  + line(range(16, (i) => { const y = 262 + ((i * 53) % 170); return `M${far(i * 40, y)} ${y}H${far(i * 40 + 40, y)}`; }), seam, 2);
export const seamsOn = (color: string, step = 40, w = 1.8): string => line(range(Math.floor(640 / step) + 1, (i) => `M${far(i * step, 249)} 249L${far(i * step, NEAR)} ${NEAR}`), color, w);
export const rowsOn = (color: string, w = 1.8): string => line('M-700 254H1500M-700 290H1500M-700 342H1500M-700 420H1500M-700 530H1500', color, w);
export const slabsOn = (base: string, joint: string, step = 56): string => {
  const rows = [249, 254, 290, 342, 420, 530];
  return r(-700, 249, 2200, NEAR - 249, base) + rowsOn(joint)
    + line(range(Math.ceil(640 / step) + 1, (i) => rows.slice(0, -1).map((y, k) => { const x = i * step + (k % 2 ? step / 2 : 0); return `M${far(x, y)} ${y}L${far(x, rows[k + 1])} ${rows[k + 1]}`; }).join('')), joint, 1.8);
};
// A round rug with its thickness; the colours go from the edge inwards.
export const rug = (colors: readonly string[], fringe = '', x = 400, rx = 106): string =>
  oval(x, 238.5, rx + 3, 14, '#0b1020', 'opacity=".2"') + (fringe && line(range(29, (i) => { const a = (Math.PI * i) / 28; return `M${n(x + Math.cos(a) * rx)} ${n(235.5 + Math.sin(a) * 13)}L${n(x + Math.cos(a) * (rx + 6))} ${n(236 + Math.sin(a) * 15.6)}`; }), fringe, 1.6))
  + oval(x, 237, rx, 13.5, colors[0], 'style="filter:brightness(.8)"') + colors.map((color, i) => oval(x, 235, rx * (1 - i * 0.14), 13.2 * (1 - i * 0.15), color)).join('') + `<path d="M${x - rx + 8} 232.500Q${x - rx * 0.6} 223.500 ${x} 223.200" fill="none" stroke="#fff" stroke-width="1.4" stroke-linecap="round" opacity=".35"/>`;

// ---------- Things ----------

export const dumbbell = (x: number, y: number, size: number, plate: string, bar: string): string =>
  `<g transform="translate(${x} ${y}) scale(${size})">${r(-15, -3, 30, 6, bar, 2)}${r(-22, -11, 9, 22, plate, 3)}${r(13, -11, 9, 22, plate, 3)}${r(-27, -7, 6, 14, plate, 2.5)}${r(21, -7, 6, 14, plate, 2.5)}${r(-20, -8, 2, 13, '#ffffff66', 1)}${r(15, -8, 2, 13, '#ffffff66', 1)}</g>`;
export const kettle = (x: number, y: number, size: number, fill: string, light: string): string =>
  `<g transform="translate(${x} ${y}) scale(${size})">${line('M-9-20C-13-38 13-38 9-20', fill, 5)}${p('M-16-9a16 15 0 0 1 32 0q0 6-5 9h-22q-5-3-5-9Z', fill)}${shade('M6-22.500a16 15 0 0 1 10 13.500q0 6-5 9h-7q7-9 2-22.500Z', 0.2)}${line('M-11-12q2-7 8-8', light, 2.5)}</g>`;
export const leaf = (x: number, y: number, turn: number, size: number, fill: string, vein = '#2c7550'): string =>
  `<g transform="translate(${x} ${y}) rotate(${turn}) scale(${size})">${p('M0 0q-15-16 0-42 15 26 0 42Z', fill)}${gleam('M0 0q-15-16 0-42-5 24 0 42Z', 0.16)}${line('M0 0v-32', vein, 1.2)}</g>`;
export const books = (x: number, y: number, ...spines: readonly (readonly [w: number, h: number, fill: string])[]): string => {
  let at = x;
  return spines.map(([w, h, fill]) => { const art = r(at, y - h, w, h, fill, 1) + r(at + 1.4, y - h + 3, w - 2.8, 2, '#fff', 0.5, 'opacity=".5"') + r(at + w - 1.6, y - h, 1.6, h, '#0b1020', 0.5, 'opacity=".16"'); at += w + 0.8; return art; }).join('');
};
// Stirs now and then from where it hangs, one thing after another (home.css): the clothes, so that a touch is tried on them.
let turn = 0;
export const sway = (art: string): string => `<g class="hm-sway" style="animation-delay:${2400 + (turn++ % 4) * 160}ms">${art}</g>`;
// The same for what is drawn in the pixels of its room, hanging from (x, y).
export const swayFrom = (x: number, y: number, art: string): string => `<g transform="translate(${x} ${y})">${sway(`<g transform="translate(${-x} ${-y})">${art}</g>`)}</g>`;
// A cone of light under its lamp.
export const glow = (x: number, y: number, w: number, h: number, color = '#ffe6a0', opacity = 0.16): string => `<g class="hm-glow">${p(`M${x - w * 0.3} ${y}h${n(w * 0.6)}l${n(w * 0.5)} ${h}h${-w * 1.6}Z`, color, `opacity="${opacity}"`)}</g>`;
