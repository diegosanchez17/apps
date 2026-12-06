// The only door to the data. Keeps every table in memory, applies changes there first (instant UI),
// then saves them to IndexedDB in one transaction. A future sync backend replaces db.ts, not this API.
import { commit, loadAll, openDb, replaceRows, type Change } from './db';
import { planDaySync, type DaySyncPlan } from './days';
import { nextPosition } from './order';
import {
  emptyTables, PLACE_TO_ACTIVITY, TABLE_NAMES,
  type Activity, type CountryStatus, type Day, type Destination, type NewRow, type Place, type Row, type TableName, type Tables,
} from './types';

let db: IDBDatabase | null = null;
let tables: Tables = emptyTables();
const listeners = new Set<() => void>();
const errorListeners = new Set<(error: unknown) => void>();
const photoUrls = new Map<string, string>();

type AnyRow = { id: string; createdAt: string; updatedAt: string; position?: number } & Record<string, unknown>;

const DEFAULTS: { [K in TableName]: Partial<Row<K>> } = {
  countries: { name: '', flag: '', status: 'none' },
  trips: { title: '', countryCodes: [], status: 'planning', currency: 'EUR', memories: '', rating: 0 },
  destinations: { name: '', countryCode: '', kind: 'city', status: 'planned' },
  places: {
    name: '', category: 'otros', description: '', address: '', price: '', mapsUrl: '', webUrl: '', instagramUrl: '',
    rating: 0, notes: '', favorite: false, status: 'none',
  },
  days: { title: '', notes: '' },
  activities: { name: '', category: 'otro', description: '', location: '', notes: '', price: '', url: '' },
  expenses: { concept: '', amount: 0, category: '' },
  wishItems: { kind: 'lugar', name: '', links: [], notes: '', photoIds: [] },
  photos: { caption: '', width: 0, height: 0 },
  documents: { name: '', category: 'otros', size: 0 },
};

/** Field that groups siblings for ordering, per ordered table. */
const PARENT_KEY: Partial<Record<TableName, string>> = {
  destinations: 'tripId', days: 'destinationId', activities: 'dayId', photos: 'entityId',
};

function rows(table: TableName): AnyRow[] {
  return tables[table] as unknown as AnyRow[];
}

function setRows(table: TableName, list: AnyRow[]): void {
  (tables as unknown as Record<TableName, AnyRow[]>)[table] = list;
}

function now(): string {
  return new Date().toISOString();
}

function notify(): void {
  listeners.forEach((fn) => fn());
}

/** Tables are replaced, never mutated in place, so a shallow copy is a full snapshot. */
function snapshot(): Tables {
  return { ...tables };
}

/** Saves the changes; if saving fails, memory goes back to `before` so the screen never shows unsaved data. */
async function save(changes: Change[], before: Tables): Promise<void> {
  notify();
  if (!db) return;
  try {
    await commit(db, changes);
  } catch (error) {
    tables = before;
    notify();
    console.error('No se pudo guardar', error);
    errorListeners.forEach((fn) => fn(error));
    throw error;
  }
}

// ——— Lifecycle ———

export interface InitOptions {
  dbName?: string;
  /** Loads sample data into an empty, never-seeded database. Default true. */
  seed?: boolean;
  seedData?: () => Tables;
}

export async function initRepo(options: InitOptions = {}): Promise<void> {
  db?.close();
  db = await openDb(options.dbName);
  tables = await loadAll(db);
  await migrate();
  await fillPlaceTrips();
  const empty = TABLE_NAMES.every((table) => rows(table).length === 0);
  const seededKey = `viajes:seeded:${options.dbName ?? 'viajes'}`;
  if (options.seed !== false && options.seedData && empty && !readFlag(seededKey)) {
    await replaceAll(options.seedData());
    writeFlag(seededKey);
  }
  notify();
}

/** Trips saved before «Pendiente» was dropped become «Próximo». */
async function migrate(): Promise<void> {
  const old = rows('trips').filter((trip) => trip.status === 'pending');
  if (!old.length) return;
  const before = snapshot();
  const fixed = old.map((trip) => ({ ...trip, status: 'planning' }));
  const ids = new Set(fixed.map((trip) => trip.id));
  setRows('trips', [...rows('trips').filter((trip) => !ids.has(trip.id)), ...fixed]);
  await save([{ table: 'trips', put: fixed }], before);
}

/** Places saved under a destination before the checklist moved to the trip get the trip too. */
function withPlaceTrips(next: Tables): Tables {
  const tripOf = new Map(next.destinations.map((d) => [d.id, d.tripId]));
  if (next.places.every((p) => p.tripId)) return next;
  return { ...next, places: next.places.map((p) => (p.tripId ? p : { ...p, tripId: tripOf.get(p.destinationId ?? '') ?? '' })) };
}

async function fillPlaceTrips(): Promise<void> {
  const next = withPlaceTrips(tables);
  if (next === tables) return;
  const before = snapshot();
  const fixed = next.places.filter((p, i) => p !== tables.places[i]);
  setRows('places', next.places as unknown as AnyRow[]);
  await save([{ table: 'places', put: fixed as unknown as AnyRow[] }], before);
}

function readFlag(key: string): boolean {
  try {
    return typeof localStorage !== 'undefined' && localStorage.getItem(key) === '1';
  } catch {
    return false;
  }
}

function writeFlag(key: string): void {
  try {
    if (typeof localStorage !== 'undefined') localStorage.setItem(key, '1');
  } catch {
    // Storage blocked: sample data may load again next time, which is harmless.
  }
}

export function state(): Readonly<Tables> {
  return tables;
}

export function subscribe(fn: () => void): () => void {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

export function onPersistError(fn: (error: unknown) => void): () => void {
  errorListeners.add(fn);
  return () => errorListeners.delete(fn);
}

export async function replaceAll(next: Tables): Promise<void> {
  const full = withPlaceTrips({ ...emptyTables(), ...next });
  // Write first, in one transaction: if it fails (storage full), the current data stays as it was.
  if (db) {
    try {
      await replaceRows(db, full);
    } catch (error) {
      console.error('No se pudieron sustituir los datos', error);
      throw error;
    }
  }
  photoUrls.forEach((url) => URL.revokeObjectURL(url));
  photoUrls.clear();
  tables = full;
  notify();
}

export async function clearEverything(): Promise<void> {
  await replaceAll(emptyTables());
}

// ——— Generic CRUD ———

export function get<K extends TableName>(table: K, id: string | undefined): Row<K> | undefined {
  return id ? (rows(table).find((row) => row.id === id) as Row<K> | undefined) : undefined;
}

function siblings(table: TableName, row: AnyRow): AnyRow[] {
  const key = PARENT_KEY[table];
  return key ? rows(table).filter((other) => other[key] === row[key] && other.id !== row.id) : [];
}

export async function create<K extends TableName>(table: K, data: NewRow<K>): Promise<Row<K>> {
  const before = snapshot();
  const stamp = now();
  const row = { ...structuredCloneSafe(DEFAULTS[table]), ...data, id: data.id ?? crypto.randomUUID(), createdAt: stamp, updatedAt: stamp } as unknown as AnyRow;
  if (table === 'places' && !row.tripId) row.tripId = get('destinations', row.destinationId as string)?.tripId ?? '';
  if (PARENT_KEY[table] && typeof row.position !== 'number') row.position = nextPosition(siblings(table, row) as { position: number }[]);
  setRows(table, [...rows(table), row]);
  await save([{ table, put: [row] }], before);
  return row as unknown as Row<K>;
}

function structuredCloneSafe<T>(value: T): T {
  return JSON.parse(JSON.stringify(value)) as T;
}

export async function update<K extends TableName>(table: K, id: string, patch: Partial<Row<K>>): Promise<Row<K>> {
  const before = snapshot();
  const current = get(table, id) as unknown as AnyRow | undefined;
  if (!current) throw new Error(`No existe ${table}/${id}`);
  const row = { ...current, ...patch, id, updatedAt: now() } as AnyRow;
  setRows(table, rows(table).map((other) => (other.id === id ? row : other)));
  await save([{ table, put: [row] }], before);
  return row as unknown as Row<K>;
}

// ——— Deleting with cascade ———

type Plan = Map<TableName, Set<string>>;

function collect(table: TableName, id: string, plan: Plan): void {
  if (plan.get(table)?.has(id)) return;
  if (!plan.has(table)) plan.set(table, new Set());
  plan.get(table)!.add(id);
  const children = (child: TableName, key: string): void => {
    rows(child).filter((row) => row[key] === id).forEach((row) => collect(child, row.id, plan));
  };
  if (table === 'trips') {
    children('destinations', 'tripId');
    children('expenses', 'tripId');
    children('documents', 'tripId');
    children('places', 'tripId');
  }
  // Places stay in the trip's checklist when their destination goes.
  if (table === 'destinations') children('days', 'destinationId');
  if (table === 'days') children('activities', 'dayId');
  if (table !== 'photos') rows('photos').filter((photo) => photo.entityId === id).forEach((photo) => collect('photos', photo.id, plan));
}

/** How many other rows go with this one, by table. Rows that only get detached are not counted. */
export function cascadeCount(table: TableName, id: string): Partial<Record<TableName, number>> {
  const plan: Plan = new Map();
  collect(table, id, plan);
  const counts: Partial<Record<TableName, number>> = {};
  plan.forEach((ids, name) => {
    const count = name === table ? ids.size - 1 : ids.size;
    if (count > 0) counts[name] = count;
  });
  return counts;
}

export async function remove(table: TableName, id: string): Promise<void> {
  const before = snapshot();
  const plan: Plan = new Map();
  collect(table, id, plan);
  const changes: Change[] = [];
  const removedPlaces = plan.get('places') ?? new Set<string>();
  const removedActivities = plan.get('activities') ?? new Set<string>();
  // Activities that used a deleted place stay in the itinerary with the place's data copied in.
  const detached = rows('activities')
    .filter((row) => row.placeId && removedPlaces.has(row.placeId as string) && !removedActivities.has(row.id))
    .map((row) => detach(row as unknown as Activity) as unknown as AnyRow);
  if (detached.length) {
    const byId = new Map(detached.map((row) => [row.id, row]));
    setRows('activities', rows('activities').map((row) => byId.get(row.id) ?? row));
    changes.push({ table: 'activities', put: detached });
  }
  const goneDests = plan.get('destinations') ?? new Set<string>();
  const unhooked = rows('places')
    .filter((row) => row.destinationId && goneDests.has(row.destinationId as string) && !removedPlaces.has(row.id))
    .map((row) => ({ ...row, destinationId: undefined, updatedAt: now() }));
  if (unhooked.length) {
    const byId = new Map(unhooked.map((row) => [row.id, row]));
    setRows('places', rows('places').map((row) => byId.get(row.id) ?? row));
    changes.push({ table: 'places', put: unhooked });
  }
  plan.forEach((ids, name) => {
    setRows(name, rows(name).filter((row) => !ids.has(row.id)));
    changes.push({ table: name, remove: [...ids] });
    if (name === 'photos') ids.forEach(forgetPhotoUrl);
  });
  // Cover/photo references to deleted photos are cleared so nothing points at a missing image.
  const gonePhotos = plan.get('photos');
  if (gonePhotos?.size) changes.push(...clearPhotoRefs(gonePhotos));
  await save(changes, before);
}

function detach(activity: Activity): Activity {
  const place = get('places', activity.placeId);
  const base = { ...activity, placeId: undefined, updatedAt: now() };
  if (!place) return base;
  return {
    ...base,
    name: activity.name || place.name,
    description: activity.description || place.description,
    location: activity.location || place.address,
    price: activity.price || place.price,
    url: activity.url || place.webUrl || place.mapsUrl,
    category: PLACE_TO_ACTIVITY[place.category],
  };
}

function clearPhotoRefs(gone: Set<string>): Change[] {
  const changes: Change[] = [];
  for (const table of TABLE_NAMES) {
    const changed: AnyRow[] = [];
    const next = rows(table).map((row) => {
      let copy: AnyRow | null = null;
      for (const key of ['coverPhotoId', 'photoId'] as const) {
        if (typeof row[key] === 'string' && gone.has(row[key] as string)) {
          copy ??= { ...row };
          copy[key] = undefined;
        }
      }
      if (Array.isArray(row.photoIds) && (row.photoIds as string[]).some((id) => gone.has(id))) {
        copy ??= { ...row };
        copy.photoIds = (row.photoIds as string[]).filter((id) => !gone.has(id));
      }
      if (copy) changed.push(copy);
      return copy ?? row;
    });
    if (changed.length) {
      setRows(table, next);
      changes.push({ table, put: changed });
    }
  }
  return changes;
}

// ——— Ordering ———

export function ordered<K extends 'destinations' | 'days' | 'activities' | 'photos'>(table: K, parentId: string): Row<K>[] {
  const key = PARENT_KEY[table]!;
  return rows(table).filter((row) => row[key] === parentId).sort((a, b) => (a.position ?? 0) - (b.position ?? 0)) as unknown as Row<K>[];
}

function renumber(table: TableName, ids: string[], extra: (row: AnyRow) => AnyRow = (row) => row): AnyRow[] {
  const positions = new Map(ids.map((id, index) => [id, index]));
  const changed: AnyRow[] = [];
  setRows(table, rows(table).map((row) => {
    if (!positions.has(row.id)) return row;
    const next = { ...extra({ ...row, position: positions.get(row.id)! }), updatedAt: now() };
    changed.push(next);
    return next;
  }));
  return changed;
}

export async function reorder(table: 'destinations' | 'days' | 'activities' | 'photos', orderedIds: string[]): Promise<void> {
  const before = snapshot();
  const changed = renumber(table, orderedIds);
  await save([{ table, put: changed }], before);
}

export async function moveActivity(activityId: string, toDayId: string, toIndex: number): Promise<void> {
  const before = snapshot();
  const activity = get('activities', activityId);
  if (!activity) return;
  const fromDayId = activity.dayId;
  const target = ordered('activities', toDayId).filter((row) => row.id !== activityId).map((row) => row.id);
  target.splice(Math.max(0, Math.min(toIndex, target.length)), 0, activityId);
  const changed = renumber('activities', target, (row) => (row.id === activityId ? { ...row, dayId: toDayId } : row));
  if (fromDayId !== toDayId) {
    changed.push(...renumber('activities', ordered('activities', fromDayId).map((row) => row.id)));
  }
  await save([{ table: 'activities', put: changed }], before);
}

// ——— Days ———

function filledDays(destId: string): Set<string> {
  const days = rows('days').filter((day) => day.destinationId === destId);
  const withActivities = new Set(rows('activities').map((row) => row.dayId as string));
  return new Set(days.filter((day) => withActivities.has(day.id) || (day.title as string)?.trim() || (day.notes as string)?.trim()).map((day) => day.id));
}

export function previewDates(destId: string, start: string, end: string): DaySyncPlan {
  const days = rows('days').filter((day) => day.destinationId === destId) as unknown as Day[];
  return planDaySync(days, filledDays(destId), start, end);
}

/** Saves new stay dates and makes the day list match: one day per date, never deleting content unless told to. */
export async function applyDates(destId: string, start: string, end: string, removeConflicts: boolean): Promise<void> {
  const before = snapshot();
  const plan = previewDates(destId, start, end);
  const changes: Change[] = [];
  const stamp = now();
  const dest = get('destinations', destId);
  if (dest) {
    const next = { ...dest, startDate: start || undefined, endDate: end || undefined, updatedAt: stamp };
    setRows('destinations', rows('destinations').map((row) => (row.id === destId ? (next as unknown as AnyRow) : row)));
    changes.push({ table: 'destinations', put: [next] });
  }
  const created = plan.create.map((date) => ({
    ...DEFAULTS.days, id: crypto.randomUUID(), destinationId: destId, date, position: 0, createdAt: stamp, updatedAt: stamp,
  }) as unknown as AnyRow);
  setRows('days', [...rows('days'), ...created]);
  changes.push({ table: 'days', put: created });

  const toRemove = new Set([...plan.removeEmpty, ...(removeConflicts ? plan.conflicts : [])]);
  if (toRemove.size) {
    const activityIds = rows('activities').filter((row) => toRemove.has(row.dayId as string)).map((row) => row.id);
    setRows('activities', rows('activities').filter((row) => !activityIds.includes(row.id)));
    setRows('days', rows('days').filter((row) => !toRemove.has(row.id)));
    changes.push({ table: 'activities', remove: activityIds }, { table: 'days', remove: [...toRemove] });
  }
  if (!removeConflicts && plan.conflicts.length) {
    const kept = new Set(plan.conflicts);
    const undated: AnyRow[] = [];
    setRows('days', rows('days').map((row) => {
      if (!kept.has(row.id)) return row;
      const next = { ...row, date: undefined, updatedAt: stamp };
      undated.push(next);
      return next;
    }));
    changes.push({ table: 'days', put: undated });
  }
  // Dated days in date order first, then undated days in their previous order.
  const days = rows('days').filter((row) => row.destinationId === destId);
  const dated = days.filter((row) => row.date).sort((a, b) => String(a.date).localeCompare(String(b.date)));
  const rest = days.filter((row) => !row.date).sort((a, b) => (a.position ?? 0) - (b.position ?? 0));
  changes.push({ table: 'days', put: renumber('days', [...dated, ...rest].map((row) => row.id)) });
  await save(changes, before);
}

export async function addDay(destId: string): Promise<Day> {
  return create('days', { destinationId: destId, title: '', notes: '' } as NewRow<'days'>);
}

export async function duplicateDay(dayId: string): Promise<Day> {
  const before = snapshot();
  const day = get('days', dayId);
  if (!day) throw new Error('Día no encontrado');
  const stamp = now();
  const copy = {
    ...day, id: crypto.randomUUID(), date: undefined, createdAt: stamp, updatedAt: stamp,
    position: nextPosition(ordered('days', day.destinationId)),
  } as Day;
  const activities = ordered('activities', dayId).map((row) => ({ ...row, id: crypto.randomUUID(), dayId: copy.id, createdAt: stamp, updatedAt: stamp }));
  setRows('days', [...rows('days'), copy as unknown as AnyRow]);
  setRows('activities', [...rows('activities'), ...(activities as unknown as AnyRow[])]);
  await save([{ table: 'days', put: [copy] }, { table: 'activities', put: activities }], before);
  return copy;
}

// ——— Guide ↔ itinerary ———

/** The trip's checklist, by name. */
export function tripPlaces(tripId: string): Place[] {
  return tables.places.filter((p) => p.tripId === tripId).sort((a, b) => a.name.localeCompare(b.name, 'es'));
}

export interface PlaceDay { destination: Destination; day: Day; number: number }

/** Itinerary days a place is in, with the day's number inside its destination, in trip order. */
export function placeDays(place: Place): PlaceDay[] {
  const dayIds = new Set(tables.activities.filter((a) => a.placeId === place.id).map((a) => a.dayId));
  if (!dayIds.size) return [];
  return ordered('destinations', place.tripId).flatMap((destination) => ordered('days', destination.id)
    .map((day, index) => ({ destination, day, number: index + 1 }))
    .filter(({ day }) => dayIds.has(day.id)));
}

/** Destinations a place shows under: the ones whose days it is in, else the one it was saved under. */
export function placeDestinations(place: Place): Destination[] {
  const used = [...new Map(placeDays(place).map(({ destination }) => [destination.id, destination])).values()];
  if (used.length) return used;
  const saved = get('destinations', place.destinationId);
  return saved ? [saved] : [];
}

export async function addPlaceToDay(placeId: string, dayId: string, time?: string): Promise<Activity> {
  const place = get('places', placeId);
  if (!place) throw new Error('Lugar no encontrado');
  return create('activities', {
    dayId, placeId, time: time || undefined, category: PLACE_TO_ACTIVITY[place.category],
    name: '', description: '', location: '', notes: '', price: '', url: '',
  } as NewRow<'activities'>);
}

export interface ResolvedActivity extends Activity {
  place?: Place;
}

/** An activity as shown: linked activities read their shared fields from the place, so edits show everywhere. */
export function resolveActivity(activity: Activity): ResolvedActivity {
  const place = get('places', activity.placeId);
  if (!place) return activity;
  return {
    ...activity,
    place,
    name: place.name,
    category: PLACE_TO_ACTIVITY[place.category],
    description: place.description,
    location: place.address,
    price: place.price,
    url: place.webUrl || place.mapsUrl || place.instagramUrl,
    photoId: place.photoId,
    lat: place.lat,
    lng: place.lng,
  };
}

// ——— Countries ———

export function countryStatus(code: string): CountryStatus {
  const manual = get('countries', code)?.status;
  if (manual === 'visited') return 'visited';
  const trips = rows('trips').filter((trip) => (trip.countryCodes as string[]).includes(code));
  if (trips.some((trip) => trip.status === 'done')) return 'visited';
  if (rows('destinations').some((d) => d.countryCode === code && d.status === 'visited')) return 'visited';
  // «Próximo»: marked by hand or with a trip still to do.
  if (manual === 'wished') return 'wished';
  if (trips.length) return 'wished';
  return 'none';
}

export async function setCountryStatus(code: string, status: CountryStatus, info?: { name: string; flag: string }): Promise<void> {
  if (get('countries', code)) await update('countries', code, { status });
  else await create('countries', { id: code, name: info?.name ?? code, flag: info?.flag ?? '', status });
}

export async function ensureCountry(code: string, info: { name: string; flag: string }): Promise<void> {
  if (!get('countries', code)) await create('countries', { id: code, name: info.name, flag: info.flag, status: 'none' });
}

// ——— Photos ———

export function photoUrl(id?: string): string | undefined {
  if (!id) return undefined;
  const cached = photoUrls.get(id);
  if (cached) return cached;
  const photo = get('photos', id);
  if (!photo?.blob) return undefined;
  const url = URL.createObjectURL(photo.blob);
  photoUrls.set(id, url);
  return url;
}

function forgetPhotoUrl(id: string): void {
  const url = photoUrls.get(id);
  if (url) URL.revokeObjectURL(url);
  photoUrls.delete(id);
}
