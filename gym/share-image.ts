// The picture of a workout or of a month, to share or keep: its name, its figures, the body with what was worked and the
// Minimi, on the colour of the day. Drawn on the phone when it is asked for; it is sent nowhere by the app.

import { mix, paintFor } from '../shared/color';
import type { Character } from './character';
import { characterSvg } from './character-art';
import { drawLogo, LOGO_FONT } from './logo';
import { BODY_ART, regionsOfMuscles } from './muscle-map';
import type { Figure } from './summary-view';

export interface Picture {
  title: string;
  // Over the title: the date, or whose month it is.
  over: string;
  color: string;
  figures: readonly Figure[];
  // Lines under the figures, each with its value.
  lines: readonly { text: string; value: string }[];
  muscles: ReadonlyMap<string, 'main' | 'secondary'>;
  character: Character;
  file: string;
}

// 4:5, which chats and stories show whole.
const WIDTH = 1080, HEIGHT = 1350, EDGE = 76;
const DISPLAY = '"Archivo Variable", system-ui, sans-serif';
const READING = '"Montserrat Variable", system-ui, sans-serif';
const FIGURE = { view: '62 78 76 178', ratio: 76 / 178 };
const LINES = 3;

const load = (src: string): Promise<HTMLImageElement> => new Promise((resolve, reject) => {
  const image = new Image();
  image.onload = () => resolve(image);
  image.onerror = () => reject(new Error('Picture not loaded'));
  image.src = src;
});

// On its own, a drawing has neither the size nor the styles the page gives it (character.css).
function minimi(character: Character, height: number): Promise<HTMLImageElement> {
  const svg = characterSvg({ ...character, mood: 'carcajada' }, { view: FIGURE.view })
    .replace('<svg ', `<svg xmlns="http://www.w3.org/2000/svg" width="${Math.round(height * FIGURE.ratio)}" height="${height}" `)
    .replace('>', '><style>.sip{transform-box:view-box;transform-origin:120px 151px;transform:rotate(26deg)}.sip-lips{opacity:0}.sip-straw{opacity:0}</style>');
  return load(`data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg.trim())}`);
}

// Text cut with «…» where it no longer fits.
function fitText(ctx: CanvasRenderingContext2D, text: string, width: number): string {
  if (ctx.measureText(text).width <= width) return text;
  let end = text.length;
  while (end > 1 && ctx.measureText(`${text.slice(0, end).trimEnd()}…`).width > width) end--;
  return `${text.slice(0, end).trimEnd()}…`;
}

// The title as big as it can be: on one line while it is still a big one, else on two.
function titleLines(ctx: CanvasRenderingContext2D, title: string, width: number): { lines: string[]; size: number } {
  for (let size = 124; size >= 92; size -= 4) {
    ctx.font = `900 expanded ${size}px ${DISPLAY}`;
    if (ctx.measureText(title).width <= width) return { lines: [title], size };
  }
  const words = title.split(/\s+/);
  for (let size = 124; size >= 56; size -= 4) {
    ctx.font = `900 expanded ${size}px ${DISPLAY}`;
    const lines = words.reduce<string[]>((all, word) => {
      const last = all.at(-1);
      if (last !== undefined && ctx.measureText(`${last} ${word}`).width <= width) all[all.length - 1] = `${last} ${word}`;
      else all.push(word);
      return all;
    }, []);
    if (lines.length <= 2 && lines.every((line) => ctx.measureText(line).width <= width)) return { lines, size };
  }
  return { lines: [fitText(ctx, title, width)], size: 56 };
}

async function drawBodies(ctx: CanvasRenderingContext2D, picture: Picture, from: string, x: number, y: number, height: number): Promise<void> {
  const { shapes, light, width, takes, margin } = BODY_ART;
  const scale = height / BODY_ART.height;
  const levels = regionsOfMuscles(picture.muscles);
  const body = mix('#ffffff', from, 0.68);
  const colors: Record<string, string> = { main: mix('#000000', from, 0.42), secondary: mix(from, body, 0.62) };
  for (const [index, side] of (['front', 'back'] as const).entries()) {
    const { body: outline, ...muscles } = shapes[side];
    const lit = await load(light[side]);
    ctx.save();
    ctx.translate(x + (index * takes + margin) * scale, y);
    ctx.scale(scale, scale);
    ctx.fillStyle = body;
    ctx.fill(new Path2D(outline));
    for (const [region, d] of Object.entries(muscles)) {
      const level = levels.get(region as Parameters<typeof levels.get>[0]);
      if (!level) continue;
      ctx.fillStyle = colors[level];
      ctx.fill(new Path2D(d));
    }
    ctx.drawImage(lit, 0, 0, width, BODY_ART.height);
    ctx.restore();
  }
}

export async function drawPicture(picture: Picture): Promise<File> {
  const canvas = document.createElement('canvas');
  canvas.width = WIDTH;
  canvas.height = HEIGHT;
  const ctx = canvas.getContext('2d')!;
  // A canvas does not wait for a typeface by itself. Without it, the one of the phone does.
  await Promise.allSettled([`900 expanded 80px ${DISPLAY}`, `700 36px ${READING}`, LOGO_FONT].map((font) => document.fonts.load(font)));

  const { on, from, to } = paintFor(picture.color);
  const background = ctx.createLinearGradient(0, 0, WIDTH * 0.35, HEIGHT);
  background.addColorStop(0, from);
  background.addColorStop(1, to);
  ctx.fillStyle = background;
  ctx.fillRect(0, 0, WIDTH, HEIGHT);
  ctx.fillStyle = on;
  ctx.textBaseline = 'alphabetic';
  const room = WIDTH - EDGE * 2;

  drawLogo(ctx, EDGE, 104);
  ctx.textAlign = 'right';
  ctx.font = `600 34px ${READING}`;
  ctx.fillText(picture.over, WIDTH - EDGE, 116);
  ctx.textAlign = 'left';

  const { lines, size } = titleLines(ctx, picture.title, room);
  let y = 172;
  for (const line of lines) {
    y += size;
    ctx.fillText(line, EDGE, y);
  }

  // The figures, all of the same size, with the same room between them.
  y += 118;
  const { figures } = picture;
  const measure = (font: string, texts: string[]): number[] => { ctx.font = font; return texts.map((text) => ctx.measureText(text).width); };
  const small = `600 32px ${READING}`;
  const labels = measure(small, figures.map(({ label }) => label));
  let big = 70;
  let widths: number[];
  do {
    big -= 2;
    widths = measure(`800 expanded ${big}px ${DISPLAY}`, figures.map(({ value }) => value)).map((width, index) => Math.max(width, labels[index]));
  } while (big > 30 && widths.reduce((sum, width) => sum + width, 0) + 36 * (figures.length - 1) > room);
  const between = figures.length > 1 ? (room - widths.reduce((sum, width) => sum + width, 0)) / (figures.length - 1) : 0;
  figures.forEach(({ value, label }, index) => {
    const x = EDGE + widths.slice(0, index).reduce((sum, width) => sum + width + between, 0);
    ctx.font = `800 expanded ${big}px ${DISPLAY}`;
    ctx.fillText(value, x, y);
    ctx.font = small;
    ctx.fillText(label, x, y + 46);
  });
  y += 46;

  const shown = picture.lines.slice(0, LINES);
  if (shown.length) y += 32;
  for (const { text, value } of shown) {
    y += 54;
    ctx.font = `700 34px ${READING}`;
    const taken = ctx.measureText(value).width;
    ctx.textAlign = 'right';
    ctx.fillText(value, WIDTH - EDGE, y);
    ctx.textAlign = 'left';
    ctx.font = `600 34px ${READING}`;
    ctx.fillText(fitText(ctx, text, room - taken - 28), EDGE, y);
  }

  // What is left down to the bottom edge: the body, with the Minimi beside it.
  const bottom = HEIGHT - 64;
  const height = Math.min(600, bottom - y - 52);
  const person = Math.round(height * 0.86);
  const wide = { person: person * FIGURE.ratio, bodies: (BODY_ART.takes * 2 * height) / BODY_ART.height };
  const gap = Math.max(24, (room - wide.person - wide.bodies) / 3);
  ctx.fillStyle = 'rgb(0 0 0 / .2)';
  ctx.beginPath();
  ctx.ellipse(EDGE + gap + wide.person / 2, bottom - 4, wide.person * 0.46, 13, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.drawImage(await minimi(picture.character, person), EDGE + gap, bottom - person, wide.person, person);
  await drawBodies(ctx, picture, from, EDGE + gap * 2 + wide.person, bottom - height, height);

  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/png'));
  if (!blob) throw new Error('Picture not drawn');
  return new File([blob], picture.file, { type: 'image/png' });
}
