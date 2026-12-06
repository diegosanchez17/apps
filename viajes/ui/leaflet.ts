// Shared Leaflet setup for the destination map and the location picker.
import 'leaflet/dist/leaflet.css';
import L from 'leaflet';
import { icon, type IconName } from '../../shared/icons';

export { L };

// OpenFreeMap: OpenStreetMap data drawn as vector maps, free and without keys or limits. «Positron» is calm,
// so the coloured pins stand out; CSS warms it onto the sand palette and turns it into a night map in dark mode
// (OpenFreeMap's own dark style is almost black, with land and sea hard to tell apart).
// MapLibre (WebGL) is loaded on demand the first time a map opens; if it can't run, OpenStreetMap's own tiles stay.
const STYLE = 'https://tiles.openfreemap.org/styles/positron';
const ATTRIBUTION = '<a href="https://openfreemap.org" target="_blank" rel="noopener">OpenFreeMap</a> '
  + '&copy; <a href="https://www.openmaptiles.org/" target="_blank" rel="noopener">OpenMapTiles</a> '
  + '&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a>';

let vector: Promise<typeof import('@maplibre/maplibre-gl-leaflet')> | null = null;
function loadVector(): Promise<typeof import('@maplibre/maplibre-gl-leaflet')> {
  vector ??= Promise.all([
    import('maplibre-gl/dist/maplibre-gl.css'),
    import('maplibre-gl'),
    // MapLibre's worker, bundled by Vite: its own relative lookup breaks once the library is bundled.
    import('maplibre-gl/dist/maplibre-gl-worker.mjs?worker&url'),
    import('@maplibre/maplibre-gl-leaflet'),
  ]).then(([, maplibre, worker, mod]) => {
    maplibre.setWorkerUrl(worker.default);
    return mod;
  });
  return vector;
}

function supportsWebGL(): boolean {
  try {
    return !!document.createElement('canvas').getContext('webgl2');
  } catch {
    return false;
  }
}

export function baseMap(el: HTMLElement, options: L.MapOptions = {}): L.Map {
  const map = L.map(el, { zoomControl: false, attributionControl: true, ...options });
  map.attributionControl.setPrefix(false);
  L.control.zoom({ position: 'bottomright' }).addTo(map);

  const raster = (): void => {
    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19,
      className: 'map-tiles',
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
    }).addTo(map);
  };
  if (!supportsWebGL()) {
    raster();
    return map;
  }

  let alive = true;
  map.on('unload', () => { alive = false; });
  loadVector().then(({ maplibreGL }) => {
    if (!alive) return;
    const layer = maplibreGL({ style: STYLE, attributionControl: false });
    layer.options.attribution = ATTRIBUTION;
    layer.addTo(map);
  }).catch(() => { if (alive) raster(); });
  return map;
}

/** Leaflet measures its container on creation; sheets animate in, so re-measure once they settle. */
export function settle(map: L.Map): void {
  requestAnimationFrame(() => map.invalidateSize());
  window.setTimeout(() => map.invalidateSize(), 350);
}

export function pinIcon(color: string, name: IconName, size = 34): L.DivIcon {
  return L.divIcon({
    className: 'map-pin',
    html: `<span style="--pin:${color};width:${size}px;height:${size}px">${icon(name)}</span>`,
    iconSize: [size, size],
    iconAnchor: [size / 2, size / 2],
  });
}
