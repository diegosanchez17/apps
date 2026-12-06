import { describe, expect, it } from 'vitest';
import { buildSeed } from './seed';

describe('buildSeed', () => {
  const seed = buildSeed(new Date('2026-12-05'));

  it('has the Thailand trip with generated days', () => {
    const trip = seed.trips.find((t) => t.countryCodes.includes('TH'))!;
    expect(trip.status).toBe('planning');
    const names = seed.destinations.filter((d) => d.tripId === trip.id).sort((a, b) => a.position - b.position).map((d) => d.name);
    expect(names).toEqual(['Bangkok', 'Koh Tao', 'Koh Samui']);
    const kohTao = seed.destinations.find((d) => d.name === 'Koh Tao')!;
    expect(kohTao.startDate).toBe('2027-05-12');
    expect(kohTao.endDate).toBe('2027-05-15');
    expect(seed.days.filter((d) => d.destinationId === kohTao.id)).toHaveLength(4);
    expect(seed.places.filter((p) => p.destinationId === kohTao.id).length).toBeGreaterThanOrEqual(6);
    expect(seed.activities.filter((a) => a.placeId).length).toBeGreaterThanOrEqual(4);
  });

  it('has a past trip and wishlist', () => {
    expect(seed.trips.some((t) => t.status === 'done' && t.countryCodes.includes('PT'))).toBe(true);
    expect(seed.expenses.length).toBeGreaterThanOrEqual(4);
    expect(seed.wishItems.some((w) => w.kind === 'pais' && w.countryCode === 'JP')).toBe(true);
  });

  it('only references existing parents', () => {
    const ids = (list: { id: string }[]) => new Set(list.map((r) => r.id));
    const trips = ids(seed.trips), dests = ids(seed.destinations), days = ids(seed.days), places = ids(seed.places);
    expect(seed.destinations.every((d) => trips.has(d.tripId))).toBe(true);
    expect(seed.days.every((d) => dests.has(d.destinationId))).toBe(true);
    expect(seed.places.every((p) => trips.has(p.tripId) && dests.has(p.destinationId ?? ""))).toBe(true);
    expect(seed.activities.every((a) => days.has(a.dayId) && (!a.placeId || places.has(a.placeId)))).toBe(true);
    expect(seed.expenses.every((e) => trips.has(e.tripId))).toBe(true);
  });
});
