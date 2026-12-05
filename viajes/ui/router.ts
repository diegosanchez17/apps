// Hash routes so the app works under any GitHub Pages sub-path without server rewrites.
export type DestinationTab = 'itinerario' | 'guia' | 'mapa';
export type RouteName = 'world' | 'trips' | 'trip' | 'documents' | 'country' | 'destination' | 'diary' | 'wishlist' | 'search' | 'settings';

export interface Route {
  name: RouteName;
  id?: string;
  tab?: DestinationTab;
}

const SIMPLE: Record<string, RouteName> = {
  viajes: 'trips',
  diario: 'diary',
  wishlist: 'wishlist',
  buscar: 'search',
  ajustes: 'settings',
};

export function parseRoute(hash: string): Route {
  const parts = hash.replace(/^#\/?/, '').split('/').filter(Boolean).map(decodeURIComponent);
  const [head, id, extra] = parts;
  if (!head) return { name: 'world' };
  if (SIMPLE[head] && !id) return { name: SIMPLE[head] };
  if (head === 'viaje' && id) return { name: extra === 'documentos' ? 'documents' : 'trip', id };
  if (head === 'pais' && id) return { name: 'country', id };
  if (head === 'destino' && id) {
    const tab: DestinationTab = extra === 'guia' || extra === 'mapa' ? extra : 'itinerario';
    return { name: 'destination', id, tab };
  }
  return { name: 'world' };
}

export function navigate(path: string): void {
  const hash = `#${path.startsWith('/') ? path : `/${path}`}`;
  if (location.hash === hash) window.dispatchEvent(new HashChangeEvent('hashchange'));
  else location.hash = hash;
}

export function onRoute(fn: (route: Route) => void): void {
  window.addEventListener('hashchange', () => fn(parseRoute(location.hash)));
  fn(parseRoute(location.hash));
}
