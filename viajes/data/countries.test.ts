import { describe, expect, it } from 'vitest';
import { countryName, flagOf, numericToAlpha2, searchCountries, worldShare } from './countries';

describe('countries', () => {
  it('knows names, flags and codes', () => {
    expect(flagOf('TH')).toBe('🇹🇭');
    expect(countryName('TH')).toBe('Tailandia');
    expect(numericToAlpha2('764')).toBe('TH');
    expect(numericToAlpha2('36')).toBe('AU');
    expect(searchCountries('japon')[0].code).toBe('JP');
  });

  it('turns visited countries into a share of the world (195 countries)', () => {
    expect(worldShare(0)).toBe(0);
    expect(worldShare(39)).toBe(20);
    expect(worldShare(1)).toBe(1);
    expect(worldShare(300)).toBe(100);
  });
});
