// One-file backup with data, photos and documents, for moving to another device or keeping a copy.
import { sanitizeRow } from './sanitize';
import { emptyTables, TABLE_NAMES, type Tables } from './types';

const APP = 'viajes';
const VERSION = 1;
const INVALID = 'Este archivo no es una copia de Mis Viajes';
/** Tables whose rows carry a file. */
const FILE_TABLES = new Set<string>(['photos', 'documents']);

async function blobToDataUrl(blob: Blob): Promise<string> {
  const bytes = new Uint8Array(await blob.arrayBuffer());
  let binary = '';
  for (let i = 0; i < bytes.length; i += 0x8000) binary += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return `data:${blob.type || 'application/octet-stream'};base64,${btoa(binary)}`;
}

function dataUrlToBlob(url: string): Blob {
  const match = /^data:([^;,]*);base64,(.*)$/.exec(url);
  if (!match) throw new Error(INVALID);
  const binary = atob(match[2]);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
  return new Blob([bytes], { type: match[1] });
}

export async function exportBackup(tables: Tables): Promise<Blob> {
  const photos = await Promise.all(tables.photos.map(async (photo) => ({ ...photo, blob: await blobToDataUrl(photo.blob) })));
  const documents = await Promise.all(tables.documents.map(async (doc) => ({ ...doc, blob: await blobToDataUrl(doc.blob) })));
  const payload = { app: APP, version: VERSION, exportedAt: new Date().toISOString(), tables: { ...tables, photos, documents } };
  return new Blob([JSON.stringify(payload)], { type: 'application/json' });
}

export async function parseBackup(text: string): Promise<Tables> {
  let payload: { app?: string; version?: number; tables?: Record<string, unknown> };
  try {
    payload = JSON.parse(text);
  } catch {
    throw new Error(INVALID);
  }
  if (payload?.app !== APP || typeof payload.version !== 'number' || !payload.tables || typeof payload.tables !== 'object') throw new Error(INVALID);
  if (payload.version > VERSION) throw new Error('Esta copia es de una versión más nueva de la app. Actualiza la página e inténtalo de nuevo.');
  const tables = emptyTables();
  for (const name of TABLE_NAMES) {
    const rows = payload.tables[name] ?? [];
    if (!Array.isArray(rows) || rows.some((row) => !row || typeof row !== 'object')) throw new Error(INVALID);
    let clean: Record<string, unknown>[];
    try {
      clean = rows.map((row: Record<string, unknown>) => {
        const out = sanitizeRow(name, row);
        if (FILE_TABLES.has(name)) out.blob = dataUrlToBlob(String(row.blob ?? ''));
        return out;
      });
    } catch {
      throw new Error(INVALID);
    }
    (tables as unknown as Record<string, unknown[]>)[name] = clean;
  }
  return tables;
}

export function downloadBlob(blob: Blob, filename: string): void {
  const link = document.createElement('a');
  link.href = URL.createObjectURL(blob);
  link.download = filename;
  link.click();
  window.setTimeout(() => URL.revokeObjectURL(link.href), 1000);
}
