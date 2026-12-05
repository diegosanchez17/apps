import 'fake-indexeddb/auto';
import { describe, expect, it, vi } from 'vitest';
import * as db from './db';
import * as repo from './repo';

vi.mock('./db', async (importOriginal) => {
  const original = await importOriginal<typeof import('./db')>();
  return { ...original, commit: vi.fn(original.commit) };
});

describe('storage full', () => {
  it('does not keep a photo that could not be saved', async () => {
    await repo.initRepo({ dbName: crypto.randomUUID(), seed: false });
    const errors: unknown[] = [];
    repo.onPersistError((error) => errors.push(error));
    vi.mocked(db.commit).mockRejectedValueOnce(new DOMException('full', 'QuotaExceededError'));
    await expect(repo.create('photos', { blob: new Blob(['x']), width: 1, height: 1, caption: '', entityType: 'trip', entityId: 't' } as never))
      .rejects.toThrow('full');
    expect(repo.state().photos).toHaveLength(0);
    expect(errors).toHaveLength(1);
  });
});
