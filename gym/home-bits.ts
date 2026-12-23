// The strokes every room is drawn with (home-art.ts, home-rooms.ts): flat shapes, and the weights that turn up in them.

export const range = (count: number, draw: (i: number) => string): string => Array.from({ length: count }, (_, i) => draw(i)).join('');
export const r = (x: number, y: number, w: number, h: number, fill: string, rx = 0, more = ''): string => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${rx}" fill="${fill}" ${more}/>`;
export const p = (d: string, fill: string, more = ''): string => `<path d="${d}" fill="${fill}" ${more}/>`;
export const line = (d: string, stroke: string, w = 2, more = ''): string => `<path d="${d}" fill="none" stroke="${stroke}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" ${more}/>`;
export const oval = (x: number, y: number, rx: number, ry: number, fill: string, more = ''): string => `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${fill}" ${more}/>`;
// Floorboards running towards the viewer.
export const boards = (y: number, base: string, seam: string): string =>
  r(0, y, 640, 250 - y, base) + line(range(17, (i) => { const x = i * 40; return `M${x} ${y}L${Math.round(400 + (x - 400) * 1.35)} 250`; }), seam, 1.5);
export const dumbbell = (x: number, y: number, size: number, plate: string, bar: string): string =>
  `<g transform="translate(${x} ${y}) scale(${size})">${r(-15, -3, 30, 6, bar, 2)}${r(-22, -11, 9, 22, plate, 3)}${r(13, -11, 9, 22, plate, 3)}${r(-27, -7, 6, 14, plate, 2.5)}${r(21, -7, 6, 14, plate, 2.5)}${r(-20, -8, 2, 13, '#ffffff44', 1)}${r(15, -8, 2, 13, '#ffffff44', 1)}</g>`;
export const kettle = (x: number, y: number, size: number, fill: string, light: string): string =>
  `<g transform="translate(${x} ${y}) scale(${size})">${line('M-9-20C-13-38 13-38 9-20', fill, 5)}${p('M-16-9a16 15 0 0 1 32 0q0 6-5 9h-22q-5-3-5-9Z', fill)}${line('M-11-12q2-7 8-8', light, 2.5)}</g>`;
