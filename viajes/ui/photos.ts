// Photos are shrunk on the device before saving, so hundreds fit in the browser's storage.
import { icon } from '../../shared/icons';
import { showToast } from '../../shared/toast';
import * as repo from '../data/repo';
import type { EntityType, Photo } from '../data/types';

const MAX_SIDE = 1600;
const QUALITY = 0.82;

export function choosePhotos(multiple = false): Promise<File[]> {
  return new Promise((resolve) => {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = 'image/*';
    input.multiple = multiple;
    input.addEventListener('change', () => resolve([...(input.files ?? [])]));
    input.addEventListener('cancel', () => resolve([]));
    input.click();
  });
}

function canvasBlob(canvas: HTMLCanvasElement, type: string): Promise<Blob | null> {
  return new Promise((resolve) => canvas.toBlob(resolve, type, QUALITY));
}

export async function resizeImage(file: Blob): Promise<{ blob: Blob; width: number; height: number }> {
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, MAX_SIDE / Math.max(bitmap.width, bitmap.height));
  const width = Math.round(bitmap.width * scale);
  const height = Math.round(bitmap.height * scale);
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  canvas.getContext('2d')!.drawImage(bitmap, 0, 0, width, height);
  bitmap.close();
  // Safari before 17 cannot encode WebP and silently returns PNG: fall back to JPEG then.
  let blob = await canvasBlob(canvas, 'image/webp');
  if (!blob || blob.type !== 'image/webp') blob = await canvasBlob(canvas, 'image/jpeg');
  if (!blob) throw new Error('No se pudo procesar la imagen');
  return { blob, width, height };
}

function isQuotaError(error: unknown): boolean {
  return error instanceof DOMException && (error.name === 'QuotaExceededError' || error.name === 'NS_ERROR_DOM_QUOTA_REACHED');
}

/** Saves a photo linked to an entity. Returns null (and tells the user) when it could not be stored. */
export async function savePhoto(entityType: EntityType, entityId: string, file: Blob, caption = ''): Promise<Photo | null> {
  try {
    const { blob, width, height } = await resizeImage(file);
    return await repo.create('photos', { blob, width, height, caption, entityType, entityId } as never);
  } catch (error) {
    if (isQuotaError(error) || isQuotaError((error as { cause?: unknown })?.cause)) {
      showToast('No queda espacio para fotos', 'Borra fotos antiguas o exporta una copia.', { icon: icon('image'), color: '#d6422b' });
    } else {
      showToast('No se pudo guardar la foto', 'Prueba con otra imagen.', { icon: icon('image'), color: '#d6422b' });
    }
    console.error(error);
    return null;
  }
}

/** Opens the picker and stores the chosen photo as the cover/photo of an entity. */
export async function pickAndSavePhoto(entityType: EntityType, entityId: string): Promise<Photo | null> {
  const [file] = await choosePhotos();
  return file ? savePhoto(entityType, entityId, file) : null;
}
