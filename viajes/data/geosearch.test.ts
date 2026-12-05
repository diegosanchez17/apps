import { afterEach, describe, expect, it, vi } from 'vitest';
import { searchPlaces } from './geosearch';

afterEach(() => vi.unstubAllGlobals());

describe('searchPlaces', () => {
  it('asks OpenStreetMap near the destination and returns name, address and coordinates', async () => {
    const fetchMock = vi.fn(async () => new Response(JSON.stringify([
      { lat: '10.0956', lon: '99.8275', name: 'Barracuda', display_name: 'Barracuda, Sairee, Koh Tao, Tailandia' },
      { lat: 'x', lon: '1', name: 'Roto', display_name: 'Roto' },
    ])));
    vi.stubGlobal('fetch', fetchMock);
    const results = await searchPlaces('barracuda', { lat: 10.1, lng: 99.83 });
    expect(results).toEqual([{ name: 'Barracuda', address: 'Sairee, Koh Tao, Tailandia', lat: 10.0956, lng: 99.8275 }]);
    const url = new URL(String((fetchMock.mock.calls[0] as unknown[])[0]));
    expect(url.hostname).toBe('nominatim.openstreetmap.org');
    expect(url.searchParams.get('q')).toBe('barracuda');
    expect(url.searchParams.get('viewbox')).toBeTruthy();
  });

  it('returns nothing for an empty query without calling the network', async () => {
    const fetchMock = vi.fn();
    vi.stubGlobal('fetch', fetchMock);
    expect(await searchPlaces('  ')).toEqual([]);
    expect(fetchMock).not.toHaveBeenCalled();
  });
});
