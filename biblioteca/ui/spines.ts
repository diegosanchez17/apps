// Paints the spines on the shelf from their covers. What is worked out is kept, so next time they are there at once.
import type { Item } from '../data/types';
import { coverSrc } from './cover';
import { spineColors, type Pixels, type Rgb } from './spine-colors';

interface Look { strip: string; title: string; author: string }

const KEPT = 'biblioteca:spines';
const MAX_KEPT = 200;
const looks = new Map<string, Look>();
const working = new Set<string>();
// Pictures the page may show but not read (some addresses pasted by hand).
const unreadable = new Set<string>();

const isLook = (look: Look): boolean => /^data:image\/png;base64,[\w+/=]+$/.test(look?.strip) && [look.title, look.author].every((color) => /^#[0-9a-f]{6}$/.test(color));
try {
  for (const [src, look] of Object.entries(JSON.parse(localStorage.getItem(KEPT) ?? '{}') as Record<string, Look>)) if (isLook(look)) looks.set(src, look);
} catch { /* Nothing kept, or storage blocked: they are painted again. */ }

function keep(): void {
  const rows = [...looks].filter(([src]) => !src.startsWith('data:')).slice(-MAX_KEPT);
  try { localStorage.setItem(KEPT, JSON.stringify(Object.fromEntries(rows))); } catch { /* Full: they are painted again. */ }
}

// The catalogue's middle size is enough here, and much lighter.
export const spineSrc = (item: Item): string => coverSrc(item).replace(/^(https:\/\/covers\.openlibrary\.org\/.+)-L\.jpg/, '$1-M.jpg');

const hex = (color: Rgb): string => `#${color.map((value) => value.toString(16).padStart(2, '0')).join('')}`;

function draw(image: HTMLImageElement, width: number, height: number, from: number, to: number): CanvasRenderingContext2D {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext('2d', { willReadFrequently: true })!;
  context.imageSmoothingQuality = 'high';
  context.drawImage(image, image.naturalWidth * from, 0, image.naturalWidth * (to - from), image.naturalHeight, 0, 0, width, height);
  return context;
}

async function lookOf(src: string): Promise<Look> {
  const image = new Image();
  image.crossOrigin = 'anonymous';
  image.referrerPolicy = 'no-referrer';
  image.src = src;
  await image.decode();
  const pixels = (context: CanvasRenderingContext2D): Pixels => context.getImageData(0, 0, context.canvas.width, context.canvas.height);
  // Just inside the edge: scans often have a white or worn border.
  const edge = draw(image, 8, 72, 0.025, 0.13);
  const { base, title, author, veil } = spineColors(pixels(edge), pixels(draw(image, 60, 90, 0, 1)));
  edge.globalAlpha = veil;
  edge.fillStyle = hex(base);
  edge.fillRect(0, 0, 8, 72);
  return { strip: edge.canvas.toDataURL('image/png'), title: hex(title), author: hex(author) };
}

const canShow = async (src: string): Promise<void> => { const image = new Image(); image.referrerPolicy = 'no-referrer'; image.src = src; await image.decode(); };

function dress(spine: HTMLElement): void {
  const src = spine.dataset.spine!;
  const look = looks.get(src);
  if (look) {
    spine.style.setProperty('--strip', `url(${look.strip})`);
    spine.style.setProperty('--title', look.title);
    spine.style.setProperty('--author', look.author);
  } else if (unreadable.has(src)) {
    // Its colours are there, darkened so that light letters always read.
    spine.style.setProperty('--strip', `linear-gradient(rgb(28 20 14 / 0.7) 0 0), url("${src.replace(/["\\\n]/g, encodeURIComponent)}")`);
  } else return;
  spine.classList.add('is-real');
}

export function paintSpines(root: HTMLElement): void {
  for (const spine of root.querySelectorAll<HTMLElement>('[data-spine]')) {
    dress(spine);
    const src = spine.dataset.spine!;
    if (looks.has(src) || unreadable.has(src) || working.has(src)) continue;
    working.add(src);
    void lookOf(src).then((look) => { looks.set(src, look); keep(); }, () => canShow(src).then(() => { unreadable.add(src); }))
      .then(() => { for (const same of document.querySelectorAll<HTMLElement>('[data-spine]')) if (same.dataset.spine === src) dress(same); })
      .catch(() => { /* No connection: it keeps its cloth and is tried again next time. */ })
      .finally(() => working.delete(src));
  }
}
