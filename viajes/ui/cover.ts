// Cover backgrounds: the photo with a soft dark fade for legible text or, without a photo, one vivid solid colour
// from the palette with a fine paper grain, so an empty cover looks intentional rather than half-loaded.
const COLORS = [
  '#13a89e', // lagoon
  '#2f86d6', // sea
  '#f2583e', // coral
  '#7c5cff', // dusk
  '#e8a317', // mango
  '#18a058', // jungle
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
/** The darkening at the bottom of every cover, so white text reads on any photo. */
export const FADE = 'linear-gradient(180deg, rgb(20 18 15 / 0) 40%, rgb(20 18 15 / 0.55) 100%)';

export function coverStyle(seed: string, url?: string): string {
  if (url) return `${FADE}, url("${url}") center / cover no-repeat`;
  return `${FADE}, ${GRAIN} repeat, ${coverColor(seed)}`;
}
