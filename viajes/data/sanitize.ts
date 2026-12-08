// Cleans rows read from a backup file: a hand-edited or hostile file must not inject HTML through ids,
// run code through links, or break screens with values the app never writes.
import { normalizeUrl } from './links';
import {
  ACTIVITY_CATEGORIES, DOCUMENT_CATEGORIES, PLACE_CATEGORIES, TRIP_STATUS, WISH_KINDS, type TableName,
} from './types';

const SAFE_ID = /^[A-Za-z0-9_-]+$/;
const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;
const TIME = /^\d{2}:\d{2}$/;
const ISO2 = /^[A-Z]{2}$/;

type Spec =
  | 'ref' | 'refs' | 'text' | 'date' | 'time' | 'num' | 'optNum' | 'bool' | 'url' | 'urls' | 'iso2' | 'iso2s' | 'stamp'
  | { oneOf: readonly string[]; fallback: string };

const oneOf = (values: readonly string[], fallback: string): Spec => ({ oneOf: values, fallback });

const COMMON: Record<string, Spec> = { createdAt: 'stamp', updatedAt: 'stamp' };

const SCHEMA: Record<TableName, Record<string, Spec>> = {
  countries: { name: 'text', flag: 'text', coverPhotoId: 'ref', status: oneOf(['visited', 'wished', 'none'], 'none') },
  trips: {
    title: 'text', countryCodes: 'iso2s', startDate: 'date', endDate: 'date', status: oneOf(Object.keys(TRIP_STATUS), 'planning'),
    budget: 'optNum', currency: 'text', memories: 'text', rating: 'num', coverPhotoId: 'ref',
  },
  destinations: {
    tripId: 'ref', countryCode: 'iso2', name: 'text', kind: oneOf(['city', 'island', 'region'], 'city'),
    startDate: 'date', endDate: 'date', position: 'num', lat: 'optNum', lng: 'optNum', coverPhotoId: 'ref',
    status: oneOf(['planned', 'visited'], 'planned'),
  },
  places: {
    tripId: 'ref', destinationId: 'ref', name: 'text', category: oneOf(Object.keys(PLACE_CATEGORIES), 'otros'), description: 'text',
    address: 'text', lat: 'optNum', lng: 'optNum', price: 'text', mapsUrl: 'url', webUrl: 'url', instagramUrl: 'url',
    rating: 'num', notes: 'text', favorite: 'bool', status: oneOf(['pending', 'visited', 'none'], 'none'), photoId: 'ref',
  },
  days: { destinationId: 'ref', date: 'date', title: 'text', notes: 'text', position: 'num' },
  activities: {
    dayId: 'ref', position: 'num', time: 'time', placeId: 'ref', name: 'text',
    category: oneOf(Object.keys(ACTIVITY_CATEGORIES), 'otro'), description: 'text', location: 'text', lat: 'optNum', lng: 'optNum', notes: 'text',
    price: 'text', url: 'url', photoId: 'ref',
  },
  expenses: { tripId: 'ref', concept: 'text', amount: 'num', category: 'text', date: 'date' },
  wishItems: {
    kind: oneOf(Object.keys(WISH_KINDS), 'lugar'), name: 'text', countryCode: 'iso2', links: 'urls', notes: 'text', photoIds: 'refs', coverPhotoId: 'ref',
  },
  photos: {
    width: 'num', height: 'num', caption: 'text', entityId: 'ref', position: 'num',
    entityType: oneOf(['country', 'trip', 'destination', 'place', 'day', 'activity', 'wishItem'], 'trip'),
  },
  documents: { tripId: 'ref', category: oneOf(Object.keys(DOCUMENT_CATEGORIES), 'otros'), name: 'text', size: 'num' },
};

export class UnsafeBackupError extends Error {}

function safeId(value: unknown): string {
  if (typeof value !== 'string' || !SAFE_ID.test(value)) throw new UnsafeBackupError('unsafe id');
  return value;
}

function clean(spec: Spec, value: unknown): unknown {
  if (typeof spec === 'object') return typeof value === 'string' && spec.oneOf.includes(value) ? value : spec.fallback;
  switch (spec) {
    case 'ref': return value === undefined || value === null || value === '' ? undefined : safeId(value);
    case 'refs': return Array.isArray(value) ? value.map(safeId) : [];
    case 'text': return typeof value === 'string' ? value : '';
    case 'date': return typeof value === 'string' && ISO_DATE.test(value) ? value : undefined;
    case 'time': return typeof value === 'string' && TIME.test(value) ? value : undefined;
    case 'num': return typeof value === 'number' && Number.isFinite(value) ? value : 0;
    case 'optNum': return typeof value === 'number' && Number.isFinite(value) ? value : undefined;
    case 'bool': return value === true;
    case 'url': return typeof value === 'string' ? normalizeUrl(value) : '';
    case 'urls': return Array.isArray(value) ? value.filter((v): v is string => typeof v === 'string').map(normalizeUrl).filter(Boolean) : [];
    case 'iso2': return typeof value === 'string' && ISO2.test(value) ? value : undefined;
    case 'iso2s': return Array.isArray(value) ? value.filter((v): v is string => typeof v === 'string' && ISO2.test(v)) : [];
    case 'stamp': return typeof value === 'string' && !Number.isNaN(Date.parse(value)) ? value : new Date(0).toISOString();
  }
}

/** Keeps only known fields, each in the shape the app writes. Throws UnsafeBackupError on ids that are not plain. */
export function sanitizeRow(table: TableName, row: Record<string, unknown>): Record<string, unknown> {
  const out: Record<string, unknown> = { id: safeId(row.id) };
  for (const [key, spec] of Object.entries({ ...COMMON, ...SCHEMA[table] })) {
    const value = clean(spec, row[key]);
    if (value !== undefined) out[key] = value;
  }
  // Countries are keyed by their ISO code.
  if (table === 'countries' && !ISO2.test(out.id as string)) throw new UnsafeBackupError('bad country');
  return out;
}
