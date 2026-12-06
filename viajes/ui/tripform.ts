// Create and edit trips.
import { countryInfo } from '../data/countries';
import * as repo from '../data/repo';
import { TRIP_STATUS, type Trip, type TripStatus } from '../data/types';
import { openFormSheet, type Field } from './form';
import { replaceEntityPhoto } from '../data/photorefs';
import { savePhoto } from './photos';
import { navigate } from './router';
import { getPrefs } from './prefs';

const STATUS_OPTIONS = (Object.keys(TRIP_STATUS) as TripStatus[]).map((value) => ({ value, label: TRIP_STATUS[value] }));
export const CURRENCIES = ['EUR', 'USD', 'GBP', 'THB', 'JPY', 'MXN', 'CHF'].map((value) => ({ value, label: value }));

function fields(): Field[] {
  return [
    { key: 'title', label: 'Título', type: 'text', placeholder: 'Islas de Tailandia', required: true },
    { key: 'countryCodes', label: 'Países', type: 'countries', required: true },
    { key: 'status', label: 'Estado', type: 'segmented', options: STATUS_OPTIONS },
    { key: 'startDate', label: 'Desde', type: 'date', half: true, dates: (v) => ({ max: day(v.endDate), open: day(v.endDate) }) },
    {
      key: 'endDate', label: 'Hasta', type: 'date', half: true, hint: 'Opcional: si lo dejas vacío se calculan con los destinos.',
      dates: (v) => ({ min: day(v.startDate), open: day(v.startDate) }),
    },
    { key: 'budget', label: 'Presupuesto', type: 'number', half: true, placeholder: '0' },
    { key: 'currency', label: 'Moneda', type: 'select', options: CURRENCIES, half: true },
    { key: 'coverPhotoId', label: 'Foto de portada', type: 'photo' },
  ];
}

const day = (value: unknown): string | undefined => (value ? String(value) : undefined);

function datesError(start?: unknown, end?: unknown): string | null {
  return start && end && String(end) < String(start) ? 'La fecha de fin no puede ser anterior a la de inicio.' : null;
}

async function ensureCountries(codes: string[]): Promise<void> {
  for (const code of codes) await repo.ensureCountry(code, countryInfo(code));
}

export function openTripForm(trip?: Trip): void {
  if (!trip) {
    const sheet = openFormSheet({
      title: 'Nuevo viaje',
      fields: fields(),
      values: { status: 'planning', currency: getPrefs().currency, countryCodes: [] },
      createLabel: 'Crear viaje',
      onCreate: async (values) => {
        const error = datesError(values.startDate, values.endDate);
        if (error) {
          sheet.body.querySelector('.form-error')!.textContent = error;
          return false;
        }
        const codes = values.countryCodes as string[];
        await ensureCountries(codes);
        const created = await repo.create('trips', {
          title: String(values.title).trim(), countryCodes: codes, status: values.status as TripStatus,
          startDate: (values.startDate as string) || undefined, endDate: (values.endDate as string) || undefined,
          budget: values.budget as number | undefined, currency: values.currency as string, memories: '', rating: 0,
        });
        if (values.coverPhotoId instanceof Blob) {
          const photo = await savePhoto('trip', created.id, values.coverPhotoId);
          if (photo) await repo.update('trips', created.id, { coverPhotoId: photo.id });
        }
        navigate(`/viaje/${created.id}`);
      },
    });
    return;
  }
  const current: Record<string, unknown> = { ...trip };
  const sheet = openFormSheet({
    title: 'Editar viaje',
    fields: fields(),
    values: current,
    onChange: async (key, value) => {
      current[key] = value;
      const error = datesError(current.startDate, current.endDate);
      sheet.body.querySelector('.form-error')!.textContent = error ?? '';
      if (error && (key === 'startDate' || key === 'endDate')) return;
      if (key === 'coverPhotoId') {
        const blob = value instanceof Blob ? value : null;
        return replaceEntityPhoto('trips', trip.id, 'coverPhotoId', blob ? () => savePhoto('trip', trip.id, blob) : null);
      }
      if (key === 'title' && !String(value).trim()) return;
      if (key === 'countryCodes') await ensureCountries(value as string[]);
      await repo.update('trips', trip.id, { [key]: value === '' ? undefined : value } as Partial<Trip>);
    },
  });
}
