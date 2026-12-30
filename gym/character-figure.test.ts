import { describe, expect, it } from 'vitest';
import { DEFAULT_CHARACTER, fixCharacter, OPTIONS } from './character';
import { pieces, poseSvg, rigSvg, walkerSvg } from './character-art';
import { bodyArt, easeOf, isDress, lowerParts, topArt } from './character-clothes';
import { fitTo } from './character-figure';

const NEW = OPTIONS.figure.map(({ id }) => id).filter((id) => id !== DEFAULT_CHARACTER.figure);
// Every point of a path of capital letters, two by two.
const pointsOf = (markup: string): [number, number][] => [...markup.matchAll(/ d="([^"]*)"/g)].flatMap(([, d]) => {
  const values = d.match(/-?[\d.]+/g)!.map(Number);
  return values.flatMap((x, i) => (i % 2 ? [] : [[x, values[i + 1]] as [number, number]]));
});
const path = (d: string): string => `<path d="${d}" />`;
const widthAt = (figure: string, y: number): number => pointsOf(fitTo(figure, path(`M120 ${y}L120 ${y}`)))[0][0] - 100;

describe('The figure of a character', () => {
  it('leaves the straight one exactly as drawn, and whoever had no figure keeps it', () => {
    const markup = path('M78 156Q78 142 92 140H108V190Z');
    expect(fitTo('recta', markup)).toBe(markup);
    expect(fitTo('otra', markup)).toBe(markup);
    const { figure: _figure, ...old } = DEFAULT_CHARACTER;
    expect(fixCharacter(old)).toEqual(DEFAULT_CHARACTER);
  });

  it('has a waist and hips, or broad shoulders over a narrow hip', () => {
    expect(widthAt('femenina', 172)).toBeLessThan(widthAt('femenina', 156) - 2);
    expect(widthAt('femenina', 198)).toBeGreaterThan(widthAt('femenina', 156) + 2);
    expect(widthAt('masculina', 156)).toBeGreaterThan(widthAt('masculina', 190) + 3);
    expect(widthAt('masculina', 156)).toBeGreaterThan(widthAt('femenina', 156) + 3);
  });

  it('never moves the feet nor the middle, and bends both sides alike', () => {
    for (const figure of NEW) {
      expect(fitTo(figure, path('M80 236L120 240')), figure).toBe(path('M80 236L120 240'));
      for (const y of [140, 156, 172, 198, 215]) {
        const [[left], [middle], [right]] = pointsOf(fitTo(figure, `${path(`M80 ${y}`)}${path(`M100 ${y}`)}${path(`M120 ${y}`)}`));
        expect(middle, `${figure} ${y}`).toBe(100);
        expect(left + right, `${figure} ${y}`).toBeCloseTo(200, 1);
      }
    }
  });

  it('bends every side of a shape, also the one that closes it', () => {
    const [, ...points] = pointsOf(fitTo('femenina', path('M80 156H120V190H80Z')));
    const waist = (isLeft: boolean): number[] => points.filter(([x, y]) => y > 168 && y < 178 && x < 100 === isLeft).map(([x]) => Math.abs(x - 100));
    expect(waist(true).length).toBeGreaterThan(0);
    expect(Math.max(...waist(true), ...waist(false))).toBeLessThan(17.5);
  });

  it('reads short commands as the long ones', () => {
    const both = ['M80 150l0 20 10 10h5v-10q4 0 4 4t4 4z', 'M80 150L80 170L90 180H95V170Q99 170 99 174Q99 178 103 178Z'];
    const [short, long] = both.map((d) => fitTo('femenina', path(d)));
    expect(short).toBe(long);
    expect(fitTo('femenina', path('M80-150.5.5'))).not.toContain('NaN');
  });

  it('moves the details whole and follows the groups that only move', () => {
    const flower = '<g transform="translate(80 172) scale(.8)"><circle cx="1" cy="1" r="2" /></g>';
    expect(fitTo('femenina', flower)).toMatch(/^<g transform="translate\(8[3-6][\d.]* 172\) scale\(\.8\)"><circle cx="1" cy="1" r="2" \/><\/g>$/);
    const moved = pointsOf(fitTo('femenina', `<g transform="translate(20 0)">${path('M60 172')}</g>`))[0][0] + 20;
    expect(moved).toBeCloseTo(pointsOf(fitTo('femenina', path('M80 172')))[0][0], 1);
  });

  it('a loose garment hides part of the waist, never the shoulders', () => {
    const at = (y: number, ease: number): number => pointsOf(fitTo('femenina', path(`M120 ${y}`), ease))[0][0];
    expect(at(172, 0.6)).toBeGreaterThan(at(172, 0) + 1.5);
    expect(at(172, 0.6)).toBeLessThan(120);
    expect(at(150, 0.6)).toBe(at(150, 0));
  });

  it('draws every garment, sound and of its own, on every figure', () => {
    for (const figure of NEW) for (const trait of ['top', 'bottom', 'shoes'] as const) for (const { id } of OPTIONS[trait]) {
      const look = { ...DEFAULT_CHARACTER, height: 'alta', item: 'nada', figure, [trait]: id };
      const { torso, legs, armCalm } = pieces(look);
      const drawn = `${torso}${legs}${armCalm}`.replace(/base64,[^"]+/, '');
      expect(drawn, `${figure} ${id}`).not.toMatch(/undefined|NaN|null|\[object|e-\d/);
      const straight = pieces({ ...look, figure: 'recta' });
      expect(torso, `${figure} ${id}`).not.toBe(straight.torso);
      expect(legs, `${figure} ${id}`).not.toBe(straight.legs);
      for (const tag of ['g', 'svg', 'path', 'rect', 'circle']) expect(drawn.split(`<${tag} `).length, `${figure} ${id} ${tag}`).toBe(`${straight.torso}${straight.legs}${straight.armCalm}`.replace(/base64,[^"]+/, '').split(`<${tag} `).length);
    }
  });

  it('hangs the hand, the elbow and the sleeve of the puppet from the same arm', () => {
    for (const figure of NEW) {
      const look = { ...DEFAULT_CHARACTER, figure, top: 'camiseta' };
      const x = /<circle cx="([\d.]+)" cy="193"/.exec(pieces({ ...look, item: 'nada' }).armCalm)![1];
      const rig = rigSvg(look);
      expect(rig).toContain(`<g transform="translate(${x} 174)"><g class="rg-elbow">`);
      expect(rig).toContain(`<g class="rg-bell" transform="translate(${x} 193)">`);
      for (const svg of [rig, walkerSvg(look), poseSvg(look, 'sit', '0 0 200 280'), poseSvg(look, 'hang', '0 0 200 280')]) expect(svg).not.toMatch(/undefined|NaN/);
    }
  });
});

// How far to each side the filled shapes of a drawing reach at a height. Only what comes before the first detail in a
// group of its own, which has other coordinates.
function reachAt(markup: string, y: number): [number, number] {
  let [from, to] = [Infinity, -Infinity];
  // Whether each open group is the mirrored half of `both`.
  const groups = [false];
  const cross = (points: [number, number][]): void => points.forEach(([x2, y2], i) => {
    const [x1, y1] = points[(i || points.length) - 1];
    if (y1 <= y === y2 <= y) return;
    const along = x1 + ((x2 - x1) * (y - y1)) / (y2 - y1);
    const x = groups[groups.length - 1] ? 200 - along : along;
    [from, to] = [Math.min(from, x), Math.max(to, x)];
  });
  const [own] = markup.split('<g transform="translate');
  for (const [tag, name] of own.matchAll(/<(path|rect|g|\/g)(?: [^>]*)?>/g)) {
    if (name === 'g') groups.push(groups[groups.length - 1] !== tag.includes('matrix(-1'));
    if (name === '/g') groups.pop();
    if (name === 'g' || name === '/g') continue;
    if (/fill="(none|#000)"/.test(tag)) continue;
    if (name === 'rect') {
      const [x, top, width, height] = ['x', 'y', 'width', 'height'].map((one) => Number(new RegExp(` ${one}="([^"]*)"`).exec(tag)![1]));
      cross([[x, top], [x + width, top], [x + width, top + height], [x, top + height]]);
      continue;
    }
    let shape: [number, number][] = [];
    let [x, at] = [0, 0];
    for (const [, command, rest] of / d="([^"]*)"/.exec(tag)![1].matchAll(/([a-z])([^a-z]*)/gi)) {
      const values = (rest.match(/-?(?:\d+\.?\d*|\.\d+)/g) ?? []).map(Number);
      const isRelative = command === command.toLowerCase();
      const size = { M: 2, L: 2, H: 1, V: 1, Q: 4, A: 7, C: 6, S: 4, T: 2 }[command.toUpperCase()] ?? 0;
      if (!size) { cross(shape); shape = []; continue; }
      for (let i = 0; i < values.length; i += size) {
        const [x0, y0] = [x, at];
        const part = values.slice(i, i + size);
        if (command.toUpperCase() === 'H') x = part[0] + (isRelative ? x0 : 0);
        else if (command.toUpperCase() === 'V') at = part[0] + (isRelative ? y0 : 0);
        else [x, at] = [part[size - 2] + (isRelative ? x0 : 0), part[size - 1] + (isRelative ? y0 : 0)];
        if (command.toUpperCase() === 'Q') {
          const [cx, cy] = [part[0] + (isRelative ? x0 : 0), part[1] + (isRelative ? y0 : 0)];
          for (let t = 0.05; t < 1; t += 0.05) shape.push([(1 - t) ** 2 * x0 + 2 * t * (1 - t) * cx + t * t * x, (1 - t) ** 2 * y0 + 2 * t * (1 - t) * cy + t * t * at]);
        }
        shape.push([x, at]);
      }
    }
    cross(shape);
  }
  return [from, to];
}

describe('Skin beside the clothes', () => {
  // From under the arm to where the side of each garment ends.
  const SIDE: Record<string, readonly [number, number]> = {
    top: [162, 173], asimetrico: [162, 174], halter: [162, 174], corse: [162, 182], volantes: [162, 175], bandana: [161, 167], corta: [162, 180],
    nudo: [162, 174], cruzado: [162, 173], baby: [162, 176], rebeca: [162, 181], terciopelo: [162, 180], culturista: [172, 186],
  };

  it('no top lets the body out at its sides, on any figure', () => {
    for (const { id: figure } of OPTIONS.figure) for (const { id: top } of OPTIONS.top) {
      const body = fitTo(figure, bodyArt(top, '#ffffff'));
      if (!body) continue;
      const garment = fitTo(figure, topArt(top, '#7b2136', '#ffffff'), easeOf(top));
      const [first, last] = SIDE[top] ?? [162, 186];
      for (let y = first + 0.03; y <= last; y += 0.5) {
        const [bare, worn] = [reachAt(body, y), reachAt(garment, y)];
        expect(worn[0], `${figure} ${top} left ${y}`).toBeLessThan(bare[0]);
        expect(worn[1], `${figure} ${top} right ${y}`).toBeGreaterThan(bare[1]);
      }
    }
  });

  it('nor does anything worn below, from the waist down', () => {
    const same = (markup: string): string => markup;
    for (const { id: figure } of OPTIONS.figure) for (const { id: bottom } of OPTIONS.bottom) {
      const fit = (markup: string): string => fitTo(figure, markup);
      const { garment } = lowerParts({ top: 'top', topColor: '#7b2136', bottom, bottomColor: '#3565b5', shoes: 'clasicas', shoesColor: '#202227' }, '#ffffff', 1, fit, same, { body: '', leg: '' }, 0);
      const body = fit(bodyArt('top', '#ffffff'));
      for (let y = 195.03; y < 200; y += 0.5) {
        const [bare, worn] = [reachAt(body, y), reachAt(garment, y)];
        // Some follow the body so closely that only the rounding tells them apart.
        expect(worn[0], `${figure} ${bottom} left ${y}`).toBeLessThan(bare[0] + 0.02);
        expect(worn[1], `${figure} ${bottom} right ${y}`).toBeGreaterThan(bare[1] - 0.02);
      }
    }
  });

  it('the shadow of a dress stays on it', () => {
    for (const { id: figure } of OPTIONS.figure) for (const { id: top } of OPTIONS.top.filter(({ id }) => isDress(id) && id !== 'pichi')) {
      const drawn = fitTo(figure, topArt(top, '#7b2136', '#ffffff'));
      const shadow = [...drawn.matchAll(/<path [^>]*fill="#000"[^>]*>/g)].pop()![0].replace('#000', '#111');
      for (let y = 164; y < 187; y += 0.5) expect(reachAt(shadow, y)[1], `${figure} ${top} ${y}`).toBeLessThan(reachAt(drawn, y)[1] + 0.15);
    }
  });
});
