import 'fake-indexeddb/auto';
import { beforeEach, describe, expect, it } from 'vitest';
import * as repo from './repo';
import type { Destination, Trip } from './types';

let dbName: string;

async function makeTrip(): Promise<{ trip: Trip; dest: Destination }> {
  const trip = await repo.create('trips', { title: 'T', countryCodes: ['TH'], status: 'planning', currency: 'EUR', memories: '', rating: 0 });
  const dest = await repo.create('destinations', { tripId: trip.id, countryCode: 'TH', name: 'Koh Tao', kind: 'island', status: 'planned' } as never);
  return { trip, dest };
}

function daysOf(destId: string) {
  return repo.state().days.filter((d) => d.destinationId === destId).sort((a, b) => a.position - b.position);
}

async function addActivity(dayId: string, name: string) {
  return repo.create('activities', { dayId, name, category: 'otro', description: '', location: '', notes: '', price: '', url: '' } as never);
}

beforeEach(async () => {
  dbName = crypto.randomUUID();
  await repo.initRepo({ dbName, seed: false });
});

describe('repo', () => {
  it('turns old «pendiente» trips into «próximo» when loading', async () => {
    const trip = await repo.create('trips', { title: 'Old', countryCodes: [], status: 'pending', currency: 'EUR', memories: '', rating: 0 } as never);
    await repo.initRepo({ dbName, seed: false });
    expect(repo.get('trips', trip.id)!.status).toBe('planning');
    await repo.initRepo({ dbName, seed: false });
    expect(repo.get('trips', trip.id)!.status).toBe('planning');
  });

  it('creates 4 days for 12–15 May', async () => {
    const { dest } = await makeTrip();
    await repo.applyDates(dest.id, '2027-05-12', '2027-05-15', false);
    const days = daysOf(dest.id);
    expect(days.map((d) => d.date)).toEqual(['2027-05-12', '2027-05-13', '2027-05-14', '2027-05-15']);
    expect(days.map((d) => d.position)).toEqual([0, 1, 2, 3]);
    expect(dest.position).toBe(0);
  });

  it('shrinking dates keeps filled days unless confirmed', async () => {
    const { dest } = await makeTrip();
    await repo.applyDates(dest.id, '2027-05-12', '2027-05-15', false);
    const last = daysOf(dest.id)[3];
    const act = await addActivity(last.id, 'Buceo');
    const plan = repo.previewDates(dest.id, '2027-05-12', '2027-05-13');
    expect(plan.conflicts).toEqual([last.id]);
    expect(plan.removeEmpty).toHaveLength(1);
    await repo.applyDates(dest.id, '2027-05-12', '2027-05-13', false);
    expect(daysOf(dest.id).map((d) => d.date)).toEqual(['2027-05-12', '2027-05-13', undefined]);
    await repo.applyDates(dest.id, '2027-05-12', '2027-05-13', true);
    expect(daysOf(dest.id)).toHaveLength(3); // undated days are never removed by a date change
    await repo.remove('days', last.id);
    expect(repo.state().activities.find((a) => a.id === act.id)).toBeUndefined();
  });

  it('deletes conflicting days and their activities when confirmed', async () => {
    const { dest } = await makeTrip();
    await repo.applyDates(dest.id, '2027-05-12', '2027-05-15', false);
    const last = daysOf(dest.id)[3];
    await addActivity(last.id, 'Buceo');
    await repo.applyDates(dest.id, '2027-05-12', '2027-05-13', true);
    expect(daysOf(dest.id)).toHaveLength(2);
    expect(repo.state().activities).toHaveLength(0);
  });

  it('place edits show in itinerary', async () => {
    const { dest } = await makeTrip();
    await repo.applyDates(dest.id, '2027-05-12', '2027-05-15', false);
    const day2 = daysOf(dest.id)[1];
    const place = await repo.create('places', { destinationId: dest.id, name: 'Sairee Beach', category: 'playas' } as never);
    const act = await repo.addPlaceToDay(place.id, day2.id, '10:00');
    expect(act.dayId).toBe(day2.id);
    await repo.update('places', place.id, { name: 'Nuevo' });
    const stored = repo.state().activities.find((a) => a.id === act.id)!;
    expect(stored.name).toBe('');
    expect(repo.resolveActivity(stored).name).toBe('Nuevo');
    expect(repo.resolveActivity(stored).category).toBe('playa');
    await repo.update('places', place.id, { lat: 10.1, lng: 99.8 });
    const moved = repo.resolveActivity(repo.get('activities', act.id)!);
    expect([moved.lat, moved.lng]).toEqual([10.1, 99.8]);
  });

  it('deleting a place detaches activities', async () => {
    const { dest } = await makeTrip();
    await repo.applyDates(dest.id, '2027-05-12', '2027-05-12', false);
    const day = daysOf(dest.id)[0];
    const place = await repo.create('places', { destinationId: dest.id, name: 'Nuevo', category: 'playas', address: 'Sairee' } as never);
    const act = await repo.addPlaceToDay(place.id, day.id);
    expect(repo.cascadeCount('places', place.id)).toEqual({});
    await repo.remove('places', place.id);
    const stored = repo.state().activities.find((a) => a.id === act.id)!;
    expect(stored.placeId).toBeUndefined();
    expect(stored.name).toBe('Nuevo');
    expect(stored.location).toBe('Sairee');
  });

  it('moveActivity to first of another day persists', async () => {
    const { dest } = await makeTrip();
    await repo.applyDates(dest.id, '2027-05-12', '2027-05-13', false);
    const [d1, d2] = daysOf(dest.id);
    await addActivity(d1.id, 'a');
    await addActivity(d1.id, 'b');
    const c = await addActivity(d2.id, 'c');
    await repo.moveActivity(c.id, d1.id, 0);
    await repo.initRepo({ dbName, seed: false });
    const names = repo.state().activities.filter((a) => a.dayId === d1.id).sort((x, y) => x.position - y.position).map((a) => a.name);
    expect(names).toEqual(['c', 'a', 'b']);
    expect(repo.state().activities.filter((a) => a.dayId === d2.id)).toHaveLength(0);
  });

  it('reorders destinations', async () => {
    const { trip, dest } = await makeTrip();
    const second = await repo.create('destinations', { tripId: trip.id, countryCode: 'TH', name: 'Samui', kind: 'island', status: 'planned' } as never);
    expect(second.position).toBe(1);
    await repo.reorder('destinations', [second.id, dest.id]);
    expect(repo.state().destinations.find((d) => d.id === second.id)!.position).toBe(0);
  });

  it('cascadeCount and remove for trip', async () => {
    const { trip, dest } = await makeTrip();
    const other = await repo.create('destinations', { tripId: trip.id, countryCode: 'TH', name: 'Samui', kind: 'island', status: 'planned' } as never);
    await repo.applyDates(dest.id, '2027-05-12', '2027-05-13', false);
    await repo.applyDates(other.id, '2027-05-14', '2027-05-15', false);
    expect(repo.cascadeCount('trips', trip.id)).toEqual({ destinations: 2, days: 4 });
    await repo.remove('trips', trip.id);
    expect(repo.state().destinations).toHaveLength(0);
    expect(repo.state().days).toHaveLength(0);
    await repo.initRepo({ dbName, seed: false });
    expect(repo.state().days).toHaveLength(0);
  });

  it('deleting a trip deletes its documents', async () => {
    const { trip } = await makeTrip();
    const doc = await repo.create('documents', { tripId: trip.id, category: 'transporte', name: 'Billete', blob: new Blob(['x']), size: 1 });
    expect(repo.cascadeCount('trips', trip.id)).toMatchObject({ documents: 1 });
    await repo.remove('trips', trip.id);
    expect(repo.get('documents', doc.id)).toBeUndefined();
    await repo.initRepo({ dbName, seed: false });
    expect(repo.state().documents).toHaveLength(0);
  });

  it('documents persist across reloads', async () => {
    const { trip } = await makeTrip();
    await repo.create('documents', { tripId: trip.id, category: 'seguros', name: 'Póliza', blob: new Blob(['abc'], { type: 'application/pdf' }), size: 3 });
    await repo.initRepo({ dbName, seed: false });
    expect(repo.state().documents.map((d) => d.name)).toEqual(['Póliza']);
  });

  it('checklist places belong to the trip, not a destination', async () => {
    const { trip, dest } = await makeTrip();
    const other = await repo.create('destinations', { tripId: trip.id, countryCode: 'TH', name: 'Bangkok', kind: 'city', status: 'planned' } as never);
    await repo.applyDates(other.id, '2027-05-20', '2027-05-21', false);
    const place = await repo.create('places', { tripId: trip.id, name: 'Wat Pho', category: 'otros' } as never);
    expect(repo.tripPlaces(trip.id).map((p) => p.id)).toEqual([place.id]);
    expect(repo.placeDestinations(place)).toEqual([]);
    await repo.addPlaceToDay(place.id, daysOf(other.id)[1].id);
    expect(repo.placeDestinations(place).map((d) => d.id)).toEqual([other.id]);
    expect(repo.placeDays(place).map((d) => d.number)).toEqual([2]);
    // Deleting a destination keeps its places in the checklist; deleting the trip takes them.
    const saved = await repo.create('places', { destinationId: dest.id, name: 'Sairee', category: 'playas' } as never);
    expect(saved.tripId).toBe(trip.id);
    await repo.remove('destinations', dest.id);
    expect(repo.get('places', saved.id)?.destinationId).toBeUndefined();
    await repo.remove('trips', trip.id);
    expect(repo.state().places).toEqual([]);
  });

  it('fills the trip of places saved under a destination', async () => {
    const { trip, dest } = await makeTrip();
    const tables = { ...repo.state(), places: [{ id: 'p1', destinationId: dest.id, name: 'P', category: 'playas' } as never] };
    await repo.replaceAll(tables);
    expect(repo.get('places', 'p1')?.tripId).toBe(trip.id);
  });

  it('duplicateDay copies activities with same placeId', async () => {
    const { dest } = await makeTrip();
    await repo.applyDates(dest.id, '2027-05-12', '2027-05-12', false);
    const day = daysOf(dest.id)[0];
    await repo.update('days', day.id, { title: 'Playa' });
    const place = await repo.create('places', { destinationId: dest.id, name: 'P', category: 'playas' } as never);
    await repo.addPlaceToDay(place.id, day.id);
    const copy = await repo.duplicateDay(day.id);
    expect(copy.title).toBe('Playa');
    expect(copy.date).toBeUndefined();
    expect(copy.position).toBe(1);
    const copied = repo.state().activities.filter((a) => a.dayId === copy.id);
    expect(copied).toHaveLength(1);
    expect(copied[0].placeId).toBe(place.id);
  });

  it('notifies subscribers', async () => {
    let calls = 0;
    const off = repo.subscribe(() => calls++);
    await makeTrip();
    off();
    expect(calls).toBeGreaterThan(0);
  });

  it('country status: done trips are visited, upcoming trips are «próximo», the wishlist does not count', async () => {
    await repo.create('trips', { title: 'Done', countryCodes: ['PT'], status: 'done', currency: 'EUR', memories: '', rating: 0 });
    await repo.create('trips', { title: 'Next', countryCodes: ['TH'], status: 'planning', currency: 'EUR', memories: '', rating: 0 });
    await repo.create('wishItems', { kind: 'pais', name: 'Japón', countryCode: 'JP', links: [], notes: '', photoIds: [] });
    expect(repo.countryStatus('PT')).toBe('visited');
    expect(repo.countryStatus('TH')).toBe('wished');
    expect(repo.countryStatus('JP')).toBe('none');
    expect(repo.countryStatus('FR')).toBe('none');
    await repo.setCountryStatus('FR', 'visited');
    expect(repo.countryStatus('FR')).toBe('visited');
  });
});
