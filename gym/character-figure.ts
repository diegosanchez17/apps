// The figure of a character: how wide the body is at each height. Bodies and clothes are drawn once, for the straight
// figure (the original), and the others bend that drawing: every garment follows the body without one of its own.
// The same scene as character-art.ts; everything is even on both sides of x = 100.

interface Figure {
  // How many times wider than the straight one, from the neck (y 136) to the ankles, which never move: the shoes stay.
  widths: readonly (readonly [y: number, times: number])[];
  // The arms: how many times thicker, how much further out the shoulders are, and the elbows from them.
  arm: number;
  out: number;
  elbow: number;
}

const FIGURES: Record<string, Figure> = {
  femenina: {
    widths: [[136, 0.86], [146, 0.9], [154, 0.91], [161, 0.92], [171, 0.76], [178, 0.8], [188, 1], [196, 1.1], [204, 1.1], [214, 1.03], [223, 0.95], [232, 1]],
    arm: 0.82, out: -2, elbow: 6.4,
  },
  masculina: {
    widths: [[136, 1.24], [146, 1.14], [155, 1.17], [164, 1.12], [178, 0.93], [190, 0.92], [200, 0.93], [211, 0.96], [222, 1.05], [232, 1]],
    arm: 1.16, out: 3.2, elbow: 5,
  },
};

export const armsOf = (figure: string): Pick<Figure, 'arm' | 'out' | 'elbow'> => FIGURES[figure] ?? { arm: 1, out: 0, elbow: 4 };

// ---------- Where each point goes ----------

type Bend = (x: number, y: number) => number;
// With the paths it has already bent: the same garments are drawn over and over, in one colour or another.
interface Mould { bend: Bend; paths: Map<string, string> }
const KEPT = 4000;

const TOP = 130;
const FLOOR = 240;
const STEP = 0.5;

// A smooth line through the widths, worked out once every half unit.
function tableOf(widths: Figure['widths']): number[] {
  const slope = (i: number): number => {
    const [a, b] = [widths[Math.max(0, i - 1)], widths[Math.min(widths.length - 1, i + 1)]];
    return (b[1] - a[1]) / (b[0] - a[0]);
  };
  return Array.from({ length: (FLOOR - TOP) / STEP + 1 }, (_, at) => {
    const y = TOP + at * STEP;
    const next = widths.findIndex(([edge]) => edge > y);
    if (next === 0) return widths[0][1];
    if (next < 0) return widths[widths.length - 1][1];
    const [[y0, k0], [y1, k1]] = [widths[next - 1], widths[next]];
    const long = y1 - y0;
    const t = (y - y0) / long;
    return k0 * (1 + 2 * t) * (1 - t) ** 2 + slope(next - 1) * long * t * (1 - t) ** 2 + k1 * t * t * (3 - 2 * t) - slope(next) * long * t * t * (1 - t);
  });
}

const smooth = (t: number): number => (t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t));

// Under the neck the sides move and the middle hardly does, so that what is printed on the chest keeps its shape.
// `ease`: how much of the waist and the hips a loose garment hides, from 0 to 1.
function bendOf(figure: string, ease: number): Bend {
  const table = tableOf(FIGURES[figure].widths);
  return (x, y) => {
    const at = Math.min(table.length - 1, Math.max(0, (y - TOP) / STEP));
    const low = Math.floor(at);
    const width = table[low] + ((table[low + 1] ?? table[low]) - table[low]) * (at - low);
    const times = 1 + (width - 1) * (1 - ease * smooth((y - 158) / 12));
    const middle = 1 - 0.65 * smooth((y - 142) / 10);
    return 100 + (x - 100) * (1 + (times - 1) * (middle + (1 - middle) * smooth(Math.abs(x - 100) / 19)));
  };
}

// ---------- Drawings ----------

const n = (value: number): string => String(Number(value.toFixed(2)));

type Point = readonly [number, number];

// A path with every point bent. Whatever is long is cut in stretches, each a curve through its own middle.
function bendPath(d: string, bend: Bend): string {
  const tokens = d.match(/[a-z]|-?(?:\d+\.?\d*|\.\d+)(?:e-?\d+)?/gi) ?? [];
  let i = 0;
  let command = '';
  let [x, y, startX, startY] = [0, 0, 0, 0];
  // The handle of the last curve, for the ones that go on from it.
  let handle: Point | undefined;
  let out = '';
  const next = (): number => Number(tokens[i++]);
  const put = ([px, py]: Point): string => `${n(bend(px, py))} ${n(py)}`;
  const trace = (at: (t: number) => Point, length: number): void => {
    const parts = Math.max(1, Math.ceil(length / 7));
    for (let part = 0; part < parts; part++) {
      const [from, middle, to] = [part / parts, (part + 0.5) / parts, (part + 1) / parts].map((t) => { const [px, py] = at(t); return [bend(px, py), py] as const; });
      const cx = 2 * middle[0] - (from[0] + to[0]) / 2;
      const cy = 2 * middle[1] - (from[1] + to[1]) / 2;
      const isStraight = Math.hypot(middle[0] - (from[0] + to[0]) / 2, middle[1] - (from[1] + to[1]) / 2) < 0.04;
      out += isStraight ? `L${n(to[0])} ${n(to[1])}` : `Q${n(cx)} ${n(cy)} ${n(to[0])} ${n(to[1])}`;
    }
  };
  const lineTo = (tx: number, ty: number): void => {
    const [fx, fy] = [x, y];
    // Only going up or down does a straight line bend.
    trace((t) => [fx + (tx - fx) * t, fy + (ty - fy) * t], Math.abs(ty - fy));
    [x, y] = [tx, ty];
  };
  const curveTo = (points: Point[]): void => {
    const all: Point[] = [[x, y], ...points];
    const length = all.slice(1).reduce((sum, [px, py], at) => sum + Math.hypot(px - all[at][0], py - all[at][1]), 0);
    const mid = (list: readonly Point[], t: number): Point => (list.length === 1 ? list[0]
      : mid(list.slice(1).map(([px, py], at) => [list[at][0] + (px - list[at][0]) * t, list[at][1] + (py - list[at][1]) * t] as const), t));
    trace((t) => mid(all, t), length);
    handle = points[points.length - 2];
    [x, y] = points[points.length - 1];
  };
  while (i < tokens.length) {
    if (/[a-z]/i.test(tokens[i])) command = tokens[i++];
    const isRelative = command === command.toLowerCase();
    const point = (): Point => { const [px, py] = [next(), next()]; return isRelative ? [x + px, y + py] : [px, py]; };
    const kept = handle;
    handle = undefined;
    switch (command.toUpperCase()) {
      case 'M': {
        [x, y] = point();
        [startX, startY] = [x, y];
        out += `M${put([x, y])}`;
        // More points after the first are lines.
        command = isRelative ? 'l' : 'L';
        break;
      }
      case 'L': lineTo(...point()); break;
      case 'H': lineTo(isRelative ? x + next() : next(), y); break;
      case 'V': lineTo(x, isRelative ? y + next() : next()); break;
      case 'Q': curveTo([point(), point()]); break;
      case 'T': { const from: Point = kept ? [2 * x - kept[0], 2 * y - kept[1]] : [x, y]; curveTo([from, point()]); break; }
      case 'C': curveTo([point(), point(), point()]); break;
      case 'S': { const from: Point = kept ? [2 * x - kept[0], 2 * y - kept[1]] : [x, y]; curveTo([from, point(), point()]); break; }
      // Only small round details: they move without losing their shape.
      case 'A': {
        const shape = [next(), next(), next(), next(), next()].join(' ');
        [x, y] = point();
        out += `A${shape} ${put([x, y])}`;
        break;
      }
      // The way back to the start is a side like any other.
      default: if (Math.abs(y - startY) > 1) lineTo(startX, startY); out += 'Z'; [x, y] = [startX, startY];
    }
  }
  return out;
}

const numberOf = (tag: string, name: string): number => Number(new RegExp(`\\s${name}="(-?[\\d.]+)"`).exec(tag)?.[1] ?? 0);
const change = (tag: string, name: string, value: number): string => tag.replace(new RegExp(`(\\s${name}=")-?[\\d.]+"`), `$1${n(value)}"`);

// Everything of a drawing in its place. A group that only moves is followed inside it; one that also turns or changes
// size is a detail (a flower, a tattoo) and moves whole.
function bendMarkup(markup: string, { bend, paths }: Mould): string {
  const pathAt = (d: string, [ox, oy]: Point, inside: Bend): string => {
    const key = `${ox} ${oy} ${d}`;
    let bent = paths.get(key);
    if (bent === undefined) {
      if (paths.size >= KEPT) paths.clear();
      paths.set(key, bent = bendPath(d, inside));
    }
    return bent;
  };
  // Of each open group: how far it is moved, or nothing when what it holds stays as drawn.
  const groups: (Point | undefined)[] = [[0, 0]];
  return markup.replace(/<(\/?)(\w+)[^>]*>/g, (tag, closes: string, name: string) => {
    if (name === 'g' || name === 'svg') {
      if (closes) { groups.pop(); return tag; }
      const moved = groups[groups.length - 1];
      if (name === 'svg') { groups.push(undefined); return tag; }
      const transform = / transform="([^"]*)"/.exec(tag)?.[1];
      // The mirror of `both` leaves both sides even.
      if (!moved || !transform || transform.startsWith('matrix(-1 0 0 1 200')) { groups.push(moved); return tag; }
      const at = /^translate\((-?[\d.]+)[ ,]+(-?[\d.]+)\)(.*)$/.exec(transform);
      if (!at) { groups.push(undefined); return tag; }
      const [dx, dy] = [Number(at[1]), Number(at[2])];
      if (!at[3]) { groups.push([moved[0] + dx, moved[1] + dy]); return tag; }
      groups.push(undefined);
      return tag.replace(transform, `translate(${n(bend(moved[0] + dx, moved[1] + dy) - moved[0])} ${at[2]})${at[3]}`);
    }
    const moved = groups[groups.length - 1];
    if (!moved || closes) return tag;
    const [ox, oy] = moved;
    const inside: Bend = (x, y) => bend(x + ox, y + oy) - ox;
    if (name === 'path') return / transform="/.test(tag) ? moveWhole(tag, inside) : tag.replace(/ d="([^"]*)"/, (_, d: string) => ` d="${pathAt(d, moved, inside)}"`);
    if (name === 'circle' || name === 'ellipse') return / transform="/.test(tag) ? tag : change(tag, 'cx', inside(numberOf(tag, 'cx'), numberOf(tag, 'cy')));
    if (name === 'rect' || name === 'image') {
      if (/ transform="/.test(tag)) return tag;
      const [x, y, width, height] = ['x', 'y', 'width', 'height'].map((one) => numberOf(tag, one));
      const middle = y + height / 2;
      if (name === 'image') return change(tag, 'x', inside(x + width / 2, middle) - width / 2);
      const [from, to] = [inside(x, middle), inside(x + width, middle)];
      return change(change(tag, 'x', from), 'width', to - from);
    }
    return tag;
  });
}

const moveWhole = (tag: string, bend: Bend): string =>
  tag.replace(/ transform="translate\((-?[\d.]+)[ ,]+(-?[\d.]+)\)/, (_, x: string, y: string) => ` transform="translate(${n(bend(Number(x), Number(y)))} ${y})`);

const moulds = new Map<string, Mould>();

// A drawing of the trunk or the legs, made for the straight figure, on another one.
export function fitTo(figure: string, markup: string, ease = 0): string {
  if (!FIGURES[figure] || !markup) return markup;
  const key = `${figure} ${ease}`;
  let mould = moulds.get(key);
  if (!mould) moulds.set(key, mould = { bend: bendOf(figure, ease), paths: new Map() });
  return bendMarkup(markup, mould);
}
