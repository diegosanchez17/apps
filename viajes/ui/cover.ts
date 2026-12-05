// Cover backgrounds: the photo with a soft dark fade for legible text, or a calm deterministic gradient.
const PAIRS: [string, string][] = [
  ['#c9d6cb', '#5f7f6a'], // sage
  ['#cfdde7', '#6b8fa8'], // soft blue
  ['#ead9c0', '#b08b5b'], // sand
  ['#e8cfc0', '#b4735a'], // terracotta
  ['#d8d4e6', '#7a7aa6'], // lavender dusk
  ['#d3e3dd', '#4f8a83'], // lagoon
];

function hash(text: string): number {
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 16777619);
  return h >>> 0;
}

export function coverColors(seed: string): [string, string] {
  return PAIRS[hash(seed) % PAIRS.length];
}

/** CSS `background` value. `url` is an already resolved image URL (see repo.photoUrl). */
export function coverStyle(seed: string, url?: string): string {
  const fade = 'linear-gradient(180deg, rgb(20 18 15 / 0) 35%, rgb(20 18 15 / 0.62) 100%)';
  if (url) return `${fade}, url("${url}") center / cover no-repeat`;
  const [light, deep] = coverColors(seed);
  const angle = 120 + (hash(`${seed}a`) % 90);
  return `${fade}, radial-gradient(circle at 78% 18%, rgb(255 255 255 / 0.35), transparent 45%), linear-gradient(${angle}deg, ${light}, ${deep})`;
}
