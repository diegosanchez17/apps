// What a book's spine looks like, worked out from the pixels of its cover: the colours along the edge where the
// spine would start, and a colour of the cover itself for the title. Text always reads well over it.

export type Rgb = [number, number, number];
export interface Pixels { data: ArrayLike<number>; width: number; height: number }
export interface SpineColors { base: Rgb; title: Rgb; author: Rgb; veil: number }

const LIGHT: Rgb = [255, 250, 240];
const DARK: Rgb = [10, 8, 6];
const ENOUGH = 4.5;

const luminance = (color: Rgb): number => {
  const [r, g, b] = color.map((value) => { const v = value / 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
export const contrast = (a: Rgb, b: Rgb): number => {
  const [low, high] = [luminance(a), luminance(b)].sort((x, y) => x - y);
  return (high + 0.05) / (low + 0.05);
};
export const mix = (under: Rgb, over: Rgb, amount: number): Rgb => under.map((value, i) => Math.round(value + (over[i] - value) * amount)) as Rgb;

interface Tone { color: Rgb; share: number }

// Similar pixels counted together, the most common first.
function tones({ data }: Pixels): Tone[] {
  const groups = new Map<number, [number, number, number, number]>();
  const total = data.length / 4;
  for (let i = 0; i < data.length; i += 4) {
    const key = ((data[i] >> 5) << 6) | ((data[i + 1] >> 5) << 3) | (data[i + 2] >> 5);
    const group = groups.get(key) ?? [0, 0, 0, 0];
    group[0] += data[i]; group[1] += data[i + 1]; group[2] += data[i + 2]; group[3] += 1;
    groups.set(key, group);
  }
  return [...groups.values()].map(([r, g, b, count]): Tone => ({ color: [r, g, b].map((sum) => Math.round(sum / count)) as Rgb, share: count / total }))
    .sort((a, b) => b.share - a.share);
}

const vividness = (color: Rgb): number => (Math.max(...color) - Math.min(...color)) / 255;

export function spineColors(edge: Pixels, cover: Pixels): SpineColors {
  const base = tones(edge)[0].color;
  const plain = contrast(LIGHT, base) >= contrast(DARK, base) ? LIGHT : DARK;
  // A muted colour has to stand out more than a vivid one, or the title looks washed out.
  const own = tones(cover).filter(({ color, share }) => share >= 0.008 && contrast(color, base) >= (vividness(color) > 0.35 ? ENOUGH : 7))
    .sort((a, b) => vividness(b.color) + b.share - vividness(a.color) - a.share)[0];
  const title = own?.color ?? plain;

  // The edge keeps its own drawing as far as the letters allow; then its main colour covers it.
  const strip: Rgb[] = [];
  for (let i = 0; i < edge.data.length; i += 4) strip.push([edge.data[i], edge.data[i + 1], edge.data[i + 2]]);
  const worst = (veil: number): number => Math.min(...strip.map((color) => { const seen = mix(color, base, veil); return Math.min(contrast(title, seen), contrast(plain, seen)); }));
  const veil = [0.15, 0.35, 0.55, 0.7, 0.85].find((amount) => worst(amount) >= ENOUGH) ?? 1;
  return { base, title, author: plain, veil };
}
