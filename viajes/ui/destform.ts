// Create and edit destinations (city, island, region). Dates drive the itinerary's days.
import { countryInfo } from '../data/countries';
import { dayCount } from '../data/dates';
import * as repo from '../data/repo';
import type { Destination } from '../data/types';
import { icon } from '../../shared/icons';
import { showToast } from '../../shared/toast';
import { openFormSheet, type Field } from './form';
import type { LocationValue } from './locationfield';
import { replaceEntityPhoto } from '../data/photorefs';
import { savePhoto } from './photos';
import { navigate } from './router';
import { confirmChoice, confirmDelete } from './sheet';

// Same shape as «Nuevo lugar»: no type or status to fill in, and the location is the search with the map right there.
function fields(countryCodes: string[], center?: { lat: number; lng: number }, range: TripRange = {}): Field[] {
  const list: Field[] = [
    { key: 'name', label: 'Nombre', type: 'text', placeholder: 'Koh Tao', required: true },
  ];
  list.push(countryCodes.length === 1
    ? { key: 'countryCode', label: 'País', type: 'select', options: countryCodes.map((code) => ({ value: code, label: `${countryInfo(code).flag} ${countryInfo(code).name}` })) }
    : { key: 'countryCode', label: 'País', type: 'country', countries: countryCodes.length ? countryCodes : undefined, required: true });
  list.push(
    {
      key: 'startDate', label: 'Llegada', type: 'date', half: true,
      dates: (v) => ({ min: range.start, max: day(v.endDate) ?? range.end, open: day(v.endDate) ?? range.next ?? range.start }),
    },
    {
      key: 'endDate', label: 'Salida', type: 'date', half: true, hint: 'Se crea un día del itinerario por cada fecha.',
      dates: (v) => ({ min: day(v.startDate) ?? range.start, max: range.end, open: day(v.startDate) ?? range.next ?? range.start }),
    },
    { key: 'location', label: 'Ubicación', type: 'location', center, placeholder: 'Busca la ciudad o la isla' },
    { key: 'coverPhotoId', label: 'Foto', type: 'photo' },
  );
  return list;
}

const day = (value: unknown): string | undefined => (value ? String(value) : undefined);

/** The trip's dates, and where the next stop probably starts: the day the latest other destination ends. */
interface TripRange { start?: string; end?: string; next?: string }

function tripRange(tripId: string, except?: string): TripRange {
  const trip = repo.get('trips', tripId);
  const ends = repo.state().destinations
    .filter((d) => d.tripId === tripId && d.id !== except && d.endDate)
    .map((d) => d.endDate!)
    .sort();
  const start = trip?.startDate;
  const end = trip?.endDate && (!start || trip.endDate >= start) ? trip.endDate : undefined;
  const last = ends.at(-1);
  const next = last && (!end || last <= end) && (!start || last >= start) ? last : undefined;
  return { start, end, next };
}

function datesError(start?: unknown, end?: unknown): string | null {
  if (start && end && String(end) < String(start)) return 'La salida no puede ser anterior a la llegada.';
  if (start && end && dayCount(String(start), String(end)) > 120) return 'Una estancia de más de 120 días no parece correcta.';
  return null;
}

/**
 * Saves new dates. If days with content would fall outside them, asks first.
 * Returns false when the user cancels (nothing changes).
 */
export async function changeDates(destId: string, start: string, end: string): Promise<boolean> {
  if (!start || !end) {
    await repo.update('destinations', destId, { startDate: start || undefined, endDate: end || undefined });
    return true;
  }
  const plan = repo.previewDates(destId, start, end);
  let removeConflicts = false;
  if (plan.conflicts.length) {
    const n = plan.conflicts.length;
    const answer = await confirmChoice(
      n === 1 ? 'Hay un día con contenido fuera de las nuevas fechas' : `Hay ${n} días con contenido fuera de las nuevas fechas`,
      'Puedes borrarlos con sus actividades o conservarlos como días sin fecha al final del itinerario.',
      [
        { label: 'Cancelar', value: 'cancel' },
        { label: 'Conservar', value: 'keep', primary: true },
        { label: 'Borrar', value: 'delete', danger: true },
      ],
    );
    if (!answer || answer === 'cancel') return false;
    removeConflicts = answer === 'delete';
  }
  await repo.applyDates(destId, start, end, removeConflicts);
  return true;
}

export function openDestinationForm(tripId: string, dest?: Destination): void {
  const trip = repo.get('trips', tripId);
  const codes = trip?.countryCodes ?? [];
  if (!dest) {
    const sheet = openFormSheet({
      title: 'Añadir destino',
      fields: fields(codes, tripCenter(tripId), tripRange(tripId)),
      values: { countryCode: codes[0] ?? '' },
      createLabel: 'Añadir',
      onCreate: async (values) => {
        const error = datesError(values.startDate, values.endDate);
        if (error) {
          sheet.body.querySelector('.form-error')!.textContent = error;
          return false;
        }
        const code = String(values.countryCode);
        await repo.ensureCountry(code, countryInfo(code));
        if (trip && !trip.countryCodes.includes(code)) await repo.update('trips', tripId, { countryCodes: [...trip.countryCodes, code] });
        const where = (values.location ?? {}) as LocationValue;
        const created = await repo.create('destinations', {
          tripId, name: String(values.name).trim(), kind: 'city', countryCode: code,
          status: trip?.status === 'done' ? 'visited' : 'planned', lat: where.lat, lng: where.lng,
        } as never);
        if (values.startDate && values.endDate) await repo.applyDates(created.id, String(values.startDate), String(values.endDate), false);
        if (values.coverPhotoId instanceof Blob) {
          const photo = await savePhoto('destination', created.id, values.coverPhotoId);
          if (photo) await repo.update('destinations', created.id, { coverPhotoId: photo.id });
        }
        navigate(`/destino/${created.id}`);
      },
    });
    return;
  }

  const current: Record<string, unknown> = { ...dest, location: { lat: dest.lat, lng: dest.lng } };
  const remove = document.createElement('button');
  remove.type = 'button';
  remove.className = 'btn btn-ghost btn-block danger-text';
  remove.style.marginTop = '16px';
  remove.innerHTML = `${icon('trash')} Borrar destino`;
  const sheet = openFormSheet({
    title: 'Editar destino',
    fields: fields(codes.includes(dest.countryCode) ? codes : [...codes, dest.countryCode], tripCenter(tripId, dest.id), tripRange(tripId, dest.id)),
    values: current,
    extra: remove,
    onSave: async (changes) => {
      const error = sheet.body.querySelector('.form-error')!;
      const next = { ...current, ...changes };
      if ('name' in changes && !String(changes.name).trim()) {
        error.textContent = 'El destino necesita un nombre.';
        return false;
      }
      const problem = datesError(next.startDate, next.endDate);
      if (problem) {
        error.textContent = problem;
        return false;
      }
      const { startDate, endDate, location, coverPhotoId, ...rest } = changes;
      if ('startDate' in changes || 'endDate' in changes) {
        // Asks first if days with content would fall outside the new dates; cancelling keeps the sheet open.
        if (!(await changeDates(dest.id, String(next.startDate ?? ''), String(next.endDate ?? '')))) return false;
        current.startDate = startDate ?? current.startDate;
        current.endDate = endDate ?? current.endDate;
      }
      if ('coverPhotoId' in changes) {
        const blob = coverPhotoId instanceof Blob ? coverPhotoId : null;
        if (!(await replaceEntityPhoto('destinations', dest.id, 'coverPhotoId', blob ? () => savePhoto('destination', dest.id, blob) : null))) return false;
      }
      const patch: Partial<Destination> = { ...(rest as Partial<Destination>) };
      if (location) {
        const where = location as LocationValue;
        patch.lat = where.lat;
        patch.lng = where.lng;
      }
      if (patch.countryCode) await repo.ensureCountry(patch.countryCode, countryInfo(patch.countryCode));
      if (Object.keys(patch).length) await repo.update('destinations', dest.id, patch);
    },
  });
  remove.addEventListener('click', () => void deleteDestination(dest, () => sheet.close()));
}

/** Asks, then deletes the destination with its days (its places stay in the trip's checklist) and goes back to the trip. */
export async function deleteDestination(dest: Destination, beforeRemove?: () => void): Promise<void> {
  if (!(await confirmDelete(`«${dest.name}»`, repo.cascadeCount('destinations', dest.id)))) return;
  beforeRemove?.();
  await repo.remove('destinations', dest.id);
  navigate(`/viaje/${dest.tripId}`);
  showToast('Destino borrado', dest.name, { icon: icon('trash') });
}

/** Where the location map opens with nothing chosen yet: another destination of the same trip, if any has a place. */
function tripCenter(tripId: string, except?: string): { lat: number; lng: number } | undefined {
  const other = repo.state().destinations.find((d) => d.tripId === tripId && d.id !== except && d.lat !== undefined && d.lng !== undefined);
  return other ? { lat: other.lat!, lng: other.lng! } : undefined;
}
