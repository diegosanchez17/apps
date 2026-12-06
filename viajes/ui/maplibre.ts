// MapLibre (WebGL maps), loaded on demand and shared by the vector street maps and the globe in Mi mundo.
type MapLibre = typeof import('maplibre-gl');

let loading: Promise<MapLibre> | null = null;

export function loadMapLibre(): Promise<MapLibre> {
  loading ??= Promise.all([
    import('maplibre-gl/dist/maplibre-gl.css'),
    import('maplibre-gl'),
    // MapLibre's worker, bundled by Vite: its own relative lookup breaks once the library is bundled.
    import('maplibre-gl/dist/maplibre-gl-worker.mjs?worker&url'),
  ]).then(([, maplibre, worker]) => {
    maplibre.setWorkerUrl(worker.default);
    return maplibre;
  });
  return loading;
}

export function supportsWebGL(): boolean {
  try {
    return !!document.createElement('canvas').getContext('webgl2');
  } catch {
    return false;
  }
}
