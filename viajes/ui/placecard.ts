// Guide places: the card (read view with quick marks and «Añadir al itinerario») and the form.
import { icon, type IconName } from '../../shared/icons';
import { escapeHtml } from '../../shared/html';
import { showToast } from '../../shared/toast';
import { formatDay } from '../data/dates';
import type { Coords } from '../data/links';
import * as repo from '../data/repo';
import { PLACE_CATEGORIES, type Place, type PlaceCategory } from '../data/types';
import { coverStyle } from './cover';
import { openFormSheet, withoutPhoto, type Field } from './form';
import { baseMap, L, pinIcon, settle } from './leaflet';
import type { LocationValue } from './locationfield';
import { replaceEntityPhoto } from '../data/photorefs';
import { changeEntityPhoto, savePhoto } from './photos';
import { confirmDelete, openSheet, pickOption } from './sheet';

const CATEGORY_OPTIONS = (Object.keys(PLACE_CATEGORIES) as PlaceCategory[])
  .map((value) => ({ value, label: PLACE_CATEGORIES[value].label }));

function fields(center?: { lat: number; lng: number }): Field[] {
  return [
    { key: 'name', label: 'Nombre', type: 'text', required: true, placeholder: 'Freedom Beach' },
    { key: 'category', label: 'Categoría', type: 'select', options: CATEGORY_OPTIONS },
    { key: 'photoId', label: 'Foto', type: 'photo' },
    { key: 'description', label: 'Descripción', type: 'textarea' },
    { key: 'location', label: 'Ubicación', type: 'location', center },
    { key: 'price', label: 'Precio aprox.', type: 'text', half: true, placeholder: '15 €' },
    { key: 'rating', label: 'Mi valoración', type: 'stars', half: true },
  ];
}

/** Where the location search starts: the place's destination, else the trip's first one with a position. */
function tripCenter(tripId: string, place?: Place): { lat: number; lng: number } | undefined {
  const dests = [...(place ? repo.placeDestinations(place) : []), ...repo.ordered('destinations', tripId)];
  const dest = dests.find((d) => d.lat !== undefined && d.lng !== undefined);
  return dest ? { lat: dest.lat!, lng: dest.lng! } : undefined;
}

function toPatch(key: string, value: unknown): Partial<Place> {
  if (key === 'location') {
    const where = value as LocationValue;
    return { lat: where.lat, lng: where.lng };
  }
  return { [key]: value } as Partial<Place>;
}

export function openPlaceForm(tripId: string, place?: Place, defaults: Partial<Place> = {}): void {
  if (!place) {
    openFormSheet({
      title: 'Nuevo lugar',
      fields: fields(tripCenter(tripId)),
      values: { category: 'otros', ...defaults },
      createLabel: 'Guardar en la checklist',
      onCreate: async (values) => {
        const where = (values.location ?? {}) as LocationValue;
        const created = await repo.create('places', {
          tripId, name: String(values.name).trim(), category: values.category as PlaceCategory,
          description: String(values.description ?? ''), price: String(values.price ?? ''),
          lat: where.lat, lng: where.lng, rating: Number(values.rating) || 0,
        } as never);
        if (values.photoId instanceof Blob) {
          const photo = await savePhoto('place', created.id, values.photoId);
          if (photo) await repo.update('places', created.id, { photoId: photo.id });
        }
        showToast('Guardado en tu checklist', created.name, { icon: icon('book') });
      },
    });
    return;
  }
  openFormSheet({
    title: 'Editar lugar',
    fields: withoutPhoto(fields(tripCenter(tripId, place))),
    values: { ...place, location: { lat: place.lat, lng: place.lng } },
    onChange: async (key, value) => {
      if (key === 'photoId') {
        const blob = value instanceof Blob ? value : null;
        return replaceEntityPhoto('places', place.id, 'photoId', blob ? () => savePhoto('place', place.id, blob) : null);
      }
      if (key === 'name' && !String(value).trim()) return;
      await repo.update('places', place.id, toPatch(key, value));
    },
  });
}

export async function deletePlace(place: Place): Promise<boolean> {
  const used = repo.state().activities.filter((a) => a.placeId === place.id).length;
  const note = used ? `Está en ${used} día${used === 1 ? '' : 's'} del itinerario: allí quedará como actividad suelta.` : '';
  if (!(await confirmDelete(`«${place.name}»`, undefined, 'Borrar', note))) return false;
  await repo.remove('places', place.id);
  return true;
}

/** Day picker over every destination of the trip (the destination is chosen here), then creates the activity. */
export async function addToItinerary(place: Place): Promise<void> {
  const dests = repo.ordered('destinations', place.tripId);
  const days = dests.flatMap((destination) => repo.ordered('days', destination.id).map((day, index) => ({ destination, day, number: index + 1 })));
  if (!days.length) {
    showToast('El viaje aún no tiene días', 'Pon fechas a un destino o añade un día en su itinerario.', { icon: icon('calendar'), color: '#d6422b' });
    return;
  }
  // The destination the place already sits in comes first.
  const home = repo.placeDestinations(place)[0]?.id;
  if (home) days.sort((a, b) => Number(b.destination.id === home) - Number(a.destination.id === home));
  const usedIn = new Set(repo.state().activities.filter((a) => a.placeId === place.id).map((a) => a.dayId));
  const many = dests.length > 1;
  const dayId = await pickOption(`Añadir «${place.name}» a…`, days.map(({ destination, day, number }) => ({
    value: day.id,
    label: `${many ? `${destination.name} · ` : ''}Día ${number}${day.date ? ` · ${formatDay(day.date)}` : ''}`,
    detail: [day.title, usedIn.has(day.id) ? 'Ya está en este día' : ''].filter(Boolean).join(' · '),
  })));
  if (!dayId) return;
  await repo.addPlaceToDay(place.id, dayId);
  const picked = days.find((d) => d.day.id === dayId)!;
  showToast(`Añadido al día ${picked.number}${many ? ` de ${picked.destination.name}` : ''}`, place.name, { icon: icon('calendar') });
}

/** «día 2, 4» or «Koh Tao día 2 · Bangkok día 1» when the trip has several destinations. */
export function placeDaysLabel(place: Place): string {
  const byDest = new Map<string, { name: string; numbers: number[] }>();
  for (const { destination, number } of repo.placeDays(place)) {
    const entry = byDest.get(destination.id) ?? { name: destination.name, numbers: [] };
    entry.numbers.push(number);
    byDest.set(destination.id, entry);
  }
  const many = repo.ordered('destinations', place.tripId).length > 1;
  return [...byDest.values()].map(({ name, numbers }) => `${many ? `${name} ` : ''}día ${numbers.join(', ')}`).join(' · ');
}

export function openPlaceCard(placeId: string): void {
  const place = repo.get('places', placeId);
  if (!place) return;
  const info = PLACE_CATEGORIES[place.category];
  const usedIn = placeDaysLabel(place);
  const coords = place.lat !== undefined && place.lng !== undefined ? { lat: place.lat, lng: place.lng } : undefined;

  const body = document.createElement('div');
  body.className = 'place-card';
  body.innerHTML = `
    <p class="place-cat" style="--c:${info.color}">${icon(info.icon)} ${escapeHtml(info.label)}${place.price ? ` · ${escapeHtml(place.price)}` : ''}</p>
    ${place.rating ? `<div class="stars">${[1, 2, 3, 4, 5].map((n) => `<span class="${n <= place.rating ? '' : 'off'}">${icon('star')}</span>`).join('')}</div>` : ''}
    ${place.description ? `<p>${escapeHtml(place.description)}</p>` : ''}
    ${coords ? '<div class="mini-map" aria-label="Mapa del lugar"></div>' : `<p class="muted">${icon('pin')} Sin ubicación. Pulsa «Editar» para buscarla en el mapa.</p>`}
    <p class="muted used-in">${usedIn ? `En el itinerario: ${escapeHtml(usedIn)}` : 'Aún no está en el itinerario.'}</p>`;

  let unmount = (): void => undefined;
  const sheet = openSheet({
    title: place.name,
    hero: coverStyle(place.id, repo.photoUrl(place.photoId)),
    onHeroPhoto: async (hero) => {
      const id = await changeEntityPhoto('places', place.id, 'photoId', 'place');
      if (id) hero.style.background = coverStyle(place.id, repo.photoUrl(id));
    },
    body,
    tall: true,
    onClose: () => unmount(),
    // Delete sits on the card beside Editar, like documents and wishes: the edit form only edits.
    actions: [
      { label: 'Borrar', danger: true, quiet: true, onClick: () => deletePlace(repo.get('places', place.id) ?? place) },
      { label: 'Editar', onClick: () => openPlaceForm(place.tripId, place) },
      { label: 'Añadir al itinerario', primary: true, onClick: () => addToItinerary(repo.get('places', place.id) ?? place) },
    ],
  });
  const mapEl = body.querySelector<HTMLElement>('.mini-map');
  if (mapEl && coords) unmount = miniMap(mapEl, coords, info.color, info.icon);
  void sheet;
}

/** A small map with one pin, for place and activity sheets. Returns the cleanup. */
export function miniMap(el: HTMLElement, at: Coords, color: string, pin: IconName): () => void {
  const map = baseMap(el, { scrollWheelZoom: false }).setView([at.lat, at.lng], 15);
  L.marker([at.lat, at.lng], { icon: pinIcon(color, pin) }).addTo(map);
  settle(map);
  return () => map.remove();
}
