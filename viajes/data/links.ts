export interface Coords {
  lat: number;
  lng: number;
}

const PATTERNS = [
  /!3d(-?\d+(?:\.\d+)?)!4d(-?\d+(?:\.\d+)?)/, // Exact pin inside the data= blob, more precise than the viewport.
  /@(-?\d+(?:\.\d+)?),\s*(-?\d+(?:\.\d+)?)/,
  /[?&](?:q|ll|query|center|destination)=(-?\d+(?:\.\d+)?),\s*(-?\d+(?:\.\d+)?)/,
  /^\s*(-?\d+(?:\.\d+)?),\s*(-?\d+(?:\.\d+)?)\s*$/,
];

// Reads coordinates from a pasted Google Maps link (or a plain "lat, lng"). Short links hide them: null.
export function parseMapsCoords(url: string): Coords | null {
  const text = decodeURIComponent(url ?? '');
  for (const pattern of PATTERNS) {
    const match = text.match(pattern);
    if (!match) continue;
    const lat = Number(match[1]);
    const lng = Number(match[2]);
    if (Math.abs(lat) <= 90 && Math.abs(lng) <= 180) return { lat, lng };
  }
  return null;
}

export function normalizeUrl(text: string): string {
  const value = (text ?? '').trim();
  if (!value) return '';
  // Only web links: a javascript: or data: link would run code when tapped.
  if (/^[a-z][a-z0-9+.-]*:/i.test(value)) return /^https?:\/\//i.test(value) ? value : '';
  return `https://${value}`;
}

export function mapsLink(coords: Coords | undefined, name: string): string {
  if (coords) return `https://www.google.com/maps/search/?api=1&query=${coords.lat},${coords.lng}`;
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(name)}`;
}
