// Hash routes so the app works under any GitHub Pages sub-path without server rewrites.
// 'guia' is the old per-destination checklist: such links now open the trip's checklist.
export type DestinationTab = 'itinerario' | 'guia' | 'mapa';
export type RouteName = 'world' | 'trips' | 'trip' | 'documents' | 'checklist' | 'country' | 'destination' | 'diary' | 'wishlist' | 'search' | 'settings';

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
  if (head === 'viaje' && id) return { name: extra === 'documentos' ? 'documents' : extra === 'checklist' ? 'checklist' : 'trip', id };
  if (head === 'pais' && id) return { name: 'country', id };
  if (head === 'destino' && id) {
    const tab: DestinationTab = extra === 'guia' || extra === 'mapa' ? extra : 'itinerario';
    return { name: 'destination', id, tab };
  }
  return { name: 'world' };
}

function toHash(path: string): string {
  return path.startsWith('#') ? path : `#${path.startsWith('/') ? path : `/${path}`}`;
}

export function navigate(path: string): void {
  const hash = toHash(path);
  if (location.hash === hash) window.dispatchEvent(new HashChangeEvent('hashchange'));
  else location.hash = hash;
}

/** The main lists of the side menu. */
const SECTIONS = new Set<RouteName>(['world', 'trips', 'diary', 'wishlist', 'search', 'settings']);

// History bookkeeping, so «back» in the app and the system's swipe back do the same thing.
// Each entry is tagged with its position and the hash of the entry before it.
interface EntryState { idx: number; prev?: string }
const entry = (): EntryState | null => {
  const state = history.state as Partial<EntryState> | null;
  return typeof state?.idx === 'number' ? (state as EntryState) : null;
};
let index = 0;
let lastHash = '';
let goingBack = false;
// A move through history (back/forward) that the browser has already animated, like the iPhone's edge swipe.
let browserAnimated = false;

/** How the route was reached. */
export interface RouteInfo {
  /** The browser already drew a transition (a swipe back or forward): the app must not draw another. */
  browserAnimated: boolean;
}

/**
 * The app's back arrow: steps back through history when the previous screen is where it leads, exactly like
 * the system's swipe back; otherwise (opened from a link, after a reload) goes there.
 */
export function goBack(path: string): void {
  const hash = toHash(path);
  const prev = entry()?.prev;
  // A back arrow that leads to a section's main list (Mis viajes…) returns instead to wherever the screen was
  // opened from, such as the diary, the search or a country.
  if (prev !== undefined && (prev === hash || SECTIONS.has(parseRoute(hash).name))) {
    goingBack = true;
    history.back();
  } else {
    navigate(path);
  }
}

export function onRoute(fn: (route: Route, info: RouteInfo) => void): void {
  lastHash = location.hash;
  const tagged = entry();
  if (tagged) index = tagged.idx;
  else history.replaceState({ idx: 0 } satisfies EntryState, '', location.href);

  window.addEventListener('popstate', (event) => {
    if (!entry()) return; // A new entry (a link), not a move through history.
    // Safari and Chrome say whether they animated it; where they cannot say, a move the app did not start is
    // taken as the swipe (the only way back in the installed app besides the arrow).
    const said = (event as PopStateEvent & { hasUAVisualTransition?: boolean }).hasUAVisualTransition;
    browserAnimated = !goingBack && (said ?? true);
    goingBack = false;
  });

  window.addEventListener('hashchange', () => {
    const tag = entry();
    if (!tag) {
      index += 1;
      history.replaceState({ idx: index, prev: lastHash } satisfies EntryState, '', location.href);
    } else {
      index = tag.idx;
    }
    lastHash = location.hash;
    const info = { browserAnimated };
    browserAnimated = false;
    goingBack = false;
    fn(parseRoute(location.hash), info);
  });

  // Back arrows are links (they work without script and show where they go), but step back through history.
  document.addEventListener('click', (event) => {
    const link = (event.target as HTMLElement).closest<HTMLAnchorElement>('a[data-back]');
    if (!link || event.defaultPrevented || event.metaKey || event.ctrlKey || event.shiftKey) return;
    event.preventDefault();
    goBack(link.getAttribute('href')!);
  });

  fn(parseRoute(location.hash), { browserAnimated: false });
}
