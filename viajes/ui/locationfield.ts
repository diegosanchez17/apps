// Location field: search the place on OpenStreetMap, pick a result, and fine-tune the pin by tapping the map.
import { icon } from '../../shared/icons';
import { escapeHtml } from '../../shared/html';
import { searchPlaces, type PlaceResult } from '../data/geosearch';
import type { Coords } from '../data/links';
import { baseMap, L, pinIcon, settle } from './leaflet';

/** Value of a location field. */
export interface LocationValue {
  lat?: number;
  lng?: number;
}

const PIN = '#f0356f';

export function locationField(
  label: string, value: unknown, center: Coords | undefined, onChange: (value: LocationValue) => void,
  placeholder = 'Busca el sitio, p. ej. «Freedom Beach»',
): HTMLElement {
  const wrap = document.createElement('div');
  const current = (value ?? {}) as LocationValue;
  let coords: Coords | null = current.lat !== undefined && current.lng !== undefined ? { lat: current.lat, lng: current.lng } : null;
  wrap.innerHTML = `
    <span class="field-label">${escapeHtml(label)}</span>
    <form class="loc-search" role="search">
      <input class="input" type="search" placeholder="${escapeHtml(placeholder)}" aria-label="Buscar el sitio en el mapa" enterkeyhint="search">
      <button type="submit" class="btn">${icon('search')}<span class="sr-only">Buscar</span></button>
    </form>
    <ul class="loc-results" aria-live="polite"></ul>
    <div class="loc-map" aria-label="Mapa de la ubicación"></div>
    <p class="field-hint loc-status"></p>`;
  const input = wrap.querySelector<HTMLInputElement>('input')!;
  const results = wrap.querySelector<HTMLUListElement>('.loc-results')!;
  const status = wrap.querySelector<HTMLElement>('.loc-status')!;

  const map = baseMap(wrap.querySelector<HTMLElement>('.loc-map')!, { scrollWheelZoom: false });
  const start = coords ?? center;
  map.setView(start ? [start.lat, start.lng] : [20, 0], coords ? 16 : start ? 12 : 2);
  let marker: L.Marker | null = null;

  const show = (): void => {
    marker?.remove();
    marker = coords ? L.marker([coords.lat, coords.lng], { icon: pinIcon(PIN, 'pin') }).addTo(map) : null;
    status.textContent = coords ? 'Toca el mapa para ajustar el punto.' : 'Busca el sitio o toca el mapa para colocarlo.';
  };
  const set = (next: Coords): void => {
    coords = { lat: Number(next.lat.toFixed(6)), lng: Number(next.lng.toFixed(6)) };
    show();
    onChange({ ...coords });
  };
  show();
  settle(map);
  // The field lives in a sheet that may be removed at any time: drop the map with it.
  new MutationObserver((_, observer) => {
    if (!wrap.isConnected && wrap.dataset.mounted) {
      observer.disconnect();
      map.remove();
    }
    if (wrap.isConnected) wrap.dataset.mounted = '1';
  }).observe(document.body, { childList: true, subtree: true });

  map.on('click', (event: L.LeafletMouseEvent) => set(event.latlng));

  const paintResults = (list: PlaceResult[]): void => {
    results.innerHTML = list.map((r, index) => `
      <li><button type="button" data-result="${index}"><strong>${escapeHtml(r.name)}</strong><small>${escapeHtml(r.address)}</small></button></li>`).join('');
    results.querySelectorAll<HTMLButtonElement>('[data-result]').forEach((button) => {
      button.addEventListener('click', () => {
        const chosen = list[Number(button.dataset.result)];
        results.innerHTML = '';
        set(chosen);
        map.setView([chosen.lat, chosen.lng], 16);
      });
    });
  };

  // Searches only on submit (button or Enter): OpenStreetMap asks for no more than one request per second.
  let busy = false;
  wrap.querySelector('form')!.addEventListener('submit', async (event) => {
    event.preventDefault();
    if (busy || !input.value.trim()) return;
    busy = true;
    status.textContent = 'Buscando…';
    try {
      const found = await searchPlaces(input.value, coords ?? center);
      paintResults(found);
      status.textContent = found.length ? 'Elige un resultado.' : 'No lo encuentro. Prueba con otro nombre o toca el mapa.';
    } catch {
      status.textContent = navigator.onLine ? 'La búsqueda no responde ahora. Toca el mapa para colocarlo.' : 'Sin conexión: no se puede buscar.';
    } finally {
      busy = false;
    }
  });
  return wrap;
}
