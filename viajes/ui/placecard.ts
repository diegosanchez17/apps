// Guide places: the card (read view with quick marks and «Añadir al itinerario») and the form.
import { icon } from '../../shared/icons';
import { escapeHtml } from '../../shared/html';
import { showToast } from '../../shared/toast';
import { formatDay } from '../data/dates';
import type { Coords } from '../data/links';
import * as repo from '../data/repo';
import { PLACE_CATEGORIES, type Place, type PlaceCategory } from '../data/types';
import { coverStyle } from './cover';
import { openFormSheet, type Field } from './form';
import { baseMap, L, pinIcon, settle } from './leaflet';
import type { LocationValue } from './locationfield';
import { replaceEntityPhoto } from '../data/photorefs';
import { savePhoto } from './photos';
import { confirmDelete, openSheet, pickOption } from './sheet';

const CATEGORY_OPTIONS = (Object.keys(PLACE_CATEGORIES) as PlaceCategory[])
  .map((value) => ({ value, label: `${PLACE_CATEGORIES[value].emoji} ${PLACE_CATEGORIES[value].label}` }));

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

function destCenter(destId: string): { lat: number; lng: number } | undefined {
  const dest = repo.get('destinations', destId);
  return dest?.lat !== undefined && dest.lng !== undefined ? { lat: dest.lat, lng: dest.lng } : undefined;
}

function toPatch(key: string, value: unknown): Partial<Place> {
  if (key === 'location') {
    const where = value as LocationValue;
    return { lat: where.lat, lng: where.lng };
  }
  return { [key]: value } as Partial<Place>;
}

export function openPlaceForm(destId: string, place?: Place, defaults: Partial<Place> = {}): void {
  if (!place) {
    openFormSheet({
      title: 'Nuevo lugar',
      fields: fields(destCenter(destId)),
      values: { category: 'otros', ...defaults },
      createLabel: 'Guardar en la checklist',
      onCreate: async (values) => {
        const where = (values.location ?? {}) as LocationValue;
        const created = await repo.create('places', {
          destinationId: destId, name: String(values.name).trim(), category: values.category as PlaceCategory,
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
  const remove = document.createElement('button');
  remove.type = 'button';
  remove.className = 'btn btn-ghost btn-block danger-text';
  remove.style.marginTop = '16px';
  remove.innerHTML = `${icon('trash')} Borrar lugar`;
  const sheet = openFormSheet({
    title: 'Editar lugar',
    fields: fields(destCenter(destId)),
    values: { ...place, location: { lat: place.lat, lng: place.lng } },
    extra: remove,
    onChange: async (key, value) => {
      if (key === 'photoId') {
        const blob = value instanceof Blob ? value : null;
        return replaceEntityPhoto('places', place.id, 'photoId', blob ? () => savePhoto('place', place.id, blob) : null);
      }
      if (key === 'name' && !String(value).trim()) return;
      await repo.update('places', place.id, toPatch(key, value));
    },
  });
  remove.addEventListener('click', async () => {
    if (await deletePlace(place)) sheet.close();
  });
}

export async function deletePlace(place: Place): Promise<boolean> {
  const used = repo.state().activities.filter((a) => a.placeId === place.id).length;
  const note = used ? `Está en ${used} día${used === 1 ? '' : 's'} del itinerario: allí quedará como actividad suelta.` : '';
  if (!(await confirmDelete(`«${place.name}»`, undefined, 'Borrar', note))) return false;
  await repo.remove('places', place.id);
  return true;
}

/** Day picker + optional time, then creates the linked activity. */
export async function addToItinerary(place: Place): Promise<void> {
  const days = repo.ordered('days', place.destinationId);
  if (!days.length) {
    showToast('Este destino aún no tiene días', 'Pon fechas al destino o añade un día en el itinerario.', { icon: icon('calendar'), color: '#b4513f' });
    return;
  }
  const usedIn = new Set(repo.state().activities.filter((a) => a.placeId === place.id).map((a) => a.dayId));
  const dayId = await pickOption(`Añadir «${place.name}» a…`, days.map((day, index) => ({
    value: day.id,
    label: `Día ${index + 1}${day.date ? ` · ${formatDay(day.date)}` : ''}`,
    detail: [day.title, usedIn.has(day.id) ? 'Ya está en este día' : ''].filter(Boolean).join(' · '),
  })));
  if (!dayId) return;
  await repo.addPlaceToDay(place.id, dayId);
  const index = days.findIndex((d) => d.id === dayId);
  showToast(`Añadido al día ${index + 1}`, place.name, { icon: icon('calendar') });
}

export function openPlaceCard(placeId: string): void {
  const place = repo.get('places', placeId);
  if (!place) return;
  const info = PLACE_CATEGORIES[place.category];
  const days = repo.ordered('days', place.destinationId);
  const usedIn = repo.state().activities.filter((a) => a.placeId === place.id)
    .map((a) => days.findIndex((d) => d.id === a.dayId) + 1).filter((n) => n > 0).sort((a, b) => a - b);
  const coords = place.lat !== undefined && place.lng !== undefined ? { lat: place.lat, lng: place.lng } : undefined;

  const body = document.createElement('div');
  body.className = 'place-card';
  body.innerHTML = `
    <p class="place-cat" style="--c:${info.color}">${info.emoji} ${escapeHtml(info.label)}${place.price ? ` · ${escapeHtml(place.price)}` : ''}</p>
    ${place.rating ? `<div class="stars">${[1, 2, 3, 4, 5].map((n) => `<span class="${n <= place.rating ? '' : 'off'}">${icon('star')}</span>`).join('')}</div>` : ''}
    ${place.description ? `<p>${escapeHtml(place.description)}</p>` : ''}
    ${coords ? '<div class="mini-map" aria-label="Mapa del lugar"></div>' : `<p class="muted">${icon('pin')} Sin ubicación. Pulsa «Editar» para buscarla en el mapa.</p>`}
    <p class="muted used-in">${usedIn.length ? `En el itinerario: día ${usedIn.join(', ')}` : 'Aún no está en el itinerario.'}</p>`;

  let unmount = (): void => undefined;
  const sheet = openSheet({
    title: place.name,
    hero: coverStyle(place.id, repo.photoUrl(place.photoId)),
    body,
    tall: true,
    onClose: () => unmount(),
    actions: [
      { label: 'Editar', onClick: () => openPlaceForm(place.destinationId, place) },
      { label: 'Añadir al itinerario', primary: true, onClick: () => addToItinerary(repo.get('places', place.id) ?? place) },
    ],
  });
  const mapEl = body.querySelector<HTMLElement>('.mini-map');
  if (mapEl && coords) unmount = miniMap(mapEl, coords, PLACE_CATEGORIES[place.category].color, info.emoji);
  void sheet;
}

/** A small map with one pin, for place and activity sheets. Returns the cleanup. */
export function miniMap(el: HTMLElement, at: Coords, color: string, emoji: string): () => void {
  const map = baseMap(el, { scrollWheelZoom: false }).setView([at.lat, at.lng], 15);
  L.marker([at.lat, at.lng], { icon: pinIcon(color, emoji) }).addTo(map);
  settle(map);
  return () => map.remove();
}
