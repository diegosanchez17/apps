import { describe, expect, it } from 'vitest';
import { normalizeUrl, parseMapsCoords } from './links';

describe('links', () => {
  it('parses Google Maps coordinates', () => {
    expect(parseMapsCoords('https://www.google.com/maps/place/Sairee/@10.0998,99.8262,15z')).toEqual({ lat: 10.0998, lng: 99.8262 });
    expect(parseMapsCoords('https://maps.google.com/?q=9.512,100.013')).toEqual({ lat: 9.512, lng: 100.013 });
    expect(parseMapsCoords('https://maps.google.com/?ll=-33.85,151.21')).toEqual({ lat: -33.85, lng: 151.21 });
    expect(parseMapsCoords('https://www.google.com/maps/place/X/data=!3d13.75!4d100.49')).toEqual({ lat: 13.75, lng: 100.49 });
    expect(parseMapsCoords('10.1, 99.8')).toEqual({ lat: 10.1, lng: 99.8 });
    expect(parseMapsCoords('https://maps.app.goo.gl/abc')).toBeNull();
    expect(parseMapsCoords('@200,10')).toBeNull();
    expect(parseMapsCoords('')).toBeNull();
  });
  it('normalizes urls', () => {
    expect(normalizeUrl('instagram.com/x')).toBe('https://instagram.com/x');
    expect(normalizeUrl('  ')).toBe('');
    expect(normalizeUrl('http://a.com')).toBe('http://a.com');
  });
});

describe('unsafe links', () => {
  it('only keeps http and https', () => {
    expect(normalizeUrl('javascript:alert(1)')).toBe('');
    expect(normalizeUrl('data:text/html,hi')).toBe('');
    expect(normalizeUrl('https://ok.com')).toBe('https://ok.com');
  });
});
