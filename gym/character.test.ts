import { describe, expect, it } from 'vitest';
import { DEFAULT_CHARACTER, fixCharacter, OPTIONS, randomCharacter, TRAITS } from './character';
import { migrate } from './data';

describe('Character', () => {
  it('has no repeated ids and valid defaults', () => {
    for (const trait of TRAITS) {
      const ids = OPTIONS[trait].map((option) => option.id);
      expect(new Set(ids).size).toBe(ids.length);
      expect(ids).toContain(DEFAULT_CHARACTER[trait]);
    }
  });

  it('keeps known values and replaces the rest one by one', () => {
    const fixed = fixCharacter({ hair: 'afro', skin: '"><script>', beard: 7, extra: 'x' });
    expect(fixed).toEqual({ ...DEFAULT_CHARACTER, hair: 'afro' });
  });

  it('is nothing when the saved value is not an object', () => {
    for (const raw of [undefined, null, 'afro', 3, []]) expect(fixCharacter(raw)).toBeUndefined();
  });

  it('travels through migrate, and is absent until created', () => {
    expect('character' in migrate({})).toBe(false);
    expect(migrate({ character: { hair: 'afro' } }).character?.hair).toBe('afro');
    const data = migrate({ character: { hair: 'mono' } });
    expect(migrate(JSON.parse(JSON.stringify(data))).character).toEqual(data.character);
  });

  it('randomCharacter leaves the body and the skin alone', () => {
    const start = { ...DEFAULT_CHARACTER, skin: 'ebano', build: 'ancha', height: 'baja', marks: 'vitiligo' };
    const next = randomCharacter(start, () => 0.999);
    expect(next).toMatchObject({ skin: 'ebano', build: 'ancha', height: 'baja', marks: 'vitiligo', hair: OPTIONS.hair.at(-1)!.id });
    expect(fixCharacter(next)).toEqual(next);
  });
});
