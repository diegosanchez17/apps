// Swapping the single photo of a trip, destination, place or activity without losing the old one on failure.
import type { Photo, Row } from './types';
import * as repo from './repo';

export type PhotoTable = 'trips' | 'destinations' | 'places' | 'activities' | 'wishItems';
export type PhotoKey = 'coverPhotoId' | 'photoId';

/**
 * Replaces (or, with `save` null, removes) the photo an entity points at.
 * The old photo is deleted only after the new reference is stored. Returns false, touching nothing, when
 * the new photo could not be saved (storage full).
 */
export async function replaceEntityPhoto(
  table: PhotoTable, id: string, key: PhotoKey, save: (() => Promise<Photo | null>) | null,
): Promise<boolean> {
  const old = (repo.get(table, id) as Record<string, unknown> | undefined)?.[key] as string | undefined;
  let next: Photo | null = null;
  if (save) {
    next = await save();
    if (!next) return false;
  }
  try {
    await repo.update(table, id, { [key]: next?.id } as Partial<Row<PhotoTable>>);
  } catch {
    if (next) await repo.remove('photos', next.id).catch(() => undefined);
    return false;
  }
  if (old && old !== next?.id) await repo.remove('photos', old).catch(() => undefined);
  return true;
}
