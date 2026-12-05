import { describe, expect, it } from 'vitest';
import { exportBackup, parseBackup } from './backup';
import { buildSeed } from './seed';

describe('backup', () => {
  it('round-trips data and photos', async () => {
    const tables = buildSeed(new Date('2026-12-05'));
    const blob = new Blob([new Uint8Array([1, 2, 3, 4, 5])], { type: 'image/webp' });
    tables.photos.push({ id: 'p1', createdAt: '', updatedAt: '', blob, width: 1, height: 1, caption: 'Hola', entityType: 'trip', entityId: tables.trips[0].id, position: 0 });
    const file = await exportBackup(tables);
    const back = await parseBackup(await file.text());
    expect(back.trips).toEqual(tables.trips);
    expect(back.activities).toHaveLength(tables.activities.length);
    expect(back.photos[0].caption).toBe('Hola');
    expect(back.photos[0].blob.size).toBe(5);
    expect(back.photos[0].blob.type).toBe('image/webp');
  });

  it('round-trips trip documents with their file', async () => {
    const tables = buildSeed(new Date('2026-12-05'));
    const blob = new Blob([new Uint8Array([37, 80, 68, 70])], { type: 'application/pdf' });
    tables.documents.push({ id: 'd1', createdAt: '', updatedAt: '', tripId: tables.trips[0].id, category: 'seguros', name: 'Póliza', blob, size: 4 });
    const back = await parseBackup(await (await exportBackup(tables)).text());
    expect(back.documents[0]).toMatchObject({ id: 'd1', category: 'seguros', name: 'Póliza', size: 4 });
    expect(back.documents[0].blob.type).toBe('application/pdf');
    expect(back.documents[0].blob.size).toBe(4);
  });

  it('falls back to «otros» for unknown document categories', async () => {
    const tables = buildSeed(new Date('2026-12-05'));
    tables.documents.push({ id: 'd2', createdAt: '', updatedAt: '', tripId: tables.trips[0].id, category: 'hack' as never, name: 'x', blob: new Blob(['x']), size: 1 });
    const back = await parseBackup(await (await exportBackup(tables)).text());
    expect(back.documents[0].category).toBe('otros');
  });

  it('rejects files from other apps or broken files', async () => {
    await expect(parseBackup('{"app":"gym"}')).rejects.toThrow('Este archivo no es una copia de Mis Viajes');
    await expect(parseBackup('no json')).rejects.toThrow('Este archivo no es una copia de Mis Viajes');
    await expect(parseBackup('{"app":"viajes","version":1,"tables":{"trips":"x"}}')).rejects.toThrow('Este archivo no es una copia de Mis Viajes');
  });
});

describe('backup sanitizing', () => {
  const wrap = (tables: object) => JSON.stringify({ app: 'viajes', version: 1, tables });

  it('rejects ids that could break out of HTML attributes', async () => {
    await expect(parseBackup(wrap({ trips: [{ id: 'x"><img src=x onerror=alert(1)>', title: 'T' }] })))
      .rejects.toThrow('Este archivo no es una copia de Mis Viajes');
  });

  it('drops malformed dates, unknown enums and unsafe links', async () => {
    const tables = await parseBackup(wrap({
      trips: [{ id: 't1', title: 'T', status: 'weird', startDate: '"><x', countryCodes: ['TH', '<b>'] }],
      places: [{ id: 'p1', destinationId: 'd1', name: 'P', category: 'nope', webUrl: 'javascript:alert(1)', mapsUrl: 'https://maps.google.com/?q=1,2' }],
    }));
    expect(tables.trips[0].status).toBe('planning');
    expect(tables.trips[0].startDate).toBeUndefined();
    expect(tables.trips[0].countryCodes).toEqual(['TH']);
    expect(tables.trips[0].memories).toBe('');
    expect(tables.places[0].category).toBe('otros');
    expect(tables.places[0].webUrl).toBe('');
    expect(tables.places[0].mapsUrl).toBe('https://maps.google.com/?q=1,2');
  });
});
