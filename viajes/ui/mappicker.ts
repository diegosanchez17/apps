// Tap-to-place location picker in a sheet.
import type { Coords } from '../data/links';
import { baseMap, L, pinIcon, settle } from './leaflet';
import { openSheet } from './sheet';

export function pickOnMap(start: Coords | null, fallback?: Coords): Promise<Coords | null> {
  return new Promise((resolve) => {
    let chosen: Coords | null = start;
    let answer: Coords | null = null;
    const body = document.createElement('div');
    body.innerHTML = '<p class="field-hint">Toca el mapa para colocar el punto.</p><div class="map-picker"></div>';
    const sheet = openSheet({
      title: 'Elegir ubicación',
      body,
      tall: true,
      actions: [
        { label: 'Cancelar', onClick: () => undefined },
        { label: 'Usar esta ubicación', primary: true, onClick: () => { answer = chosen; } },
      ],
      onClose: () => {
        map.remove();
        resolve(answer);
      },
    });
    const center = start ?? fallback ?? { lat: 20, lng: 0 };
    const map = baseMap(body.querySelector<HTMLElement>('.map-picker')!).setView([center.lat, center.lng], start || fallback ? 13 : 2);
    let marker: L.Marker | null = start ? L.marker([start.lat, start.lng], { icon: pinIcon('#5f7f6a', 'pin') }).addTo(map) : null;
    map.on('click', (event: L.LeafletMouseEvent) => {
      chosen = { lat: Number(event.latlng.lat.toFixed(6)), lng: Number(event.latlng.lng.toFixed(6)) };
      marker?.remove();
      marker = L.marker(event.latlng, { icon: pinIcon('#5f7f6a', 'pin') }).addTo(map);
    });
    settle(map);
    void sheet;
  });
}
