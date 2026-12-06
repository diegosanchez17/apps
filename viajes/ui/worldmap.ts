// World map of visited and upcoming countries. No tiles: just country shapes in the app's palette.
// Shapes come from the 1:50m Natural Earth set (loaded on demand), detailed enough for Cabo Verde or the Canaries;
// countries too small to see at world scale also get a dot so they can be found and tapped.
import 'leaflet/dist/leaflet.css';
import L from 'leaflet';
import { feature } from 'topojson-client';
import type { Feature, FeatureCollection, Geometry, Position } from 'geojson';
import type { Topology, GeometryCollection } from 'topojson-specification';
import { numericToAlpha2 } from '../data/countries';
import type { CountryStatus } from '../data/types';

type Country = Feature<Geometry, { name: string }>;
interface WorldShapes {
  countries: FeatureCollection<Geometry, { name: string }>;
  /** Small countries and where to draw their dot. */
  dots: { feature: Country; at: L.LatLngExpression }[];
}

// Colours come from the theme tokens, so the map follows light and dark mode.
const TOKENS: Record<CountryStatus, string> = { visited: '--done', wished: '--next', none: '--map-none' };
const token = (name: string): string => getComputedStyle(document.documentElement).getPropertyValue(name).trim();

/** Land area under this many square degrees is a speck at world zoom (Cabo Verde is about 0.35). */
const SMALL = 0.5;

// Rings that cross the antimeridian (Russia, Fiji) would draw a line across the whole map: shift their
// western half by 360° so they continue past 180° instead.
function unwrap(ring: Position[]): Position[] {
  const crosses = ring.some(([lng]) => lng > 160) && ring.some(([lng]) => lng < -160);
  return crosses ? ring.map(([lng, lat]) => [lng < 0 ? lng + 360 : lng, lat]) : ring;
}

function polygons(geometry: Geometry): Position[][][] {
  if (geometry.type === 'Polygon') return [geometry.coordinates];
  if (geometry.type === 'MultiPolygon') return geometry.coordinates;
  return [];
}

function fixGeometry(geometry: Geometry): Geometry {
  if (geometry.type === 'Polygon') return { ...geometry, coordinates: geometry.coordinates.map(unwrap) };
  if (geometry.type === 'MultiPolygon') return { ...geometry, coordinates: geometry.coordinates.map((poly) => poly.map(unwrap)) };
  return geometry;
}

/** Planar area of the outer rings, in square degrees: only used to tell tiny countries apart. */
function area(geometry: Geometry): number {
  return polygons(geometry).reduce((sum, [outer]) => {
    let twice = 0;
    for (let i = 0; i < outer.length - 1; i++) twice += outer[i][0] * outer[i + 1][1] - outer[i + 1][0] * outer[i][1];
    return sum + Math.abs(twice) / 2;
  }, 0);
}

/** Centre of the country's bounding box. */
function centre(geometry: Geometry): L.LatLngExpression {
  let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
  for (const poly of polygons(geometry)) for (const [x, y] of poly[0]) {
    minX = Math.min(minX, x); maxX = Math.max(maxX, x);
    minY = Math.min(minY, y); maxY = Math.max(maxY, y);
  }
  return [(minY + maxY) / 2, (minX + maxX) / 2];
}

let shapes: Promise<WorldShapes> | null = null;

function worldShapes(): Promise<WorldShapes> {
  shapes ??= import('world-atlas/countries-50m.json').then(({ default: world }) => {
    const topology = world as unknown as Topology<{ countries: GeometryCollection<{ name: string }> }>;
    const all = feature(topology, topology.objects.countries) as FeatureCollection<Geometry, { name: string }>;
    const features = all.features.filter((f) => f.id !== '010').map((f) => ({ ...f, geometry: fixGeometry(f.geometry) }));
    const dots = features
      .filter((f) => numericToAlpha2(String(f.id ?? '')) && area(f.geometry) < SMALL)
      .map((f) => ({ feature: f, at: centre(f.geometry) }));
    return { countries: { ...all, features }, dots };
  });
  return shapes;
}

export interface WorldMap {
  /** Back to the whole world in view. */
  fitWorld: () => void;
  /** Flies to a country (ISO alpha-2); false if the map has no shape for it. */
  focus: (code: string) => boolean;
  destroy: () => void;
}

export function mountWorldMap(el: HTMLElement, statusOf: (code: string) => CountryStatus, onPick: (code: string) => void): WorldMap {
  const map = L.map(el, {
    // Zoom buttons exist always; CSS shows them only when the map is full screen.
    zoomControl: true,
    attributionControl: false,
    worldCopyJump: false,
    minZoom: 0,
    maxZoom: 7,
    zoomSnap: 0.1,
    maxBounds: [[-70, -200], [86, 215]],
    maxBoundsViscosity: 0.8,
  });
  const fitWorld = (): void => { map.fitBounds([[-56, -168], [78, 190]]); };
  fitWorld();
  const codeOf = (f?: Country): string => numericToAlpha2(String(f?.id ?? '')) ?? '';
  const fill = (f?: Country): string => token(TOKENS[statusOf(codeOf(f))]);

  let alive = true;
  let restyle = (): void => undefined;
  // Where each country is, filled once the shapes load: its outline, or the dot of a tiny one.
  const places = new Map<string, L.LatLngBounds>();
  void worldShapes().then(({ countries, dots }) => {
    if (!alive) return;
    const style = (f?: Country): L.PathOptions => ({ color: token('--map-line'), weight: 0.6, fillColor: fill(f), fillOpacity: 1 });
    const layer = L.geoJSON(countries, {
      style,
      onEachFeature: (f, shape) => {
        const code = codeOf(f);
        if (!code) return;
        shape.on('click', () => onPick(code));
        places.set(code, (shape as L.Polygon).getBounds());
      },
    }).addTo(map);
    dots.forEach(({ feature: f, at }) => places.set(codeOf(f), L.latLng(at).toBounds(400_000)));
    const markers = dots.map(({ feature: f, at }) => {
      const marked = statusOf(codeOf(f)) !== 'none';
      return L.circleMarker(at, {
        radius: marked ? 4.5 : 2.5,
        color: token('--map-line'),
        weight: 1,
        fillColor: fill(f),
        fillOpacity: 1,
        bubblingMouseEvents: false,
      }).on('click', () => onPick(codeOf(f))).addTo(map);
    });
    restyle = () => {
      layer.setStyle(style);
      markers.forEach((marker, i) => marker.setStyle({ color: token('--map-line'), fillColor: fill(dots[i].feature) }));
    };
  });

  // Switching between light and dark (in Ajustes or on the phone) while the app is open repaints the map too.
  const onScheme = (): void => restyle();
  window.addEventListener('themechange', onScheme);
  const resize = new ResizeObserver(() => map.invalidateSize());
  resize.observe(el);
  const focus = (code: string): boolean => {
    const bounds = places.get(code);
    if (!bounds) return false;
    map.flyToBounds(bounds, { padding: [24, 24], maxZoom: 5, duration: 0.8 });
    return true;
  };
  return {
    fitWorld,
    focus,
    destroy: () => {
      alive = false;
      window.removeEventListener('themechange', onScheme);
      resize.disconnect();
      map.remove();
    },
  };
}
