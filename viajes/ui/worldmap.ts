// World map of visited and upcoming countries. No tiles: just country shapes in the app's palette.
import 'leaflet/dist/leaflet.css';
import L from 'leaflet';
import { feature } from 'topojson-client';
import type { FeatureCollection, Geometry } from 'geojson';
import type { Topology, GeometryCollection } from 'topojson-specification';
import world from 'world-atlas/countries-110m.json';
import { numericToAlpha2 } from '../data/countries';
import type { CountryStatus } from '../data/types';

// Pastel pink for visited, pastel orange for upcoming (same as the legend in Mi Mundo).
const COLORS: Record<CountryStatus, string> = { visited: '#f2a7bb', wished: '#f8c48f', none: '#e6dccb' };

let shapes: FeatureCollection<Geometry, { name: string }> | null = null;

// Rings that cross the antimeridian (Russia, Fiji) would draw a line across the whole map: shift their
// western half by 360° so they continue past 180° instead.
function unwrap(ring: number[][]): number[][] {
  const crosses = ring.some(([lng]) => lng > 160) && ring.some(([lng]) => lng < -160);
  return crosses ? ring.map(([lng, lat]) => [lng < 0 ? lng + 360 : lng, lat]) : ring;
}

function fixGeometry(geometry: Geometry): Geometry {
  if (geometry.type === 'Polygon') return { ...geometry, coordinates: geometry.coordinates.map(unwrap) };
  if (geometry.type === 'MultiPolygon') return { ...geometry, coordinates: geometry.coordinates.map((poly) => poly.map(unwrap)) };
  return geometry;
}

function countriesGeo(): FeatureCollection<Geometry, { name: string }> {
  if (shapes) return shapes;
  const topology = world as unknown as Topology<{ countries: GeometryCollection<{ name: string }> }>;
  const all = feature(topology, topology.objects.countries) as FeatureCollection<Geometry, { name: string }>;
  shapes = {
    ...all,
    features: all.features.filter((f) => f.id !== '010').map((f) => ({ ...f, geometry: fixGeometry(f.geometry) })),
  };
  return shapes;
}

export function mountWorldMap(el: HTMLElement, statusOf: (code: string) => CountryStatus, onPick: (code: string) => void): () => void {
  const map = L.map(el, {
    zoomControl: false,
    attributionControl: false,
    worldCopyJump: false,
    minZoom: 0,
    maxZoom: 6,
    zoomSnap: 0.1,
    maxBounds: [[-70, -200], [86, 215]],
    maxBoundsViscosity: 0.8,
  });
  const layer = L.geoJSON(countriesGeo(), {
    style: (f) => {
      const code = numericToAlpha2(String(f?.id ?? '')) ?? '';
      const status = statusOf(code);
      return { color: '#faf7f2', weight: 0.8, fillColor: COLORS[status], fillOpacity: 1 };
    },
    onEachFeature: (f, shape) => {
      const code = numericToAlpha2(String(f.id ?? ''));
      if (!code) return;
      shape.on('click', () => onPick(code));
    },
  }).addTo(map);
  map.fitBounds([[-56, -168], [78, 190]]);
  const resize = new ResizeObserver(() => map.invalidateSize());
  resize.observe(el);
  void layer;
  return () => {
    resize.disconnect();
    map.remove();
  };
}
