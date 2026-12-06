import { describe, expect, it } from 'vitest';
import { parseRoute } from './router';

describe('parseRoute', () => {
  it('maps hashes to routes', () => {
    expect(parseRoute('')).toEqual({ name: 'world' });
    expect(parseRoute('#/viajes')).toEqual({ name: 'trips' });
    expect(parseRoute('#/viaje/abc')).toEqual({ name: 'trip', id: 'abc' });
    expect(parseRoute('#/viaje/abc/documentos')).toEqual({ name: 'documents', id: 'abc' });
    expect(parseRoute('#/viaje/abc/checklist')).toEqual({ name: 'checklist', id: 'abc' });
    expect(parseRoute('#/pais/TH')).toEqual({ name: 'country', id: 'TH' });
    expect(parseRoute('#/destino/x/guia')).toEqual({ name: 'destination', id: 'x', tab: 'guia' });
    expect(parseRoute('#/destino/x')).toEqual({ name: 'destination', id: 'x', tab: 'itinerario' });
    expect(parseRoute('#/diario')).toEqual({ name: 'diary' });
    expect(parseRoute('#/wishlist')).toEqual({ name: 'wishlist' });
    expect(parseRoute('#/buscar')).toEqual({ name: 'search' });
    expect(parseRoute('#/ajustes')).toEqual({ name: 'settings' });
    expect(parseRoute('#/nada')).toEqual({ name: 'world' });
  });
});
