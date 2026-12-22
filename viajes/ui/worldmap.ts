// World map of visited and upcoming countries: a 3D globe (MapLibre) that turns slowly, or a flat Leaflet map
// where WebGL is missing. No tiles: just country shapes in the app's palette.
// Shapes come from the 1:50m Natural Earth set (loaded on demand), detailed enough for Cabo Verde or the Canaries;
// countries too small to see at world scale also get a dot so they can be found and tapped.
import 'leaflet/dist/leaflet.css';
import L from 'leaflet';
import { feature } from 'topojson-client';
import type { Feature, FeatureCollection, Geometry, Position } from 'geojson';
import type { Topology, GeometryCollection } from 'topojson-specification';
import { numericToAlpha2 } from '../data/countries';
import type { CountryStatus } from '../data/types';
import { prefersReducedMotion } from '../../shared/motion';
import { loadMapLibre, supportsWebGL } from './maplibre';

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

const codeOf = (f?: Country): string => numericToAlpha2(String(f?.id ?? '')) ?? '';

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
  /** Tells whether the map is zoomed in past the whole-world view, whenever that changes. */
  onZoomed: (listener: (zoomedIn: boolean) => void) => void;
  /** Flies to a country (ISO alpha-2); false if the map has no shape for it. */
  focus: (code: string) => boolean;
  destroy: () => void;
}

export function mountWorldMap(el: HTMLElement, statusOf: (code: string) => CountryStatus, onPick: (code: string) => void): WorldMap {
  return supportsWebGL() ? mountGlobe(el, statusOf, onPick) : mountFlatMap(el, statusOf, onPick);
}

/** Bounding box of the (antimeridian-fixed) outline: [west, south, east, north]; east may pass 180. */
function bbox(geometry: Geometry): [number, number, number, number] {
  let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
  for (const poly of polygons(geometry)) for (const [x, y] of poly[0]) {
    minX = Math.min(minX, x); maxX = Math.max(maxX, x);
    minY = Math.min(minY, y); maxY = Math.max(maxY, y);
  }
  return [minX, minY, maxX, maxY];
}

/** Where the globe on screen is facing, for the opening screen to land on it. */
let facing: (() => { lng: number; lat: number }) | null = null;
export const globeCentre = (): { lng: number; lat: number } | null => facing?.() ?? null;

function mountGlobe(el: HTMLElement, statusOf: (code: string) => CountryStatus, onPick: (code: string) => void): WorldMap {
  type GlMap = import('maplibre-gl').Map;
  let map: GlMap | null = null;
  let alive = true;
  let spinning = !prefersReducedMotion();
  let visible = true;
  let queued: string | null = null;
  const boxes = new Map<string, [number, number, number, number]>();
  const panel = el.closest<HTMLElement>('.map-panel');
  let zoomListener = (_zoomedIn: boolean): void => undefined;
  let zoomedIn = false;

  // Zoom at which the whole globe fits the box with a little air around it.
  const fitZoom = (): number => Math.log2((0.88 * Math.min(el.clientWidth, el.clientHeight || el.clientWidth) * Math.PI) / 512);

  const colors = () => ({
    sea: token('--sand-2'), land: token('--map-none'), line: token('--map-line'),
    visited: token('--done'), wished: token('--next'),
  });
  const fillColor = (c: ReturnType<typeof colors>): unknown => ['match', ['get', 'status'], 'visited', c.visited, 'wished', c.wished, c.land];

  // A slow turn westwards while nobody touches it, like a desk globe.
  const spin = (): void => {
    if (!map || !spinning || !visible) return;
    const center = map.getCenter();
    center.lng -= 6;
    map.easeTo({ center, duration: 1500, easing: (t) => t });
  };
  const stop = (): void => {
    spinning = false;
    map?.stop();
  };

  const focusNow = (code: string): boolean => {
    const box = boxes.get(code);
    if (!map || !box) return false;
    stop();
    const [w, s, e, n] = box;
    let lng = (w + e) / 2;
    if (lng > 180) lng -= 360;
    const span = Math.max(e - w, (n - s) * 1.4, 0.5);
    const zoom = Math.min(4.2, Math.max(fitZoom() + 0.6, Math.log2(360 / span) - 0.4));
    map.flyTo({ center: [lng, (s + n) / 2], zoom, duration: 1400, essential: true });
    return true;
  };

  void Promise.all([loadMapLibre(), worldShapes()]).then(([maplibre, { countries, dots }]) => {
    if (!alive) return;
    const features = countries.features.map((f) => {
      const code = codeOf(f);
      if (code) boxes.set(code, bbox(f.geometry));
      return { type: 'Feature' as const, geometry: f.geometry, properties: { code, status: code ? statusOf(code) : 'none' } };
    });
    const points = dots.map(({ feature: f, at }) => {
      const [lat, lng] = at as [number, number];
      const code = codeOf(f);
      return { type: 'Feature' as const, geometry: { type: 'Point' as const, coordinates: [lng, lat] }, properties: { code, status: statusOf(code) } };
    });
    // Start facing the places already marked, or Europe and Africa.
    const marked = [...boxes.entries()].filter(([code]) => statusOf(code) !== 'none').map(([, b]) => b);
    let startLng = marked.length ? marked.reduce((sum, [w, , e]) => sum + (w + e) / 2, 0) / marked.length : 10;
    if (startLng > 180) startLng -= 360;
    const c = colors();
    map = new maplibre.Map({
      container: el,
      attributionControl: false,
      center: [startLng, 22],
      zoom: fitZoom(),
      minZoom: -1,
      maxZoom: 6,
      renderWorldCopies: false,
      dragRotate: false,
      pitchWithRotate: false,
      touchPitch: false,
      scrollZoom: false,
      style: {
        version: 8,
        projection: { type: 'globe' },
        sky: { 'atmosphere-blend': ['interpolate', ['linear'], ['zoom'], 0, 1, 4, 0.6, 6, 0] },
        sources: {
          countries: { type: 'geojson', data: { type: 'FeatureCollection', features } },
          dots: { type: 'geojson', data: { type: 'FeatureCollection', features: points } },
        },
        layers: [
          { id: 'sea', type: 'background', paint: { 'background-color': c.sea } },
          { id: 'countries', type: 'fill', source: 'countries', paint: { 'fill-color': fillColor(c) as never } },
          { id: 'borders', type: 'line', source: 'countries', paint: { 'line-color': c.line, 'line-width': ['interpolate', ['linear'], ['zoom'], 0, 0.4, 5, 1.2] } },
          {
            id: 'dots', type: 'circle', source: 'dots',
            paint: {
              'circle-color': fillColor(c) as never,
              // Small countries and islands: a pinpoint on the whole globe, hidden when not marked, a little
              // bigger only once zoomed in.
              'circle-radius': ['interpolate', ['linear'], ['zoom'],
                1, ['case', ['==', ['get', 'status'], 'none'], 0, 1.6],
                3, ['case', ['==', ['get', 'status'], 'none'], 1.2, 2.2],
                5, ['case', ['==', ['get', 'status'], 'none'], 2, 3.2]],
              'circle-stroke-color': c.line,
              'circle-stroke-width': ['interpolate', ['linear'], ['zoom'], 2, 0, 4, 0.6],
            },
          },
        ],
      },
    });
    facing = () => map!.getCenter();
    map.addControl(new maplibre.NavigationControl({ showCompass: false }), 'bottom-right');
    // Light from the top left and a soft shadow: a disc laid over the globe, which MapLibre always keeps
    // centred. The camera's perspective shrinks the visible edge, so it is measured: walking east along a
    // great circle from the centre, the farthest point on screen is the horizon.
    const shade = document.createElement('div');
    shade.className = 'globe-shade';
    shade.setAttribute('aria-hidden', 'true');
    el.appendChild(shade);
    const rad = Math.PI / 180;
    const sizeShade = (): void => {
      const { lng, lat } = map!.getCenter();
      const middle = map!.project([lng, lat]);
      const φ1 = lat * rad;
      let r = 0;
      for (let deg = 50; deg <= 100; deg += 0.5) {
        const δ = deg * rad;
        const φ2 = Math.asin(Math.sin(φ1) * Math.cos(δ));
        const λ2 = lng * rad + Math.atan2(Math.sin(δ) * Math.cos(φ1), Math.cos(δ) - Math.sin(φ1) * Math.sin(φ2));
        const p = map!.project([λ2 / rad, φ2 / rad]);
        r = Math.max(r, Math.hypot(p.x - middle.x, p.y - middle.y));
      }
      const d = 2 * r;
      shade.style.setProperty('--d', `${d}px`);
      shade.classList.toggle('off', d > Math.max(el.clientWidth, el.clientHeight) * 1.3);
    };
    sizeShade();
    map.on('move', sizeShade);
    map.on('zoomend', () => {
      const now = map!.getZoom() > fitZoom() + 0.4;
      if (now !== zoomedIn) zoomListener((zoomedIn = now));
    });
    map.on('resize', sizeShade);
    for (const layer of ['countries', 'dots']) {
      map.on('click', layer, (event) => {
        const code = event.features?.[0]?.properties?.code as string | undefined;
        if (code) onPick(code);
      });
      map.on('mouseenter', layer, () => { map!.getCanvas().style.cursor = 'pointer'; });
      map.on('mouseleave', layer, () => { map!.getCanvas().style.cursor = ''; });
    }
    // Any touch, drag or zoom by hand stops the turning for good.
    map.on('mousedown', stop);
    map.on('touchstart', stop);
    map.on('wheel', stop);
    map.on('moveend', spin);
    map.once('load', () => {
      el.classList.add('globe-ready');
      if (queued) focusNow(queued);
      else spin();
    });
  });

  // Light or dark switched: repaint the globe.
  const onTheme = (): void => {
    if (!map?.isStyleLoaded()) return;
    const c = colors();
    map.setPaintProperty('sea', 'background-color', c.sea);
    map.setPaintProperty('countries', 'fill-color', fillColor(c) as never);
    map.setPaintProperty('borders', 'line-color', c.line);
    map.setPaintProperty('dots', 'circle-color', fillColor(c) as never);
    map.setPaintProperty('dots', 'circle-stroke-color', c.line);
  };
  window.addEventListener('themechange', onTheme);
  // Wheel zoom only full screen, so scrolling the page over the globe keeps scrolling the page.
  const full = new MutationObserver(() => {
    if (!map) return;
    if (panel?.classList.contains('is-full')) map.scrollZoom.enable();
    else map.scrollZoom.disable();
  });
  if (panel) full.observe(panel, { attributes: true, attributeFilter: ['class'] });
  // Off screen, stop turning (and drawing).
  const seen = new IntersectionObserver(([entry]) => {
    const was = visible;
    visible = entry.isIntersecting;
    if (visible && !was) spin();
  });
  seen.observe(el);

  return {
    fitWorld: () => {
      if (!map) return;
      map.resize();
      map.easeTo({ zoom: fitZoom(), pitch: 0, bearing: 0, duration: 600 });
    },
    onZoomed: (listener) => { zoomListener = listener; },
    focus: (code) => {
      if (!map?.isStyleLoaded()) {
        queued = code;
        return true;
      }
      return focusNow(code);
    },
    destroy: () => {
      alive = false;
      facing = null;
      window.removeEventListener('themechange', onTheme);
      full.disconnect();
      seen.disconnect();
      map?.remove();
    },
  };
}

function mountFlatMap(el: HTMLElement, statusOf: (code: string) => CountryStatus, onPick: (code: string) => void): WorldMap {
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
  const worldZoom = map.getZoom();
  let zoomListener = (_zoomedIn: boolean): void => undefined;
  let zoomedIn = false;
  map.on('zoomend', () => {
    const now = map.getZoom() > worldZoom + 0.4;
    if (now !== zoomedIn) zoomListener((zoomedIn = now));
  });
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
        radius: marked ? 2 : 1.2,
        color: token('--map-line'),
        weight: 0,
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
    onZoomed: (listener) => { zoomListener = listener; },
    focus,
    destroy: () => {
      alive = false;
      window.removeEventListener('themechange', onScheme);
      resize.disconnect();
      map.remove();
    },
  };
}
