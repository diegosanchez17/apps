// Destination map: every checklist place and located activity with a category marker; filter to one itinerary day.
import type { IconName } from '../../shared/icons';
import { formatDay } from '../data/dates';
import * as repo from '../data/repo';
import { ACTIVITY_CATEGORIES, PLACE_CATEGORIES, type Destination } from '../data/types';
import { openActivityForm } from '../ui/activityform';
import { baseMap, L, pinIcon } from '../ui/leaflet';
import { openPlaceCard } from '../ui/placecard';
import { esc, on } from './common';

const dayFilter = new Map<string, string>();

export function renderDestinationMap(root: HTMLElement, dest: Destination): () => void {
  const days = repo.ordered('days', dest.id);
  let selected = dayFilter.get(dest.id) ?? 'all';
  if (selected !== 'all' && !days.some((d) => d.id === selected)) selected = 'all';
  // Checklist places that are in this destination's days, or were saved under it.
  const places = repo.tripPlaces(dest.tripId).filter((p) => repo.placeDestinations(p).some((d) => d.id === dest.id));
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
  else if (!places.length) note.textContent = 'Añade lugares de la checklist del viaje a los días de este destino para verlos aquí.';
  else if (missing) note.textContent = `${missing} lugar${missing === 1 ? '' : 'es'} sin ubicación: edítalos y búscalos en el mapa.`;

  const map = baseMap(root.querySelector<HTMLElement>('.dest-map')!);
  const layer = L.layerGroup().addTo(map);

  interface Point { lat: number; lng: number; name: string; color: string; icon: IconName; open: () => void }
  const dayIds = new Set(days.map((d) => d.id));
  const ownActivities = (dayFilter: string): Point[] => repo.state().activities
    .filter((a) => !a.placeId && a.lat !== undefined && a.lng !== undefined && (dayFilter === 'all' ? dayIds.has(a.dayId) : a.dayId === dayFilter))
    .map((a) => {
      const info = ACTIVITY_CATEGORIES[a.category];
      return { lat: a.lat!, lng: a.lng!, name: a.name, color: info.color, icon: info.icon, open: () => openActivityForm(a.dayId, a) };
    });
  const placePoint = (p: (typeof located)[number]): Point => {
    const info = PLACE_CATEGORIES[p.category];
    return { lat: p.lat!, lng: p.lng!, name: p.name, color: info.color, icon: info.icon, open: () => openPlaceCard(p.id) };
  };

  const visible = (): Point[] => {
    if (selected === 'all') return [...located.map(placePoint), ...ownActivities('all')];
    const ids = new Set(repo.ordered('activities', selected).map((a) => a.placeId).filter(Boolean));
    return [...located.filter((p) => ids.has(p.id)).map(placePoint), ...ownActivities(selected)];
  };

  const draw = (): void => {
    layer.clearLayers();
    const list = visible();
    list.forEach((point) => {
      L.marker([point.lat, point.lng], { icon: pinIcon(point.color, point.icon), title: point.name, keyboard: true })
        .on('click', point.open)
        .addTo(layer);
    });
    if (list.length > 1) map.fitBounds(L.latLngBounds(list.map((p) => [p.lat, p.lng])), { padding: [36, 36], maxZoom: 15 });
    else if (list.length === 1) map.setView([list[0].lat, list[0].lng], 14);
    else if (dest.lat !== undefined && dest.lng !== undefined) map.setView([dest.lat, dest.lng], 11);
    else map.setView([20, 0], 2);
    if (selected !== 'all' && !list.length) note.textContent = 'Este día no tiene lugares ni actividades con ubicación.';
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
