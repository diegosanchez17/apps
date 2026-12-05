// Create and edit destinations (city, island, region). Dates drive the itinerary's days.
import { countryInfo } from '../data/countries';
import { dayCount } from '../data/dates';
import * as repo from '../data/repo';
import { DESTINATION_KINDS, type Destination, type DestinationKind } from '../data/types';
import { openFormSheet, type CoordsValue, type Field } from './form';
import { savePhoto } from './photos';
import { navigate } from './router';
import { confirmChoice } from './sheet';

function fields(countryCodes: string[]): Field[] {
  const list: Field[] = [
    { key: 'name', label: 'Nombre', type: 'text', placeholder: 'Koh Tao', required: true },
    { key: 'kind', label: 'Tipo', type: 'segmented', options: (Object.keys(DESTINATION_KINDS) as DestinationKind[]).map((value) => ({ value, label: DESTINATION_KINDS[value] })) },
  ];
  list.push(countryCodes.length === 1
    ? { key: 'countryCode', label: 'País', type: 'select', options: countryCodes.map((code) => ({ value: code, label: `${countryInfo(code).flag} ${countryInfo(code).name}` })) }
    : { key: 'countryCode', label: 'País', type: 'country', countries: countryCodes.length ? countryCodes : undefined, required: true });
  list.push(
    { key: 'startDate', label: 'Llegada', type: 'date', half: true },
    { key: 'endDate', label: 'Salida', type: 'date', half: true, hint: 'Se crea un día del itinerario por cada fecha.' },
    { key: 'status', label: 'Estado', type: 'segmented', options: [{ value: 'planned', label: 'Por visitar' }, { value: 'visited', label: 'Visitado' }] },
    { key: 'coords', label: 'Ubicación', type: 'coords', hint: 'Centra el mapa del destino.' },
    { key: 'coverPhotoId', label: 'Foto', type: 'photo' },
  );
  return list;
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
      fields: fields(codes),
      values: { kind: 'city', status: trip?.status === 'done' ? 'visited' : 'planned', countryCode: codes[0] ?? '' },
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
        const coords = values.coords as CoordsValue | undefined;
        const created = await repo.create('destinations', {
          tripId, name: String(values.name).trim(), kind: values.kind as DestinationKind, countryCode: code,
          status: values.status as Destination['status'], lat: coords?.lat, lng: coords?.lng,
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

  const current: Record<string, unknown> = { ...dest, coords: { url: '', lat: dest.lat, lng: dest.lng } };
  const sheet = openFormSheet({
    title: 'Editar destino',
    fields: fields(codes.includes(dest.countryCode) ? codes : [...codes, dest.countryCode]),
    values: current,
    onChange: async (key, value) => {
      const error = sheet.body.querySelector('.form-error')!;
      current[key] = value;
      if (key === 'startDate' || key === 'endDate') {
        const problem = datesError(current.startDate, current.endDate);
        error.textContent = problem ?? '';
        if (problem) return;
        const fresh = repo.get('destinations', dest.id)!;
        const ok = await changeDates(dest.id, String(current.startDate ?? ''), String(current.endDate ?? ''));
        if (!ok) {
          // Cancelled: put the inputs back to the saved dates.
          current.startDate = fresh.startDate;
          current.endDate = fresh.endDate;
          sheet.body.querySelectorAll<HTMLInputElement>('input[type=date]').forEach((input, i) => {
            input.value = (i === 0 ? fresh.startDate : fresh.endDate) ?? '';
          });
        }
        return;
      }
      if (key === 'coords') {
        const coords = value as CoordsValue;
        await repo.update('destinations', dest.id, { lat: coords.lat, lng: coords.lng });
        return;
      }
      if (key === 'coverPhotoId') {
        const old = repo.get('destinations', dest.id)?.coverPhotoId;
        if (value instanceof Blob) {
          const photo = await savePhoto('destination', dest.id, value);
          if (photo) await repo.update('destinations', dest.id, { coverPhotoId: photo.id });
        } else {
          await repo.update('destinations', dest.id, { coverPhotoId: undefined });
        }
        if (old) await repo.remove('photos', old);
        return;
      }
      if (key === 'name' && !String(value).trim()) {
        error.textContent = 'El destino necesita un nombre.';
        return;
      }
      if (key === 'countryCode' && value) await repo.ensureCountry(String(value), countryInfo(String(value)));
      await repo.update('destinations', dest.id, { [key]: value } as Partial<Destination>);
    },
  });
}
