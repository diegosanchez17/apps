// Guide places: the card (read view with quick marks and «Añadir al itinerario») and the form.
import { icon } from '../../shared/icons';
import { escapeHtml } from '../../shared/html';
import { showToast } from '../../shared/toast';
import { formatDay } from '../data/dates';
import { mapsLink, normalizeUrl } from '../data/links';
import * as repo from '../data/repo';
import { PLACE_CATEGORIES, type Place, type PlaceCategory } from '../data/types';
import { coverStyle } from './cover';
import { openFormSheet, type CoordsValue, type Field } from './form';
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
    { key: 'coords', label: 'Ubicación en el mapa', type: 'coords', center, hint: 'Pega el enlace de Google Maps del sitio o elígelo en el mapa.' },
    { key: 'address', label: 'Dirección o zona', type: 'text' },
    { key: 'price', label: 'Precio aprox.', type: 'text', half: true, placeholder: '15 €' },
    { key: 'rating', label: 'Mi valoración', type: 'stars', half: true },
    { key: 'webUrl', label: 'Web', type: 'url', placeholder: 'https://' },
    { key: 'instagramUrl', label: 'Instagram', type: 'url', placeholder: 'instagram.com/…' },
    { key: 'notes', label: 'Notas', type: 'textarea' },
    { key: 'favorite', label: 'Favorito', type: 'toggle' },
    {
      key: 'status', label: 'Estado', type: 'segmented',
      options: [{ value: 'none', label: 'Sin marcar' }, { value: 'pending', label: 'Pendiente' }, { value: 'visited', label: 'Visitado' }],
    },
  ];
}

function destCenter(destId: string): { lat: number; lng: number } | undefined {
  const dest = repo.get('destinations', destId);
  return dest?.lat !== undefined && dest.lng !== undefined ? { lat: dest.lat, lng: dest.lng } : undefined;
}

function toPatch(key: string, value: unknown): Partial<Place> {
  if (key === 'coords') {
    const coords = value as CoordsValue;
    return { lat: coords.lat, lng: coords.lng, mapsUrl: coords.url };
  }
  if (key === 'webUrl' || key === 'instagramUrl') return { [key]: normalizeUrl(String(value ?? '')) };
  return { [key]: value } as Partial<Place>;
}

export function openPlaceForm(destId: string, place?: Place, defaults: Partial<Place> = {}): void {
  if (!place) {
    openFormSheet({
      title: 'Nuevo lugar',
      fields: fields(destCenter(destId)),
      values: { category: 'otros', status: 'pending', ...defaults },
      createLabel: 'Guardar en la guía',
      onCreate: async (values) => {
        const coords = values.coords as CoordsValue | undefined;
        const created = await repo.create('places', {
          destinationId: destId, name: String(values.name).trim(), category: values.category as PlaceCategory,
          description: String(values.description ?? ''), address: String(values.address ?? ''), price: String(values.price ?? ''),
          lat: coords?.lat, lng: coords?.lng, mapsUrl: coords?.url ?? '',
          webUrl: normalizeUrl(String(values.webUrl ?? '')), instagramUrl: normalizeUrl(String(values.instagramUrl ?? '')),
          rating: Number(values.rating) || 0, notes: String(values.notes ?? ''), favorite: !!values.favorite,
          status: (values.status as Place['status']) ?? 'pending',
        } as never);
        if (values.photoId instanceof Blob) {
          const photo = await savePhoto('place', created.id, values.photoId);
          if (photo) await repo.update('places', created.id, { photoId: photo.id });
        }
        showToast('Guardado en tu guía', created.name, { icon: icon('book') });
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
    values: { ...place, coords: { url: place.mapsUrl, lat: place.lat, lng: place.lng } },
    extra: remove,
    onChange: async (key, value) => {
      if (key === 'photoId') {
        const old = repo.get('places', place.id)?.photoId;
        if (value instanceof Blob) {
          const photo = await savePhoto('place', place.id, value);
          if (photo) await repo.update('places', place.id, { photoId: photo.id });
        } else {
          await repo.update('places', place.id, { photoId: undefined });
        }
        if (old) await repo.remove('photos', old);
        return;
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
  const links = [
    { href: place.mapsUrl || mapsLink(coords, place.name), label: 'Google Maps', icon: 'map' as const },
    place.webUrl && { href: place.webUrl, label: 'Web', icon: 'link' as const },
    place.instagramUrl && { href: place.instagramUrl, label: 'Instagram', icon: 'image' as const },
  ].filter(Boolean) as { href: string; label: string; icon: 'map' | 'link' | 'image' }[];

  const body = document.createElement('div');
  body.className = 'place-card';
  body.innerHTML = `
    <p class="place-cat" style="--c:${info.color}">${info.emoji} ${escapeHtml(info.label)}${place.price ? ` · ${escapeHtml(place.price)}` : ''}</p>
    ${place.rating ? `<div class="stars">${[1, 2, 3, 4, 5].map((n) => `<span class="${n <= place.rating ? '' : 'off'}">${icon('star')}</span>`).join('')}</div>` : ''}
    ${place.description ? `<p>${escapeHtml(place.description)}</p>` : ''}
    ${place.address ? `<p class="muted">${icon('pin')} ${escapeHtml(place.address)}</p>` : ''}
    <div class="marks" role="group" aria-label="Marcas">
      <button type="button" class="chip" data-mark="favorite" aria-pressed="${place.favorite}">${icon('heart')} Favorito</button>
      <button type="button" class="chip" data-mark="pending" aria-pressed="${place.status === 'pending'}">${icon('clock')} Pendiente</button>
      <button type="button" class="chip" data-mark="visited" aria-pressed="${place.status === 'visited'}">${icon('check')} Visitado</button>
    </div>
    <div class="link-row">${links.map((l) => `<a class="btn btn-small" href="${escapeHtml(l.href)}" target="_blank" rel="noopener noreferrer">${icon(l.icon)} ${l.label}</a>`).join('')}</div>
    ${place.notes ? `<div class="note"><small>Mis notas</small><p>${escapeHtml(place.notes)}</p></div>` : ''}
    <p class="muted used-in">${usedIn.length ? `En el itinerario: día ${usedIn.join(', ')}` : 'Aún no está en el itinerario.'}</p>`;

  const sheet = openSheet({
    title: place.name,
    hero: coverStyle(place.id, repo.photoUrl(place.photoId)),
    body,
    tall: true,
    actions: [
      { label: 'Editar', onClick: () => openPlaceForm(place.destinationId, place) },
      { label: 'Añadir al itinerario', primary: true, onClick: () => addToItinerary(repo.get('places', place.id) ?? place) },
    ],
  });
  body.addEventListener('click', async (event) => {
    const button = (event.target as HTMLElement).closest<HTMLElement>('[data-mark]');
    if (!button) return;
    const current = repo.get('places', place.id)!;
    const mark = button.dataset.mark!;
    const patch: Partial<Place> = mark === 'favorite'
      ? { favorite: !current.favorite }
      : { status: current.status === mark ? 'none' : (mark as Place['status']) };
    const next = await repo.update('places', place.id, patch);
    body.querySelector('[data-mark="favorite"]')!.setAttribute('aria-pressed', String(next.favorite));
    body.querySelector('[data-mark="pending"]')!.setAttribute('aria-pressed', String(next.status === 'pending'));
    body.querySelector('[data-mark="visited"]')!.setAttribute('aria-pressed', String(next.status === 'visited'));
  });
  void sheet;
}
