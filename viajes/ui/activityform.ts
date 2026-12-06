// Create and edit itinerary activities. Activities linked to a guide place only own their time and notes.
import { icon } from '../../shared/icons';
import { escapeHtml } from '../../shared/html';
import { formatDay } from '../data/dates';
import * as repo from '../data/repo';
import { ACTIVITY_CATEGORIES, PLACE_CATEGORIES, type Activity, type ActivityCategory, type Day, type Place } from '../data/types';
import type { Coords } from '../data/links';
import { openFormSheet, type Field } from './form';
import type { LocationValue } from './locationfield';
import { replaceEntityPhoto } from '../data/photorefs';
import { savePhoto } from './photos';
import { miniMap, openPlaceCard, placeDaysLabel } from './placecard';
import { confirmDelete, openSheet, pickOption } from './sheet';

const CATEGORY_OPTIONS = (Object.keys(ACTIVITY_CATEGORIES) as ActivityCategory[])
  .map((value) => ({ value, label: ACTIVITY_CATEGORIES[value].label }));

function ownFields(center?: Coords): Field[] {
  return [
    { key: 'name', label: 'Nombre', type: 'text', required: true, placeholder: 'Snorkel en Shark Bay' },
    { key: 'category', label: 'Categoría', type: 'select', options: CATEGORY_OPTIONS, half: true },
    { key: 'time', label: 'Hora', type: 'time', half: true },
    { key: 'description', label: 'Descripción', type: 'textarea' },
    { key: 'location', label: 'Zona', type: 'text', placeholder: 'Sairee, centro…' },
    { key: 'where', label: 'En el mapa', type: 'location', center },
    { key: 'price', label: 'Precio aprox.', type: 'text', half: true, placeholder: '20 €' },
    { key: 'url', label: 'Enlace', type: 'url', half: true, placeholder: 'https://' },
    { key: 'notes', label: 'Notas', type: 'textarea' },
    { key: 'photoId', label: 'Foto', type: 'photo' },
  ];
}

function centerOfDay(dayId: string): Coords | undefined {
  const dest = repo.get('destinations', repo.get('days', dayId)?.destinationId);
  return dest?.lat !== undefined && dest.lng !== undefined ? { lat: dest.lat, lng: dest.lng } : undefined;
}

export function dayLabel(day: Day, index: number): string {
  return `Día ${index + 1}${day.date ? ` · ${formatDay(day.date)}` : ''}${day.title ? ` · ${day.title}` : ''}`;
}

export async function chooseDay(destId: string, title: string, exclude?: string): Promise<string | null> {
  const days = repo.ordered('days', destId);
  return pickOption(title, days.map((day, index) => ({ value: day.id, label: dayLabel(day, index), detail: day.id === exclude ? 'Día actual' : undefined })));
}

export async function moveToDay(activity: Activity, destId: string): Promise<void> {
  const target = await chooseDay(destId, 'Mover a…', activity.dayId);
  if (!target || target === activity.dayId) return;
  await repo.moveActivity(activity.id, target, repo.ordered('activities', target).length);
}

/** Choose between writing a new activity or taking one from the guide. */
export function openAddActivity(dayId: string, destId: string): void {
  // The whole trip's checklist: places are saved without a destination and land here when added to a day.
  // Those not in any day yet, or already in this destination, come first.
  const tripId = repo.get('destinations', destId)?.tripId ?? '';
  const here = (p: Place): boolean => {
    const dests = repo.placeDestinations(p);
    return !dests.length || dests.some((d) => d.id === destId);
  };
  const places = repo.tripPlaces(tripId).sort((a, b) => Number(here(b)) - Number(here(a)));
  if (!places.length) {
    openActivityForm(dayId);
    return;
  }
  const body = document.createElement('div');
  body.className = 'menu-list';
  body.innerHTML = `
    <button type="button" data-new>${icon('edit')}<span>Escribir una actividad nueva</span></button>
    <button type="button" data-guide>${icon('book')}<span>Elegir de mi checklist</span></button>`;
  const sheet = openSheet({ title: 'Añadir al día', body });
  body.querySelector('[data-new]')!.addEventListener('click', () => {
    sheet.close();
    openActivityForm(dayId);
  });
  body.querySelector('[data-guide]')!.addEventListener('click', async () => {
    sheet.close();
    const placeId = await pickOption('Mi checklist', places.map((p) => {
      const used = placeDaysLabel(p);
      return { value: p.id, label: p.name, detail: [PLACE_CATEGORIES[p.category].label, used && `Ya en ${used}`].filter(Boolean).join(' · ') };
    }));
    if (placeId) await repo.addPlaceToDay(placeId, dayId);
  });
}

export function openActivityForm(dayId: string, activity?: Activity): void {
  if (!activity) {
    openFormSheet({
      title: 'Nueva actividad',
      fields: ownFields(centerOfDay(dayId)),
      values: { category: 'actividad' },
      createLabel: 'Añadir',
      onCreate: async (values) => {
        const created = await repo.create('activities', {
          dayId, name: String(values.name).trim(), category: values.category as ActivityCategory, time: (values.time as string) || undefined,
          description: String(values.description ?? ''), location: String(values.location ?? ''), price: String(values.price ?? ''),
          url: String(values.url ?? ''), notes: String(values.notes ?? ''),
          lat: (values.where as LocationValue | undefined)?.lat, lng: (values.where as LocationValue | undefined)?.lng,
        } as never);
        if (values.photoId instanceof Blob) {
          const photo = await savePhoto('activity', created.id, values.photoId);
          if (photo) await repo.update('activities', created.id, { photoId: photo.id });
        }
      },
    });
    return;
  }

  const day = repo.get('days', activity.dayId);
  const destId = day?.destinationId ?? '';
  const place = repo.get('places', activity.placeId);
  const footer = document.createElement('div');
  footer.className = 'form-footer';
  footer.innerHTML = `
    <button type="button" class="btn" data-move>${icon('move')} Mover a otro día</button>
    <button type="button" class="btn btn-ghost danger-text" data-delete>${icon('trash')} Quitar del itinerario</button>`;

  let fields: Field[];
  let summary: HTMLButtonElement | null = null;
  if (place) {
    summary = document.createElement('button');
    summary.type = 'button';
    summary.className = 'linked-place';
    summary.innerHTML = `<span class="thumb" style="${place.photoId ? `background-image:url('${repo.photoUrl(place.photoId)}')` : ''}">${place.photoId ? '' : icon(PLACE_CATEGORIES[place.category].icon)}</span>
      <span class="row-main"><small>De tu checklist</small><strong>${escapeHtml(place.name)}</strong><small>Toca para ver o editar la ficha</small></span>${icon('chevron')}`;
    summary.addEventListener('click', () => openPlaceCard(place.id));
    fields = [
      { key: 'time', label: 'Hora', type: 'time' },
      { key: 'notes', label: 'Notas para este día', type: 'textarea', placeholder: 'Ej.: ir temprano, reservar…' },
    ];
  } else {
    fields = ownFields(centerOfDay(activity.dayId));
  }

  const sheet = openFormSheet({
    title: place ? place.name : 'Editar actividad',
    fields,
    values: { ...activity, where: { lat: activity.lat, lng: activity.lng } },
    extra: footer,
    onChange: async (key, value) => {
      if (key === 'photoId') {
        const blob = value instanceof Blob ? value : null;
        return replaceEntityPhoto('activities', activity.id, 'photoId', blob ? () => savePhoto('activity', activity.id, blob) : null);
      }
      if (key === 'name' && !String(value).trim()) return;
      if (key === 'where') {
        const where = value as LocationValue;
        await repo.update('activities', activity.id, { lat: where.lat, lng: where.lng });
        return;
      }
      await repo.update('activities', activity.id, { [key]: value || (key === 'time' ? undefined : '') } as Partial<Activity>);
    },
  });
  if (summary) sheet.body.querySelector('.form')!.before(summary);
  if (place && place.lat !== undefined && place.lng !== undefined) {
    const mapEl = document.createElement('div');
    mapEl.className = 'mini-map';
    sheet.body.querySelector('.form')!.before(mapEl);
    const unmount = miniMap(mapEl, { lat: place.lat, lng: place.lng }, PLACE_CATEGORIES[place.category].color, PLACE_CATEGORIES[place.category].icon);
    new MutationObserver((_, observer) => {
      if (mapEl.isConnected) return;
      observer.disconnect();
      unmount();
    }).observe(document.body, { childList: true, subtree: true });
  }
  footer.querySelector('[data-move]')!.addEventListener('click', async () => {
    sheet.close();
    await moveToDay(repo.get('activities', activity.id) ?? activity, destId);
  });
  footer.querySelector('[data-delete]')!.addEventListener('click', async () => {
    const name = repo.resolveActivity(activity).name || 'esta actividad';
    if (!(await confirmDelete(`«${name}» del itinerario`, undefined, 'Quitar'))) return;
    await repo.remove('activities', activity.id);
    sheet.close();
  });
}
