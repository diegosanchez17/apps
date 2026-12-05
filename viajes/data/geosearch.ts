// Place search with OpenStreetMap (Nominatim): free and without a key. Their rules ask for few requests,
// so the screen searches only when the user asks (button or Enter), never on every keystroke.
import type { Coords } from './links';

export interface PlaceResult {
  name: string;
  address: string;
  lat: number;
  lng: number;
}

const ENDPOINT = 'https://nominatim.openstreetmap.org/search';

export async function searchPlaces(query: string, near?: Coords): Promise<PlaceResult[]> {
  const q = query.trim();
  if (!q) return [];
  const url = new URL(ENDPOINT);
  url.searchParams.set('q', q);
  url.searchParams.set('format', 'jsonv2');
  url.searchParams.set('limit', '8');
  url.searchParams.set('accept-language', 'es');
  // Prefer results around the destination (about 50 km), without excluding the rest.
  if (near) url.searchParams.set('viewbox', [near.lng - 0.5, near.lat + 0.5, near.lng + 0.5, near.lat - 0.5].join(','));
  const response = await fetch(url.toString(), { headers: { Accept: 'application/json' } });
  if (!response.ok) throw new Error(`Búsqueda no disponible (${response.status})`);
  const rows = (await response.json()) as { lat: string; lon: string; name?: string; display_name?: string }[];
  return rows.flatMap((row) => {
    const lat = Number(row.lat);
    const lng = Number(row.lon);
    if (!Number.isFinite(lat) || !Number.isFinite(lng)) return [];
    const full = row.display_name ?? '';
    const name = row.name || full.split(',')[0] || q;
    const address = full.startsWith(`${name}, `) ? full.slice(name.length + 2) : full;
    return [{ name, address, lat, lng }];
  });
}
