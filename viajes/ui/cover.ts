// Cover backgrounds: the photo with a soft dark fade for legible text or, without a photo, one calm solid colour
// from the palette with a fine paper grain, so an empty cover looks intentional rather than half-loaded.
const COLORS = [
  '#6f8b78', // sage
  '#6f8fa6', // sea
  '#a88a64', // sand
  '#b4775f', // terracotta
  '#85819f', // dusk
  '#5f8f88', // lagoon
];

// Fine noise, tiled; it keeps flat colour from looking like a placeholder.
const GRAIN = `url("data:image/svg+xml,${encodeURIComponent(
  '<svg xmlns="http://www.w3.org/2000/svg" width="160" height="160"><filter id="n"><feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="2" stitchTiles="stitch"/><feColorMatrix values="0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  0 0 0 0.09 0"/></filter><rect width="100%" height="100%" filter="url(#n)"/></svg>',
)}")`;

function hash(text: string): number {
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 16777619);
  return h >>> 0;
}

export function coverColor(seed: string): string {
  return COLORS[hash(seed) % COLORS.length];
}

/** CSS `background` value. `url` is an already resolved image URL (see repo.photoUrl). */
export function coverStyle(seed: string, url?: string): string {
  const fade = 'linear-gradient(180deg, rgb(20 18 15 / 0) 40%, rgb(20 18 15 / 0.55) 100%)';
  if (url) return `${fade}, url("${url}") center / cover no-repeat`;
  return `${fade}, ${GRAIN} repeat, ${coverColor(seed)}`;
}
