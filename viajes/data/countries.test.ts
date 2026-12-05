import { describe, expect, it } from 'vitest';
import { countryName, flagOf, numericToAlpha2, searchCountries } from './countries';

describe('countries', () => {
  it('knows names, flags and codes', () => {
    expect(flagOf('TH')).toBe('🇹🇭');
    expect(countryName('TH')).toBe('Tailandia');
    expect(numericToAlpha2('764')).toBe('TH');
    expect(numericToAlpha2('36')).toBe('AU');
    expect(searchCountries('japon')[0].code).toBe('JP');
  });
});
