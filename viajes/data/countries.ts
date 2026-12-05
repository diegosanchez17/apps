// Every country with its Spanish name and flag emoji. Only the ones the user touches are stored.
import countries from 'i18n-iso-countries';
import es from 'i18n-iso-countries/langs/es.json';

countries.registerLocale(es);

export interface CountryInfo {
  code: string;
  name: string;
  flag: string;
}

export function flagOf(code: string): string {
  if (!/^[A-Za-z]{2}$/.test(code)) return '🏳️';
  return String.fromCodePoint(...code.toUpperCase().split('').map((char) => 0x1f1e6 + char.charCodeAt(0) - 65));
}

export const COUNTRIES: CountryInfo[] = Object.entries(countries.getNames('es', { select: 'official' }))
  .map(([code, name]) => ({ code, name, flag: flagOf(code) }))
  .sort((a, b) => a.name.localeCompare(b.name, 'es'));

const BY_CODE = new Map(COUNTRIES.map((country) => [country.code, country]));

export function countryInfo(code: string): CountryInfo {
  return BY_CODE.get(code) ?? { code, name: code, flag: flagOf(code) };
}

export function countryName(code: string): string {
  return countryInfo(code).name;
}

export function numericToAlpha2(numeric: string | number): string | undefined {
  return countries.numericToAlpha2(String(numeric).padStart(3, '0'));
}

/** Lowercase without accents, for searching "japon" → "Japón". */
export function fold(text: string): string {
  return (text ?? '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim();
}

export function searchCountries(query: string): CountryInfo[] {
  const q = fold(query);
  if (!q) return COUNTRIES;
  const starts = COUNTRIES.filter((country) => fold(country.name).startsWith(q));
  const contains = COUNTRIES.filter((country) => !fold(country.name).startsWith(q) && fold(country.name).includes(q));
  return [...starts, ...contains];
}

/** Sovereign countries in the world (193 UN members + Vatican + Palestine). */
export const WORLD_COUNTRIES = 195;

/** Percentage of the world's countries visited, rounded, never above 100. */
export function worldShare(visited: number): number {
  return Math.min(100, Math.round((visited / WORLD_COUNTRIES) * 100));
}
