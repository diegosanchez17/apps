// Destination map: every guide place with a category marker; filter to the places of one itinerary day.
import { formatDay } from '../data/dates';
import * as repo from '../data/repo';
import { PLACE_CATEGORIES, type Destination, type Place } from '../data/types';
import { baseMap, L, pinIcon } from '../ui/leaflet';
import { openPlaceCard } from '../ui/placecard';
import { esc, on } from './common';

const dayFilter = new Map<string, string>();

export function renderDestinationMap(root: HTMLElement, dest: Destination): () => void {
  const days = repo.ordered('days', dest.id);
  let selected = dayFilter.get(dest.id) ?? 'all';
  if (selected !== 'all' && !days.some((d) => d.id === selected)) selected = 'all';
  const places = repo.state().places.filter((p) => p.destinationId === dest.id);
  const located = places.filter((p) => p.lat !== undefined && p.lng !== undefined);

  root.innerHTML = `
    <div class="chips scroll" style="margin-top:16px" role="group" aria-label="Filtrar por día" data-keep-scroll="mapdays">
      <button class="chip" data-mapday="all" aria-pressed="${selected === 'all'}">Todos</button>
      ${days.map((day, index) => `<button class="chip" data-mapday="${day.id}" aria-pressed="${selected === day.id}">Día ${index + 1}${day.date ? ` · ${esc(formatDay(day.date))}` : ''}</button>`).join('')}
    </div>
    <div class="dest-map" aria-label="Mapa de ${esc(dest.name)}"></div>
    <p class="field-hint map-note"></p>
    <div class="map-legend">${[...new Set(located.map((p) => p.category))].map((c) =>
      `<span><i style="background:${PLACE_CATEGORIES[c].color}"></i>${PLACE_CATEGORIES[c].label}</span>`).join('')}</div>`;

  const note = root.querySelector<HTMLElement>('.map-note')!;
  const missing = places.length - located.length;
  if (!navigator.onLine) note.textContent = 'El mapa necesita conexión para mostrar el fondo.';
  else if (!places.length) note.textContent = 'Añade lugares a tu guía para verlos en el mapa.';
  else if (missing) note.textContent = `${missing} lugar${missing === 1 ? '' : 'es'} sin ubicación: edítalos y pega su enlace de Google Maps.`;

  const map = baseMap(root.querySelector<HTMLElement>('.dest-map')!);
  const layer = L.layerGroup().addTo(map);

  const visible = (): Place[] => {
    if (selected === 'all') return located;
    const ids = new Set(repo.ordered('activities', selected).map((a) => a.placeId).filter(Boolean));
    return located.filter((p) => ids.has(p.id));
  };

  const draw = (): void => {
    layer.clearLayers();
    const list = visible();
    list.forEach((place) => {
      const info = PLACE_CATEGORIES[place.category];
      L.marker([place.lat!, place.lng!], { icon: pinIcon(info.color, info.emoji), title: place.name, keyboard: true })
        .on('click', () => openPlaceCard(place.id))
        .addTo(layer);
    });
    if (list.length > 1) map.fitBounds(L.latLngBounds(list.map((p) => [p.lat!, p.lng!])), { padding: [36, 36], maxZoom: 15 });
    else if (list.length === 1) map.setView([list[0].lat!, list[0].lng!], 14);
    else if (dest.lat !== undefined && dest.lng !== undefined) map.setView([dest.lat, dest.lng], 11);
    else map.setView([20, 0], 2);
    if (selected !== 'all' && !list.length) note.textContent = 'Este día no tiene lugares de la guía con ubicación.';
  };
  draw();

  on(root, '[data-mapday]', (button) => {
    selected = button.dataset.mapday!;
    dayFilter.set(dest.id, selected);
    root.querySelectorAll('[data-mapday]').forEach((chip) => chip.setAttribute('aria-pressed', String(chip === button)));
    note.textContent = '';
    draw();
  });
  const resize = new ResizeObserver(() => map.invalidateSize());
  resize.observe(root.querySelector('.dest-map')!);
  return () => {
    resize.disconnect();
    map.remove();
  };
}
