import 'fake-indexeddb/auto';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import * as db from './db';
import * as repo from './repo';
import { emptyTables } from './types';
import { replaceEntityPhoto } from './photorefs';

vi.mock('./db', async (importOriginal) => {
  const original = await importOriginal<typeof import('./db')>();
  return { ...original, commit: vi.fn(original.commit), replaceRows: vi.fn(original.replaceRows) };
});

let dbName: string;
beforeEach(async () => {
  dbName = crypto.randomUUID();
  await repo.initRepo({ dbName, seed: false });
  repo.onPersistError(() => undefined);
});

const quota = () => new DOMException('full', 'QuotaExceededError');

describe('failed saves', () => {
  it('a failed import keeps the previous data in memory and on disk', async () => {
    await repo.create('trips', { title: 'Mío', countryCodes: [], status: 'done', currency: 'EUR', memories: '', rating: 0 });
    vi.mocked(db.replaceRows).mockRejectedValueOnce(quota());
    await expect(repo.replaceAll(emptyTables())).rejects.toThrow('full');
    expect(repo.state().trips.map((t) => t.title)).toEqual(['Mío']);
    await repo.initRepo({ dbName, seed: false });
    expect(repo.state().trips.map((t) => t.title)).toEqual(['Mío']);
  });

  it('a failed update is rolled back in memory', async () => {
    const trip = await repo.create('trips', { title: 'Antes', countryCodes: [], status: 'done', currency: 'EUR', memories: '', rating: 0 });
    vi.mocked(db.commit).mockRejectedValueOnce(quota());
    await expect(repo.update('trips', trip.id, { title: 'Después' })).rejects.toThrow('full');
    expect(repo.get('trips', trip.id)!.title).toBe('Antes');
  });

  it('a failed delete keeps the rows', async () => {
    const trip = await repo.create('trips', { title: 'T', countryCodes: [], status: 'done', currency: 'EUR', memories: '', rating: 0 });
    vi.mocked(db.commit).mockRejectedValueOnce(quota());
    await expect(repo.remove('trips', trip.id)).rejects.toThrow('full');
    expect(repo.get('trips', trip.id)).toBeDefined();
  });

  it('replacing a photo keeps the old one when the new one could not be saved', async () => {
    const trip = await repo.create('trips', { title: 'T', countryCodes: [], status: 'done', currency: 'EUR', memories: '', rating: 0 });
    const old = await repo.create('photos', { blob: new Blob(['a']), width: 1, height: 1, caption: '', entityType: 'trip', entityId: trip.id } as never);
    await repo.update('trips', trip.id, { coverPhotoId: old.id });
    const ok = await replaceEntityPhoto('trips', trip.id, 'coverPhotoId', async () => null);
    expect(ok).toBe(false);
    expect(repo.get('trips', trip.id)!.coverPhotoId).toBe(old.id);
    expect(repo.get('photos', old.id)).toBeDefined();
  });

  it('replacing a photo swaps the reference and removes the old one', async () => {
    const trip = await repo.create('trips', { title: 'T', countryCodes: [], status: 'done', currency: 'EUR', memories: '', rating: 0 });
    const old = await repo.create('photos', { blob: new Blob(['a']), width: 1, height: 1, caption: '', entityType: 'trip', entityId: trip.id } as never);
    await repo.update('trips', trip.id, { coverPhotoId: old.id });
    const fresh = await repo.create('photos', { blob: new Blob(['b']), width: 1, height: 1, caption: '', entityType: 'trip', entityId: trip.id } as never);
    expect(await replaceEntityPhoto('trips', trip.id, 'coverPhotoId', async () => fresh)).toBe(true);
    expect(repo.get('trips', trip.id)!.coverPhotoId).toBe(fresh.id);
    expect(repo.get('photos', old.id)).toBeUndefined();
  });
});
