import { describe, expect, it } from 'vitest';
import { DEFAULT_CHARACTER, fixCharacter, fixName, OPTIONS, TRAITS } from './character';
import { keepCharacter, migrate } from './data';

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

  it('has a short name of its own, kept when a backup brings none', () => {
    expect(fixName('  Kiko \n el  Grande y fuerte ')).toBe('Kiko el Gran');
    for (const raw of ['   ', '', 3, null, undefined]) expect(fixName(raw)).toBeUndefined();
    const mine = migrate({ characterName: 'Kiko', character: { hair: 'afro' } });
    expect(migrate(JSON.parse(JSON.stringify(mine))).characterName).toBe('Kiko');
    expect(keepCharacter(migrate({}), mine)).toMatchObject({ characterName: 'Kiko', character: { hair: 'afro' } });
    expect(keepCharacter(migrate({ characterName: 'Lola' }), mine).characterName).toBe('Lola');
  });
});
